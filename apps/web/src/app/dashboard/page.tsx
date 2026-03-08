'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { submissionsApi } from '@/lib/api';
import { SubmissionStatus } from '@codearena/shared-types';
import { CheckCircle, XCircle, Clock, TrendingUp, Code2, Trophy } from 'lucide-react';
import { clsx } from 'clsx';
import { formatDistanceToNow } from 'date-fns';

function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  const config: Record<string, { label: string; icon: any; className: string }> = {
    [SubmissionStatus.ACCEPTED]: { label: 'Accepted', icon: CheckCircle, className: 'text-green-400' },
    [SubmissionStatus.WRONG_ANSWER]: { label: 'Wrong Answer', icon: XCircle, className: 'text-red-400' },
    [SubmissionStatus.TIME_LIMIT_EXCEEDED]: { label: 'TLE', icon: Clock, className: 'text-orange-400' },
    [SubmissionStatus.COMPILATION_ERROR]: { label: 'Compile Error', icon: XCircle, className: 'text-yellow-400' },
    [SubmissionStatus.RUNTIME_ERROR]: { label: 'Runtime Error', icon: XCircle, className: 'text-red-400' },
  };
  const c = config[status] || { label: status, icon: Clock, className: 'text-dark-400' };
  const Icon = c.icon;
  return (
    <span className={clsx('flex items-center gap-1 text-xs font-medium', c.className)}>
      <Icon className="w-3 h-3" />
      {c.label}
    </span>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: submissions } = useQuery({
    queryKey: ['my-submissions'],
    queryFn: () => submissionsApi.mySubmissions({ limit: 10 }),
    enabled: !!user,
  });

  const accepted = submissions?.data.filter((s: any) => s.status === SubmissionStatus.ACCEPTED).length || 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Profile header */}
      <div className="bg-dark-800 border border-dark-600 rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{user?.name || 'Guest'}</h1>
            <p className="text-dark-400">{user?.email}</p>
          </div>
          <div className="flex items-center gap-2 text-2xl font-bold font-mono">
            <TrendingUp className="w-5 h-5 text-brand-400" />
            <span className="text-brand-400">{user?.rating || 1500}</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { icon: Code2, label: 'Submissions', value: submissions?.total || 0, color: 'text-blue-400' },
          { icon: CheckCircle, label: 'Solved', value: accepted, color: 'text-green-400' },
          { icon: Trophy, label: 'Rating', value: user?.rating || 1500, color: 'text-yellow-400' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-dark-800 border border-dark-600 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <Icon className={clsx('w-4 h-4', color)} />
              <span className="text-dark-400 text-sm">{label}</span>
            </div>
            <p className="text-2xl font-bold text-white font-mono">{value}</p>
          </div>
        ))}
      </div>

      {/* Recent submissions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-semibold">Recent Submissions</h2>
          <Link href="/problems" className="text-brand-400 text-sm hover:text-brand-300">
            Practice more →
          </Link>
        </div>

        <div className="bg-dark-800 border border-dark-600 rounded-xl overflow-hidden">
          {!submissions?.data.length ? (
            <div className="p-8 text-center">
              <Code2 className="w-8 h-8 text-dark-500 mx-auto mb-3" />
              <p className="text-dark-400 mb-4">No submissions yet</p>
              <Link href="/problems" className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700">
                Start Solving
              </Link>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-600">
                  <th className="px-4 py-3 text-left text-xs text-dark-400 uppercase">Problem</th>
                  <th className="px-4 py-3 text-left text-xs text-dark-400 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs text-dark-400 uppercase">Language</th>
                  <th className="px-4 py-3 text-left text-xs text-dark-400 uppercase">Runtime</th>
                  <th className="px-4 py-3 text-left text-xs text-dark-400 uppercase">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700">
                {submissions?.data.map((s: any) => (
                  <tr key={s.id} className="hover:bg-dark-700/50">
                    <td className="px-4 py-3">
                      <Link href={`/problems/${s.problem?.slug}`} className="text-white hover:text-brand-400">
                        {s.problem?.title || s.problemId.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <SubmissionStatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3 text-dark-300 font-mono uppercase text-xs">{s.language}</td>
                    <td className="px-4 py-3 text-dark-300 font-mono">
                      {s.runtime ? `${s.runtime.toFixed(0)}ms` : '—'}
                    </td>
                    <td className="px-4 py-3 text-dark-400 text-xs">
                      {formatDistanceToNow(new Date(s.createdAt), { addSuffix: true })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
