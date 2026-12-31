import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const BIOMETRIC_PREF_KEY = 'maidanlive_biometric_lock_enabled';

export async function isBiometricLockEnabled(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await SecureStore.getItemAsync(BIOMETRIC_PREF_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function setBiometricLockEnabled(enabled: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.setItemAsync(BIOMETRIC_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore secure store errors
  }
}

/**
 * Dynamically loads expo-local-authentication so the app never crashes
 * if a developer hasn't rebuilt a native dev client yet.
 */
export async function checkBiometricAvailability(): Promise<{
  available: boolean;
  label: string;
}> {
  if (Platform.OS === 'web') {
    return { available: false, label: 'Biometric Lock' };
  }
  try {
    const LocalAuth = await import('expo-local-authentication');
    const hasHardware = await LocalAuth.hasHardwareAsync();
    const isEnrolled = await LocalAuth.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      return { available: false, label: 'Biometric Lock' };
    }
    const types = await LocalAuth.supportedAuthenticationTypesAsync();
    const label = types.includes(LocalAuth.AuthenticationType.FACIAL_RECOGNITION)
      ? 'Face ID'
      : 'Fingerprint / Biometric Lock';
    return { available: true, label };
  } catch {
    return { available: false, label: 'Biometric Lock' };
  }
}

export async function promptBiometricAuth(promptMessage = 'Unlock MaidanLive'): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    const LocalAuth = await import('expo-local-authentication');
    const res = await LocalAuth.authenticateAsync({
      promptMessage,
      cancelLabel: 'Cancel',
      fallbackLabel: 'Use Passcode',
      disableDeviceFallback: false,
    });
    return Boolean(res.success);
  } catch {
    return true;
  }
}
