'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Search, Filter } from 'lucide-react';
import { problemsApi } from '@/lib/api';
import { Difficulty } from '@codearena/shared-types';
import { clsx } from 'clsx';

const DIFFICULTY_OPTIONS = [
  { value: '', label: 'All' },
  { value: Difficulty.EASY, label: 'Easy' },
  { value: Difficulty.MEDIUM, label: 'Medium' },
  { value: Difficulty.HARD, label: 'Hard' },
];

export default function ProblemsPage() {
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['problems', { search, difficulty, page }],
    queryFn: () => problemsApi.list({ search: search || undefined, difficulty: difficulty || undefined, page }),
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1">Problems</h1>
        <p className="text-dark-400">{data?.total || 0} problems available</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
          <input
            type="text"
            placeholder="Search problems..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-dark-800 border border-dark-600 text-dark-100 pl-10 pr-4 py-2 rounded-lg text-sm focus:outline-none focus:border-brand-500"
          />
        </div>
        <div className="flex items-center gap-1 bg-dark-800 border border-dark-600 rounded-lg p-1">
          {DIFFICULTY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { setDifficulty(opt.value); setPage(1); }}
              className={clsx(
                'px-3 py-1 rounded text-sm transition-colors',
                difficulty === opt.value
                  ? 'bg-brand-600 text-white'
                  : 'text-dark-300 hover:text-white',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Problems table */}
      <div className="bg-dark-800 border border-dark-600 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-dark-600">
              <th className="text-left px-6 py-3 text-xs font-medium text-dark-400 uppercase tracking-wider w-12">#</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-dark-400 uppercase tracking-wider">Title</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-dark-400 uppercase tracking-wider">Difficulty</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-dark-400 uppercase tracking-wider">Acceptance</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-dark-400 uppercase tracking-wider">Tags</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-700">
            {isLoading
              ? Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-6 py-4">
                      <div className="h-4 bg-dark-700 rounded animate-pulse w-3/4" />
                    </td>
                  </tr>
                ))
              : data?.data.map((problem: any, idx: number) => (
                  <tr key={problem.id} className="hover:bg-dark-700/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-dark-400">
                      {(page - 1) * 20 + idx + 1}
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/problems/${problem.slug}`}
                        className="text-white hover:text-brand-400 font-medium transition-colors"
                      >
                        {problem.title}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <span className={clsx('px-2 py-0.5 rounded text-xs font-medium', `badge-${problem.difficulty}`)}>
                        {problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-dark-300 font-mono">
                      {problem.acceptanceRate?.toFixed(1) ?? 0}%
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-1 flex-wrap">
                        {problem.tags?.slice(0, 3).map((tag: string) => (
                          <span key={tag} className="px-2 py-0.5 bg-dark-700 text-dark-300 text-xs rounded">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 text-sm bg-dark-800 border border-dark-600 text-dark-200 rounded disabled:opacity-50 hover:border-brand-500"
          >
            Previous
          </button>
          <span className="text-sm text-dark-400">
            Page {page} of {data.totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            disabled={page === data.totalPages}
            className="px-3 py-1.5 text-sm bg-dark-800 border border-dark-600 text-dark-200 rounded disabled:opacity-50 hover:border-brand-500"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
