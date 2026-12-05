'use client';

import { AlertCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

import { Button, Input, Label } from '@/shared/ui';
import { resolveApiError, type ErrorTranslator } from '@/shared/utils';

import { useLogin } from '../hooks/use-login';
import { resolvePostAuthRedirect } from '../utils/redirect';
import { toTranslationValues, validateLoginInput } from '../utils/validation';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');

  const tAuth = useTranslations('auth');
  const tErrors = useTranslations('errors');
  const translateError: ErrorTranslator = (code, values) =>
    tErrors(code, toTranslationValues(values));

  const loginMutation = useLogin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function clearFieldError(field: 'email' | 'password') {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (formError) {
      setFormError(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const validation = validateLoginInput({ email, password }, translateError);
    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      return;
    }

    setFieldErrors({});

    try {
      const response = await loginMutation.mutateAsync(validation.data);
      const destination = resolvePostAuthRedirect(response.user.role, nextPath);
      router.replace(destination);
      router.refresh();
    } catch (error) {
      const resolved = resolveApiError(error, translateError);
      if (Object.keys(resolved.fieldErrors).length > 0) {
        setFieldErrors(resolved.fieldErrors);
      }
      setFormError(resolved.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-destructive-border bg-destructive-surface px-3.5 py-3 text-start text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="login-email">{tAuth('email')}</Label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={tAuth('emailPlaceholder')}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearFieldError('email');
          }}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
          disabled={loginMutation.isPending}
        />
        {fieldErrors.email ? (
          <p id="login-email-error" className="text-start text-sm text-destructive">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="login-password">{tAuth('password')}</Label>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder={tAuth('passwordPlaceholder')}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError('password');
          }}
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
          disabled={loginMutation.isPending}
        />
        {fieldErrors.password ? (
          <p id="login-password-error" className="text-start text-sm text-destructive">
            {fieldErrors.password}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="mt-1 w-full"
        disabled={loginMutation.isPending}
      >
        {loginMutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{tAuth('signingIn')}</span>
          </>
        ) : (
          tAuth('signInAction')
        )}
      </Button>

      <p className="text-center text-sm text-muted">
        {tAuth('noAccountPrompt')}{' '}
        <Link
          href="/register"
          className="font-medium text-heading underline-offset-4 transition-colors duration-150 hover:underline"
        >
          {tAuth('createAccountLink')}
        </Link>
      </p>
    </form>
  );
}
