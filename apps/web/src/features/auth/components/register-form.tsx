'use client';

import { AlertCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

import { Button, Input, Label } from '@/shared/ui';
import { resolveApiError, type ErrorTranslator } from '@/shared/utils';

import { useRegister } from '../hooks/use-register';
import { toTranslationValues, validateRegisterInput } from '../utils/validation';

export function RegisterForm() {
  const router = useRouter();

  const tAuth = useTranslations('auth');
  const tErrors = useTranslations('errors');
  const translateError: ErrorTranslator = (code, values) =>
    tErrors(code, toTranslationValues(values));

  const registerMutation = useRegister();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function clearFieldError(field: 'fullName' | 'email' | 'password') {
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

    const validation = validateRegisterInput({ fullName, email, password }, translateError);
    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      return;
    }

    setFieldErrors({});

    try {
      await registerMutation.mutateAsync(validation.data);
      router.replace('/');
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
        <Label htmlFor="register-full-name">{tAuth('fullName')}</Label>
        <Input
          id="register-full-name"
          name="fullName"
          type="text"
          autoComplete="name"
          placeholder={tAuth('fullNamePlaceholder')}
          value={fullName}
          onChange={(event) => {
            setFullName(event.target.value);
            clearFieldError('fullName');
          }}
          aria-invalid={Boolean(fieldErrors.fullName)}
          aria-describedby={fieldErrors.fullName ? 'register-full-name-error' : undefined}
          disabled={registerMutation.isPending}
        />
        {fieldErrors.fullName ? (
          <p id="register-full-name-error" className="text-start text-sm text-destructive">
            {fieldErrors.fullName}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="register-email">{tAuth('email')}</Label>
        <Input
          id="register-email"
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
          aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
          disabled={registerMutation.isPending}
        />
        {fieldErrors.email ? (
          <p id="register-email-error" className="text-start text-sm text-destructive">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="register-password">{tAuth('password')}</Label>
        <Input
          id="register-password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder={tAuth('passwordPlaceholder')}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError('password');
          }}
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={
            fieldErrors.password ? 'register-password-error' : 'register-password-hint'
          }
          disabled={registerMutation.isPending}
        />
        {fieldErrors.password ? (
          <p id="register-password-error" className="text-start text-sm text-destructive">
            {fieldErrors.password}
          </p>
        ) : (
          <p id="register-password-hint" className="text-start text-xs text-muted">
            {tAuth('passwordHint')}
          </p>
        )}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="mt-1 w-full"
        disabled={registerMutation.isPending}
      >
        {registerMutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{tAuth('creatingAccount')}</span>
          </>
        ) : (
          tAuth('registerAction')
        )}
      </Button>

      <p className="text-center text-sm text-muted">
        {tAuth('hasAccountPrompt')}{' '}
        <Link
          href="/login"
          className="font-medium text-heading underline-offset-4 transition-colors duration-150 hover:underline"
        >
          {tAuth('signInLink')}
        </Link>
      </p>
    </form>
  );
}
