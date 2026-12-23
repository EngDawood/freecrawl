'use client';

import { Card, CardContent } from '@freecrawl/ui/components/ui/card';
import { Label } from '@freecrawl/ui/components/ui/label';
import { GalleryVerticalEnd } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { SpinnerButton } from '@/components/spinner-button';
import { brandName } from '@/lib/brand';
import { login } from '@/query/session.client';
import { PasswordInput } from './password-input';

/** Deepcrawl's sign-in card, reduced to the one access password. */
export function LoginCard() {
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      await login(password);
      // Keep the spinner: the browser is loading the dashboard.
    } catch (error) {
      setPassword('');
      setIsSubmitting(false);
      toast.error(error instanceof Error ? error.message : 'Login failed');
    }
  };

  return (
    <div className="w-full md:w-md">
      <div className="flex flex-col items-center gap-y-2">
        <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <GalleryVerticalEnd className="size-4" />
        </div>
        <h1 className="font-bold text-2xl">Welcome back</h1>
        <p className="my-2 select-none text-pretty text-center font-medium text-muted-foreground">
          Enter your access password to open {brandName}.
        </p>
      </div>
      <Card className="w-full border-none">
        <CardContent>
          <form className="grid w-full gap-6" onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                autoComplete="current-password"
                autoFocus
                disabled={isSubmitting}
                id="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                value={password}
              />
            </div>
            <SpinnerButton
              className="w-full text-md"
              disabled={isSubmitting || !password}
              isLoading={isSubmitting}
              type="submit"
            >
              Login
            </SpinnerButton>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
