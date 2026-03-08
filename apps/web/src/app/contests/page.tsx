'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { Trophy, Clock, Users, CalendarDays } from 'lucide-react';
import { contestsApi } from '@/lib/api';
import { ContestStatus } from '@codearena/shared-types';
import { clsx } from 'clsx';
import { format, formatDistanceToNow } from 'date-fns';

function StatusBadge({ status }: { status: ContestStatus }) {
  const config = {
    [ContestStatus.UPCOMING]: { label: 'Upcoming', class: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
    [ContestStatus.ACTIVE]: { label: 'Live', class: 'bg-green-500/20 text-green-400 border-green-500/30' },
    [ContestStatus.ENDED]: { label: 'Ended', class: 'bg-dark-600 text-dark-400 border-dark-500' },
  };
  const c = config[status];
  return (
    <span className={clsx('px-2 py-0.5 rounded text-xs font-medium border', c.class)}>
      {c.label}
    </span>
  );
}

export default function ContestsPage() {
  const [filter, setFilter] = useState<ContestStatus | ''>('');

  const { data, isLoading } = useQuery({
    queryKey: ['contests', filter],
    queryFn: () => contestsApi.list({ status: filter || undefined }),
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Contests</h1>
          <p className="text-dark-400">Compete and track your ranking</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-6">
        {[
          { value: '', label: 'All' },
          { value: ContestStatus.ACTIVE, label: 'Live' },
          { value: ContestStatus.UPCOMING, label: 'Upcoming' },
          { value: ContestStatus.ENDED, label: 'Ended' },
        ].map((opt) => (
          <button
            key={opt.value}
            onClick={() => setFilter(opt.value as any)}
            className={clsx(
              'px-3 py-1.5 rounded text-sm transition-colors border',
              filter === opt.value
                ? 'bg-brand-600 border-brand-600 text-white'
                : 'border-dark-600 text-dark-300 hover:text-white hover:border-dark-400',
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Contest cards */}
      <div className="space-y-3">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 bg-dark-800 border border-dark-600 rounded-xl animate-pulse" />
            ))
          : data?.data.map((contest: any) => (
              <Link key={contest.id} href={`/contests/${contest.id}`}>
                <div className="bg-dark-800 border border-dark-600 hover:border-dark-400 rounded-xl p-5 transition-all cursor-pointer">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Trophy className="w-4 h-4 text-yellow-400" />
                        <h3 className="text-white font-semibold">{contest.title}</h3>
                        <StatusBadge status={contest.status} />
                      </div>
                      {contest.description && (
                        <p className="text-dark-300 text-sm mb-3 line-clamp-1">{contest.description}</p>
                      )}
                      <div className="flex items-center gap-5 text-xs text-dark-400">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="w-3 h-3" />
                          {format(new Date(contest.startTime), 'MMM d, yyyy HH:mm')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {contest.status === ContestStatus.ACTIVE
                            ? `Ends ${formatDistanceToNow(new Date(contest.endTime), { addSuffix: true })}`
                            : contest.status === ContestStatus.UPCOMING
                            ? `Starts ${formatDistanceToNow(new Date(contest.startTime), { addSuffix: true })}`
                            : `Ended ${formatDistanceToNow(new Date(contest.endTime), { addSuffix: true })}`}
                        </span>
                        {contest.problems?.length > 0 && (
                          <span>{contest.problems.length} problems</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
      </div>
    </div>
  );
}
