import { describe, expect, it } from 'vitest';
import { parseEnv } from './env.schema.js';

const VALID_BASE_ENV = {
  DATABASE_URL: 'postgresql://mini_library:mini_library_dev@localhost:5432/mini_library',
  JWT_SECRET: 'super-secret-jwt-key-for-testing-1234',
};

describe('parseEnv', () => {
  it('parses valid environment variables with development defaults', () => {
    const config = parseEnv(VALID_BASE_ENV);

    expect(config).toEqual({
      nodeEnv: 'development',
      port: 3001,
      databaseUrl: VALID_BASE_ENV.DATABASE_URL,
      jwtSecret: VALID_BASE_ENV.JWT_SECRET,
      cookieSecure: false,
      corsOrigin: 'http://localhost:3000',
    });
  });

  it('defaults cookieSecure to true in production when omitted', () => {
    const config = parseEnv({
      ...VALID_BASE_ENV,
      NODE_ENV: 'production',
    });

    expect(config.nodeEnv).toBe('production');
    expect(config.cookieSecure).toBe(true);
  });

  it('respects explicit COOKIE_SECURE string booleans', () => {
    const prodInsecure = parseEnv({
      ...VALID_BASE_ENV,
      NODE_ENV: 'production',
      COOKIE_SECURE: 'false',
    });
    expect(prodInsecure.cookieSecure).toBe(false);

    const devSecure = parseEnv({
      ...VALID_BASE_ENV,
      NODE_ENV: 'development',
      COOKIE_SECURE: 'true',
    });
    expect(devSecure.cookieSecure).toBe(true);
  });

  it('fails fast when required variables are missing or invalid', () => {
    expect(() => parseEnv({})).toThrow(/Invalid environment configuration/);
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        DATABASE_URL: 'mysql://localhost:3306/db',
      }),
    ).toThrow(/DATABASE_URL/);
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/JWT_SECRET/);
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        PORT: '99999',
      }),
    ).toThrow(/PORT/);
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        COOKIE_SECURE: 'not-a-boolean',
      }),
    ).toThrow(/COOKIE_SECURE/);
  });
});
