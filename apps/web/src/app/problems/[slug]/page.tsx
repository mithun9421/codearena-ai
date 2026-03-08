'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { CheckCircle, XCircle, Clock, MemoryStick, Lightbulb, X } from 'lucide-react';
import { problemsApi, submissionsApi, aiApi } from '@/lib/api';
import { CodeEditor } from '@/components/editor/code-editor';
import { Language, SubmissionStatus } from '@codearena/shared-types';
import { clsx } from 'clsx';
import { useSocketSubmission } from '@/hooks/use-socket-submission';

function DifficultyBadge({ difficulty }: { difficulty: string }) {
  return (
    <span className={clsx('px-2 py-0.5 rounded text-xs font-medium', `badge-${difficulty}`)}>
      {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
    </span>
  );
}

function StatusIcon({ status }: { status: SubmissionStatus }) {
  if (status === SubmissionStatus.ACCEPTED) return <CheckCircle className="w-5 h-5 text-green-400" />;
  if ([SubmissionStatus.WRONG_ANSWER, SubmissionStatus.RUNTIME_ERROR, SubmissionStatus.COMPILATION_ERROR].includes(status)) {
    return <XCircle className="w-5 h-5 text-red-400" />;
  }
  if (status === SubmissionStatus.TIME_LIMIT_EXCEEDED) return <Clock className="w-5 h-5 text-orange-400" />;
  return <div className="w-5 h-5 rounded-full bg-blue-400 animate-pulse" />;
}

export default function ProblemPage() {
  const { slug } = useParams<{ slug: string }>();
  const [activeTab, setActiveTab] = useState<'description' | 'submissions'>('description');
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [hintData, setHintData] = useState<any>(null);
  const [showHint, setShowHint] = useState(false);

  const { data: problem, isLoading } = useQuery({
    queryKey: ['problem', slug],
    queryFn: () => problemsApi.get(slug),
  });

  const submitMutation = useMutation({
    mutationFn: (vars: { language: Language; code: string; contestId?: string }) =>
      submissionsApi.submit({
        problemId: problem.id,
        language: vars.language,
        code: vars.code,
        contestId: vars.contestId,
      }),
    onSuccess: (data) => setSubmissionId(data.id),
  });

  const hintMutation = useMutation({
    mutationFn: (vars: { language: Language; code: string }) =>
      aiApi.hint({ problemId: problem.id, code: vars.code, language: vars.language }),
    onSuccess: (data) => {
      setHintData(data);
      setShowHint(true);
    },
  });

  // Listen for real-time submission updates
  const submissionResult = useSocketSubmission(submissionId);
  const result = submissionResult || null;

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center">
        <div className="text-dark-400">Loading problem...</div>
      </div>
    );
  }

  if (!problem) return <div className="p-8 text-red-400">Problem not found</div>;

  return (
    <div className="flex h-[calc(100vh-64px)]">
      {/* Left panel - Problem description */}
      <div className="w-1/2 flex flex-col border-r border-dark-600 overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-dark-600 bg-dark-800">
          {(['description', 'submissions'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={clsx(
                'px-4 py-3 text-sm font-medium capitalize transition-colors border-b-2',
                activeTab === tab
                  ? 'text-white border-brand-500'
                  : 'text-dark-400 border-transparent hover:text-dark-200',
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'description' ? (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <h1 className="text-xl font-bold text-white">{problem.title}</h1>
                <DifficultyBadge difficulty={problem.difficulty} />
              </div>

              {/* Tags */}
              {problem.tags?.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-6">
                  {problem.tags.map((tag: string) => (
                    <span key={tag} className="px-2 py-0.5 bg-dark-700 text-dark-300 text-xs rounded">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Limits */}
              <div className="flex items-center gap-4 mb-6 text-xs text-dark-400">
                <span><Clock className="w-3 h-3 inline mr-1" />{problem.timeLimit}ms</span>
                <span><MemoryStick className="w-3 h-3 inline mr-1" />{problem.memoryLimit}MB</span>
              </div>

              {/* Description */}
              <div
                className="prose prose-invert max-w-none text-dark-200 text-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: problem.description }}
              />

              {/* Sample test cases */}
              {problem.testCases?.filter((tc: any) => !tc.isHidden).slice(0, 2).map((tc: any, i: number) => (
                <div key={tc.id} className="mt-6">
                  <p className="text-white text-sm font-medium mb-2">Example {i + 1}</p>
                  <div className="bg-dark-700 rounded-lg p-4 font-mono text-sm space-y-2">
                    <div>
                      <span className="text-dark-400">Input: </span>
                      <span className="text-dark-100">{tc.input}</span>
                    </div>
                    <div>
                      <span className="text-dark-400">Output: </span>
                      <span className="text-dark-100">{tc.expectedOutput}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div>
              <h2 className="text-white font-semibold mb-4">My Submissions</h2>
              {/* Submissions list would go here */}
              <p className="text-dark-400 text-sm">No submissions yet.</p>
            </div>
          )}
        </div>

        {/* Result panel */}
        {result && (
          <div className={clsx(
            'border-t border-dark-600 p-4',
            result.status === SubmissionStatus.ACCEPTED ? 'bg-green-500/5' : 'bg-red-500/5',
          )}>
            <div className="flex items-center gap-2 mb-2">
              <StatusIcon status={result.status} />
              <span className={clsx('font-semibold', `status-${result.status}`)}>
                {result.status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-dark-400">
              {result.runtime && <span>Runtime: {result.runtime.toFixed(0)}ms</span>}
              <span>Passed: {result.testCasesPassed}/{result.testCasesTotal} test cases</span>
            </div>
          </div>
        )}
      </div>

      {/* Right panel - Code editor */}
      <div className="w-1/2 flex flex-col">
        <CodeEditor
          problemId={problem.id}
          onSubmit={(language, code, contestId) =>
            submitMutation.mutate({ language, code, contestId })
          }
          onHint={(language, code) => hintMutation.mutate({ language, code })}
          isSubmitting={submitMutation.isPending}
        />
      </div>

      {/* AI Hint modal */}
      {showHint && hintData && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-dark-800 border border-dark-600 rounded-xl p-6 max-w-lg w-full">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-yellow-400" />
                <h3 className="text-white font-semibold">AI Hint</h3>
              </div>
              <button onClick={() => setShowHint(false)}>
                <X className="w-4 h-4 text-dark-400 hover:text-white" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <p className="text-dark-400 text-xs uppercase tracking-wide mb-1">Conceptual Guidance</p>
                <p className="text-dark-100">{hintData.conceptualGuidance}</p>
              </div>
              <div>
                <p className="text-dark-400 text-xs uppercase tracking-wide mb-1">Hint</p>
                <p className="text-dark-100">{hintData.hint}</p>
              </div>
              {hintData.optimizationSuggestion && (
                <div>
                  <p className="text-dark-400 text-xs uppercase tracking-wide mb-1">Optimization</p>
                  <p className="text-dark-100">{hintData.optimizationSuggestion}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
