'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Root route — redirect to dashboard if the user has a token, otherwise login.
export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    router.replace(token ? '/dashboard' : '/login');
  }, [router]);

  return null;
}
