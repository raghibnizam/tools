'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

export type PageEntry = {
  path: string;
  label: string;
  enabled: boolean;
  tabs?: { key: string; label: string; enabled: boolean }[];
};

export type PublicSettings = {
  loginEnabled: boolean;
  premiumEnabled: boolean;
  adsEnabled: boolean;
  guestDailyLimit: number;
  guestBatchMax: number;
  loggedInDailyLimit: number;
  loggedInBatchMax: number;
  loginOffBatchMax: number;
  pages: PageEntry[];
};

export function useSettings() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);

  useEffect(() => {
    api.get('/settings/public').then((res) => setSettings(res.data));
  }, []);

  return settings;
}