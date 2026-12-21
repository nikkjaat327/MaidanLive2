import { getApp, getApps, initializeApp } from '@firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
} from '@firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';

export type SocialAuthProvider = 'google' | 'apple';

export interface SocialPopupResult {
  cancelled?: boolean;
  idToken?: string;
  email?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
}

function getFirebaseAuthInstance() {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return getAuth(app);
}

function mapFirebaseSocialError(err: unknown, provider: SocialAuthProvider): string {
  const label = provider === 'google' ? 'Google' : 'Apple';
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/popup-blocked') {
    return `Popups are blocked by your browser. Please allow popups to continue with ${label}.`;
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `${label} sign-in requires "${host}" to be listed under Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return `${label} sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method. Please use email/password or enable ${label}.`;
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email using a different sign-in method.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting. Please check your internet connection and try again.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return `Unable to continue with ${label}. Please try again.`;
}

export async function signInWithSocialPopup(
  provider: SocialAuthProvider
): Promise<SocialPopupResult> {
  const auth = getFirebaseAuthInstance();

  const authProvider =
    provider === 'google'
      ? (() => {
          const google = new GoogleAuthProvider();
          google.addScope('email');
          google.addScope('profile');
          google.setCustomParameters({ prompt: 'select_account' });
          return google;
        })()
      : (() => {
          const apple = new OAuthProvider('apple.com');
          apple.addScope('email');
          apple.addScope('name');
          return apple;
        })();

  try {
    const result = await signInWithPopup(auth, authProvider);
    const idToken = await result.user.getIdToken(true);
    return {
      idToken,
      email: result.user.email,
      displayName: result.user.displayName,
      photoURL: result.user.photoURL,
    };
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { cancelled: true };
    }
    throw new Error(mapFirebaseSocialError(err, provider));
  }
}
