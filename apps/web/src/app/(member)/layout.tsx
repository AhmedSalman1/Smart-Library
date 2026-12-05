import type { ReactNode } from 'react';

import { RoleGate } from '@/features/auth';

export default function MemberLayout({ children }: { children: ReactNode }) {
  return <RoleGate allowedRoles={['MEMBER']}>{children}</RoleGate>;
}
