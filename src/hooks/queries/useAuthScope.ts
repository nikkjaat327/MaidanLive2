import { getAuthScopeKey } from '../../cache/queryKeys.ts';
import { useAuth } from '../useAuth.ts';

export function useViewerScope() {
  const { customerUser, adminUser } = useAuth();
  const scope = customerUser?.id
    ? getAuthScopeKey('customer', customerUser.id)
    : adminUser?.id
      ? getAuthScopeKey('admin', adminUser.id)
      : 'pub';
  return {
    scope,
    customerScope: customerUser?.id ? getAuthScopeKey('customer', customerUser.id) : 'pub',
    adminScope: adminUser?.id ? getAuthScopeKey('admin', adminUser.id) : 'pub',
    customerId: customerUser?.id || '',
    adminId: adminUser?.id || '',
    isAuthenticated: Boolean(customerUser || adminUser),
    isCustomer: Boolean(customerUser?.id),
    isAdmin: Boolean(adminUser?.id),
  };
}
