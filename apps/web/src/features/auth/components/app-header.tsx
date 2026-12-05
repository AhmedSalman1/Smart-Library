'use client';

import { BookOpen, LogOut, Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  Badge,
  Button,
  LanguageToggle,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Skeleton,
  ThemeToggle,
} from '@/shared/ui';
import { cn } from '@/shared/utils';

import { useAuth } from '../hooks/use-auth';
import { useLogout } from '../hooks/use-logout';

interface NavLinkItem {
  href: string;
  label: string;
}

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const tCommon = useTranslations('common');
  const tNav = useTranslations('nav');
  const tAuth = useTranslations('auth');

  const { user, isLoading, isMember, isLibrarian } = useAuth();
  const logoutMutation = useLogout();

  const navLinks: NavLinkItem[] = [{ href: '/', label: tNav('catalog') }];

  if (isMember) {
    navLinks.push(
      { href: '/my-loans', label: tNav('myLoans') },
      { href: '/my-fines', label: tNav('myFines') },
    );
  } else if (isLibrarian) {
    navLinks.push(
      { href: '/librarian/loans', label: tNav('librarianLoans') },
      { href: '/librarian/fines', label: tNav('librarianFines') },
    );
  }

  const roleLabel = isLibrarian ? tAuth('roleLibrarian') : tAuth('roleMember');

  function isActivePath(href: string): boolean {
    if (href === '/') {
      return pathname === '/';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleSignOut() {
    try {
      await logoutMutation.mutateAsync();
      setMobileMenuOpen(false);
      router.push('/');
      router.refresh();
    } catch {
      // Logout failure leaves current state intact for retry
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border-card bg-surface">
      <div className="container-site flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-[50px] py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
          >
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-gradient-signature text-canvas"
              aria-hidden="true"
            >
              <BookOpen className="h-4 w-4" />
            </span>
            <span className="font-heading text-base font-semibold tracking-tight text-heading">
              <span className="text-gradient-signature">{tCommon('appName')}</span>
            </span>
          </Link>

          <nav aria-label={tNav('primaryNavigation')} className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => {
              const active = isActivePath(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-9 items-center rounded-[50px] px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25',
                    active
                      ? 'bg-surface-hover text-heading'
                      : 'text-body hover:bg-surface-hover hover:text-heading',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            {isLoading ? (
              <div className="flex items-center gap-2" aria-hidden="true">
                <Skeleton className="h-9 w-24 rounded-[50px]" />
                <Skeleton className="h-9 w-24 rounded-[50px]" />
              </div>
            ) : user ? (
              <>
                <div className="flex items-center gap-2 rounded-[50px] border border-border-card bg-canvas px-3 py-1">
                  <span className="max-w-[140px] truncate text-sm font-medium text-heading">
                    {user.fullName}
                  </span>
                  <Badge variant="neutral">{roleLabel}</Badge>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleSignOut}
                  disabled={logoutMutation.isPending}
                >
                  <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  <span>{tNav('signOut')}</span>
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/login">{tNav('signIn')}</Link>
                </Button>
                <Button asChild variant="primary" size="sm">
                  <Link href="/register">{tNav('register')}</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 border-s border-border-card ps-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>

          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className="md:hidden"
                aria-label={tNav('openMenu')}
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[10px] bg-gradient-signature text-canvas"
                    aria-hidden="true"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-gradient-signature">{tCommon('appName')}</span>
                </SheetTitle>
                <SheetDescription>{tCommon('appTagline')}</SheetDescription>
              </SheetHeader>

              {user ? (
                <div className="mt-5 flex items-center justify-between gap-2 rounded-[10px] border border-border-card bg-canvas px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-heading">{user.fullName}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <Badge variant="neutral">{roleLabel}</Badge>
                </div>
              ) : null}

              <nav aria-label={tNav('mobileNavigation')} className="mt-6 flex flex-col gap-1.5">
                {navLinks.map((item) => {
                  const active = isActivePath(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center rounded-[10px] px-3.5 py-2.5 text-start text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25',
                        active
                          ? 'bg-surface-hover text-heading'
                          : 'text-body hover:bg-surface-hover hover:text-heading',
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <SheetFooter>
                {isLoading ? (
                  <Skeleton className="h-10 w-full rounded-[50px]" />
                ) : user ? (
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full"
                    onClick={handleSignOut}
                    disabled={logoutMutation.isPending}
                  >
                    <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    <span>{tNav('signOut')}</span>
                  </Button>
                ) : (
                  <>
                    <Button
                      asChild
                      variant="secondary"
                      size="md"
                      className="w-full"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Link href="/login">{tNav('signIn')}</Link>
                    </Button>
                    <Button
                      asChild
                      variant="primary"
                      size="md"
                      className="w-full"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Link href="/register">{tNav('register')}</Link>
                    </Button>
                  </>
                )}
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
