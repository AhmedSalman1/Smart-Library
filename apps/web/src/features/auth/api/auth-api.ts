import type {
  LoginInput,
  RegisterMemberInput,
  User,
  UserResponse,
} from '@mini-library/shared/auth';

import { ApiError, apiFetch } from '@/shared/api';

export async function getCurrentUser(): Promise<User | null> {
  try {
    const response = await apiFetch<UserResponse>('/api/auth/me', {
      method: 'GET',
    });
    return response.user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export async function login(input: LoginInput): Promise<UserResponse> {
  return apiFetch<UserResponse>('/api/auth/login', {
    method: 'POST',
    json: input,
  });
}

export async function registerMember(input: RegisterMemberInput): Promise<UserResponse> {
  return apiFetch<UserResponse>('/api/auth/register', {
    method: 'POST',
    json: input,
  });
}

export async function logout(): Promise<void> {
  await apiFetch<void>('/api/auth/logout', {
    method: 'POST',
  });
}
