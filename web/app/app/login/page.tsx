import type { Metadata } from 'next';
import { LoginCard } from '@/components/auth/login-card';

export const metadata: Metadata = { title: 'Login' };

export default function LoginPage() {
  return (
    <div className="container mx-auto flex min-h-svh flex-col items-center justify-center max-sm:mt-2 max-sm:overflow-y-auto max-sm:p-4">
      <LoginCard />
    </div>
  );
}
