import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { teamsApi } from '../../src/services/teamsApi';
import { extractApiError } from '../../src/api/client';
import { SPORT_KEYS } from '../../src/utils/formatters';
import { ImageCropUploadButtons } from '../../src/components/common/ImageCropUploadButton';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { useFormRouteGuard } from '../../src/utils/formManager';

export default function CreateTeamScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const qc = useQueryClient();
  useFormRouteGuard();

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [sportType, setSportType] = useState<string>('Cricket');
  const [city, setCity] = useState(user?.city || '');
  const [captainName, setCaptainName] = useState(user?.name || '');
  const [bio, setBio] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdTeam, setCreatedTeam] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (user) {
      setCaptainName((prev) => prev || user.name || '');
      setCity((prev) => prev || user.city || '');
    }
  }, [user]);

  const handleSubmit = async () => {
    setError(null);
    if (!user) {
      router.push('/login');
      return;
    }
    if (name.trim().length < 2) {
      setError(
        tr(
          'Enter a team name (at least 2 characters).',
          'टीम का नाम दर्ज करें (कम से कम 2 अक्षर)।'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await teamsApi.createMyTeam({
        name: name.trim(),
        shortName: shortName.trim().toUpperCase() || undefined,
        sportType,
        city: city.trim() || undefined,
        captainName: captainName.trim() || undefined,
        bio: bio.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
      });

      await Promise.all([
        qc.invalidateQueries({ queryKey: ['teams', 'my'] }),
        qc.invalidateQueries({ queryKey: ['teams', 'list'] }),
      ]);

      setCreatedTeam({
        id: res.team.id,
        name: res.team.name,
      });
    } catch (err) {
      setError(
        extractApiError(err, tr('Unable to create team right now.', 'अभी टीम नहीं बन सकी।'))
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (createdTeam) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.bg }]}
        edges={['bottom']}
      >
        <Stack.Screen options={{ title: tr('Team Created', 'टीम बन गई') }} />
        <View style={styles.successWrap}>
          <View
            style={[styles.successIconBox, { backgroundColor: colors.emeraldSoft }]}
          >
            <CheckCircle2 size={40} color={colors.emerald} />
          </View>
          <Text style={[styles.successTitle, { color: colors.text }]}>
            {tr('Team Created!', 'टीम बन गई!')}
          </Text>
          <Text style={[styles.successSub, { color: colors.muted }]}>
            {tr(
              `${createdTeam.name} is ready. Open your team page to invite players, set your lineup, and join tournaments.`,
              `${createdTeam.name} तैयार है। खिलाड़ी जोड़ने, लाइनअप बनाने और टूर्नामेंट में शामिल होने के लिए टीम पेज खोलें।`
            )}
          </Text>
          <Pressable
            onPress={() => router.replace(`/teams/${createdTeam.id}` as never)}
            style={[styles.primaryBtn, { backgroundColor: colors.brand, width: '100%' }]}
          >
            <Text style={styles.primaryBtnText}>
              {tr('Open Team Page', 'टीम पेज खोलें')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace('/teams' as never)}
            style={[
              styles.secondaryBtn,
              { borderColor: colors.border, backgroundColor: colors.surface, width: '100%' },
            ]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
              {tr('Go to Teams', 'टीम्स पर जाएं')}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={['bottom']}
    >
      <Stack.Screen options={{ title: tr('Create Team', 'टीम बनाएं') }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Intro Card (exact match to Create Tournament) */}
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: colors.brandSoft,
                borderColor: colors.brandBorder,
              },
            ]}
          >
            <View style={[styles.heroIcon, { backgroundColor: colors.brand }]}>
              <Users size={22} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.heroTitle, { color: colors.text }]}>
                {tr('Build Your Team', 'अपनी टीम बनाएं')}
              </Text>
              <Text style={[styles.heroSub, { color: colors.textBody }]}>
                {tr(
                  'Create your squad, add a logo, invite players, and join tournaments across MaidanLive.',
                  'अपना स्क्वॉड बनाएं, लोगो जोड़ें, खिलाड़ियों को आमंत्रित करें और टूर्नामेंट खेलें।'
                )}
              </Text>
            </View>
          </View>

          {/* Team Logo Upload (exact card style matching Tournament Photos) */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 16,
              padding: 14,
              gap: 12,
            }}
          >
            <Text style={{ color: colors.text, fontSize: 14, fontWeight: '800' }}>
              {tr('Team Logo', 'टीम लोगो')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <TeamAvatar name={name || 'Team'} logoUrl={logoUrl || undefined} size={56} />
              <View style={{ flex: 1 }}>
                <ImageCropUploadButtons
                  label={tr('Team Logo (1:1)', 'टीम लोगो (1:1)')}
                  aspect={[1, 1]}
                  target="community_avatar"
                  compact
                  onUploaded={(res) => setLogoUrl(res.url)}
                />
              </View>
            </View>
          </View>

          {!user ? (
            <Pressable
              onPress={() => router.push('/login')}
              style={[
                styles.infoBanner,
                { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
              ]}
            >
              <AlertTriangle size={16} color={colors.brand} />
              <Text style={[styles.infoBannerText, { color: colors.text }]}>
                {tr(
                  'Please sign in before creating your team. Tap to sign in.',
                  'टीम बनाने से पहले साइन इन करें। टैप करें।'
                )}
              </Text>
            </Pressable>
          ) : null}

          {error ? (
            <View
              style={[
                styles.infoBanner,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <AlertTriangle size={16} color={colors.dangerText} />
              <Text style={[styles.infoBannerText, { color: colors.dangerText }]}>
                {error}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.label, { color: colors.text }]}>
            {tr('Team Name *', 'टीम का नाम *')}
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={tr('e.g. Rampur Strikers', 'जैसे रामपुर स्ट्राइकर्स')}
            placeholderTextColor={colors.muted}
            style={[
              styles.plainInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <Text style={[styles.label, { color: colors.text }]}>
            {tr('Sport *', 'खेल *')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {SPORT_KEYS.map((sp) => {
              const active = sportType === sp;
              return (
                <Pressable
                  key={sp}
                  onPress={() => setSportType(sp)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.brand : colors.surface,
                      borderColor: active ? colors.brand : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? '#FFFFFF' : colors.textBody },
                    ]}
                  >
                    {sp}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                {tr('Short Code', 'शॉर्ट कोड')}
              </Text>
              <TextInput
                value={shortName}
                onChangeText={(v) => setShortName(v.toUpperCase().slice(0, 8))}
                placeholder="e.g. RPS"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                style={[
                  styles.plainInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                {tr('City / Village', 'शहर / गांव')}
              </Text>
              <View
                style={[
                  styles.inputBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <MapPin size={15} color={colors.muted} />
                <TextInput
                  value={city}
                  onChangeText={setCity}
                  placeholder={tr('e.g. Meerut', 'जैसे मेरठ')}
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>
          </View>

          <Text style={[styles.label, { color: colors.text }]}>
            {tr('Captain Name', 'कप्तान का नाम')}
          </Text>
          <View
            style={[
              styles.inputBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <User size={15} color={colors.muted} />
            <TextInput
              value={captainName}
              onChangeText={setCaptainName}
              placeholder={tr('Captain full name', 'कप्तान का पूरा नाम')}
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          <Text style={[styles.label, { color: colors.text }]}>
            {tr('Team Bio (Optional)', 'टीम विवरण (वैकल्पिक)')}
          </Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            multiline
            placeholder={tr(
              'Tell players about your squad, home ground, or achievements...',
              'अपनी टीम, होम ग्राउंड या उपलब्धियों के बारे में बताएं...'
            )}
            placeholderTextColor={colors.muted}
            style={[
              styles.textArea,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                marginTop: 4,
              },
            ]}
          >
            <ShieldCheck size={16} color={colors.brand} />
            <Text style={[styles.infoBannerText, { color: colors.muted, fontWeight: '500' }]}>
              {tr(
                'You will be added as the team manager. Invite players and set your lineup anytime.',
                'आप टीम मैनेजर के रूप में जुड़ेंगे। कभी भी खिलाड़ी जोड़ें और लाइनअप बनाएं।'
              )}
            </Text>
          </View>

          <Pressable
            disabled={submitting}
            onPress={() => void handleSubmit()}
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.brand },
              submitting && { opacity: 0.7 },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Users size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  {tr('Create Team', 'टीम बनाएं')}
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    padding: 16,
    gap: 10,
    paddingBottom: 36,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 4,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  heroSub: {
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  infoBannerText: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  input: {
    flex: 1,
    fontSize: 14,
  },
  plainInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    fontSize: 14,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  primaryBtn: {
    marginTop: 12,
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  successWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 14,
  },
  successIconBox: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  successSub: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
