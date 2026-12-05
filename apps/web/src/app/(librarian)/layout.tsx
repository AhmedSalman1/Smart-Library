import type { ReactNode } from 'react';

import { RoleGate } from '@/features/auth';

export default function LibrarianLayout({ children }: { children: ReactNode }) {
  return <RoleGate allowedRoles={['LIBRARIAN']}>{children}</RoleGate>;
}
