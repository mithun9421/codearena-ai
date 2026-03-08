'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Trophy, Clock, Users, Play } from 'lucide-react';
import { contestsApi } from '@/lib/api';
import { ContestStatus } from '@codearena/shared-types';
import { useSocketLeaderboard } from '@/hooks/use-socket-submission';
import { format, formatDistanceToNow } from 'date-fns';
import { clsx } from 'clsx';

export default function ContestPage() {
  const { id } = useParams<{ id: string }>();

  const { data: contest, isLoading, refetch } = useQuery({
    queryKey: ['contest', id],
    queryFn: () => contestsApi.get(id),
  });

  const { data: leaderboardData } = useQuery({
    queryKey: ['leaderboard', id],
    queryFn: () => contestsApi.leaderboard(id),
    refetchInterval: 30000,
  });

  const joinMutation = useMutation({
    mutationFn: () => contestsApi.join(id),
    onSuccess: () => refetch(),
  });

  // Real-time leaderboard updates
  const realtimeEntries = useSocketLeaderboard(id);
  const leaderboard = realtimeEntries.length > 0 ? realtimeEntries : (leaderboardData || []);

  if (isLoading) {
    return <div className="flex justify-center py-20 text-dark-400">Loading contest...</div>;
  }

  if (!contest) return <div className="p-8 text-red-400">Contest not found</div>;

  const isActive = contest.status === ContestStatus.ACTIVE;
  const isUpcoming = contest.status === ContestStatus.UPCOMING;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="bg-dark-800 border border-dark-600 rounded-xl p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <h1 className="text-2xl font-bold text-white">{contest.title}</h1>
              <span className={clsx(
                'px-2 py-0.5 rounded text-xs font-medium border',
                isActive ? 'bg-green-500/20 text-green-400 border-green-500/30 animate-pulse' :
                isUpcoming ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                'bg-dark-600 text-dark-400 border-dark-500',
              )}>
                {isActive ? 'LIVE' : isUpcoming ? 'Upcoming' : 'Ended'}
              </span>
            </div>
            {contest.description && (
              <p className="text-dark-300 mb-4">{contest.description}</p>
            )}
            <div className="flex items-center gap-6 text-sm text-dark-400">
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {format(new Date(contest.startTime), 'MMM d, yyyy HH:mm')} –{' '}
                {format(new Date(contest.endTime), 'HH:mm')}
              </span>
              {isActive && (
                <span className="text-orange-400">
                  Ends {formatDistanceToNow(new Date(contest.endTime), { addSuffix: true })}
                </span>
              )}
            </div>
          </div>

          {(isActive || isUpcoming) && (
            <button
              onClick={() => joinMutation.mutate()}
              disabled={joinMutation.isPending}
              className="px-5 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-colors"
            >
              {joinMutation.isPending ? 'Joining...' : 'Join Contest'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Problems */}
        <div>
          <h2 className="text-white font-semibold mb-3">Problems</h2>
          <div className="space-y-2">
            {contest.problems?.sort((a: any, b: any) => a.order - b.order).map((cp: any, idx: number) => (
              <Link
                key={cp.problemId}
                href={isActive ? `/problems/${cp.problem?.slug}` : '#'}
                className={clsx(
                  'flex items-center justify-between bg-dark-800 border border-dark-600 rounded-lg p-4 transition-all',
                  isActive ? 'hover:border-dark-400 cursor-pointer' : 'opacity-60 cursor-not-allowed',
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded bg-dark-700 flex items-center justify-center text-xs text-dark-300 font-mono">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <div>
                    <p className="text-white text-sm font-medium">{cp.problem?.title}</p>
                    <span className={clsx('text-xs', `badge-${cp.problem?.difficulty}`)}>
                      {cp.problem?.difficulty}
                    </span>
                  </div>
                </div>
                <span className="text-dark-400 text-sm font-mono">{cp.points} pts</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Leaderboard */}
        <div>
          <h2 className="text-white font-semibold mb-3">Leaderboard</h2>
          <div className="bg-dark-800 border border-dark-600 rounded-xl overflow-hidden">
            {leaderboard.length === 0 ? (
              <div className="p-6 text-center text-dark-400 text-sm">No participants yet</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-dark-600">
                    <th className="px-4 py-3 text-left text-xs text-dark-400 uppercase">Rank</th>
                    <th className="px-4 py-3 text-left text-xs text-dark-400 uppercase">Name</th>
                    <th className="px-4 py-3 text-right text-xs text-dark-400 uppercase">Score</th>
                    <th className="px-4 py-3 text-right text-xs text-dark-400 uppercase">Solved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-700">
                  {leaderboard.slice(0, 20).map((entry: any) => (
                    <tr key={entry.userId} className="hover:bg-dark-700/50">
                      <td className="px-4 py-3">
                        <span className={clsx(
                          'font-bold',
                          entry.rank === 1 ? 'text-yellow-400' :
                          entry.rank === 2 ? 'text-gray-300' :
                          entry.rank === 3 ? 'text-amber-600' : 'text-dark-400',
                        )}>
                          #{entry.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-white">{entry.userName}</td>
                      <td className="px-4 py-3 text-right font-mono text-dark-100">{entry.score}</td>
                      <td className="px-4 py-3 text-right text-dark-300">{entry.solvedCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
