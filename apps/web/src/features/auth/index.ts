export { AppHeader } from './components/app-header';
export { LoginForm } from './components/login-form';
export { RegisterForm } from './components/register-form';
export { RoleGate, type RoleGateProps } from './components/role-gate';
export { authKeys } from './hooks/auth-keys';
export { useAuth, type UseAuthResult } from './hooks/use-auth';
export { useLogin } from './hooks/use-login';
export { useLogout } from './hooks/use-logout';
export { useRegister } from './hooks/use-register';
export {
  buildLoginRedirectUrl,
  getRoleHomePath,
  isSafeInternalPath,
  resolvePostAuthRedirect,
} from './utils/redirect';
