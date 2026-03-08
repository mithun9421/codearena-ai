import Docker from 'dockerode';
import { Logger } from 'pino';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';
import {
  ExecutionJob,
  ExecutionResult,
  TestCaseResult,
  Language,
  SubmissionStatus,
} from '@codearena/shared-types';

const LANGUAGE_CONFIG: Record<Language, {
  image: string;
  filename: string;
  compileCmd?: string[];
  runCmd: (file: string) => string[];
}> = {
  [Language.PYTHON]: {
    image: 'codearena-sandbox-python:latest',
    filename: 'solution.py',
    runCmd: (f) => ['python3', '-u', f],
  },
  [Language.JAVASCRIPT]: {
    image: 'codearena-sandbox-node:latest',
    filename: 'solution.js',
    runCmd: (f) => ['node', '--max-old-space-size=200', f],
  },
  [Language.JAVA]: {
    image: 'codearena-sandbox-java:latest',
    filename: 'Solution.java',
    compileCmd: ['javac', 'Solution.java'],
    runCmd: () => ['java', '-Xmx200m', '-cp', '.', 'Solution'],
  },
  [Language.C]: {
    image: 'codearena-sandbox-c:latest',
    filename: 'solution.c',
    compileCmd: ['gcc', '-O2', '-o', 'solution', 'solution.c'],
    runCmd: () => ['./solution'],
  },
  [Language.CPP]: {
    image: 'codearena-sandbox-cpp:latest',
    filename: 'solution.cpp',
    compileCmd: ['g++', '-O2', '-std=c++17', '-o', 'solution', 'solution.cpp'],
    runCmd: () => ['./solution'],
  },
};

export class CodeExecutor {
  private docker: Docker;

  constructor(private readonly logger: Logger) {
    this.docker = new Docker({
      socketPath: process.env.DOCKER_SOCKET || '/var/run/docker.sock',
    });
  }

  async execute(job: ExecutionJob): Promise<ExecutionResult> {
    const config = LANGUAGE_CONFIG[job.language];
    if (!config) {
      return this.errorResult(job.submissionId, 'Unsupported language', job.testCases.length);
    }

    const workDir = await this.createWorkDir();

    try {
      // Write code to temp file
      const codePath = path.join(workDir, config.filename);
      fs.writeFileSync(codePath, job.code, 'utf-8');

      // Compile if needed
      if (config.compileCmd) {
        const compileResult = await this.runInContainer(
          config.image,
          config.compileCmd,
          workDir,
          '',
          5000, // 5s compile timeout
        );

        if (compileResult.exitCode !== 0) {
          return {
            submissionId: job.submissionId,
            status: SubmissionStatus.COMPILATION_ERROR,
            runtime: null,
            memory: null,
            errorMessage: compileResult.stderr || compileResult.stdout,
            testCasesPassed: 0,
            testCasesTotal: job.testCases.length,
            testCaseResults: [],
          };
        }
      }

      // Run against each test case
      const testCaseResults: TestCaseResult[] = [];
      let totalRuntime = 0;
      let passedCount = 0;
      let overallStatus = SubmissionStatus.ACCEPTED;

      for (const tc of job.testCases) {
        const runResult = await this.runInContainer(
          config.image,
          config.runCmd(config.filename),
          workDir,
          tc.input,
          job.timeLimit,
        );

        const actualOutput = runResult.stdout.trim();
        const expectedOutput = tc.expectedOutput.trim();
        const passed = actualOutput === expectedOutput;

        totalRuntime += runResult.runtime;

        testCaseResults.push({
          testCaseId: tc.id,
          passed,
          input: tc.isHidden ? '[hidden]' : tc.input,
          expectedOutput: tc.isHidden ? '[hidden]' : expectedOutput,
          actualOutput: tc.isHidden && !passed ? '[hidden]' : actualOutput,
          runtime: runResult.runtime,
          isHidden: tc.isHidden,
        });

        if (passed) {
          passedCount++;
        } else if (overallStatus === SubmissionStatus.ACCEPTED) {
          if (runResult.timedOut) {
            overallStatus = SubmissionStatus.TIME_LIMIT_EXCEEDED;
          } else if (runResult.exitCode !== 0) {
            overallStatus = SubmissionStatus.RUNTIME_ERROR;
          } else {
            overallStatus = SubmissionStatus.WRONG_ANSWER;
          }
        }
      }

      return {
        submissionId: job.submissionId,
        status: overallStatus,
        runtime: totalRuntime / job.testCases.length,
        memory: null, // TODO: memory tracking
        errorMessage: overallStatus !== SubmissionStatus.ACCEPTED
          ? testCaseResults.find((r) => !r.passed)?.actualOutput || null
          : null,
        testCasesPassed: passedCount,
        testCasesTotal: job.testCases.length,
        testCaseResults,
      };
    } finally {
      // Cleanup temp dir
      fs.rmSync(workDir, { recursive: true, force: true });
    }
  }

  private async runInContainer(
    image: string,
    cmd: string[],
    workDir: string,
    stdin: string,
    timeoutMs: number,
  ): Promise<{ stdout: string; stderr: string; exitCode: number; runtime: number; timedOut: boolean }> {
    const start = Date.now();
    let timedOut = false;

    const container = await this.docker.createContainer({
      Image: image,
      Cmd: cmd,
      WorkingDir: '/sandbox',
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      OpenStdin: true,
      StdinOnce: true,
      HostConfig: {
        Memory: 256 * 1024 * 1024, // 256MB
        CpuPeriod: 100000,
        CpuQuota: 50000,         // 50% of one CPU
        NetworkMode: 'none',
        ReadonlyRootfs: false,   // needs false for Java compilation
        AutoRemove: false,
        Binds: [`${workDir}:/sandbox`],
        PidsLimit: 50,
        Ulimits: [
          { Name: 'nofile', Soft: 64, Hard: 64 },
          { Name: 'fsize', Soft: 10 * 1024 * 1024, Hard: 10 * 1024 * 1024 },
        ],
      },
    });

    try {
      const stream = await container.attach({
        stream: true,
        stdin: true,
        stdout: true,
        stderr: true,
      });

      await container.start();

      // Write stdin
      if (stdin) {
        stream.write(stdin);
      }
      stream.end();

      // Collect output
      let stdout = '';
      let stderr = '';

      const outputPromise = new Promise<void>((resolve) => {
        container.modem.demuxStream(
          stream,
          { write: (chunk: Buffer) => { stdout += chunk.toString(); } },
          { write: (chunk: Buffer) => { stderr += chunk.toString(); } },
        );
        stream.on('end', resolve);
      });

      // Timeout race
      const timeoutPromise = new Promise<void>((resolve) => {
        setTimeout(async () => {
          timedOut = true;
          try { await container.kill(); } catch {}
          resolve();
        }, timeoutMs);
      });

      await Promise.race([outputPromise, timeoutPromise]);

      const info = await container.wait();
      const runtime = Date.now() - start;

      return {
        stdout: stdout.slice(0, 65536), // limit output size
        stderr: stderr.slice(0, 4096),
        exitCode: timedOut ? -1 : (info.StatusCode ?? 0),
        runtime,
        timedOut,
      };
    } finally {
      try { await container.remove({ force: true }); } catch {}
    }
  }

  private async createWorkDir(): Promise<string> {
    const dir = path.join(os.tmpdir(), `codearena-${uuidv4()}`);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  private errorResult(
    submissionId: string,
    message: string,
    totalCases: number,
  ): ExecutionResult {
    return {
      submissionId,
      status: SubmissionStatus.SYSTEM_ERROR,
      runtime: null,
      memory: null,
      errorMessage: message,
      testCasesPassed: 0,
      testCasesTotal: totalCases,
      testCaseResults: [],
    };
  }
}
