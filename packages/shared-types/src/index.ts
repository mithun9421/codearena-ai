// ============================================================
// CodeArena AI - Shared Types
// ============================================================

// ---- Enums ----

export enum UserRole {
  STUDENT = 'student',
  INSTRUCTOR = 'instructor',
  ADMIN = 'admin',
}

export enum SubscriptionTier {
  FREE = 'free',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

export enum Difficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum Language {
  PYTHON = 'python',
  JAVA = 'java',
  C = 'c',
  CPP = 'cpp',
  JAVASCRIPT = 'javascript',
}

export enum SubmissionStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  ACCEPTED = 'accepted',
  WRONG_ANSWER = 'wrong_answer',
  TIME_LIMIT_EXCEEDED = 'time_limit_exceeded',
  MEMORY_LIMIT_EXCEEDED = 'memory_limit_exceeded',
  COMPILATION_ERROR = 'compilation_error',
  RUNTIME_ERROR = 'runtime_error',
  SYSTEM_ERROR = 'system_error',
}

export enum ContestStatus {
  UPCOMING = 'upcoming',
  ACTIVE = 'active',
  ENDED = 'ended',
}

// ---- User Types ----

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  rating: number;
  subscription: SubscriptionTier;
  createdAt: Date;
}

export interface PublicUser {
  id: string;
  name: string;
  rating: number;
}

// ---- Auth Types ----

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface SignupDto {
  email: string;
  password: string;
  name: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

// ---- Problem Types ----

export interface TestCase {
  id: string;
  problemId: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
}

export interface Problem {
  id: string;
  title: string;
  slug: string;
  description: string;
  difficulty: Difficulty;
  tags: string[];
  timeLimit: number;
  memoryLimit: number;
  createdBy: string;
  createdAt: Date;
  testCases?: TestCase[];
  submissionCount?: number;
  acceptanceRate?: number;
}

export interface ProblemListItem {
  id: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  tags: string[];
  acceptanceRate: number;
  submissionCount: number;
}

export interface PaginatedProblems {
  data: ProblemListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ---- Submission Types ----

export interface Submission {
  id: string;
  userId: string;
  problemId: string;
  language: Language;
  code: string;
  status: SubmissionStatus;
  runtime: number | null;
  memory: number | null;
  errorMessage: string | null;
  testCasesPassed: number;
  testCasesTotal: number;
  createdAt: Date;
}

export interface SubmitCodeDto {
  problemId: string;
  language: Language;
  code: string;
  contestId?: string;
}

export interface RunCodeDto {
  language: Language;
  code: string;
  input: string;
}

export interface RunCodeResult {
  output: string;
  error: string | null;
  runtime: number;
  status: 'success' | 'error' | 'timeout';
}

// ---- Execution Queue Types ----

export interface ExecutionJob {
  submissionId: string;
  userId: string;
  problemId: string;
  language: Language;
  code: string;
  testCases: Array<{
    id: string;
    input: string;
    expectedOutput: string;
    isHidden: boolean;
  }>;
  timeLimit: number;
  memoryLimit: number;
}

export interface ExecutionResult {
  submissionId: string;
  status: SubmissionStatus;
  runtime: number | null;
  memory: number | null;
  errorMessage: string | null;
  testCasesPassed: number;
  testCasesTotal: number;
  testCaseResults: TestCaseResult[];
}

export interface TestCaseResult {
  testCaseId: string;
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  runtime: number;
  isHidden: boolean;
}

// ---- Contest Types ----

export interface Contest {
  id: string;
  title: string;
  description: string;
  creatorId: string;
  startTime: Date;
  endTime: Date;
  status: ContestStatus;
  isPublic: boolean;
  maxParticipants: number | null;
  problems?: ContestProblem[];
  participantCount?: number;
}

export interface ContestProblem {
  contestId: string;
  problemId: string;
  problem?: Problem;
  points: number;
  order: number;
}

// ---- Leaderboard Types ----

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  score: number;
  solvedCount: number;
  totalTime: number;
  penalty: number;
}

export interface Leaderboard {
  contestId: string;
  entries: LeaderboardEntry[];
  updatedAt: Date;
}

// ---- AI Types ----

export interface AiHintRequest {
  problemId: string;
  code: string;
  language: Language;
}

export interface AiHintResponse {
  hint: string;
  optimizationSuggestion: string | null;
  conceptualGuidance: string;
}

export interface AiEvaluationRequest {
  problemDescription: string;
  studentApproach: string;
}

export interface AiEvaluationResponse {
  isCorrect: boolean;
  timeComplexity: string;
  spaceComplexity: string;
  feedback: string;
  betterApproach: string | null;
  optimizations: string[];
}

// ---- WebSocket Event Types ----

export enum WsEvent {
  SUBMISSION_UPDATE = 'submission:update',
  LEADERBOARD_UPDATE = 'leaderboard:update',
  CONTEST_TIMER = 'contest:timer',
  CONTEST_STARTED = 'contest:started',
  CONTEST_ENDED = 'contest:ended',
}

export interface WsSubmissionUpdate {
  submissionId: string;
  userId: string;
  status: SubmissionStatus;
  runtime: number | null;
  memory: number | null;
  testCasesPassed: number;
  testCasesTotal: number;
}

export interface WsLeaderboardUpdate {
  contestId: string;
  entries: LeaderboardEntry[];
}

export interface WsContestTimer {
  contestId: string;
  remainingSeconds: number;
}

// ---- API Response Types ----

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
  difficulty?: Difficulty;
  tags?: string[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
