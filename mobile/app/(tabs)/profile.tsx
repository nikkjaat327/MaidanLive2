import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Award,
  BadgeCheck,
  Bell,
  Building2,
  CalendarDays,
  ChevronRight,
  Film,
  Heart,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Newspaper,
  Pencil,
  Radio,
  Search,
  Share2,
  Shield,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { authApi } from '../../src/services/authApi';
import { extractApiError } from '../../src/api/client';
import { COLORS } from '../../src/theme/colors';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { EditProfileModal } from '../../src/components/profile/EditProfileModal';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');

export default function ProfileTabScreen() {
  const { user, loading, logout, refreshProfile, setUser } = useAuth();

  const [refreshing, setRefreshing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setRefreshing(false);
    }
  }, [refreshProfile]);

  const handleShareProfile = async () => {
    if (!user) return;
    const handle = user.username || user.id;
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/u/${handle}` : '';
    try {
      await Share.share({
        title: user.name,
        message: url
          ? `Follow ${user.name} on MaidanLive\n${url}`
          : `Follow ${user.name} on MaidanLive`,
      });
    } catch {
      // Dismissed
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      setBanner({
        type: 'err',
        text: 'Enter your current password and a new password (min 6 characters).',
      });
      return;
    }
    setPwBusy(true);
    setBanner(null);
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPwOpen(false);
      setBanner({ type: 'ok', text: res.message || 'Password updated.' });
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not change password.'),
      });
    } finally {
      setPwBusy(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center} edges={['top']}>
        <ActivityIndicator size="small" color={COLORS.brand} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ACCOUNT</Text>
        <Text style={styles.title}>Profile</Text>
      </View>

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
        {banner ? (
          <View
            style={[
              styles.banner,
              banner.type === 'ok' ? styles.bannerOk : styles.bannerErr,
            ]}
          >
            <Text style={styles.bannerText}>{banner.text}</Text>
          </View>
        ) : null}

        {user ? (
          <>
            {/* User Profile Card */}
            <View style={styles.card}>
              <View style={styles.userRow}>
                <TeamAvatar name={user.name} logoUrl={user.avatarUrl} size={60} />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.nameLine}>
                    <Text style={styles.userName} numberOfLines={1}>
                      {user.name}
                    </Text>
                    {user.isVerifiedPlayer ? (
                      <BadgeCheck size={16} color={COLORS.emerald} />
                    ) : null}
                  </View>
                  <Text style={styles.userSub} numberOfLines={1}>
                    {user.username ? `@${user.username}` : user.email}
                  </Text>
                  {user.city || user.favoriteSport ? (
                    <View style={styles.metaLine}>
                      <MapPin size={12} color={COLORS.textMuted} />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {[user.city, user.favoriteSport].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

              {user.uniquePlayerId ? (
                <View style={styles.idRow}>
                  <Text style={styles.idLabel}>PLAYER ID</Text>
                  <Text style={styles.idValue}>{user.uniquePlayerId}</Text>
                </View>
              ) : null}

              <View style={styles.profileActions}>
                <Pressable onPress={() => setEditOpen(true)} style={styles.editBtn}>
                  <Pencil size={14} color={COLORS.white} />
                  <Text style={styles.editBtnText}>Edit Profile</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleShareProfile()}
                  style={styles.shareBtn}
                >
                  <Share2 size={14} color={COLORS.textPrimary} />
                  <Text style={styles.shareBtnText}>Share</Text>
                </Pressable>
              </View>
            </View>

            {/* Quick Navigation */}
            <View style={styles.menuCard}>
              <Text style={styles.sectionLabel}>Explore</Text>
              <MenuLink
                icon={<Film size={17} color={COLORS.brand} />}
                label="Replays & Highlights"
                onPress={() => router.push('/replays')}
              />
              <MenuLink
                icon={<CalendarDays size={17} color={COLORS.brand} />}
                label="Match Calendar"
                onPress={() => router.push('/calendar')}
              />
              <MenuLink
                icon={<Award size={17} color={COLORS.brand} />}
                label="Leaderboards"
                onPress={() => router.push('/leaderboards')}
              />
              <MenuLink
                icon={<Users size={17} color={COLORS.brand} />}
                label="Teams & Clubs"
                onPress={() => router.push('/teams')}
              />
              <MenuLink
                icon={<UserCheck size={17} color={COLORS.brand} />}
                label="Players Directory"
                onPress={() => router.push('/players')}
              />
              <MenuLink
                icon={<BadgeCheck size={17} color={COLORS.emerald} />}
                label="My Player ID"
                onPress={() => router.push('/my-player-id')}
              />
              <MenuLink
                icon={<UserPlus size={17} color={COLORS.brand} />}
                label="Player ID Registration"
                onPress={() => router.push('/players/register')}
              />
              <MenuLink
                icon={<Building2 size={17} color={COLORS.brand} />}
                label="Sports Academies"
                onPress={() => router.push('/academies')}
              />
              <MenuLink
                icon={<Building2 size={17} color={COLORS.emerald} />}
                label="My Academy"
                onPress={() => router.push('/my-academy')}
              />
              <MenuLink
                icon={<Heart size={17} color={COLORS.brand} />}
                label="Following & Favorites"
                onPress={() => router.push('/following')}
              />
              <MenuLink
                icon={<Newspaper size={17} color={COLORS.brand} />}
                label="Community Updates"
                onPress={() => router.push('/updates')}
              />
              <MenuLink
                icon={<MessageCircle size={17} color={COLORS.emerald} />}
                label="Messages"
                onPress={() => router.push('/messages')}
              />
              <MenuLink
                icon={<Bell size={17} color={COLORS.brand} />}
                label="Notifications"
                onPress={() => router.push('/notifications')}
              />
              <MenuLink
                icon={<Search size={17} color={COLORS.brand} />}
                label="Global Search"
                onPress={() => router.push('/search')}
              />
              <MenuLink
                icon={<Radio size={17} color={COLORS.brand} />}
                label="Live Broadcasts"
                onPress={() => router.push('/(tabs)/live')}
              />
              <MenuLink
                icon={<Trophy size={17} color={COLORS.brand} />}
                label="Tournaments"
                onPress={() => router.push('/(tabs)/tournaments')}
                last
              />
            </View>

            {/* Security Card */}
            <View style={styles.menuCard}>
              <View style={styles.secHeader}>
                <View style={styles.secTitleRow}>
                  <Shield size={16} color={COLORS.brand} />
                  <Text style={styles.sectionLabel}>Security & Privacy</Text>
                </View>
                <Pressable onPress={() => setPwOpen((p) => !p)} hitSlop={8}>
                  <Text style={styles.toggleLink}>
                    {pwOpen ? 'Cancel' : 'Change Password'}
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.privacyHint}>
                Profile visibility:{' '}
                <Text style={{ color: COLORS.textPrimary, fontWeight: '700' }}>
                  {user.isPrivateProfile ? 'Private' : 'Public'}
                </Text>
              </Text>

              {pwOpen ? (
                <View style={styles.pwForm}>
                  <TextInput
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    placeholder="Current password"
                    placeholderTextColor={COLORS.textMuted}
                    secureTextEntry
                    style={styles.input}
                  />
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="New password (min 6 chars)"
                    placeholderTextColor={COLORS.textMuted}
                    secureTextEntry
                    style={styles.input}
                  />
                  <Pressable
                    onPress={() => void handleChangePassword()}
                    disabled={pwBusy}
                    style={[styles.primaryBtn, pwBusy && { opacity: 0.6 }]}
                  >
                    {pwBusy ? (
                      <ActivityIndicator size="small" color={COLORS.white} />
                    ) : (
                      <>
                        <Lock size={15} color={COLORS.white} />
                        <Text style={styles.primaryBtnText}>Update Password</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              ) : null}
            </View>

            {/* Sign Out */}
            {confirmLogout ? (
              <View style={styles.confirmCard}>
                <Text style={styles.confirmText}>Sign out from this device?</Text>
                <View style={styles.profileActions}>
                  <Pressable
                    onPress={() => setConfirmLogout(false)}
                    style={styles.shareBtn}
                  >
                    <Text style={styles.shareBtnText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setConfirmLogout(false);
                      void logout();
                    }}
                    style={[styles.logoutBtn, { flex: 1 }]}
                  >
                    <LogOut size={15} color={COLORS.live} />
                    <Text style={styles.logoutText}>Confirm Sign Out</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => setConfirmLogout(true)}
                style={styles.logoutBtn}
              >
                <LogOut size={16} color={COLORS.live} />
                <Text style={styles.logoutText}>Sign Out</Text>
              </Pressable>
            )}

            <EditProfileModal
              visible={editOpen}
              user={user}
              onClose={() => setEditOpen(false)}
              onSaved={(updated) => {
                setUser(updated);
                setBanner({ type: 'ok', text: 'Profile updated successfully.' });
              }}
            />
          </>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.guestTitle}>Join MaidanLive</Text>
              <Text style={styles.guestDesc}>
                Sign in to like and comment on reels, manage your profile, view your player ID, and watch full replays.
              </Text>
              <Pressable onPress={() => router.push('/login')} style={styles.primaryBtn}>
                <LogIn size={16} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>Sign In</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/register')}
                style={styles.secondaryBtn}
              >
                <UserPlus size={16} color={COLORS.textPrimary} />
                <Text style={styles.secondaryBtnText}>Create Account</Text>
              </Pressable>
            </View>

            <View style={styles.menuCard}>
              <Text style={styles.sectionLabel}>Explore</Text>
              <MenuLink
                icon={<Film size={17} color={COLORS.brand} />}
                label="Replays & Highlights"
                onPress={() => router.push('/replays')}
              />
              <MenuLink
                icon={<CalendarDays size={17} color={COLORS.brand} />}
                label="Match Calendar"
                onPress={() => router.push('/calendar')}
              />
              <MenuLink
                icon={<Award size={17} color={COLORS.brand} />}
                label="Leaderboards"
                onPress={() => router.push('/leaderboards')}
              />
              <MenuLink
                icon={<Users size={17} color={COLORS.brand} />}
                label="Teams & Clubs"
                onPress={() => router.push('/teams')}
              />
              <MenuLink
                icon={<UserCheck size={17} color={COLORS.brand} />}
                label="Players Directory"
                onPress={() => router.push('/players')}
              />
              <MenuLink
                icon={<Building2 size={17} color={COLORS.brand} />}
                label="Sports Academies"
                onPress={() => router.push('/academies')}
              />
              <MenuLink
                icon={<Newspaper size={17} color={COLORS.brand} />}
                label="Community Updates"
                onPress={() => router.push('/updates')}
              />
              <MenuLink
                icon={<Search size={17} color={COLORS.brand} />}
                label="Global Search"
                onPress={() => router.push('/search')}
                last
              />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuLink({
  icon,
  label,
  onPress,
  last = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.menuRow, !last && styles.menuRowBorder]}
    >
      <View style={styles.menuRowLeft}>
        {icon}
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <ChevronRight size={17} color={COLORS.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  eyebrow: {
    color: COLORS.brand,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  banner: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  bannerOk: {
    backgroundColor: COLORS.emeraldSoft,
    borderColor: 'rgba(16,185,129,0.4)',
  },
  bannerErr: {
    backgroundColor: COLORS.liveSoft,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  bannerText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  userName: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    flexShrink: 1,
  },
  userSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  bio: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  idLabel: {
    color: COLORS.emerald,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  idValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  profileActions: {
    flexDirection: 'row',
    gap: 10,
  },
  editBtn: {
    flex: 1,
    height: 42,
    borderRadius: 11,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  editBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  shareBtn: {
    flex: 1,
    height: 42,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shareBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  menuCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  menuRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  menuRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuLabel: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  secHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  secTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toggleLink: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '700',
  },
  privacyHint: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  pwForm: {
    gap: 10,
    marginTop: 6,
  },
  input: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  confirmCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.45)',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  confirmText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  logoutText: {
    color: COLORS.live,
    fontSize: 14,
    fontWeight: '700',
  },
  guestTitle: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  guestDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
});
