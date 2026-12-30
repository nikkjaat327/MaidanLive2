import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Camera, Film, Sparkles, Upload, Video, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { reelsApi } from '../../services/reelsApi';
import { extractApiError } from '../../api/client';
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
  type PickedMediaAsset,
} from '../../utils/mediaPicker';
import { useSingleActiveForm } from '../../utils/formManager';

const SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'] as const;

const SKILL_TAGS_BY_SPORT: Record<string, string[]> = {
  Cricket: ['Yorker', 'Six', 'Cover Drive', 'Catch', 'Bowling Spell', 'Footwork'],
  Kabaddi: ['Dubki', 'Raid Escape', 'Ankle Hold', 'Dash', 'Super Tackle', 'Bonus'],
  Football: ['Dribble', 'Free Kick', 'Save', 'Header', 'Passing', 'Sprint'],
  Volleyball: ['Spike', 'Block', 'Jump Serve', 'Dig', 'Set', 'Drill'],
  Other: ['Speed', 'Strength', 'Agility', 'Highlights', 'Training'],
};

export function CreateReelModal({
  visible,
  mode = 'video',
  onClose,
  onCreated,
}: {
  visible: boolean;
  mode?: 'video' | 'drill';
  onClose: () => void;
  onCreated?: () => void;
}) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  useSingleActiveForm('create-reel', visible, onClose);

  const [asset, setAsset] = useState<PickedMediaAsset | null>(null);
  const [sportType, setSportType] = useState<string>('Cricket');
  const [skillTag, setSkillTag] = useState<string>('');
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setAsset(null);
    setSkillTag('');
    setCaption('');
    setError(null);
  };

  const handleClose = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const handlePick = async (source: 'library' | 'camera') => {
    setError(null);
    if (source === 'camera') {
      const res = await captureMediaWithCamera({ allowVideos: true });
      if (res.error) {
        setError(res.error);
        return;
      }
      if (!res.cancelled && res.asset) {
        if (res.asset.type !== 'video') {
          setError(tr('Please record a short video (max 60s).', 'कृपया एक छोटा वीडियो रिकॉर्ड करें (अधिकतम 60s)।'));
          return;
        }
        if (res.asset.durationSeconds && res.asset.durationSeconds > 62) {
          setError(tr('Reel video must be 60 seconds or shorter.', 'रील वीडियो 60 सेकंड या उससे छोटा होना चाहिए।'));
          return;
        }
        setAsset(res.asset);
      }
      return;
    }

    const res = await pickMediaFromLibrary({
      allowVideos: true,
      allowsMultiple: false,
    });
    if (res.error) {
      setError(res.error);
      return;
    }
    const picked = res.assets?.[0];
    if (!res.cancelled && picked) {
      if (picked.type !== 'video') {
        setError(tr('Please select a video file (MP4/MOV).', 'कृपया एक वीडियो फ़ाइल चुनें (MP4/MOV)।'));
        return;
      }
      if (picked.durationSeconds && picked.durationSeconds > 62) {
        setError(tr('Reel video must be 60 seconds or shorter.', 'रील वीडियो 60 सेकंड या उससे छोटा होना चाहिए।'));
        return;
      }
      setAsset(picked);
    }
  };

  const handlePublish = async () => {
    if (!asset) {
      setError(tr('Select or record a video first.', 'पहले वीडियो चुनें या रिकॉर्ड करें।'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const uploaded = await reelsApi.uploadReelVideo({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        durationSeconds: asset.durationSeconds ?? undefined,
      });
      await reelsApi.createReel({
        rawUrl: uploaded.rawUrl,
        publicId: uploaded.publicId,
        storageProvider: uploaded.storageProvider,
        thumbnailUrl: uploaded.thumbnailUrl,
        mimeType: uploaded.mimeType,
        bytes: uploaded.bytes,
        durationSeconds: uploaded.durationSeconds || asset.durationSeconds || 5,
        width: uploaded.width,
        height: uploaded.height,
        caption: caption.trim(),
        sportType,
        skillTag: skillTag || undefined,
      });
      showToast(
        tr('Skill Reel published!', 'स्किल रील प्रकाशित हो गई!'),
        'ok',
        3200
      );
      reset();
      onCreated?.();
      onClose();
    } catch (err) {
      setError(extractApiError(err, tr('Failed to publish reel.', 'रील अपलोड नहीं हो सकी।')));
    } finally {
      setBusy(false);
    }
  };

  const tags = SKILL_TAGS_BY_SPORT[sportType] || SKILL_TAGS_BY_SPORT.Other;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={handleClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
          onPress={() => {}}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.brandSoft }]}>
                {mode === 'drill' ? (
                  <Sparkles size={18} color={colors.brand} />
                ) : (
                  <Film size={18} color={colors.brand} />
                )}
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  {mode === 'drill'
                    ? tr('Add Skill Drill', 'स्किल ड्रिल जोड़ें')
                    : tr('Upload Skill Reel', 'स्किल रील अपलोड करें')}
                </Text>
                <Text style={[styles.sub, { color: colors.muted }]}>
                  {tr('Short sports video · Max 60s', 'छोटा खेल वीडियो · अधिकतम 60 सेकंड')}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={handleClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={8}
            >
              <X size={18} color={colors.textBody} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {/* Video Picker */}
            <View style={styles.pickerRow}>
              <Pressable
                onPress={() => void handlePick('library')}
                disabled={busy}
                style={[
                  styles.pickBtn,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <Upload size={18} color={colors.brand} />
                <Text style={[styles.pickBtnText, { color: colors.text }]}>
                  {tr('Pick Video', 'वीडियो चुनें')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void handlePick('camera')}
                disabled={busy}
                style={[
                  styles.pickBtn,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <Camera size={18} color={colors.brand} />
                <Text style={[styles.pickBtnText, { color: colors.text }]}>
                  {tr('Record', 'रिकॉर्ड करें')}
                </Text>
              </Pressable>
            </View>

            {asset ? (
              <View
                style={[
                  styles.selectedCard,
                  { backgroundColor: colors.brandSoft, borderColor: colors.brand },
                ]}
              >
                <Video size={20} color={colors.brand} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.selectedName, { color: colors.text }]} numberOfLines={1}>
                    {asset.name || 'selected-reel.mp4'}
                  </Text>
                  <Text style={[styles.selectedMeta, { color: colors.muted }]}>
                    {asset.durationSeconds ? `${Math.round(asset.durationSeconds)}s` : tr('Ready to upload', 'अपलोड के लिए तैयार')}
                  </Text>
                </View>
                <Pressable onPress={() => setAsset(null)} hitSlop={8}>
                  <X size={16} color={colors.muted} />
                </Pressable>
              </View>
            ) : null}

            {/* Sport */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textBody }]}>
                {tr('Sport', 'खेल')}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {SPORTS.map((sp) => {
                  const active = sportType === sp;
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => {
                        setSportType(sp);
                        setSkillTag('');
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.brand : colors.surfaceMuted,
                          borderColor: active ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textBody }]}>
                        {sp}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Skill Tag */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textBody }]}>
                {tr('Skill / Drill Tag', 'स्किल / ड्रिल टैग')}
              </Text>
              <View style={styles.wrapRow}>
                {tags.map((tg) => {
                  const active = skillTag === tg;
                  return (
                    <Pressable
                      key={tg}
                      onPress={() => setSkillTag(active ? '' : tg)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.brandSoft : colors.surfaceMuted,
                          borderColor: active ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: active ? colors.brand : colors.textBody }]}>
                        #{tg}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Caption */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textBody }]}>
                {tr('Caption', 'कैप्शन')}
              </Text>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder={tr('Describe this skill, drill or match moment...', 'इस स्किल, ड्रिल या मैच पल का वर्णन करें...')}
                placeholderTextColor={colors.muted}
                multiline
                maxLength={500}
                style={[
                  styles.textarea,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            {error ? (
              <Text style={[styles.errorText, { color: colors.dangerText }]}>{error}</Text>
            ) : null}

            <Pressable
              onPress={() => void handlePublish()}
              disabled={busy}
              style={[
                styles.publishBtn,
                { backgroundColor: colors.brand },
                busy && { opacity: 0.65 },
              ]}
            >
              {busy ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.publishText}>{tr('Uploading...', 'अपलोड हो रहा है...')}</Text>
                </>
              ) : (
                <>
                  <Film size={16} color="#FFFFFF" />
                  <Text style={styles.publishText}>{tr('Publish Reel', 'रील प्रकाशित करें')}</Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
  sub: { fontSize: 11.5, marginTop: 1 },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, gap: 14, paddingBottom: 28 },
  pickerRow: { flexDirection: 'row', gap: 10 },
  pickBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pickBtnText: { fontSize: 13.5, fontWeight: '700' },
  selectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  selectedName: { fontSize: 13, fontWeight: '700' },
  selectedMeta: { fontSize: 11.5, marginTop: 1 },
  field: { gap: 7 },
  label: { fontSize: 12.5, fontWeight: '700' },
  chipRow: { gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '700' },
  textarea: {
    minHeight: 84,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 13.5,
    textAlignVertical: 'top',
  },
  errorText: { fontSize: 12.5, fontWeight: '600' },
  publishBtn: {
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  publishText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
