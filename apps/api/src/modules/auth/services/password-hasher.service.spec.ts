import { describe, expect, it } from 'vitest';
import { PasswordHasher } from './password-hasher.service.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('hashes passwords with argon2id and verifies matching passwords', async () => {
    const hash = await hasher.hash('StrongPass123!');

    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(hasher.verify(hash, 'StrongPass123!')).resolves.toBe(true);
    await expect(hasher.verify(hash, 'WrongPass123!')).resolves.toBe(false);
  });

  it('returns false instead of throwing for malformed hashes', async () => {
    await expect(hasher.verify('not-a-valid-argon2-hash', 'StrongPass123!')).resolves.toBe(false);
  });
});
