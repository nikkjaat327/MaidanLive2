import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LogIn,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { extractApiError } from '../../../src/api/client';
import {
  communityApi,
  type GroupInviteLinkPreview,
} from '../../../src/services/communityApi';
import { TeamAvatar } from '../../../src/components/home/TeamAvatar';
import { COLORS } from '../../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../../src/theme/themedPalette';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '')
  .trim()
  .replace(/\/+$/, '');

export default function GroupInvitePreviewScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const token = typeof code === 'string' ? code.trim() : '';
  const { user, loading: authLoading } = useAuth();

  const [preview, setPreview] = useState<GroupInviteLinkPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);

  const loadPreview = useCallback(async () => {
    if (!token) {
      setError('Invalid group invite link.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const group = await communityApi.previewGroupInviteLink(token);
      setPreview(group);
      setPendingApproval(Boolean(group.isPendingApproval));
    } catch (err) {
      setError(
        extractApiError(err, 'This group invite link is invalid or has expired.')
      );
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (authLoading) return;
    void loadPreview();
  }, [authLoading, user?.id, loadPreview]);

  const handleJoin = async () => {
    if (!token || joining) return;
    setJoining(true);
    setError(null);
    try {
      const res = await communityApi.joinGroupViaLink(token);
      if (res.status === 'JOINED' && res.conversation?.id) {
        router.replace(
          `/messages?conversationId=${encodeURIComponent(res.conversation.id)}` as never
        );
        return;
      }
      if (res.status === 'PENDING_APPROVAL') {
        setPendingApproval(true);
      }
    } catch (err) {
      setError(extractApiError(err, 'Could not join this group.'));
    } finally {
      setJoining(false);
    }
  };

  const handleShareLink = async () => {
    const shareUrl = ORIGIN_BASE
      ? `${ORIGIN_BASE}/messages/group-invite/${encodeURIComponent(token)}`
      : token;
    try {
      await Share.share({
        title: preview?.name || 'Group Invite',
        message: preview
          ? `Join "${preview.name}" on MaidanLive: ${shareUrl}`
          : `Join this MaidanLive group: ${shareUrl}`,
      });
    } catch {
      // Dismissed
    }
  };

  if (loading || authLoading) {
    return (
      <SafeAreaView style={styles.center} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Group Invitation' }} />
        <ActivityIndicator size="small" color={COLORS.brand} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Group Invitation' }} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {!preview ? (
          <View style={styles.card}>
            <View style={styles.iconCircleErr}>
              <Users size={28} color={COLORS.live} />
            </View>
            <Text style={styles.title}>Group Invite Unavailable</Text>
            <Text style={styles.desc}>
              {error || 'This invite link may have been reset by a group admin.'}
            </Text>
            <Pressable
              onPress={() => router.replace('/messages' as never)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Go to Inbox</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <TeamAvatar
              name={preview.name}
              logoUrl={preview.avatarUrl}
              size={76}
            />

            <View style={styles.eyebrowPill}>
              <Text style={styles.eyebrowText}>GROUP INVITE</Text>
            </View>

            <Text style={styles.title}>{preview.name}</Text>

            {preview.description ? (
              <Text style={styles.desc}>{preview.description}</Text>
            ) : null}

            <View style={styles.metaRow}>
              <View style={styles.metaChip}>
                <Users size={13} color={COLORS.brand} />
                <Text style={styles.metaChipText}>
                  {preview.memberCount}{' '}
                  {preview.memberCount === 1 ? 'member' : 'members'}
                </Text>
              </View>
              {preview.requireAdminApproval ? (
                <View style={styles.approvalChip}>
                  <ShieldCheck size={13} color={COLORS.amber} />
                  <Text style={styles.approvalChipText}>
                    Admin Approval Required
                  </Text>
                </View>
              ) : null}
            </View>

            {preview.membersPreview.length > 0 ? (
              <View style={styles.previewBox}>
                <View style={styles.avatarRow}>
                  {preview.membersPreview.slice(0, 6).map((m, idx) => (
                    <View
                      key={m.id}
                      style={[
                        styles.avatarOverlap,
                        idx > 0 && { marginLeft: -10 },
                      ]}
                    >
                      <TeamAvatar
                        name={m.name}
                        logoUrl={m.avatarUrl}
                        size={32}
                      />
                    </View>
                  ))}
                </View>
                <Text style={styles.membersSummary} numberOfLines={2}>
                  {preview.membersPreview
                    .map((m) => m.name.split(' ')[0])
                    .join(', ')}
                  {preview.memberCount > preview.membersPreview.length
                    ? ` +${preview.memberCount - preview.membersPreview.length} more`
                    : ''}
                </Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errBox}>
                <AlertTriangle size={14} color={COLORS.live} />
                <Text style={styles.errText}>{error}</Text>
              </View>
            ) : null}

            {!user ? (
              <Pressable
                onPress={() => router.push('/login')}
                style={styles.primaryBtn}
              >
                <LogIn size={16} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>Sign In to Join Group</Text>
              </Pressable>
            ) : preview.isMember ? (
              <Pressable
                disabled={joining}
                onPress={() => void handleJoin()}
                style={[styles.emeraldBtn, joining && { opacity: 0.6 }]}
              >
                {joining ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <CheckCircle2 size={16} color={COLORS.white} />
                )}
                <Text style={styles.primaryBtnText}>Open Group Chat</Text>
              </Pressable>
            ) : pendingApproval ? (
              <View style={styles.pendingCard}>
                <View style={styles.pendingTitleRow}>
                  <Clock size={15} color={COLORS.amber} />
                  <Text style={styles.pendingTitle}>Join Request Sent</Text>
                </View>
                <Text style={styles.pendingDesc}>
                  Waiting for a group admin to approve your request. You will be
                  notified once added.
                </Text>
              </View>
            ) : (
              <Pressable
                disabled={joining}
                onPress={() => void handleJoin()}
                style={[styles.primaryBtn, joining && { opacity: 0.6 }]}
              >
                {joining ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : null}
                <Text style={styles.primaryBtnText}>
                  {preview.requireAdminApproval && !preview.isInvited
                    ? 'Request to Join Group'
                    : 'Accept & Join Group'}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => void handleShareLink()}
              style={styles.secondaryBtn}
            >
              <Share2 size={15} color={COLORS.textPrimary} />
              <Text style={styles.secondaryBtnText}>Share Invite Link</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    padding: 18,
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  iconCircleErr: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.liveSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrowPill: {
    backgroundColor: COLORS.brandSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  eyebrowText: {
    color: COLORS.brand,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  desc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  metaChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  approvalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245,158,11,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  approvalChipText: {
    color: COLORS.amber,
    fontSize: 12,
    fontWeight: '700',
  },
  previewBox: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarOverlap: {
    borderWidth: 2,
    borderColor: COLORS.surface,
    borderRadius: 18,
  },
  membersSummary: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  errBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 11,
    padding: 11,
  },
  errText: {
    color: COLORS.live,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  pendingCard: {
    width: '100%',
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 5,
  },
  pendingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pendingTitle: {
    color: COLORS.amber,
    fontSize: 13.5,
    fontWeight: '800',
  },
  pendingDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  emeraldBtn: {
    width: '100%',
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
});
