import type { Metadata } from 'next';
import { LoginCard } from '@/components/auth/login-card';

export const metadata: Metadata = { title: 'Log in' };

export default function LoginPage() {
  return (
    <main className="flex min-h-svh justify-center px-4 pt-[12vh] pb-6">
      <LoginCard />
    </main>
  );
}
