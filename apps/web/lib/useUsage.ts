'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

export type UsageStatus = {
  isLoggedIn: boolean;
  used: number;
  remaining: number | 'unlimited';
  limit: number | 'unlimited';
  batchMax: number;
};

export function useUsage() {
  const [status, setStatus] = useState<UsageStatus | null>(null);

  const refresh = async () => {
    const res = await api.get('/usage/status');
    setStatus(res.data);
  };

  useEffect(() => {
    refresh();
  }, []);

  return { status, refresh };
}