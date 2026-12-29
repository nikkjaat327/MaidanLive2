import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Crosshair, MapPin, Navigation, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNearMe } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';

interface PlaceSuggestion {
  id: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  latitude: number;
  longitude: number;
}

const RADIUS_PRESETS: Array<{ labelEn: string; labelHi: string; value: number | null }> = [
  { labelEn: 'Any km', labelHi: 'सभी किमी', value: null },
  { labelEn: '10 km', labelHi: '10 किमी', value: 10 },
  { labelEn: '25 km', labelHi: '25 किमी', value: 25 },
  { labelEn: '50 km', labelHi: '50 किमी', value: 50 },
  { labelEn: '100 km', labelHi: '100 किमी', value: 100 },
];

function joinUniqueParts(parts: Array<string | undefined | null>, max = 3): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of parts) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= max) break;
  }
  return out.join(', ');
}

async function reverseGeocodeCoords(lat: number, lng: number): Promise<string> {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        String(lat)
      )}&lon=${encodeURIComponent(String(lng))}&zoom=18&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (resp.ok) {
      const data = (await resp.json()) as {
        name?: string;
        display_name?: string;
        address?: Record<string, string | undefined>;
      };
      const addr = data?.address || {};
      const villageOrArea =
        addr.village ||
        addr.hamlet ||
        addr.isolated_dwelling ||
        addr.neighbourhood ||
        addr.suburb ||
        addr.quarter ||
        addr.residential ||
        addr.locality ||
        addr.amenity ||
        '';
      const cityPart =
        addr.town ||
        addr.city ||
        addr.city_district ||
        addr.state_district ||
        addr.county ||
        '';
      const joined = joinUniqueParts([villageOrArea, cityPart, addr.state], 3);
      if (joined) return joined;
      if (data?.display_name) {
        const cleaned = data.display_name
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s && !/^\d{5,6}$/.test(s))
          .slice(0, 3);
        if (cleaned.length) return joinUniqueParts(cleaned, 3);
      }
    }
  } catch {
    // Fallback below
  }

  try {
    const resp = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        String(lat)
      )}&longitude=${encodeURIComponent(String(lng))}&localityLanguage=en`,
      { headers: { Accept: 'application/json' } }
    );
    if (resp.ok) {
      const bdc = (await resp.json()) as {
        locality?: string;
        city?: string;
        principalSubdivision?: string;
      };
      const joined = joinUniqueParts(
        [bdc.locality, bdc.city, bdc.principalSubdivision],
        3
      );
      if (joined) return joined;
    }
  } catch {
    // Fallback to coords
  }

  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

async function fetchSuggestions(query: string): Promise<PlaceSuggestion[]> {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        query
      )}&limit=6&addressdetails=1&countrycodes=in`,
      { headers: { Accept: 'application/json' } }
    );
    if (!resp.ok) return [];
    const list = (await resp.json()) as Array<{
      place_id: number | string;
      display_name: string;
      lat: string;
      lon: string;
      address?: Record<string, string | undefined>;
    }>;
    return (list || [])
      .map((item) => {
        const addr = item.address || {};
        const primary =
          addr.village ||
          addr.hamlet ||
          addr.suburb ||
          addr.neighbourhood ||
          addr.town ||
          addr.city ||
          item.display_name.split(',')[0]?.trim() ||
          '';
        const secondary = joinUniqueParts(
          [addr.city || addr.town || addr.county || addr.state_district, addr.state],
          2
        );
        const shortLabel = joinUniqueParts(
          [primary, addr.city || addr.town || addr.state_district],
          2
        );
        return {
          id: String(item.place_id),
          label: item.display_name,
          shortLabel: shortLabel || primary,
          subtitle: secondary,
          latitude: Number(item.lat),
          longitude: Number(item.lon),
        };
      })
      .filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude) && s.shortLabel);
  } catch {
    return [];
  }
}

async function getCurrentDeviceCoords(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    const geo =
      typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo || typeof geo.getCurrentPosition !== 'function') {
      reject(
        new Error(
          'GPS is not available in this runtime. Please search your village, area, or city below.'
        )
      );
      return;
    }
    geo.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        reject(
          new Error(
            err?.code === 1
              ? 'Location permission denied. Enable location access or search your area below.'
              : 'Unable to detect exact GPS location. Please try again or search manually.'
          )
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  });
}

export function NearMeModal() {
  const { colors, isDark } = useTheme();
  const { isHi, tr } = useLanguage();
  const { pref, isActive, pickerOpen, closePicker, setPreference, clearPreference } =
    useNearMe();
  const { showToast } = useToast();

  const [cityInput, setCityInput] = useState(pref.city || '');
  const [radiusInput, setRadiusInput] = useState(pref.radiusKm ? String(pref.radiusKm) : '');
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [loadingSug, setLoadingSug] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const pickedRef = useRef<{ label: string; lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (pickerOpen) {
      setCityInput(pref.city || '');
      setRadiusInput(pref.radiusKm ? String(pref.radiusKm) : '');
      setFeedbackError(null);
      setSuggestions([]);
    }
  }, [pickerOpen, pref.city, pref.radiusKm]);

  useEffect(() => {
    if (!pickerOpen) return;
    const q = cityInput.trim();
    if (
      q.length < 2 ||
      (pref.city && q.toLowerCase() === pref.city.toLowerCase()) ||
      (pickedRef.current && pickedRef.current.label.toLowerCase() === q.toLowerCase())
    ) {
      setSuggestions([]);
      setLoadingSug(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoadingSug(true);
      void fetchSuggestions(q)
        .then((list) => {
          if (!cancelled) setSuggestions(list);
        })
        .finally(() => {
          if (!cancelled) setLoadingSug(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pickerOpen, cityInput, pref.city]);

  const parseRadius = (raw: string): number | null => {
    const clean = raw.trim();
    if (!clean) return null;
    const n = Number(clean);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.round(n * 10) / 10;
  };

  const handleUseCurrentLocation = async () => {
    setFeedbackError(null);
    setSuggestions([]);
    setLocating(true);
    try {
      const { lat, lng } = await getCurrentDeviceCoords();
      const label = await reverseGeocodeCoords(lat, lng);
      const radiusKm = parseRadius(radiusInput);
      pickedRef.current = { label, lat, lng };
      setCityInput(label);
      setPreference({
        city: label,
        lat,
        lng,
        radiusKm,
        useCurrentLocation: true,
      });
      showToast(
        tr(`Location set: ${label}`, `स्थान सेट हो गया: ${label}`),
        'ok',
        3200
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : tr('Unable to detect your location.', 'आपका स्थान पता नहीं चल सका।');
      setFeedbackError(msg);
    } finally {
      setLocating(false);
    }
  };

  const handlePickSuggestion = (item: PlaceSuggestion) => {
    const label = item.shortLabel || item.label;
    pickedRef.current = { label, lat: item.latitude, lng: item.longitude };
    setCityInput(label);
    setSuggestions([]);
    setFeedbackError(null);
    setPreference({
      city: label,
      lat: item.latitude,
      lng: item.longitude,
      radiusKm: parseRadius(radiusInput),
      useCurrentLocation: false,
    });
  };

  const handlePresetRadius = (val: number | null) => {
    setRadiusInput(val ? String(val) : '');
    setFeedbackError(null);
    const trimmed = cityInput.trim();
    if (isActive || trimmed) {
      const keepingGps =
        pref.useCurrentLocation &&
        pref.lat !== null &&
        pref.lng !== null &&
        trimmed.toLowerCase() === pref.city.toLowerCase();
      setPreference({
        city: keepingGps ? pref.city : trimmed,
        radiusKm: val,
        ...(pickedRef.current &&
        !keepingGps &&
        pickedRef.current.label.toLowerCase() === trimmed.toLowerCase()
          ? { lat: pickedRef.current.lat, lng: pickedRef.current.lng }
          : {}),
        ...(keepingGps ? {} : { useCurrentLocation: false }),
      });
    }
  };

  const handleApply = async () => {
    setFeedbackError(null);
    const trimmed = cityInput.trim();
    const radiusKm = parseRadius(radiusInput);
    if (radiusInput.trim() && radiusKm === null) {
      setFeedbackError(
        tr(
          'Enter a valid radius greater than 0 km.',
          '0 किमी से अधिक की मान्य दूरी दर्ज करें।'
        )
      );
      return;
    }

    const keepingGps =
      pref.useCurrentLocation &&
      pref.lat !== null &&
      pref.lng !== null &&
      trimmed.toLowerCase() === pref.city.toLowerCase();

    if (keepingGps) {
      setPreference({ radiusKm });
      showToast(tr('Near Me updated.', 'मेरे पास अपडेट हो गया।'), 'ok', 2800);
      closePicker();
      return;
    }

    if (!trimmed) {
      if (radiusKm !== null) {
        setFeedbackError(
          tr(
            'Enter a location name or tap Use Current Location first.',
            'पहले स्थान का नाम दर्ज करें या वर्तमान GPS चुनें।'
          )
        );
        return;
      }
      clearPreference();
      closePicker();
      return;
    }

    setGeocoding(true);
    try {
      let lat: number | null = null;
      let lng: number | null = null;
      if (
        pickedRef.current &&
        pickedRef.current.label.toLowerCase() === trimmed.toLowerCase()
      ) {
        lat = pickedRef.current.lat;
        lng = pickedRef.current.lng;
      } else {
        const list = await fetchSuggestions(trimmed);
        if (list[0]) {
          lat = list[0].latitude;
          lng = list[0].longitude;
        }
      }
      setPreference({
        city: trimmed,
        lat,
        lng,
        radiusKm,
        useCurrentLocation: false,
      });
      showToast(
        tr(`Location set: ${trimmed}`, `स्थान सेट हो गया: ${trimmed}`),
        'ok',
        3000
      );
      closePicker();
    } finally {
      setGeocoding(false);
    }
  };

  const handleClear = () => {
    setFeedbackError(null);
    setCityInput('');
    setRadiusInput('');
    setSuggestions([]);
    pickedRef.current = null;
    clearPreference();
    showToast(tr('Location filter cleared.', 'स्थान फ़िल्टर हटाया गया।'), 'info', 2500);
    closePicker();
  };

  return (
    <Modal
      visible={pickerOpen}
      transparent
      animationType="fade"
      onRequestClose={closePicker}
    >
      <Pressable style={styles.backdrop} onPress={closePicker}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.kav}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.cardBody}
            >
              {/* Header */}
              <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    {tr('Find Sports Near You', 'अपने आस-पास के खेल खोजें')}
                  </Text>
                  <Text style={[styles.subtitle, { color: colors.muted }]}>
                    {tr(
                      'Filter by exact GPS location or area & km radius',
                      'सटीक GPS स्थान या क्षेत्र और किमी दूरी के आधार पर खोजें'
                    )}
                  </Text>
                </View>
                <Pressable
                  onPress={closePicker}
                  hitSlop={8}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                  accessibilityLabel={tr('Close Near Me options', 'बंद करें')}
                >
                  <X size={18} color={colors.muted} />
                </Pressable>
              </View>

              {/* Current GPS button */}
              <Pressable
                disabled={locating}
                onPress={() => void handleUseCurrentLocation()}
                style={[
                  styles.gpsBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16,185,129,0.16)'
                      : '#ECFDF5',
                    borderColor: isDark
                      ? 'rgba(16,185,129,0.38)'
                      : '#A7F3D0',
                  },
                  locating && { opacity: 0.7 },
                ]}
              >
                {locating ? (
                  <ActivityIndicator size="small" color={colors.emerald} />
                ) : (
                  <Crosshair size={16} color={colors.emerald} />
                )}
                <Text
                  style={[
                    styles.gpsBtnText,
                    { color: isDark ? '#6EE7B7' : '#065F46' },
                  ]}
                >
                  {locating
                    ? tr(
                        'Detecting exact GPS location...',
                        'सटीक GPS स्थान खोजा जा रहा है...'
                      )
                    : tr(
                        'Use Current Location (Exact GPS)',
                        'वर्तमान स्थान उपयोग करें (सटीक GPS)'
                      )}
                </Text>
              </Pressable>

              {/* Detected GPS chip */}
              {pref.useCurrentLocation && pref.city ? (
                <View
                  style={[
                    styles.detectedBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16,185,129,0.12)'
                        : '#ECFDF5',
                      borderColor: isDark
                        ? 'rgba(16,185,129,0.3)'
                        : '#A7F3D0',
                    },
                  ]}
                >
                  <Navigation size={14} color={colors.emerald} />
                  <Text
                    style={[
                      styles.detectedText,
                      { color: isDark ? '#A7F3D0' : '#064E3B' },
                    ]}
                  >
                    {pref.city}
                  </Text>
                </View>
              ) : null}

              {/* Search Input */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr(
                    'Search Location / Village / City',
                    'स्थान / गांव / क्षेत्र / शहर खोजें'
                  )}
                </Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    value={cityInput}
                    onChangeText={(val) => {
                      pickedRef.current = null;
                      setCityInput(val);
                    }}
                    placeholder={tr(
                      'e.g. Sector 62 Noida, Meerut, Pune...',
                      'जैसे सेक्टर 62 नोएडा, मेरठ, पुणे...'
                    )}
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.inputBg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                  {loadingSug ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.muted}
                      style={styles.inputSpinner}
                    />
                  ) : null}
                </View>

                {suggestions.length > 0 ? (
                  <View
                    style={[
                      styles.sugList,
                      {
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {suggestions.map((item, idx) => (
                      <Pressable
                        key={item.id}
                        onPress={() => handlePickSuggestion(item)}
                        style={[
                          styles.sugRow,
                          idx < suggestions.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: colors.border,
                          },
                        ]}
                      >
                        <MapPin size={14} color={colors.brand} style={{ marginTop: 2 }} />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[styles.sugTitle, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {item.shortLabel}
                          </Text>
                          {item.subtitle ? (
                            <Text
                              style={[styles.sugSub, { color: colors.muted }]}
                              numberOfLines={1}
                            >
                              {item.subtitle}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>

              {/* Radius */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr(
                    'Radius Area (km) — Enter Any Distance',
                    'दूरी सीमा (किमी) — कोई भी दूरी दर्ज करें'
                  )}
                </Text>
                <View style={styles.radiusRow}>
                  <TextInput
                    value={radiusInput}
                    onChangeText={setRadiusInput}
                    keyboardType="numeric"
                    placeholder={tr(
                      'Any km (e.g. 15, 45, 120)',
                      'कोई भी किमी (जैसे 15, 45, 120)'
                    )}
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        backgroundColor: colors.inputBg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                  <Text style={[styles.kmText, { color: colors.muted }]}>km</Text>
                </View>

                <View style={styles.presetRow}>
                  {RADIUS_PRESETS.map((preset) => {
                    const selected =
                      preset.value === null
                        ? !radiusInput.trim()
                        : Number(radiusInput) === preset.value;
                    return (
                      <Pressable
                        key={preset.labelEn}
                        onPress={() => handlePresetRadius(preset.value)}
                        style={[
                          styles.presetChip,
                          selected
                            ? {
                                backgroundColor: isDark ? colors.brand : '#0F172A',
                                borderColor: isDark ? colors.brand : '#0F172A',
                              }
                            : {
                                backgroundColor: colors.surfaceMuted,
                                borderColor: colors.border,
                              },
                        ]}
                      >
                        <Text
                          style={[
                            styles.presetText,
                            { color: selected ? '#FFFFFF' : colors.textBody },
                          ]}
                        >
                          {isHi ? preset.labelHi : preset.labelEn}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {feedbackError ? (
                <View
                  style={[
                    styles.errorBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239,68,68,0.16)'
                        : '#FEF2F2',
                      borderColor: isDark
                        ? 'rgba(239,68,68,0.38)'
                        : '#FECACA',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.errorText,
                      { color: isDark ? '#FCA5A5' : '#B91C1C' },
                    ]}
                  >
                    {feedbackError}
                  </Text>
                </View>
              ) : null}

              {/* Footer */}
              <View
                style={[styles.footerRow, { borderTopColor: colors.border }]}
              >
                {isActive ? (
                  <Pressable
                    onPress={handleClear}
                    style={[
                      styles.clearBtn,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    <Text style={[styles.clearText, { color: colors.textBody }]}>
                      {tr('Clear', 'हटाएं')}
                    </Text>
                  </Pressable>
                ) : (
                  <View />
                )}
                <Pressable
                  disabled={geocoding}
                  onPress={() => void handleApply()}
                  style={[
                    styles.applyBtn,
                    { backgroundColor: colors.brand },
                    geocoding && { opacity: 0.6 },
                  ]}
                >
                  {geocoding ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : null}
                  <Text style={styles.applyText}>
                    {tr('Apply Near Me', 'मेरे पास लागू करें')}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  kav: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '88%',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 16,
  },
  cardBody: {
    padding: 18,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsBtn: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  gpsBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  detectedBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  detectedText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  inputSpinner: {
    position: 'absolute',
    right: 10,
  },
  sugList: {
    borderWidth: 1,
    borderRadius: 12,
    maxHeight: 190,
    overflow: 'hidden',
  },
  sugRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  sugTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sugSub: {
    fontSize: 11,
    marginTop: 1,
  },
  radiusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kmText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  clearBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  applyBtn: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  applyText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
});
