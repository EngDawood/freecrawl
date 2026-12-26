'use client';

import { Button } from '@freecrawl/ui/components/ui/button';
import { Label } from '@freecrawl/ui/components/ui/label';
import { type FormEvent, useState } from 'react';
import { BrandMark } from '@/components/layout/brand';
import { brandName } from '@/lib/brand';
import { login } from '@/query/session.client';
import { PasswordInput } from './password-input';

export function LoginCard() {
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      await login(password);
      // Stays disabled: the browser is loading the dashboard.
    } catch (reason) {
      setIsSubmitting(false);
      setError(reason instanceof Error ? reason.message : 'Login failed');
    }
  };

  return (
    <div className="grid w-full max-w-[380px] content-start gap-5 text-sm">
      <BrandMark className="size-10" />
      <div className="grid gap-2">
        <h1 className="font-semibold text-[22px] leading-tight tracking-tight">
          {brandName}
        </h1>
        <p className="text-muted-foreground">
          Log in with the worker&apos;s MCP_OAUTH_PASSWORD secret.
        </p>
      </div>
      <form className="grid gap-3.5" onSubmit={handleSubmit}>
        <div className="grid gap-1.5">
          <Label htmlFor="password">Access password</Label>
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
        {error && (
          <p
            className="wrap-anywhere rounded-lg bg-bad-subtle px-3 py-2.5 text-bad"
            role="alert"
          >
            {error}
          </p>
        )}
        <Button
          className="h-10 w-full"
          disabled={isSubmitting || !password}
          type="submit"
        >
          Log in
        </Button>
      </form>
    </div>
  );
}
