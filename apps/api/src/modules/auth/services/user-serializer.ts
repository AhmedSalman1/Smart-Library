import type { User, UserRole } from '@mini-library/shared/auth';

export interface PublicUserRecord {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly createdAt: Date;
}

export function toPublicUser(record: PublicUserRecord): User {
  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    role: record.role,
    createdAt: record.createdAt.toISOString(),
  };
}
