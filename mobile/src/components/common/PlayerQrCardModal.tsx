import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import Svg, { Rect } from 'react-native-svg';
import { BadgeCheck, Check, Copy, Download, Share2, Shield, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

/* =========================================================================
 * Compact ISO/IEC 18004 QR Code Generator (Byte Mode, ECC Level L, V1–V5)
 * Zero external dependencies — renders cleanly via react-native-svg.
 * ========================================================================= */

const VERSION_SPECS = [
  // [version, size, totalDataCodewords, ecCodewords, alignCenters]
  { v: 1, size: 21, dataBytes: 19, ecBytes: 7, align: [] as number[] },
  { v: 2, size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
  { v: 3, size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
  { v: 4, size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
  { v: 5, size: 37, dataBytes: 108, ecBytes: 26, align: [6, 30] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Array<number>(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.shift();
    rem.push(0);
    for (let i = 0; i < ecLen; i++) {
      rem[i] ^= gfMul(gen[i + 1], factor);
    }
  }
  return rem;
}

function utf8Bytes(str: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      out.push(code);
    } else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return out;
}

function computeFormatBits(maskId: number): number {
  // ECC Level L = 01
  const data = (0b01 << 3) | maskId;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function maskCondition(maskId: number, r: number, c: number): boolean {
  switch (maskId) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function encodeQrMatrix(input: string): boolean[][] {
  const bytes = utf8Bytes(input);
  const spec =
    VERSION_SPECS.find((s) => bytes.length + 2 <= s.dataBytes) ||
    VERSION_SPECS[VERSION_SPECS.length - 1];
  const payload = bytes.slice(0, spec.dataBytes - 2);

  // Build bit stream: mode (0100), byte count (8 bits), data, terminator, padding
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  const maxBits = spec.dataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataCw.push(byte);
  }
  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (dataCw.length < spec.dataBytes) {
    dataCw.push(pads[padIdx % 2]);
    padIdx++;
  }

  const ecCw = rsEncode(dataCw, spec.ecBytes);
  const allCw = [...dataCw, ...ecCw];
  const stream: number[] = [];
  for (const cw of allCw) {
    for (let i = 7; i >= 0; i--) stream.push((cw >> i) & 1);
  }

  const n = spec.size;
  const base: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const reserved: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));

  const setModule = (r: number, c: number, val: boolean) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    base[r][c] = val;
    reserved[r][c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (tr: number, tc: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const nr = tr + r;
        const nc = tc + c;
        if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue;
        const inBorder = r === -1 || r === 7 || c === -1 || c === 7;
        const dark =
          !inBorder &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setModule(nr, nc, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Alignment patterns
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === n - 7) || (ar === n - 7 && ac === 6)) {
        continue;
      }
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const dark = Math.max(Math.abs(r), Math.abs(c)) === 2 || (r === 0 && c === 0);
          setModule(ar + r, ac + c, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    if (!reserved[6][i]) setModule(6, i, i % 2 === 0);
    if (!reserved[i][6]) setModule(i, 6, i % 2 === 0);
  }

  // Dark module
  setModule(4 * spec.v + 9, 8, true);

  // Reserve format info areas
  for (let i = 0; i <= 8; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }
  for (let i = n - 8; i < n; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }

  // Place data bits zig-zag
  let bitPtr = 0;
  let goingUp = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = goingUp ? n - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (reserved[r][c]) continue;
        base[r][c] = bitPtr < stream.length ? stream[bitPtr++] === 1 : false;
      }
    }
    goingUp = !goingUp;
  }

  // Evaluate mask penalty for masks 0..7 and pick best
  const applyMask = (maskId: number): boolean[][] => {
    const mat = base.map((row) => row.slice());
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!reserved[r][c] && maskCondition(maskId, r, c)) {
          mat[r][c] = !mat[r][c];
        }
      }
    }
    const fmt = computeFormatBits(maskId);
    for (let i = 0; i <= 5; i++) mat[8][i] = Boolean((fmt >> i) & 1);
    mat[8][7] = Boolean((fmt >> 6) & 1);
    mat[8][8] = Boolean((fmt >> 7) & 1);
    mat[7][8] = Boolean((fmt >> 8) & 1);
    for (let i = 9; i < 15; i++) mat[14 - i][8] = Boolean((fmt >> i) & 1);

    for (let i = 0; i < 8; i++) mat[n - 1 - i][8] = Boolean((fmt >> i) & 1);
    for (let i = 8; i < 15; i++) mat[8][n - 15 + i] = Boolean((fmt >> i) & 1);
    return mat;
  };

  let bestMat = applyMask(0);
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const mat = applyMask(m);
    let penalty = 0;
    // Rule 1: runs of same color
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
        } else {
          if (run >= 5) penalty += run - 2;
          run = 1;
        }
      }
      if (run >= 5) penalty += run - 2;
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) {
          run++;
        } else {
          if (run >= 5) penalty += run - 2;
          run = 1;
        }
      }
      if (run >= 5) penalty += run - 2;
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }
    if (penalty < bestScore) {
      bestScore = penalty;
      bestMat = mat;
    }
  }
  return bestMat;
}

export function PlayerQrCardModal({
  visible,
  playerName,
  uniquePlayerId,
  sport,
  isVerified,
  shareUrl,
  onClose,
}: {
  visible: boolean;
  playerName: string;
  uniquePlayerId?: string | null;
  sport?: string | null;
  isVerified?: boolean;
  shareUrl?: string | null;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const toast = useToast();
  const svgRef = useRef<Svg | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const qrValue = (shareUrl || '').trim() || `MLP:${uniquePlayerId || playerName}`;
  const matrix = useMemo(() => encodeQrMatrix(qrValue), [qrValue]);
  const quiet = 3;
  const total = matrix.length + quiet * 2;
  const svgSize = 220;
  const cell = svgSize / total;

  const handleCopyId = async () => {
    const value = (uniquePlayerId || shareUrl || '').trim();
    if (!value) return;
    try {
      await Clipboard.setStringAsync(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title: playerName,
        message: [
          `${playerName}${uniquePlayerId ? ` (${uniquePlayerId})` : ''} — MaidanLive Official Player ID`,
          shareUrl || '',
        ]
          .filter(Boolean)
          .join('\n'),
      });
    } catch {
      // Dismissed
    }
  };

  const handleSavePng = async () => {
    if (saving) return;
    if (Platform.OS === 'web') {
      toast.showToast(
        tr('QR download works in the mobile app.', 'QR डाउनलोड मोबाइल ऐप में उपलब्ध है।'),
        'info'
      );
      return;
    }
    const instance = svgRef.current as (Svg & { toDataURL?: (cb: (data: string) => void) => void }) | null;
    if (!instance?.toDataURL) {
      toast.showToast(tr('Unable to export QR image.', 'QR इमेज एक्सपोर्ट नहीं हो सकी।'), 'err');
      return;
    }
    setSaving(true);
    try {
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (perm.status !== 'granted') {
        toast.showToast(
          tr('Gallery permission required to save QR.', 'QR सेव करने के लिए गैलरी अनुमति दें।'),
          'err'
        );
        setSaving(false);
        return;
      }
      const base64 = await new Promise<string>((resolve) => {
        instance.toDataURL?.((data: string) => resolve(data || ''));
      });
      if (!base64) {
        throw new Error('empty_qr_data');
      }
      const safeName = (uniquePlayerId || playerName || 'maidanlive')
        .replace(/[^A-Za-z0-9_-]/g, '_')
        .slice(0, 32);
      const fileUri = `${FileSystem.cacheDirectory}qr_${safeName}_${Date.now()}.png`;
      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await MediaLibrary.saveToLibraryAsync(fileUri);
      toast.showToast(tr('QR saved to gallery.', 'QR गैलरी में सेव हो गया।'), 'ok');
    } catch {
      toast.showToast(tr('Failed to save QR image.', 'QR इमेज सेव नहीं हो सकी।'), 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
          onPress={() => {}}
        >
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Shield size={16} color={colors.emerald} />
              <Text style={[styles.eyebrow, { color: colors.emerald }]}>
                {tr('OFFICIAL PLAYER QR', 'आधिकारिक खिलाड़ी QR')}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={8}
            >
              <X size={17} color={colors.textBody} />
            </Pressable>
          </View>

          <View style={styles.nameBlock}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {playerName}
              </Text>
              {isVerified ? <BadgeCheck size={18} color={colors.brand} /> : null}
            </View>
            {sport ? (
              <Text style={[styles.sport, { color: colors.muted }]}>{sport}</Text>
            ) : null}
          </View>

          <View style={styles.qrFrame}>
            <Svg
              ref={(node) => {
                svgRef.current = node;
              }}
              width={svgSize}
              height={svgSize}
              viewBox={`0 0 ${svgSize} ${svgSize}`}
            >
              <Rect x={0} y={0} width={svgSize} height={svgSize} fill="#FFFFFF" rx={8} />
              {matrix.map((row, r) =>
                row.map((dark, c) =>
                  dark ? (
                    <Rect
                      key={`${r}-${c}`}
                      x={(c + quiet) * cell}
                      y={(r + quiet) * cell}
                      width={cell + 0.15}
                      height={cell + 0.15}
                      fill="#0B1221"
                    />
                  ) : null
                )
              )}
            </Svg>
          </View>

          {uniquePlayerId ? (
            <View style={[styles.idPill, { backgroundColor: colors.emeraldSoft }]}>
              <Text style={[styles.idText, { color: colors.emerald }]}>{uniquePlayerId}</Text>
            </View>
          ) : null}

          <Text style={[styles.hint, { color: colors.muted }]}>
            {tr(
              'Scan this QR to verify player identity and career stats.',
              'खिलाड़ी की पहचान और करियर आँकड़े सत्यापित करने के लिए यह QR स्कैन करें।'
            )}
          </Text>

          <View style={{ flexDirection: 'row', gap: 8, width: '100%' }}>
            {uniquePlayerId ? (
              <Pressable
                onPress={() => void handleCopyId()}
                style={[
                  styles.shareBtn,
                  {
                    flex: 1,
                    backgroundColor: colors.surfaceMuted,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                  },
                ]}
              >
                {copied ? (
                  <Check size={14} color={colors.emerald} />
                ) : (
                  <Copy size={14} color={colors.text} />
                )}
                <Text
                  style={[styles.shareText, { fontSize: 12.5, color: copied ? colors.emerald : colors.text }]}
                  numberOfLines={1}
                >
                  {copied ? tr('Copied', 'कॉपी हुआ') : tr('Copy ID', 'ID कॉपी')}
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => void handleSavePng()}
              disabled={saving}
              style={[
                styles.shareBtn,
                {
                  flex: 1,
                  backgroundColor: colors.surfaceMuted,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  opacity: saving ? 0.65 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Download size={14} color={colors.text} />
              )}
              <Text style={[styles.shareText, { fontSize: 12.5, color: colors.text }]} numberOfLines={1}>
                {tr('Save PNG', 'सेव करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleShare()}
              style={[styles.shareBtn, { flex: 1, backgroundColor: colors.brand }]}
            >
              <Share2 size={14} color="#FFFFFF" />
              <Text style={[styles.shareText, { fontSize: 12.5 }]} numberOfLines={1}>
                {tr('Share', 'शेयर')}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBlock: {
    alignItems: 'center',
    gap: 2,
  },
  name: {
    fontSize: 19,
    fontWeight: '800',
  },
  sport: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 6,
  },
  idPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  idText: {
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 0.5,
  },
  hint: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    paddingHorizontal: 6,
  },
  shareBtn: {
    width: '100%',
    height: 44,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 2,
  },
  shareText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
