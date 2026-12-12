import { useAuthStore } from '../store/authStore';
import type { UserRole } from '../types';

export function useAuth() {
  const { user, token, setSession, logout } = useAuthStore();

  const hasRole = (...roles: UserRole[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isAdmin: user?.role === 'ADMIN',
    isOperator: user?.role === 'OPERATOR' || user?.role === 'ADMIN',
    hasRole,
    setSession,
    logout,
  };
}
