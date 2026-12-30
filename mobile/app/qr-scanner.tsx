import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import {
  ArrowLeft,
  Camera,
  Flashlight,
  FlashlightOff,
  QrCode,
  Search,
} from 'lucide-react-native';
import { useLanguage } from '../src/context/LanguageContext';
import { useToast } from '../src/context/ToastContext';
import { COLORS } from '../src/theme/colors';
import { triggerLightHaptic } from '../src/utils/haptics';

function resolveMaidanRouteFromQr(raw: string): string | null {
  const clean = (raw || '').trim();
  if (!clean) return null;

  // Direct MaidanLive Player ID format (e.g. MLP-1234567)
  if (/^MLP-[A-Z0-9-]{4,}$/i.test(clean)) {
    return `/players/id/${encodeURIComponent(clean.toUpperCase())}`;
  }

  // Known MaidanLive URL or deep-link path patterns
  const patterns: Array<{ regex: RegExp; build: (m: RegExpMatchArray) => string }> = [
    {
      regex: /\/players\/id\/([^/?#]+)/i,
      build: (m) => `/players/id/${encodeURIComponent(decodeURIComponent(m[1]))}`,
    },
    {
      regex: /\/verified-player\/([^/?#]+)/i,
      build: (m) => `/verified-player/${encodeURIComponent(decodeURIComponent(m[1]))}`,
    },
    {
      regex: /\/teams\/invite\/([^/?#]+)/i,
      build: (m) => `/teams/invite/${encodeURIComponent(decodeURIComponent(m[1]))}?qr=1`,
    },
    {
      regex: /\/groups\/invite\/([^/?#]+)/i,
      build: (m) => `/groups/invite/${encodeURIComponent(decodeURIComponent(m[1]))}`,
    },
    {
      regex: /\/match\/([^/?#]+)/i,
      build: (m) => `/match/${encodeURIComponent(decodeURIComponent(m[1]))}`,
    },
    {
      regex: /\/tournament\/([^/?#]+)/i,
      build: (m) => `/tournament/${encodeURIComponent(decodeURIComponent(m[1]))}`,
    },
    {
      regex: /\/teams\/([^/?#]+)/i,
      build: (m) => `/teams/${encodeURIComponent(decodeURIComponent(m[1]))}`,
    },
  ];

  for (const p of patterns) {
    const match = clean.match(p.regex);
    if (match?.[1]) return p.build(match);
  }

  return null;
}

export default function QrScannerScreen() {
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const handledRef = useRef(false);

  const handleOpenCode = useCallback(
    (raw: string) => {
      const target = resolveMaidanRouteFromQr(raw);
      if (!target) {
        showToast(
          tr(
            'Unrecognized QR code. Scan a MaidanLive Player ID or invite code.',
            'यह मान्य MaidanLive QR कोड नहीं है।'
          ),
          'err'
        );
        setTimeout(() => {
          handledRef.current = false;
        }, 1600);
        return;
      }
      triggerLightHaptic();
      router.replace(target as never);
    },
    [showToast, tr]
  );

  const onBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      if (handledRef.current) return;
      handledRef.current = true;
      handleOpenCode(result.data || '');
    },
    [handleOpenCode]
  );

  const handleManualSubmit = useCallback(() => {
    const trimmed = manualInput.trim();
    if (!trimmed) return;
    handleOpenCode(trimmed);
  }, [manualInput, handleOpenCode]);

  const isWeb = Platform.OS === 'web';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.iconBtn}
          accessibilityLabel={tr('Go back', 'वापस जाएं')}
        >
          <ArrowLeft size={20} color="#FFFFFF" />
        </Pressable>
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>{tr('Scan QR Code', 'QR कोड स्कैन करें')}</Text>
          <Text style={styles.sub}>
            {tr(
              'Player ID · Team Invite · Group Invite · Match',
              'प्लेयर ID · टीम आमंत्रण · ग्रुप · मैच'
            )}
          </Text>
        </View>
        {!isWeb && permission?.granted ? (
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setTorch((t) => !t);
            }}
            style={[styles.iconBtn, torch && styles.iconBtnActive]}
            accessibilityLabel={tr('Toggle flashlight', 'फ्लैशलाइट चालू/बंद करें')}
          >
            {torch ? (
              <FlashlightOff size={18} color="#FFFFFF" />
            ) : (
              <Flashlight size={18} color="#FFFFFF" />
            )}
          </Pressable>
        ) : (
          <View style={styles.iconBtnPlaceholder} />
        )}
      </View>

      {/* Camera View */}
      <View style={styles.cameraStage}>
        {isWeb ? (
          <View style={styles.stateBox}>
            <QrCode size={40} color={COLORS.brand} />
            <Text style={styles.stateTitle}>
              {tr('Use Expo Go on phone to scan QR', 'QR स्कैन करने के लिए फ़ोन पर ऐप खोलें')}
            </Text>
            <Text style={styles.stateDesc}>
              {tr(
                'You can still enter a Player ID or invite link below.',
                'आप नीचे प्लेयर ID या लिंक भी दर्ज कर सकते हैं।'
              )}
            </Text>
          </View>
        ) : !permission ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="small" color={COLORS.brand} />
          </View>
        ) : !permission.granted ? (
          <View style={styles.stateBox}>
            <Camera size={40} color={COLORS.brand} />
            <Text style={styles.stateTitle}>
              {tr('Camera Access Needed', 'कैमरा अनुमति ज़रूरी है')}
            </Text>
            <Text style={styles.stateDesc}>
              {tr(
                'Allow camera permission to scan verified Player IDs and Team invite QR codes.',
                'प्लेयर ID और टीम इनवाइट QR स्कैन करने के लिए कैमरा अनुमति दें।'
              )}
            </Text>
            <Pressable
              onPress={() => void requestPermission()}
              style={styles.grantBtn}
            >
              <Text style={styles.grantBtnText}>
                {tr('Allow Camera', 'कैमरा चालू करें')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onBarcodeScanned}
            />
            <View pointerEvents="none" style={styles.reticleOverlay}>
              <View style={styles.reticleFrame}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
              </View>
              <Text style={styles.reticleHint}>
                {tr('Align QR code inside the frame', 'QR कोड को फ्रेम के अंदर रखें')}
              </Text>
            </View>
          </>
        )}
      </View>

      {/* Manual Entry Fallback */}
      <View style={styles.manualBox}>
        <Text style={styles.manualLabel}>
          {tr('Or enter Player ID / Invite Link', 'या प्लेयर ID / लिंक दर्ज करें')}
        </Text>
        <View style={styles.manualRow}>
          <Search size={16} color="#94A3B8" />
          <TextInput
            value={manualInput}
            onChangeText={setManualInput}
            placeholder="MLP-XXXXXXX"
            placeholderTextColor="#64748B"
            style={styles.manualInput}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={handleManualSubmit}
          />
          <Pressable
            onPress={handleManualSubmit}
            style={styles.goBtn}
            accessibilityLabel={tr('Open code', 'खोलें')}
          >
            <Text style={styles.goBtnText}>{tr('Open', 'खोलें')}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const CORNER_SIZE = 26;
const CORNER_WIDTH = 4;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTextWrap: {
    flex: 1,
    gap: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  sub: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15,23,42,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  iconBtnPlaceholder: {
    width: 38,
    height: 38,
  },
  cameraStage: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.24)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stateBox: {
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  stateTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  stateDesc: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  grantBtn: {
    marginTop: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  grantBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  reticleOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    backgroundColor: 'rgba(2,6,23,0.24)',
  },
  reticleFrame: {
    width: 230,
    height: 230,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: COLORS.brand,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderTopLeftRadius: 10,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderTopRightRadius: 10,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderBottomLeftRadius: 10,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderBottomRightRadius: 10,
  },
  reticleHint: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    backgroundColor: 'rgba(2,6,23,0.72)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    overflow: 'hidden',
  },
  manualBox: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 92,
    gap: 8,
  },
  manualLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  manualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.28)',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  manualInput: {
    flex: 1,
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  goBtn: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  goBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
