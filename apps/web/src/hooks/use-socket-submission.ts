'use client';

import { useEffect, useState } from 'react';
import { getSocket, WsEvent } from '@/lib/socket';
import { WsSubmissionUpdate, SubmissionStatus } from '@codearena/shared-types';

export function useSocketSubmission(submissionId: string | null) {
  const [result, setResult] = useState<WsSubmissionUpdate | null>(null);

  useEffect(() => {
    if (!submissionId) return;

    const socket = getSocket();

    const handler = (data: WsSubmissionUpdate) => {
      if (data.submissionId === submissionId) {
        setResult(data);
      }
    };

    socket.on(WsEvent.SUBMISSION_UPDATE, handler);

    return () => {
      socket.off(WsEvent.SUBMISSION_UPDATE, handler);
    };
  }, [submissionId]);

  return result;
}

export function useSocketLeaderboard(contestId: string | null) {
  const [entries, setEntries] = useState<any[]>([]);

  useEffect(() => {
    if (!contestId) return;

    const socket = getSocket();
    socket.emit('join:contest', { contestId });

    const handler = (data: any) => {
      if (data.contestId === contestId) setEntries(data.entries);
    };

    socket.on(WsEvent.LEADERBOARD_UPDATE, handler);

    return () => {
      socket.off(WsEvent.LEADERBOARD_UPDATE, handler);
      socket.emit('leave:contest', { contestId });
    };
  }, [contestId]);

  return entries;
}
