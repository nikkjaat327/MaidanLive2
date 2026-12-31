import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  Ban,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  IdCard,
  Layers,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Share2,
  Shield,
  ShieldCheck,
  Timer,
  Trash2,
  Trophy,
  User,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { ImageCropUploadButtons } from '../src/components/common/ImageCropUploadButton';
import { PlayerQrCardModal } from '../src/components/common/PlayerQrCardModal';
import { ShareableCardModal } from '../src/components/common/ShareableCardModal';
import {
  MyPlayerProfileData,
  playersApi,
} from '../src/services/playersApi';
import {
  AcademyMembershipItem,
  academiesApi,
} from '../src/services/academiesApi';
import { communityApi } from '../src/services/communityApi';
import { extractApiError } from '../src/api/client';
import { openLocationInMaps } from '../src/utils/mapLink';
import { COLORS } from '../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../src/theme/themedPalette';
import { TeamAvatar } from '../src/components/home/TeamAvatar';

const SHARE_ORIGIN = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');

type AvailabilityStatus = 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS';

export default function MyPlayerIdScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);

  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>('NONE');
  const [availabilityNote, setAvailabilityNote] = useState('');
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [requestingDeletion, setRequestingDeletion] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingProfile, setDeletingProfile] = useState(false);
  const [connBusy, setConnBusy] = useState(false);
  const [leaveTarget, setLeaveTarget] = useState<AcademyMembershipItem | null>(null);
  const [leaveReason, setLeaveReason] = useState('');

  const profileQuery = useQuery({
    queryKey: ['players', 'my-profile', user?.id || 'guest'],
    queryFn: () => playersApi.getMyProfile(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const connectionsQuery = useQuery({
    queryKey: ['academies', 'my-connections', user?.id || 'guest'],
    queryFn: () => academiesApi.getMyConnections(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const socialProfileQuery = useQuery({
    queryKey: ['community', 'my-social-profile', user?.username || user?.id || 'guest'],
    queryFn: () => communityApi.getPublicProfile(user!.username || user!.id),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const followersCount = Number(socialProfileQuery.data?.followersCount || 0);
  const profile = profileQuery.data?.profile ?? null;
  const sports = profileQuery.data?.sports ?? [];
  const achievements = profileQuery.data?.achievements ?? [];
  const linkedAcademies = profileQuery.data?.linkedAcademies ?? [];
  const connState = connectionsQuery.data ?? null;

  useEffect(() => {
    if (profile) {
      setAvailabilityStatus(profile.availabilityStatus || 'NONE');
      setAvailabilityNote(profile.availabilityNote || '');
    }
  }, [profile?.id, profile?.availabilityStatus, profile?.availabilityNote]);

  const { refetch: refetchProfile } = profileQuery;
  const { refetch: refetchConnections } = connectionsQuery;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchProfile(), refetchConnections()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchProfile, refetchConnections]);

  const handleShare = async () => {
    if (!profile) return;
    setShareCardOpen(true);
  };

  const handleSaveAvailability = async (
    nextStatus: AvailabilityStatus = availabilityStatus,
    nextNote: string = availabilityNote
  ) => {
    setSavingAvailability(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await playersApi.updateMyAvailability({
        availabilityStatus: nextStatus,
        availabilityNote: nextNote.trim(),
      });
      setAvailabilityStatus(updated.availabilityStatus);
      setAvailabilityNote(updated.availabilityNote || '');
      await queryClient.invalidateQueries({ queryKey: ['players'] });
      setSuccess('Availability badge updated.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to update availability status.'));
    } finally {
      setSavingAvailability(false);
    }
  };

  const handleTogglePrivacy = async (
    key: keyof MyPlayerProfileData['privacySettings'],
    value: boolean
  ) => {
    setSavingPrivacy(true);
    setError(null);
    setSuccess(null);
    try {
      await playersApi.updatePrivacy({ [key]: value });
      await queryClient.invalidateQueries({ queryKey: ['players', 'my-profile'] });
      setSuccess('Privacy visibility settings updated.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to update privacy settings.'));
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleRequestIdentityDeletion = async () => {
    setRequestingDeletion(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await playersApi.requestIdentityDeletion();
      setSuccess(res.message || 'Identity data deletion request submitted.');
      await refetchProfile();
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit deletion request.'));
    } finally {
      setRequestingDeletion(false);
    }
  };

  const handleDeletePlayerId = async () => {
    setDeletingProfile(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await playersApi.deleteMyProfile();
      setDeleteConfirmOpen(false);
      setSuccess(res.message || 'Your Player ID has been deleted permanently.');
      await queryClient.invalidateQueries({ queryKey: ['players'] });
    } catch (err) {
      setDeleteConfirmOpen(false);
      setError(extractApiError(err, 'Unable to delete Player ID right now.'));
    } finally {
      setDeletingProfile(false);
    }
  };

  const handleRespondInvite = async (requestId: string, decision: 'ACCEPT' | 'REJECT', name?: string) => {
    setConnBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.respondToConnectionRequest(requestId, decision);
      setSuccess(
        decision === 'ACCEPT'
          ? `Connected to ${name || 'academy'}!`
          : 'Invitation declined.'
      );
      await Promise.all([refetchConnections(), refetchProfile()]);
    } catch (err) {
      setError(
        extractApiError(
          err,
          decision === 'ACCEPT' ? 'Unable to accept invitation.' : 'Unable to decline invitation.'
        )
      );
    } finally {
      setConnBusy(false);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    setConnBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.cancelConnectionRequest(requestId);
      setSuccess('Connection request cancelled.');
      await refetchConnections();
    } catch (err) {
      setError(extractApiError(err, 'Unable to cancel request.'));
    } finally {
      setConnBusy(false);
    }
  };

  const handleLeaveAcademy = async () => {
    if (!leaveTarget || leaveReason.trim().length < 3) return;
    setConnBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.leaveAcademy(leaveTarget.academyId, leaveReason.trim());
      setSuccess(`You have left ${leaveTarget.academy?.name || 'the academy'}.`);
      setLeaveTarget(null);
      setLeaveReason('');
      await Promise.all([refetchConnections(), refetchProfile()]);
    } catch (err) {
      setError(extractApiError(err, 'Unable to leave academy.'));
    } finally {
      setConnBusy(false);
    }
  };

  // Guest State
  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'My Player ID' }} />
        <View style={styles.centerBox}>
          <View style={styles.guestIcon}>
            <IdCard size={28} color={COLORS.brand} />
          </View>
          <Text style={styles.guestTitle}>Sign in Required</Text>
          <Text style={styles.guestDesc}>
            Sign in to view and manage your MaidanLive Verified Player ID.
          </Text>
          <Pressable style={styles.primaryBtn} onPress={() => router.push('/login')}>
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (profileQuery.isPending && !profileQuery.data) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'My Player ID' }} />
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.brand} />
          <Text style={styles.mutedText}>Loading your Player ID…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (profileQuery.isError && !profileQuery.data) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'My Player ID' }} />
        <View style={styles.centerBox}>
          <AlertTriangle size={34} color={COLORS.brand} />
          <Text style={styles.guestTitle}>Unable to load Player ID</Text>
          <Text style={styles.guestDesc}>
            {extractApiError(profileQuery.error, 'Please check your connection and retry.')}
          </Text>
          <Pressable style={styles.primaryBtn} onPress={() => void refetchProfile()}>
            <RefreshCw size={15} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'My Player ID' }} />
        <View style={styles.centerBox}>
          <ShieldCheck size={42} color={COLORS.emerald} />
          <Text style={styles.guestTitle}>No Player ID Yet</Text>
          <Text style={styles.guestDesc}>
            Complete player registration to receive your permanent MaidanLive Player ID (MLP-XXXXXXX).
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => router.push('/players/register')}
          >
            <UserPlus size={16} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>Register as a Player</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isApproved = profile.approvalStatus === 'APPROVED';
  const identityStatus = profile.identityVerification?.status || 'NOT_SUBMITTED';
  const retentionStatus = profile.identityVerification?.retentionStatus || 'ACTIVE';
  const hasIdDoc = Boolean(
    profile.identityVerification?.verificationMethod !== 'NONE' &&
      (profile.identityVerification?.hasIdentityDoc ||
        profile.identityVerification?.identityDocName)
  );
  const hasCertUploaded = achievements.some((a) => Boolean(a.proofFileId));
  const hasCertVerified = achievements.some(
    (a) => a.verificationStatus === 'VERIFIED' && Boolean(a.proofFileId)
  );
  const hasVerificationBadge = Boolean(
    identityStatus === 'VERIFIED' && hasIdDoc && hasCertVerified
  );
  const locationLine = [profile.city, profile.state, profile.country].filter(Boolean).join(', ');
  const noteDirty = availabilityNote.trim() !== (profile.availabilityNote || '').trim();
  const hasAcademyData = Boolean(
    linkedAcademies.length ||
      connState?.memberships.length ||
      connState?.incomingInvitations.length ||
      connState?.outgoingRequests.length
  );

  const badgeStatusText = hasVerificationBadge
    ? 'Verified / Identity'
    : !hasIdDoc && !hasCertUploaded
    ? 'ID Active · Upload Both Docs'
    : !hasIdDoc
    ? 'ID Active · Upload Aadhaar / ID'
    : !hasCertUploaded
    ? 'ID Active · Upload Certificate'
    : !hasCertVerified
    ? 'ID Active · Certificate Pending'
    : isApproved && identityStatus === 'PENDING'
    ? 'ID Active · Verification Pending'
    : isApproved && identityStatus === 'REJECTED'
    ? 'ID Active · Verification Rejected'
    : isApproved && identityStatus === 'INFO_REQUIRED'
    ? 'ID Active · Info Requested'
    : profile.approvalStatus.replace(/_/g, ' ');

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: tr('My Player ID', 'मेरी प्लेयर ID'),
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingRight: 4 }}>
              <Pressable onPress={() => setQrOpen(true)} hitSlop={8}>
                <QrCode size={18} color={COLORS.emerald} />
              </Pressable>
              <Pressable
                onPress={() => router.push({ pathname: '/players/register', params: { step: '1' } })}
                hitSlop={8}
              >
                <Pencil size={18} color={COLORS.textPrimary} />
              </Pressable>
              <Pressable onPress={() => void handleShare()} hitSlop={8}>
                <Share2 size={18} color={COLORS.textPrimary} />
              </Pressable>
            </View>
          ),
        }}
      />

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
        {/* Verified Emerald ID Card */}
        <View style={styles.idCard}>
          <View style={styles.idCardTop}>
            <View style={styles.avatarCol}>
              <View style={styles.avatarRing}>
                <TeamAvatar
                  name={profile.fullName}
                  logoUrl={profile.profilePhotoUrl}
                  size={74}
                />
              </View>
              <ImageCropUploadButtons
                aspect={[1, 1]}
                target="PLAYER_AVATAR"
                compact
                onUploaded={async (uploaded) => {
                  try {
                    await playersApi.updateMyPhoto({
                      profilePhotoUrl: uploaded.url,
                      profilePhotoFileId: uploaded.fileId || uploaded.id || null,
                    });
                    setSuccess('Player ID photo updated!');
                    await refetchProfile();
                  } catch (err) {
                    setError(extractApiError(err, 'Could not save player photo.'));
                  }
                }}
              />
              {profile.uniquePlayerId ? (
                <View style={{ gap: 6, width: '100%' }}>
                  <Pressable
                    onPress={() =>
                      router.push(
                        `/verified-player/${encodeURIComponent(profile.uniquePlayerId!)}`
                      )
                    }
                    style={styles.cardMiniBtn}
                  >
                    <IdCard size={13} color={COLORS.emerald} />
                    <Text style={styles.cardMiniBtnText}>{tr('View Card', 'कार्ड देखें')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setQrOpen(true)}
                    style={styles.cardMiniBtn}
                  >
                    <QrCode size={13} color={COLORS.emerald} />
                    <Text style={styles.cardMiniBtnText}>{tr('View QR', 'QR देखें')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleShare()}
                    style={styles.cardMiniBtn}
                  >
                    <Share2 size={13} color={COLORS.emerald} />
                    <Text style={styles.cardMiniBtnText}>{tr('Share', 'शेयर')}</Text>
                  </Pressable>
                  {user ? (
                    <Pressable
                      onPress={() =>
                        router.push(
                          `/users/${encodeURIComponent(user.username || user.id)}` as never
                        )
                      }
                      style={styles.cardMiniBtn}
                    >
                      <User size={13} color={COLORS.emerald} />
                      <Text style={styles.cardMiniBtnText}>{tr('Profile', 'प्रोफ़ाइल')}</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>

            <View style={{ flex: 1, minWidth: 0, gap: 7 }}>
              {profile.uniquePlayerId ? (
                <View style={styles.idCodePill}>
                  <Shield size={13} color={COLORS.emerald} />
                  <Text style={styles.idCodeText}>{profile.uniquePlayerId}</Text>
                </View>
              ) : (
                <View style={styles.pendingPill}>
                  <Clock size={12} color={COLORS.amber} />
                  <Text style={styles.pendingPillText}>Pending Approval</Text>
                </View>
              )}

              <View style={styles.badgeStatusPill}>
                <ShieldCheck size={12} color={COLORS.amber} />
                <Text style={styles.badgeStatusText} numberOfLines={1}>
                  {badgeStatusText}
                </Text>
              </View>

              <View style={styles.nameRow}>
                <Text style={styles.playerName} numberOfLines={2}>
                  {profile.fullName}
                </Text>
                {hasVerificationBadge ? (
                  <BadgeCheck size={20} color={COLORS.brand} />
                ) : null}
              </View>

              <View style={styles.metaLine}>
                {locationLine ? (
                  <Pressable
                    onPress={() => void openLocationInMaps(locationLine)}
                    style={styles.metaItem}
                    hitSlop={6}
                  >
                    <MapPin size={12} color="#A7F3D0" />
                    <Text
                      style={[styles.metaText, { textDecorationLine: 'underline' }]}
                      numberOfLines={1}
                    >
                      {locationLine}
                    </Text>
                  </Pressable>
                ) : null}
                {profile.gender ? (
                  <Text style={styles.metaText}>· {profile.gender}</Text>
                ) : null}
              </View>

              {user ? (
                <Pressable
                  onPress={() =>
                    router.push(
                      `/users/${encodeURIComponent(user.username || user.id)}` as never
                    )
                  }
                  style={styles.metaItem}
                  hitSlop={6}
                >
                  <Users size={12} color="#FDE68A" />
                  <Text style={[styles.metaText, { color: '#FEF3C7', fontWeight: '700' }]}>
                    {followersCount.toLocaleString()}{' '}
                    {followersCount === 1
                      ? tr('Follower', 'फ़ॉलोअर')
                      : tr('Followers', 'फ़ॉलोअर्स')}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {!hasIdDoc ||
          !hasCertUploaded ||
          identityStatus === 'NOT_SUBMITTED' ||
          identityStatus === 'REJECTED' ? (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/players/register', params: { step: '3' } })
              }
              style={styles.idCardCta}
            >
              <ShieldCheck size={15} color="#6EE7B7" />
              <Text style={styles.idCardCtaText}>
                {!hasIdDoc || !hasCertUploaded
                  ? 'Complete Docs for Verification Badge'
                  : 'Verify Identity for Badge'}
              </Text>
              <ArrowRight size={15} color="#6EE7B7" />
            </Pressable>
          ) : null}
        </View>

        {/* Feedback Banners */}
        {error ? (
          <Pressable style={styles.errorBanner} onPress={() => setError(null)}>
            <AlertTriangle size={15} color={COLORS.live} />
            <Text style={styles.errorBannerText}>{error}</Text>
            <X size={14} color={COLORS.live} />
          </Pressable>
        ) : null}
        {success ? (
          <Pressable style={styles.successBanner} onPress={() => setSuccess(null)}>
            <CheckCircle2 size={15} color={COLORS.emerald} />
            <Text style={styles.successBannerText}>{success}</Text>
            <X size={14} color={COLORS.emerald} />
          </Pressable>
        ) : null}

        {/* Availability Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.iconBox}>
              <CalendarDays size={17} color={COLORS.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Match & Trial Availability</Text>
              <Text style={styles.cardSub}>
                Let captains, clubs, and academies know if you are open to play.
              </Text>
            </View>
          </View>

          <View style={styles.availGrid}>
            {(
              [
                { value: 'OPEN_TO_JOIN' as const, label: 'Open to Join', Icon: Users },
                { value: 'LOOKING_FOR_TRIALS' as const, label: 'For Trials', Icon: Timer },
                { value: 'NONE' as const, label: 'Unavailable', Icon: Ban },
              ] as const
            ).map(({ value, label, Icon }) => {
              const active = availabilityStatus === value;
              return (
                <Pressable
                  key={value}
                  disabled={savingAvailability}
                  onPress={() => {
                    setAvailabilityStatus(value);
                    void handleSaveAvailability(value, availabilityNote);
                  }}
                  style={[styles.availTile, active && styles.availTileActive]}
                >
                  <Icon size={18} color={active ? COLORS.brand : COLORS.textSecondary} />
                  <Text style={[styles.availText, active && { color: COLORS.textPrimary }]}>
                    {label}
                  </Text>
                  {active ? (
                    <View style={styles.availCheck}>
                      <Check size={9} color={COLORS.white} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.noteRow}>
            <TextInput
              value={availabilityNote}
              onChangeText={setAvailabilityNote}
              maxLength={160}
              placeholder="Optional note (e.g., Available weekends · Fast bowler)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.noteInput}
            />
            {noteDirty ? (
              <Pressable
                disabled={savingAvailability}
                onPress={() => void handleSaveAvailability()}
                style={styles.saveMiniBtn}
              >
                <Text style={styles.saveMiniBtnText}>
                  {savingAvailability ? '…' : 'Save'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Registered Sports */}
        <View style={styles.card}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/players/register', params: { step: '2' } })
            }
            style={styles.sectionLinkRow}
          >
            <View style={styles.sectionTitleRow}>
              <Layers size={17} color={COLORS.brand} />
              <Text style={styles.cardTitle}>Registered Sports ({sports.length})</Text>
            </View>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </Pressable>

          {sports.length === 0 ? (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/players/register', params: { step: '2' } })
              }
              style={styles.emptyDashed}
            >
              <Plus size={15} color={COLORS.brand} />
              <Text style={styles.emptyDashedText}>Add your sports profile</Text>
            </Pressable>
          ) : (
            <View style={{ gap: 8 }}>
              {sports.map((sp, i) => (
                <View key={`${sp.sportName}-${i}`} style={styles.subRow}>
                  <View style={styles.sportIconWrap}>
                    <Trophy size={16} color={COLORS.brand} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.subRowTitle}>{sp.sportName}</Text>
                    <Text style={styles.subRowMeta} numberOfLines={1}>
                      {[
                        sp.playingRole,
                        sp.playingPosition,
                        sp.battingStyle,
                        sp.bowlingStyle,
                        sp.preferredFoot,
                        sp.experienceLevel,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Registered Athlete'}
                    </Text>
                  </View>
                  {sp.jerseyNumber ? (
                    <View style={styles.jerseyChip}>
                      <Text style={styles.jerseyText}>#{sp.jerseyNumber}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Achievements */}
        <View style={styles.card}>
          <View style={styles.sectionLinkRow}>
            <View style={styles.sectionTitleRow}>
              <Award size={17} color={COLORS.brand} />
              <Text style={styles.cardTitle}>Achievements ({achievements.length})</Text>
            </View>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/players/register', params: { step: '3' } })
              }
              style={styles.plusBtn}
            >
              <Plus size={16} color={COLORS.white} />
            </Pressable>
          </View>

          {achievements.length === 0 ? (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/players/register', params: { step: '3' } })
              }
              style={styles.emptyDashed}
            >
              <Trophy size={16} color={COLORS.textMuted} />
              <Text style={styles.cardSub}>No achievements added yet</Text>
            </Pressable>
          ) : (
            <View style={{ gap: 8 }}>
              {achievements.map((ach, idx) => (
                <View key={ach.id || idx} style={styles.achCard}>
                  <View style={styles.achBadgeRow}>
                    <View style={styles.levelBadge}>
                      <Award size={11} color={COLORS.amber} />
                      <Text style={styles.levelBadgeText}>{ach.level}</Text>
                    </View>
                    <View
                      style={[
                        styles.verBadge,
                        ach.verificationStatus === 'VERIFIED'
                          ? { backgroundColor: COLORS.emeraldSoft }
                          : ach.verificationStatus === 'REJECTED'
                          ? { backgroundColor: COLORS.liveSoft }
                          : { backgroundColor: 'rgba(245,158,11,0.16)' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.verBadgeText,
                          {
                            color:
                              ach.verificationStatus === 'VERIFIED'
                                ? COLORS.emerald
                                : ach.verificationStatus === 'REJECTED'
                                ? COLORS.live
                                : COLORS.amber,
                          },
                        ]}
                      >
                        {(ach.verificationStatus || 'PENDING').replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.subRowTitle}>{ach.title}</Text>
                  <Text style={styles.subRowMeta}>
                    {[ach.sportName, ach.year, ach.proofFileName ? `Proof: ${ach.proofFileName}` : '']
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {ach.verificationRemarks ? (
                    <Text style={styles.achNote}>Note: {ach.verificationRemarks}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Linked Academies & Network */}
        {hasAcademyData ? (
          <View style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <Building2 size={17} color={COLORS.brand} />
              <Text style={styles.cardTitle}>Linked Academies</Text>
            </View>

            {connState && connState.incomingInvitations.length > 0 ? (
              <View style={{ gap: 8 }}>
                <Text style={styles.groupHeading}>
                  Incoming Invitations ({connState.incomingInvitations.length})
                </Text>
                {connState.incomingInvitations.map((inv) => (
                  <View key={inv.id} style={styles.inviteCard}>
                    <Text style={styles.subRowTitle}>
                      {inv.academy?.name || 'Sports Academy'} · {inv.requestedRole}
                    </Text>
                    {inv.message ? (
                      <Text style={styles.subRowMeta}>"{inv.message}"</Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                      <Pressable
                        disabled={connBusy}
                        onPress={() =>
                          void handleRespondInvite(inv.id, 'ACCEPT', inv.academy?.name)
                        }
                        style={[styles.acceptBtn, connBusy && { opacity: 0.6 }]}
                      >
                        <Check size={13} color={COLORS.white} />
                        <Text style={styles.acceptBtnText}>Accept</Text>
                      </Pressable>
                      <Pressable
                        disabled={connBusy}
                        onPress={() => void handleRespondInvite(inv.id, 'REJECT')}
                        style={[styles.declineBtn, connBusy && { opacity: 0.6 }]}
                      >
                        <XCircle size={13} color={COLORS.textSecondary} />
                        <Text style={styles.declineBtnText}>Decline</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}

            {connState && connState.memberships.length > 0 ? (
              <View style={{ gap: 8 }}>
                {connState.memberships.map((m) => (
                  <View key={m.id} style={styles.subRow}>
                    <Pressable
                      onPress={() =>
                        router.push(`/academies/${encodeURIComponent(m.academyId)}`)
                      }
                      style={{ flex: 1, minWidth: 0 }}
                    >
                      <Text style={styles.subRowTitle} numberOfLines={1}>
                        {m.academy?.name || 'Academy'} · {m.roleInAcademy}
                      </Text>
                      <Text style={styles.subRowMeta} numberOfLines={1}>
                        {[m.academy?.city, m.academy?.state].filter(Boolean).join(', ') || 'Affiliated'}
                      </Text>
                    </Pressable>
                    {!m.isOwner ? (
                      <Pressable
                        disabled={connBusy}
                        onPress={() => {
                          setLeaveReason('');
                          setLeaveTarget(m);
                        }}
                        style={styles.leaveBtn}
                      >
                        <LogOut size={13} color={COLORS.live} />
                        <Text style={styles.leaveBtnText}>Leave</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : linkedAcademies.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {linkedAcademies.map((ac) => (
                  <Pressable
                    key={ac.id}
                    onPress={() => router.push(`/academies/${encodeURIComponent(ac.id)}`)}
                    style={styles.academyChip}
                  >
                    <Text style={styles.academyChipText}>{ac.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {connState && connState.outgoingRequests.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={styles.groupHeading}>
                  Pending Requests ({connState.outgoingRequests.length})
                </Text>
                {connState.outgoingRequests.map((reqItem) => (
                  <View key={reqItem.id} style={styles.subRow}>
                    <Text style={[styles.subRowMeta, { flex: 1 }]} numberOfLines={1}>
                      {reqItem.academy?.name || 'Academy'} · Pending approval
                    </Text>
                    <Pressable
                      disabled={connBusy}
                      onPress={() => void handleCancelRequest(reqItem.id)}
                      hitSlop={8}
                    >
                      <Text style={{ color: COLORS.live, fontSize: 12, fontWeight: '700' }}>
                        Cancel
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Public Privacy Controls */}
        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Shield size={17} color={COLORS.brand} />
            <Text style={styles.cardTitle}>Public Privacy Controls</Text>
          </View>

          {profile.isMinor ? (
            <View style={styles.minorNote}>
              <Text style={styles.minorNoteText}>
                Youth Protection: Phone and email visibility are locked OFF while under 18.
              </Text>
            </View>
          ) : null}

          {(
            [
              { key: 'showCity' as const, label: 'Show City & State publicly', locked: false, Icon: MapPin },
              { key: 'showEmail' as const, label: 'Show Email publicly', locked: profile.isMinor, Icon: Mail },
              { key: 'showPhone' as const, label: 'Show Mobile publicly', locked: profile.isMinor, Icon: Phone },
              { key: 'showAcademyAffiliations' as const, label: 'Show Linked Academies', locked: false, Icon: Building2 },
              { key: 'allowPublicSearch' as const, label: 'Appear in Directory search', locked: false, Icon: Users },
            ] as const
          ).map(({ key, label, locked, Icon }) => {
            const val = locked ? false : Boolean(profile.privacySettings?.[key]);
            return (
              <View key={key} style={styles.switchRow}>
                <Icon size={16} color={locked ? COLORS.textMuted : COLORS.textSecondary} />
                <Text style={[styles.switchLabel, locked && { color: COLORS.textMuted }]}>
                  {label}
                </Text>
                <Switch
                  value={val}
                  disabled={savingPrivacy || locked}
                  onValueChange={(next) => void handleTogglePrivacy(key, next)}
                  trackColor={{ false: COLORS.surfaceMuted, true: COLORS.brand }}
                  thumbColor={COLORS.white}
                />
              </View>
            );
          })}
        </View>

        {/* Identity Security & Retention */}
        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Lock size={17} color={COLORS.brand} />
            <Text style={styles.cardTitle}>Identity Security & Retention</Text>
          </View>

          <InfoLine
            icon={<CreditCard size={14} color={COLORS.textMuted} />}
            label="Method"
            value={profile.identityVerification.verificationMethod}
          />
          {profile.identityVerification.aadhaarMasked ? (
            <InfoLine
              icon={<Shield size={14} color={COLORS.textMuted} />}
              label="Masked Aadhaar"
              value={profile.identityVerification.aadhaarMasked}
              mono
            />
          ) : null}
          <InfoLine
            icon={<ShieldCheck size={14} color={COLORS.textMuted} />}
            label="Verification"
            value={identityStatus.replace(/_/g, ' ')}
          />
          <InfoLine
            icon={<Calendar size={14} color={COLORS.textMuted} />}
            label="Retention"
            value={retentionStatus.replace(/_/g, ' ')}
          />

          <Pressable
            disabled={
              requestingDeletion ||
              retentionStatus === 'DELETION_REQUESTED' ||
              retentionStatus === 'PURGED'
            }
            onPress={() => void handleRequestIdentityDeletion()}
            style={[
              styles.dangerOutlineBtn,
              (requestingDeletion ||
                retentionStatus === 'DELETION_REQUESTED' ||
                retentionStatus === 'PURGED') && { opacity: 0.5 },
            ]}
          >
            <Trash2 size={14} color={COLORS.live} />
            <Text style={styles.dangerOutlineText}>
              {retentionStatus === 'DELETION_REQUESTED'
                ? 'Identity Deletion Requested'
                : 'Request Identity Doc Deletion'}
            </Text>
          </Pressable>
        </View>

        {/* Danger Zone */}
        <View style={styles.dangerCard}>
          <View style={styles.sectionTitleRow}>
            <AlertTriangle size={17} color={COLORS.live} />
            <Text style={[styles.cardTitle, { color: '#FCA5A5' }]}>Delete Player ID</Text>
          </View>
          <Text style={styles.dangerDesc}>
            Permanently retire {profile.uniquePlayerId || 'your draft'} and remove identity documents. Past match scorecards stay preserved.
          </Text>
          <Pressable
            onPress={() => setDeleteConfirmOpen(true)}
            style={styles.deleteSolidBtn}
          >
            <Trash2 size={15} color={COLORS.white} />
            <Text style={styles.deleteSolidText}>Delete Player ID</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={deleteConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!deletingProfile) setDeleteConfirmOpen(false); }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => { if (!deletingProfile) setDeleteConfirmOpen(false); }}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Delete Player ID Permanently?</Text>
            <Text style={styles.cardSub}>
              This will permanently delete your Player Profile and retire{' '}
              {profile.uniquePlayerId || 'your Player ID'}. Past match statistics stay safely archived.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                disabled={deletingProfile}
                onPress={() => setDeleteConfirmOpen(false)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deletingProfile}
                onPress={() => void handleDeletePlayerId()}
                style={[styles.deleteSolidBtn, { flex: 1 }, deletingProfile && { opacity: 0.6 }]}
              >
                <Text style={styles.deleteSolidText}>
                  {deletingProfile ? 'Deleting…' : 'Confirm Delete'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Leave Academy Modal */}
      <Modal
        visible={Boolean(leaveTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!connBusy) setLeaveTarget(null); }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => { if (!connBusy) setLeaveTarget(null); }}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>
              Leave {leaveTarget?.academy?.name || 'Academy'}
            </Text>
            <Text style={styles.cardSub}>
              Your historical match stats and verified achievements stay safely preserved.
            </Text>
            <TextInput
              value={leaveReason}
              onChangeText={setLeaveReason}
              placeholder="Reason for leaving (min 3 chars)…"
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={350}
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <Pressable
                disabled={connBusy}
                onPress={() => setLeaveTarget(null)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={connBusy || leaveReason.trim().length < 3}
                onPress={() => void handleLeaveAcademy()}
                style={[
                  styles.deleteSolidBtn,
                  { flex: 1 },
                  (connBusy || leaveReason.trim().length < 3) && { opacity: 0.5 },
                ]}
              >
                <Text style={styles.deleteSolidText}>
                  {connBusy ? 'Leaving…' : 'Confirm Leave'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      <PlayerQrCardModal
        visible={qrOpen}
        playerName={profile.fullName}
        uniquePlayerId={profile.uniquePlayerId}
        sport={sports[0]?.sportName}
        isVerified={hasVerificationBadge}
        shareUrl={
          SHARE_ORIGIN
            ? `${SHARE_ORIGIN}/players/id/${encodeURIComponent(profile.uniquePlayerId || profile.id)}`
            : null
        }
        onClose={() => setQrOpen(false)}
      />
      <ShareableCardModal
        visible={shareCardOpen}
        onClose={() => setShareCardOpen(false)}
        data={{
          kind: 'player',
          fullName: profile.fullName,
          uniquePlayerId: profile.uniquePlayerId || undefined,
          primarySport: sports[0]?.sportName || undefined,
          roleOrPosition: sports[0]?.playingRole || sports[0]?.playingPosition || undefined,
          location: [profile.city, profile.state].filter(Boolean).join(', ') || undefined,
          avatarUrl: profile.profilePhotoUrl || undefined,
          verified: hasVerificationBadge,
          followersCount,
          shareUrl: SHARE_ORIGIN
            ? `${SHARE_ORIGIN}/players/id/${encodeURIComponent(profile.uniquePlayerId || profile.id)}`
            : undefined,
        }}
      />
    </SafeAreaView>
  );
}

function InfoLine({
  icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  const styles = useScreenStyles();
  return (
    <View style={styles.infoLine}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        {icon}
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <View style={styles.infoChip}>
        <Text
          style={[
            styles.infoChipText,
            mono && { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
          ]}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 30 },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  guestIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: { color: COLORS.textPrimary, fontSize: 19, fontWeight: '800', textAlign: 'center' },
  guestDesc: { color: COLORS.textSecondary, fontSize: 13.5, lineHeight: 20, textAlign: 'center' },
  mutedText: { color: COLORS.textMuted, fontSize: 13 },

  idCard: {
    backgroundColor: '#042F21',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.35)',
    padding: 16,
    gap: 14,
  },
  idCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  avatarCol: { alignItems: 'center', gap: 8 },
  avatarRing: {
    padding: 2,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(52,211,153,0.75)',
  },
  cardMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(6,78,59,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.35)',
  },
  cardMiniBtnText: { color: '#A7F3D0', fontSize: 11, fontWeight: '800' },
  idCodePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(6,58,39,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.45)',
  },
  idCodeText: {
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  pendingPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(245,158,11,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
  },
  pendingPillText: { color: COLORS.amber, fontSize: 11, fontWeight: '800' },
  badgeStatusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(5,46,31,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(110,231,183,0.22)',
  },
  badgeStatusText: { color: '#ECFDF5', fontSize: 11, fontWeight: '700' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  playerName: { color: COLORS.white, fontSize: 21, fontWeight: '800' },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: '#D1FAE5', fontSize: 12 },
  idCardCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(16,185,129,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.45)',
  },
  idCardCtaText: { color: COLORS.white, fontSize: 12.5, fontWeight: '800' },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  errorBannerText: { flex: 1, color: '#FECACA', fontSize: 12.5 },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  successBannerText: { flex: 1, color: '#A7F3D0', fontSize: 12.5 },

  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    gap: 11,
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { color: COLORS.textPrimary, fontSize: 15.5, fontWeight: '800' },
  cardSub: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  sectionLinkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  groupHeading: { color: COLORS.amber, fontSize: 11.5, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },

  availGrid: { flexDirection: 'row', gap: 8 },
  availTile: {
    flex: 1,
    minHeight: 70,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 8,
  },
  availTileActive: { backgroundColor: COLORS.brandSoft, borderColor: COLORS.brand },
  availText: { color: COLORS.textSecondary, fontSize: 11.5, fontWeight: '700', textAlign: 'center' },
  availCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  noteInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: COLORS.textPrimary,
    fontSize: 12.5,
  },
  saveMiniBtn: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },
  saveMiniBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },

  emptyDashed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingVertical: 16,
    backgroundColor: COLORS.bg,
  },
  emptyDashedText: { color: COLORS.brand, fontSize: 13, fontWeight: '700' },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 11,
  },
  sportIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subRowTitle: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: '700' },
  subRowMeta: { color: COLORS.textMuted, fontSize: 11.5, marginTop: 1 },
  jerseyChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  jerseyText: {
    color: COLORS.textPrimary,
    fontSize: 11.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  plusBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achCard: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 11,
    gap: 5,
  },
  achBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(245,158,11,0.16)',
  },
  levelBadgeText: { color: COLORS.amber, fontSize: 10.5, fontWeight: '800' },
  verBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  verBadgeText: { fontSize: 10.5, fontWeight: '800' },
  achNote: { color: COLORS.amber, fontSize: 11.5, marginTop: 2 },

  inviteCard: {
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
    borderRadius: 12,
    padding: 11,
    gap: 4,
  },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  acceptBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  declineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  declineBtnText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  leaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  leaveBtnText: { color: COLORS.live, fontSize: 11.5, fontWeight: '700' },
  academyChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  academyChipText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700' },

  minorNote: {
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
    borderRadius: 10,
    padding: 10,
  },
  minorNoteText: { color: '#7DD3FC', fontSize: 11.5, lineHeight: 16 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  switchLabel: { flex: 1, color: COLORS.textPrimary, fontSize: 13, fontWeight: '600' },

  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  infoLabel: { color: COLORS.textSecondary, fontSize: 12.5 },
  infoChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoChipText: { color: COLORS.textPrimary, fontSize: 11.5, fontWeight: '800' },

  dangerOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    marginTop: 2,
  },
  dangerOutlineText: { color: COLORS.live, fontSize: 12.5, fontWeight: '800' },
  dangerCard: {
    backgroundColor: 'rgba(127,29,29,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  dangerDesc: { color: COLORS.textSecondary, fontSize: 12.5, lineHeight: 18 },
  deleteSolidBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 11,
  },
  deleteSolidText: { color: COLORS.white, fontSize: 13.5, fontWeight: '800' },

  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: '700' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: 18,
    gap: 12,
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 17, fontWeight: '800' },
  modalInput: {
    minHeight: 84,
    textAlignVertical: 'top',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    padding: 12,
    color: COLORS.textPrimary,
    fontSize: 13.5,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
