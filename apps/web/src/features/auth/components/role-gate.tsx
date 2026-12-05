'use client';

import type { UserRole } from '@mini-library/shared/auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { Skeleton } from '@/shared/ui';

import { useAuth } from '../hooks/use-auth';
import { buildLoginRedirectUrl, getRoleHomePath } from '../utils/redirect';

export interface RoleGateProps {
  allowedRoles?: readonly UserRole[];
  redirectTo?: string;
  children: ReactNode;
}

function RoleGateSkeleton() {
  return (
    <div className="container-site py-10" aria-busy="true">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-28 rounded-[20px]" />
          <Skeleton className="h-28 rounded-[20px]" />
          <Skeleton className="h-28 rounded-[20px]" />
        </div>
        <Skeleton className="h-56 rounded-[10px]" />
      </div>
    </div>
  );
}

export function RoleGate({ allowedRoles, redirectTo, children }: RoleGateProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  const isAuthorized =
    user !== null &&
    (!allowedRoles || allowedRoles.length === 0 || allowedRoles.includes(user.role));

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!user) {
      router.replace(redirectTo ?? buildLoginRedirectUrl(pathname));
      return;
    }

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      router.replace(redirectTo ?? getRoleHomePath(user.role));
    }
  }, [allowedRoles, isLoading, pathname, redirectTo, router, user]);

  if (isLoading || !isAuthorized) {
    return <RoleGateSkeleton />;
  }

  return <>{children}</>;
}
