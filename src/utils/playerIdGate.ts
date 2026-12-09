import axios from 'axios';

export type PlayerIdGateReason =
  | 'tournament-create'
  | 'tournament-join'
  | 'team-create'
  | 'team-join'
  | 'academy-join';

export interface PlayerSummaryLike {
  hasProfile?: boolean | null;
  isApproved?: boolean | null;
  approvalStatus?: string | null;
  uniquePlayerId?: string | null;
}

export function hasCompletedPlayerId(summary?: PlayerSummaryLike | null): boolean {
  return Boolean(summary?.isApproved && summary?.uniquePlayerId);
}

export function sanitizeSafeInternalPath(rawPath?: string | null): string {
  const trimmed = String(rawPath || '').trim();
  if (!trimmed) return '';
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '';
  if (/[\r\n]/.test(trimmed)) return '';
  return trimmed;
}

export function buildPlayerRegistrationRedirectPath(
  nextPath?: string | null,
  reason?: PlayerIdGateReason
): string {
  const params = new URLSearchParams();
  const safeNext = sanitizeSafeInternalPath(nextPath);
  if (safeNext) params.set('next', safeNext);
  if (reason) params.set('reason', reason);
  const qs = params.toString();
  return qs ? `/players/register?${qs}` : '/players/register';
}

export function isPlayerIdRequiredApiError(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  if (err.response?.status === 412) return true;
  return err.response?.data?.code === 'PLAYER_ID_REQUIRED';
}

export function getPlayerIdGateReasonCopy(
  reason?: string | null,
  isHi = false
): { title: string; description: string } {
  switch (reason) {
    case 'tournament-create':
      return isHi
        ? {
            title: 'टूर्नामेंट बनाने के लिए सत्यापित Player ID आवश्यक है',
            description:
              'टूर्नामेंट होस्ट या सबमिट करने से पहले अपनी Player ID पूरी करें। पंजीकरण के बाद आप स्वतः वहीं लौट आएंगे।',
          }
        : {
            title: 'Complete your Player ID to create a tournament',
            description:
              'You need an active Verified Player ID before hosting or submitting a tournament. Complete this quick step and we will bring you right back.',
          };
    case 'tournament-join':
      return isHi
        ? {
            title: 'टूर्नामेंट में शामिल होने के लिए Player ID आवश्यक है',
            description:
              'किसी भी टूर्नामेंट में टीम पंजीकृत करने से पहले अपनी सत्यापित Player ID पूरी करें।',
          }
        : {
            title: 'Complete your Player ID to join a tournament',
            description:
              'You must complete your Verified Player ID before registering or joining any tournament.',
          };
    case 'team-create':
      return isHi
        ? {
            title: 'टीम बनाने के लिए सत्यापित Player ID आवश्यक है',
            description:
              'अपनी टीम बनाने से पहले Player ID पंजीकरण पूरा करें।',
          }
        : {
            title: 'Complete your Player ID to create a team',
            description:
              'Finish your Verified Player ID setup before creating a team. You will be returned to team creation right after.',
          };
    case 'team-join':
      return isHi
        ? {
            title: 'टीम में शामिल होने के लिए Player ID आवश्यक है',
            description:
              'किसी भी टीम से जुड़ने या निमंत्रण स्वीकार करने से पहले अपनी सत्यापित Player ID पूरी करें।',
          }
        : {
            title: 'Complete your Player ID to join a team',
            description:
              'You cannot join a team or accept a team invite without a completed Verified Player ID.',
          };
    case 'academy-join':
      return isHi
        ? {
            title: 'अकादमी से जुड़ने के लिए Player ID आवश्यक है',
            description:
              'किसी भी स्पोर्ट्स अकादमी में शामिल होने या निमंत्रण स्वीकार करने से पहले अपनी सत्यापित Player ID पूरी करें।',
          }
        : {
            title: 'Complete your Player ID to join an academy',
            description:
              'You must complete your Verified Player ID before joining or connecting with an academy.',
          };
    default:
      return isHi
        ? {
            title: 'आगे बढ़ने के लिए Player ID पूरा करें',
            description:
              'इस सुविधा का उपयोग करने के लिए आपकी सत्यापित MaidanLive Player ID आवश्यक है।',
          }
        : {
            title: 'Complete your Player ID to continue',
            description:
              'A completed Verified MaidanLive Player ID is required before accessing this action.',
          };
  }
}
