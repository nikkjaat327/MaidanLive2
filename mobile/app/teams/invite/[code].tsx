import { useCallback, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { teamsApi } from '../../../src/services/teamsApi';
import { extractApiError } from '../../../src/api/client';
import { COLORS } from '../../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../../src/theme/themedPalette';
import { TeamAvatar } from '../../../src/components/home/TeamAvatar';

export default function TeamInvitePreviewScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { code, qr } = useLocalSearchParams<{ code: string; qr?: string }>();
  const token = String(code || '').trim();
  const viaQr = qr === '1';
  const { user } = useAuth();

  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionResult, setActionResult] = useState<{
    status: string;
    teamId: string;
  } | null>(null);

  const previewQuery = useQuery({
    queryKey: ['team-invite', token, user?.id || 'guest'],
    queryFn: () => teamsApi.previewTeamInvite(token),
    enabled: Boolean(token),
    staleTime: 10_000,
  });

  const { refetch } = previewQuery;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setActionError(null);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const handleRespond = async (action: 'JOIN' | 'DECLINE') => {
    if (!token || !user || submitting) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await teamsApi.respondToTeamInvite(token, action, viaQr);
      setActionResult({ status: res.status, teamId: res.teamId });
      await refetch();
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to process your response.'));
    } finally {
      setSubmitting(false);
    }
  };

  const preview = previewQuery.data ?? null;
  const loadError = previewQuery.isError
    ? extractApiError(previewQuery.error, 'Unable to load this team invitation.')
    : null;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {previewQuery.isPending && !preview ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={COLORS.brand} />
          <Text style={styles.mutedText}>Loading team invitation...</Text>
        </View>
      ) : !preview ? (
        <View style={styles.center}>
          <AlertTriangle size={34} color={COLORS.amber} />
          <Text style={styles.emptyTitle}>Team Invite Unavailable</Text>
          <Text style={styles.mutedText}>
            {loadError || 'This team invite link is invalid, revoked, or has expired.'}
          </Text>
          <Pressable
            onPress={() => router.replace('/teams')}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Browse Teams</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.brand}
              colors={[COLORS.brand]}
              progressBackgroundColor={COLORS.surface}
            />
          }
        >
          {actionError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{actionError}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            {/* Header */}
            <View style={styles.headerBlock}>
              <View style={styles.teamRow}>
                <TeamAvatar
                  name={preview.team.name}
                  logoUrl={preview.team.logoUrl}
                  size={60}
                />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={styles.metaLine} numberOfLines={1}>
                    {[preview.team.sportType, preview.team.shortName, preview.team.city]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  <Text style={styles.teamName}>{preview.team.name}</Text>
                  {preview.team.tournamentName ? (
                    <Text style={styles.tourText} numberOfLines={1}>
                      {preview.team.tournamentName}
                    </Text>
                  ) : null}
                </View>
              </View>

              {preview.invitedBy ? (
                <View style={styles.invitedRow}>
                  <UserCheck size={14} color={COLORS.emerald} />
                  <Text style={styles.invitedText}>
                    Invited by{' '}
                    <Text style={{ color: COLORS.white, fontWeight: '800' }}>
                      {preview.invitedBy.name}
                    </Text>
                    {preview.invitedBy.username
                      ? ` (@${preview.invitedBy.username})`
                      : ''}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Body */}
            <View style={styles.body}>
              {preview.team.bio ? (
                <Text style={styles.bioText}>{preview.team.bio}</Text>
              ) : null}

              <View style={styles.statsRow}>
                <View style={styles.statCell}>
                  <Text style={styles.statLabel}>Members</Text>
                  <Text style={styles.statVal}>{preview.members.length}</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={styles.statLabel}>Captain</Text>
                  <Text style={styles.statTextVal} numberOfLines={1}>
                    {preview.team.captainName || preview.invitedBy?.name || 'Assigned'}
                  </Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={styles.statLabel}>Join Mode</Text>
                  <View style={styles.modeLine}>
                    <ShieldCheck size={12} color={COLORS.emerald} />
                    <Text style={styles.statTextVal} numberOfLines={1}>
                      {preview.invite.inviteType === 'DIRECT_USER' ||
                      !preview.invite.requiresCaptainApproval
                        ? 'Direct'
                        : 'Approval'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Squad Preview */}
              <View style={{ gap: 8 }}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <Users size={15} color={COLORS.brand} />
                    <Text style={styles.sectionTitle}>
                      Current Squad ({preview.members.length})
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => router.push(`/teams/${preview.team.id}`)}
                    hitSlop={8}
                  >
                    <Text style={styles.openLink}>Full Team</Text>
                  </Pressable>
                </View>

                {preview.members.length === 0 ? (
                  <View style={styles.emptySquad}>
                    <Text style={styles.mutedLeft}>No squad players added yet.</Text>
                  </View>
                ) : (
                  <View style={{ gap: 7 }}>
                    {preview.members.slice(0, 8).map((m) => (
                      <View key={m.userId} style={styles.memberRow}>
                        <TeamAvatar name={m.name} logoUrl={m.avatarUrl} size={34} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <View style={styles.memberNameLine}>
                            <Text style={styles.memberName} numberOfLines={1}>
                              {m.name}
                            </Text>
                            {m.isVerifiedPlayer ? (
                              <BadgeCheck size={14} color={COLORS.emerald} />
                            ) : null}
                          </View>
                          <Text style={styles.memberSub} numberOfLines={1}>
                            {[
                              m.roleInTeam,
                              m.username ? `@${m.username}` : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Block (never auto-joins) */}
              <View style={styles.actionBlock}>
                {actionResult ? (
                  <View style={styles.okBox}>
                    <View style={styles.inlineNotice}>
                      <CheckCircle2 size={18} color={COLORS.emerald} />
                      <Text style={styles.okTitle}>
                        {actionResult.status === 'JOINED' ||
                        actionResult.status === 'ALREADY_MEMBER'
                          ? `You are now part of ${preview.team.name}!`
                          : actionResult.status === 'REQUESTED'
                          ? `Join request sent to ${preview.team.name}'s captain.`
                          : `You declined the invitation to ${preview.team.name}.`}
                      </Text>
                    </View>
                    <View style={styles.btnRow}>
                      <Pressable
                        onPress={() => router.replace(`/teams/${preview.team.id}`)}
                        style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]}
                      >
                        <Text style={styles.primaryBtnText}>View Team</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => router.replace('/teams')}
                        style={[styles.secondaryBtn, { flex: 1 }]}
                      >
                        <Text style={styles.secondaryBtnText}>My Teams</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : preview.viewerMembership?.status === 'APPROVED' ? (
                  <View style={styles.okBox}>
                    <View style={styles.inlineNotice}>
                      <CheckCircle2 size={18} color={COLORS.emerald} />
                      <Text style={styles.okTitle}>
                        Already an approved {preview.viewerMembership.roleInTeam || 'member'} of this team.
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => router.replace(`/teams/${preview.team.id}`)}
                      style={[styles.primaryBtn, { marginTop: 0 }]}
                    >
                      <Text style={styles.primaryBtnText}>Open Team</Text>
                    </Pressable>
                  </View>
                ) : preview.viewerMembership?.status === 'PENDING_REQUEST' ? (
                  <View style={styles.amberBox}>
                    <Clock size={18} color={COLORS.amber} />
                    <Text style={styles.amberText}>
                      Your request to join {preview.team.name} is awaiting captain approval.
                    </Text>
                  </View>
                ) : !preview.isValid ? (
                  <View style={styles.errBox}>
                    <XCircle size={18} color={COLORS.live} />
                    <Text style={styles.errBoxText}>
                      {preview.invalidReason || 'This team invitation is no longer active.'}
                    </Text>
                  </View>
                ) : preview.isWrongUser ? (
                  <View style={styles.amberBox}>
                    <AlertTriangle size={18} color={COLORS.amber} />
                    <Text style={styles.amberText}>
                      This direct team invitation was sent to another player account. Sign in with the invited account to respond.
                    </Text>
                  </View>
                ) : !user ? (
                  <View style={{ gap: 10 }}>
                    <Text style={styles.mutedLeft}>
                      Sign in to accept this invitation and join {preview.team.name}.
                    </Text>
                    <Pressable
                      onPress={() => router.push('/login')}
                      style={[styles.primaryBtn, { marginTop: 0 }]}
                    >
                      <Text style={styles.primaryBtnText}>Sign In to Join Team</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.btnRow}>
                    <Pressable
                      onPress={() => void handleRespond('JOIN')}
                      disabled={submitting}
                      style={[
                        styles.primaryBtn,
                        { flex: 1, marginTop: 0 },
                        submitting && { opacity: 0.6 },
                      ]}
                    >
                      {submitting ? (
                        <ActivityIndicator size="small" color={COLORS.white} />
                      ) : (
                        <Text style={styles.primaryBtnText}>
                          {preview.invite.inviteType === 'LINK_OR_QR' &&
                          preview.invite.requiresCaptainApproval
                            ? 'Request to Join'
                            : 'Accept & Join'}
                        </Text>
                      )}
                    </Pressable>
                    <Pressable
                      onPress={() => void handleRespond('DECLINE')}
                      disabled={submitting}
                      style={[
                        styles.secondaryBtn,
                        submitting && { opacity: 0.6 },
                      ]}
                    >
                      <Text style={styles.secondaryBtnText}>Decline</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  scrollContent: { padding: 16, paddingBottom: 32, gap: 12 },
  errorBanner: {
    padding: 11,
    borderRadius: 12,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  errorBannerText: { color: '#FCA5A5', fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    overflow: 'hidden',
  },
  headerBlock: {
    backgroundColor: '#0E1526',
    padding: 16,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  teamRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metaLine: { color: COLORS.amber, fontSize: 11, fontWeight: '700' },
  teamName: { color: COLORS.white, fontSize: 20, fontWeight: '800' },
  tourText: { color: COLORS.emerald, fontSize: 12, fontWeight: '600' },
  invitedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  invitedText: { color: COLORS.textSecondary, fontSize: 12, flex: 1 },
  body: { padding: 16, gap: 16 },
  bioText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCell: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 10,
    gap: 3,
  },
  statLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '700' },
  statVal: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statTextVal: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700' },
  modeLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800' },
  openLink: { color: COLORS.brand, fontSize: 12, fontWeight: '700' },
  emptySquad: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  memberNameLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  memberName: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700', flexShrink: 1 },
  memberSub: { color: COLORS.textMuted, fontSize: 11 },
  actionBlock: {
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  okBox: {
    padding: 13,
    borderRadius: 13,
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.32)',
    gap: 10,
  },
  inlineNotice: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  okTitle: { flex: 1, color: '#6EE7B7', fontSize: 13, fontWeight: '700' },
  amberBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 13,
    borderRadius: 13,
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.32)',
  },
  amberText: { flex: 1, color: '#FDE68A', fontSize: 12, lineHeight: 18 },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 13,
    borderRadius: 13,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  errBoxText: { flex: 1, color: '#FCA5A5', fontSize: 12, lineHeight: 18 },
  btnRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  primaryBtn: {
    marginTop: 6,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  secondaryBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700' },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  mutedText: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  mutedLeft: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18 },
});
