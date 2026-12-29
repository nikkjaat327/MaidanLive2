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
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
  Trophy,
  User,
  Users,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { tournamentsApi } from '../../src/services/tournamentsApi';
import { extractApiError } from '../../src/api/client';
import { SPORT_KEYS } from '../../src/utils/formatters';

const FORMAT_OPTIONS = [
  'Knockout',
  'League',
  'Group + Knockout',
  'Round Robin',
] as const;

export default function CreateTournamentScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();

  const [name, setName] = useState('');
  const [sportType, setSportType] = useState<string>('Cricket');
  const [season, setSeason] = useState(String(new Date().getFullYear()));
  const [location, setLocation] = useState('');
  const [city, setCity] = useState(user?.city || '');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [format, setFormat] = useState<string>('Knockout');
  const [maxTeams, setMaxTeams] = useState('16');
  const [entryFee, setEntryFee] = useState('0');
  const [prizePool, setPrizePool] = useState('');
  const [organizerName, setOrganizerName] = useState(user?.name || '');
  const [organizerPhone, setOrganizerPhone] = useState(user?.phone || '');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const configQuery = useQuery({
    queryKey: ['tournaments', 'creation-config'],
    queryFn: () => tournamentsApi.getCreationConfig(),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (user) {
      setOrganizerName((prev) => prev || user.name || '');
      setOrganizerPhone((prev) => prev || user.phone || '');
      setCity((prev) => prev || user.city || '');
    }
  }, [user]);

  const handleSubmit = async () => {
    setError(null);
    if (!user) {
      router.push('/login');
      return;
    }
    if (!name.trim()) {
      setError('Tournament name is required.');
      return;
    }
    if (!location.trim()) {
      setError('Ground / Venue location is required.');
      return;
    }
    if (!organizerName.trim() || !organizerPhone.trim()) {
      setError('Organizer name and contact phone are required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        sportType,
        season: season.trim(),
        location: location.trim(),
        city: city.trim() || undefined,
        format,
        maxTeams: Number(maxTeams) > 0 ? Number(maxTeams) : undefined,
        entryFee: Number(entryFee) >= 0 ? Number(entryFee) : 0,
        prizePool: prizePool.trim() || undefined,
        organizerName: organizerName.trim(),
        organizerPhone: organizerPhone.trim(),
        description: description.trim() || undefined,
        rules: rules.trim() || undefined,
      };
      if (startDate.trim()) payload.startDate = startDate.trim();
      if (endDate.trim()) payload.endDate = endDate.trim();

      const res = await tournamentsApi.applyForTournament(payload);
      setSubmittedMessage(
        res?.message ||
          'Tournament application submitted! Admin will review and publish it shortly.'
      );
    } catch (err) {
      setError(
        extractApiError(err, 'Could not submit tournament application.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedMessage) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.bg }]}
        edges={['bottom']}
      >
        <Stack.Screen options={{ title: 'Tournament Submitted' }} />
        <View style={styles.successWrap}>
          <View
            style={[styles.successIconBox, { backgroundColor: colors.emeraldSoft }]}
          >
            <CheckCircle2 size={40} color={colors.emerald} />
          </View>
          <Text style={[styles.successTitle, { color: colors.text }]}>
            Application Received!
          </Text>
          <Text style={[styles.successSub, { color: colors.muted }]}>
            {submittedMessage}
          </Text>
          <Pressable
            onPress={() => router.replace('/(tabs)')}
            style={[styles.primaryBtn, { backgroundColor: colors.brand, width: '100%' }]}
          >
            <Text style={styles.primaryBtnText}>Back to Home</Text>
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
      <Stack.Screen options={{ title: 'Create Tournament' }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Intro Card */}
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
              <Trophy size={22} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.heroTitle, { color: colors.text }]}>
                Host a Tournament
              </Text>
              <Text style={[styles.heroSub, { color: colors.textBody }]}>
                Submit your tournament details for admin verification and live scoring setup.
              </Text>
            </View>
          </View>

          {configQuery.data?.feeEnabled && configQuery.data.feeAmount > 0 ? (
            <View
              style={[
                styles.infoBanner,
                { backgroundColor: colors.amberSoft, borderColor: colors.amber },
              ]}
            >
              <ShieldCheck size={16} color={colors.amber} />
              <Text style={[styles.infoBannerText, { color: colors.text }]}>
                Listing fee: {configQuery.data.currency}{' '}
                {configQuery.data.feeAmount}. {configQuery.data.instructions || ''}
              </Text>
            </View>
          ) : null}

          {!user ? (
            <Pressable
              onPress={() => router.push('/login')}
              style={[
                styles.infoBanner,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <AlertTriangle size={16} color={colors.dangerText} />
              <Text style={[styles.infoBannerText, { color: colors.dangerText }]}>
                Please sign in first to submit a tournament application.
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

          {/* Tournament Name */}
          <Text style={[styles.label, { color: colors.text }]}>Tournament Name *</Text>
          <View
            style={[
              styles.inputBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Trophy size={16} color={colors.muted} />
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Saharanpur Premier Cup 2026"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          {/* Sport Selection */}
          <Text style={[styles.label, { color: colors.text }]}>Sport *</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {[...SPORT_KEYS, 'Other'].map((sp) => {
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

          {/* Format Selection */}
          <Text style={[styles.label, { color: colors.text }]}>Format</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {FORMAT_OPTIONS.map((fmt) => {
              const active = format === fmt;
              return (
                <Pressable
                  key={fmt}
                  onPress={() => setFormat(fmt)}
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
                    {fmt}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Location & City */}
          <Text style={[styles.label, { color: colors.text }]}>
            Ground / Venue Location *
          </Text>
          <View
            style={[
              styles.inputBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <MapPin size={16} color={colors.muted} />
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Ground name, village/area, district"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.label, { color: colors.text }]}>City</Text>
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="City"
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
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.label, { color: colors.text }]}>Season</Text>
              <TextInput
                value={season}
                onChangeText={setSeason}
                placeholder="2026"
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
            </View>
          </View>

          {/* Dates */}
          <View style={styles.twoCol}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                Start Date (YYYY-MM-DD)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Calendar size={15} color={colors.muted} />
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="2026-12-30"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                End Date (YYYY-MM-DD)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Calendar size={15} color={colors.muted} />
                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="2027-01-05"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>
          </View>

          {/* Capacity & Fee */}
          <View style={styles.twoCol}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.label, { color: colors.text }]}>Max Teams</Text>
              <View
                style={[
                  styles.inputBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Users size={15} color={colors.muted} />
                <TextInput
                  value={maxTeams}
                  onChangeText={setMaxTeams}
                  keyboardType="numeric"
                  placeholder="16"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                Entry Fee (INR)
              </Text>
              <TextInput
                value={entryFee}
                onChangeText={setEntryFee}
                keyboardType="numeric"
                placeholder="0"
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
            </View>
          </View>

          <Text style={[styles.label, { color: colors.text }]}>Prize Pool</Text>
          <TextInput
            value={prizePool}
            onChangeText={setPrizePool}
            placeholder="e.g. ₹51,000 + Trophy"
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

          {/* Organizer Info */}
          <Text style={[styles.label, { color: colors.text }]}>Organizer Name *</Text>
          <View
            style={[
              styles.inputBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <User size={16} color={colors.muted} />
            <TextInput
              value={organizerName}
              onChangeText={setOrganizerName}
              placeholder="Organizer full name"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          <Text style={[styles.label, { color: colors.text }]}>
            Organizer Phone *
          </Text>
          <View
            style={[
              styles.inputBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Phone size={16} color={colors.muted} />
            <TextInput
              value={organizerPhone}
              onChangeText={setOrganizerPhone}
              keyboardType="phone-pad"
              placeholder="10-digit mobile number"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          <Text style={[styles.label, { color: colors.text }]}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            placeholder="Highlights, eligibility, ground details..."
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

          <Text style={[styles.label, { color: colors.text }]}>
            Rules (Optional)
          </Text>
          <TextInput
            value={rules}
            onChangeText={setRules}
            multiline
            placeholder="Overs, ball type, player limit, etc."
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
                <Trophy size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  Submit Tournament Application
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
