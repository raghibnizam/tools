
'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import AdminHeader from './AdminHeader';
import UserHeader from './UserHeader';

export default function Header() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api
      .get('/auth/me')
      .then((res) => {
        if (active) setRole(res.data.role ?? null);
      })
      .catch(() => {
        if (active) setRole(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) return null;

  if (role === 'ADMIN') {
    return (
      <>
        <UserHeader isAdmin />
        <AdminHeader />
      </>
    );
  }

  return <UserHeader />;
}
