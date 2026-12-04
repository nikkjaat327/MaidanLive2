import { useEffect, useState } from 'react';
import { publicApi } from '../services/api/httpClient.ts';
import {
  resolveEnvAssetsWithFallbacks,
  type EnvAssetOverrides,
  type ResolvedEnvAssets,
} from '../constants/branding.ts';

let cachedServerEnvAssets: EnvAssetOverrides | null = null;
let inflightEnvAssetsPromise: Promise<EnvAssetOverrides> | null = null;
const listeners = new Set<(overrides: EnvAssetOverrides) => void>();

function notifyEnvAssetListeners(overrides: EnvAssetOverrides) {
  listeners.forEach((cb) => cb(overrides));
}

async function fetchServerEnvAssetsOnce(): Promise<EnvAssetOverrides> {
  if (cachedServerEnvAssets !== null) {
    return cachedServerEnvAssets;
  }
  if (typeof window === 'undefined') {
    return {};
  }
  if (!inflightEnvAssetsPromise) {
    inflightEnvAssetsPromise = publicApi
      .get<{ brandLogoUrl?: string; envAssets?: EnvAssetOverrides }>('/health', {
        params: { lite: 1 },
      })
      .then((res) => {
        const next: EnvAssetOverrides = {
          ...(res.data?.envAssets || {}),
        };
        if (!next.brandLogo && res.data?.brandLogoUrl) {
          next.brandLogo = res.data.brandLogoUrl;
        }
        cachedServerEnvAssets = next;
        notifyEnvAssetListeners(next);
        return next;
      })
      .catch(() => {
        cachedServerEnvAssets = {};
        return {};
      })
      .finally(() => {
        inflightEnvAssetsPromise = null;
      });
  }
  return inflightEnvAssetsPromise;
}

/**
 * Resolves all app logos, icons, placeholders, empty-state illustrations, and backdrop URLs
 * from .env (VITE_* build-time env or runtime server .env via /api/health), falling back cleanly
 * to bundled assets whenever an .env variable is unset.
 */
export function useEnvAssets(): ResolvedEnvAssets {
  const [serverOverrides, setServerOverrides] = useState<EnvAssetOverrides | null>(
    () => cachedServerEnvAssets
  );

  useEffect(() => {
    if (cachedServerEnvAssets !== null) {
      setServerOverrides(cachedServerEnvAssets);
      return;
    }
    const cb = (next: EnvAssetOverrides) => setServerOverrides(next);
    listeners.add(cb);
    void fetchServerEnvAssetsOnce().then((next) => setServerOverrides(next));
    return () => {
      listeners.delete(cb);
    };
  }, []);

  return resolveEnvAssetsWithFallbacks(serverOverrides);
}
