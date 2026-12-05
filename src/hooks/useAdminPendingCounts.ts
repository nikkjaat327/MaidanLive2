import { useEffect, useState } from 'react';
import {
  platformOpsService,
  type AdminPendingCounts,
} from '../services/platformOps/platformOpsService.ts';
import { ADMIN_PENDING_CHANGED_EVENT } from '../utils/adminPendingEvents.ts';

export function useAdminPendingCounts(): AdminPendingCounts | null {
  const [counts, setCounts] = useState<AdminPendingCounts | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      platformOpsService
        .getAdminPendingCounts()
        .then((res) => {
          if (active) setCounts(res);
        })
        .catch(() => {});
    };
    load();
    window.addEventListener(ADMIN_PENDING_CHANGED_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(ADMIN_PENDING_CHANGED_EVENT, load);
    };
  }, []);

  return counts;
}
