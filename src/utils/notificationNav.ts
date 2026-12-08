import type { NotificationData } from '../types/index.ts';

export function resolveNotificationTarget(
  n: NotificationData,
  portal: 'customer' | 'admin' = 'customer'
): string {
  const link = (n.link || '').trim();
  const meta = n.metadata || {};

  if (portal === 'admin') {
    if (link.startsWith('/admin/')) return link;
    if (n.type === 'TOURNAMENT_APPLICATION_SUBMITTED' || meta.view === 'applications') {
      const tid = meta.tournamentId || n.entityId || '';
      return `/admin/tournaments?tab=applications${tid ? `&highlight=${tid}` : ''}`;
    }
    if (n.type === 'PAYMENT_SUBMITTED') {
      return meta.registrationId
        ? `/admin/payments?registrationId=${meta.registrationId}`
        : '/admin/payments';
    }
    if (n.type === 'TEAM_EDITED' || n.type === 'REGISTRATION_SUBMITTED') {
      return meta.registrationId
        ? `/admin/registrations?highlight=${meta.registrationId}`
        : '/admin/registrations';
    }
    if (n.entityType === 'TournamentRegistration') {
      return `/admin/registrations?highlight=${n.entityId || meta.registrationId || ''}`;
    }
    if (n.entityType === 'Tournament' && n.entityId) {
      return `/admin/tournaments`;
    }
    if (n.entityType === 'Fixture') {
      return `/admin/fixtures`;
    }
    if (link.startsWith('/')) return link;
    return '/admin/dashboard';
  }

  // Customer / Member portal
  if (
    n.type === 'TOURNAMENT_APPLICATION_REJECTED' ||
    n.type === 'TOURNAMENT_APPLICATION_UNDER_REVIEW' ||
    n.type === 'TOURNAMENT_FEE_REFUNDED'
  ) {
    const appId = meta.applicationId || meta.tournamentId || n.entityId || '';
    return `/tournaments?tab=my-applications${appId ? `&highlight=${appId}` : ''}`;
  }
  if (n.type === 'TOURNAMENT_APPLICATION_APPROVED') {
    const tid = meta.tournamentId || n.entityId || '';
    return tid ? `/tournaments/${tid}` : '/tournaments';
  }
  if (n.type === 'ACADEMY_CONNECTION_REQUEST') {
    if (link.startsWith('/')) return link;
    if (meta.direction === 'ACADEMY_TO_PLAYER') {
      return '/my-player-id?tab=academies';
    }
    return meta.academyId
      ? `/my-academy?tab=connections&academyId=${meta.academyId}`
      : '/my-academy?tab=connections';
  }
  if (
    n.type === 'ACADEMY_CONNECTION_APPROVED' ||
    n.type === 'ACADEMY_CONNECTION_REJECTED' ||
    n.type === 'ACADEMY_MEMBER_REMOVED' ||
    n.type === 'ACADEMY_MEMBER_LEFT'
  ) {
    if (link.startsWith('/')) return link;
    if (n.type === 'ACADEMY_MEMBER_LEFT') {
      return meta.academyId
        ? `/my-academy?tab=connections&academyId=${meta.academyId}`
        : '/my-academy?tab=connections';
    }
    return '/my-player-id?tab=academies';
  }
  if (link.startsWith('/')) {
    if (
      n.type === 'FIXTURE_UPDATED' &&
      !link.includes('tab=') &&
      link.startsWith('/tournaments/')
    ) {
      return `${link}?tab=bracket`;
    }
    if (
      (n.type === 'PAYMENT_APPROVED' ||
        n.type === 'PAYMENT_REJECTED' ||
        n.type === 'REGISTRATION_REVIEWED') &&
      !link.includes('tab=') &&
      link.startsWith('/tournaments/')
    ) {
      return `${link}?tab=register`;
    }
    return link;
  }

  if (meta.tournamentId) {
    if (meta.tab) return `/tournaments/${meta.tournamentId}?tab=${meta.tab}`;
    return `/tournaments/${meta.tournamentId}`;
  }

  switch (n.entityType) {
    case 'LiveStream':
    case 'Match':
      return n.entityId ? `/live/${n.entityId}` : '/';
    case 'Tournament':
      return n.entityId ? `/tournaments/${n.entityId}` : '/tournaments';
    case 'Fixture':
      return meta.tournamentId ? `/tournaments/${meta.tournamentId}?tab=bracket` : '/tournaments';
    case 'Team':
      return n.entityId ? `/teams/${n.entityId}` : '/teams';
    case 'Player':
      return n.entityId ? `/players/${n.entityId}` : '/leaderboards';
    case 'PlayerProfile':
      return n.type === 'PLAYER_PROFILE_APPROVED' ? '/my-player-id' : '/players/register';
    case 'Academy':
      return n.entityId ? `/academies/${n.entityId}` : '/academies';
    case 'AcademyEnquiryThread':
      return '/my-academy?tab=enquiries';
    case 'TournamentRegistration':
      return meta.tournamentId ? `/tournaments/${meta.tournamentId}?tab=register` : '/tournaments';
    case 'SocialPost':
      return n.entityId ? `/updates/${n.entityId}` : '/updates';
    case 'DirectConversation':
      return n.entityId ? `/messages/${n.entityId}` : '/messages';
    case 'TeamInvitation':
      return meta.inviteToken ? `/teams/invite/${meta.inviteToken}` : '/teams?tab=my-teams';
    case 'User':
      return n.entityId ? `/users/${n.entityId}` : '/updates';
    case 'ContentReport':
      return '/notifications';
    default:
      return '/tournaments';
  }
}
