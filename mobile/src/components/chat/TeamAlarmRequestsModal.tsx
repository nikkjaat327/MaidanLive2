import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlarmClock,
  CheckCircle2,
  Clock3,
  Users,
  X,
  XCircle,
} from 'lucide-react-native';
import { resolveApiMediaUrl } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import {
  isNoteReminderExpired,
  notesApi,
  type TeamAlarmStatusDetail,
} from '../../services/notesApi';
import { getSocketClient } from '../../socket/client';
import { CachedImage } from '../common/CachedImage';

function formatLocalDateTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export interface TeamAlarmRequestsModalProps {
  visible: boolean;
  noteId: string | null;
  onClose: () => void;
  onResponded?: () => void;
}

export function TeamAlarmRequestsModal({
  visible,
  noteId,
  onClose,
  onResponded,
}: TeamAlarmRequestsModalProps) {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [detail, setDetail] = useState<TeamAlarmStatusDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [responding, setResponding] = useState(false);

  const loadDetail = useCallback(
    async (silent = false) => {
      if (!noteId) return;
      if (!silent) setLoading(true);
      setErrorText('');
      try {
        const data = await notesApi.getNoteStatus(noteId);
        setDetail(data);
      } catch (err: any) {
        if (!silent) {
          setErrorText(
            err?.response?.data?.message ||
              tr('Alarm request not available', 'अलार्म रिक्वेस्ट उपलब्ध नहीं है')
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [noteId, tr]
  );

  useEffect(() => {
    if (!visible || !noteId) {
      setDetail(null);
      setErrorText('');
      return;
    }
    void loadDetail(false);

    const socket = getSocketClient();
    const onUpdated = (payload: any) => {
      if (!payload?.noteId || payload.noteId === noteId) {
        void loadDetail(true);
      }
    };
    socket.on('note:reminder-updated', onUpdated);
    return () => {
      socket.off('note:reminder-updated', onUpdated);
    };
  }, [visible, noteId, loadDetail]);

  const handleRespond = useCallback(
    async (action: 'approve' | 'decline') => {
      if (!noteId) return;
      setResponding(true);
      try {
        await notesApi.respondToInvite(noteId, action);
        showToast(
          action === 'approve'
            ? tr(
                'Reminder set! This alarm will ring on your phone too.',
                'रिमाइंडर सेट हो गया! अब यह अलार्म आपके फ़ोन पर भी बजेगा।'
              )
            : tr('Alarm request rejected.', 'अलार्म रिक्वेस्ट रिजेक्ट कर दी गई।'),
          'ok'
        );
        await loadDetail(true);
        onResponded?.();
      } catch (err: any) {
        showToast(
          err?.response?.data?.message || tr('Action failed', 'कार्रवाई पूरी नहीं हो सकी'),
          'err'
        );
        if (err?.response?.status === 409) {
          await loadDetail(true);
        }
      } finally {
        setResponding(false);
      }
    },
    [noteId, loadDetail, onResponded, showToast, tr]
  );

  const expired = isNoteReminderExpired(detail?.reminderAt);
  const recipients = detail?.recipients || [];
  const approvedCount = recipients.filter((r) => r.status === 'approved').length;
  const declinedCount = recipients.filter((r) => r.status === 'declined').length;
  const pendingCount = recipients.filter((r) => r.status === 'pending' && !expired).length;

  const myEntry = recipients.find((r) => r.userId === user?.id);
  const canRespond = Boolean(myEntry && myEntry.status === 'pending' && !expired);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#111622' : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.headerIcon, { backgroundColor: `${colors.brand}1C` }]}>
                <AlarmClock size={18} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
                  {tr('Alarm Requests', 'अलार्म रिक्वेस्ट')}
                </Text>
                <Text style={[styles.headerSub, { color: colors.muted }]} numberOfLines={1}>
                  {detail?.groupName || tr('Team Group', 'टीम ग्रुप')}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surface }]}
            >
              <X size={18} color={colors.text} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={colors.brand} />
            </View>
          ) : errorText ? (
            <View style={styles.centerBox}>
              <Users size={36} color={colors.muted} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>{errorText}</Text>
            </View>
          ) : detail ? (
            <ScrollView contentContainerStyle={styles.body}>
              <View
                style={[
                  styles.infoCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderLeftColor: detail.color || colors.brand,
                  },
                ]}
              >
                <Text style={[styles.alarmTitle, { color: colors.text }]}>{detail.title}</Text>
                {detail.content ? (
                  <Text style={[styles.alarmDesc, { color: colors.muted }]}>{detail.content}</Text>
                ) : null}
                {detail.reminderAt ? (
                  <View style={styles.timeRow}>
                    <Clock3 size={13} color={expired ? colors.muted : colors.brand} />
                    <Text
                      style={[
                        styles.timeText,
                        { color: expired ? colors.muted : colors.text },
                      ]}
                    >
                      {formatLocalDateTime(detail.reminderAt)}
                      {expired ? ` • ${tr('Expired', 'समाप्त')}` : ''}
                    </Text>
                  </View>
                ) : null}
                {detail.owner ? (
                  <Text style={[styles.ownerText, { color: colors.muted }]}>
                    {tr('Sent by', 'भेजने वाले:')} {detail.owner.name}
                    {detail.owner.username ? ` (@${detail.owner.username})` : ''}
                  </Text>
                ) : null}
              </View>

              {/* Summary Counts */}
              <View style={styles.statsRow}>
                <View style={[styles.statBox, { backgroundColor: '#05966918' }]}>
                  <Text style={[styles.statNum, { color: '#059669' }]}>{approvedCount}</Text>
                  <Text style={[styles.statLabel, { color: colors.text }]}>
                    {tr('Approved', 'मंज़ूर')}
                  </Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: '#D9770618' }]}>
                  <Text style={[styles.statNum, { color: '#D97706' }]}>{pendingCount}</Text>
                  <Text style={[styles.statLabel, { color: colors.text }]}>
                    {tr('Pending', 'लंबित')}
                  </Text>
                </View>
                {declinedCount > 0 ? (
                  <View style={[styles.statBox, { backgroundColor: '#EF444418' }]}>
                    <Text style={[styles.statNum, { color: '#EF4444' }]}>{declinedCount}</Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>
                      {tr('Rejected', 'रिजेक्ट')}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Per-member Status List */}
              <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                {tr(`Members (${recipients.length})`, `सदस्य (${recipients.length})`)}
              </Text>
              <View style={{ gap: 8 }}>
                {recipients.map((r) => {
                  const displayName = r.user?.name || tr('Player', 'खिलाड़ी');
                  const avatarUri = r.user?.avatarUrl
                    ? resolveApiMediaUrl(r.user.avatarUrl) || r.user.avatarUrl
                    : '';
                  const isApproved = r.status === 'approved';
                  const isDeclined = r.status === 'declined';
                  const statusColor = isApproved
                    ? '#059669'
                    : isDeclined
                      ? '#EF4444'
                      : expired
                        ? colors.muted
                        : '#D97706';
                  const statusLabel = isApproved
                    ? tr('Approved', 'मंज़ूर')
                    : isDeclined
                      ? tr('Rejected', 'रिजेक्ट')
                      : expired
                        ? tr('Expired', 'समाप्त')
                        : tr('Pending', 'लंबित');

                  return (
                    <View
                      key={r.userId}
                      style={[
                        styles.memberRow,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <CachedImage
                        uri={avatarUri}
                        style={styles.avatar}
                        fallback={
                          <View
                            style={[
                              styles.avatarFallback,
                              { backgroundColor: `${colors.brand}22` },
                            ]}
                          >
                            <Text style={[styles.avatarInitials, { color: colors.brand }]}>
                              {getInitials(displayName)}
                            </Text>
                          </View>
                        }
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.memberName, { color: colors.text }]} numberOfLines={1}>
                          {displayName}
                          {r.userId === user?.id ? ` (${tr('You', 'आप')})` : ''}
                        </Text>
                        {r.user?.username ? (
                          <Text
                            style={[styles.memberHandle, { color: colors.muted }]}
                            numberOfLines={1}
                          >
                            @{r.user.username}
                          </Text>
                        ) : null}
                      </View>
                      <View
                        style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}
                      >
                        {isApproved ? (
                          <CheckCircle2 size={12} color={statusColor} />
                        ) : isDeclined ? (
                          <XCircle size={12} color={statusColor} />
                        ) : (
                          <Clock3 size={12} color={statusColor} />
                        )}
                        <Text style={[styles.statusText, { color: statusColor }]}>
                          {statusLabel}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          ) : null}

          {canRespond ? (
            <View
              style={[
                styles.footer,
                {
                  borderTopColor: colors.border,
                  backgroundColor: isDark ? '#111622' : '#FFFFFF',
                },
              ]}
            >
              <Pressable
                disabled={responding}
                onPress={() => void handleRespond('decline')}
                style={[
                  styles.declineBtn,
                  { borderColor: colors.border, opacity: responding ? 0.6 : 1 },
                ]}
              >
                <XCircle size={16} color="#EF4444" />
                <Text style={[styles.btnText, { color: '#EF4444' }]}>
                  {tr('Reject', 'रिजेक्ट')}
                </Text>
              </Pressable>
              <Pressable
                disabled={responding}
                onPress={() => void handleRespond('approve')}
                style={[
                  styles.approveBtn,
                  { backgroundColor: colors.brand, opacity: responding ? 0.6 : 1 },
                ]}
              >
                <AlarmClock size={16} color="#FFFFFF" />
                <Text style={[styles.btnText, { color: '#FFFFFF' }]}>
                  {tr('Set Reminder', 'रिमाइंडर सेट करें')}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.68)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 16.5, fontWeight: '800' },
  headerSub: { fontSize: 12, marginTop: 1 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBox: {
    paddingVertical: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyText: { fontSize: 13.5, fontWeight: '600', textAlign: 'center', paddingHorizontal: 24 },
  body: { padding: 16, gap: 12, paddingBottom: 28 },
  infoCard: {
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: 14,
    padding: 13,
    gap: 5,
  },
  alarmTitle: { fontSize: 16, fontWeight: '800' },
  alarmDesc: { fontSize: 13, lineHeight: 18 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  timeText: { fontSize: 12.5, fontWeight: '700' },
  ownerText: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statBox: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  statNum: { fontSize: 18, fontWeight: '800' },
  statLabel: { fontSize: 11.5, fontWeight: '700' },
  sectionLabel: { fontSize: 12, fontWeight: '800', marginTop: 2 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  avatar: { width: 38, height: 38, borderRadius: 19 },
  avatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: 13, fontWeight: '800' },
  memberName: { fontSize: 14, fontWeight: '700' },
  memberHandle: { fontSize: 11.5, marginTop: 1 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusText: { fontSize: 11, fontWeight: '800' },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
    borderTopWidth: 1,
  },
  declineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
  },
  approveBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
  },
  btnText: { fontSize: 13.5, fontWeight: '800' },
});
