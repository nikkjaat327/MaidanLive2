import { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export type ProfileInfoDocKey = 'help' | 'terms' | 'privacy' | null;

interface ProfileInfoModalProps {
  docKey: ProfileInfoDocKey;
  onClose: () => void;
}

export function ProfileInfoModal({ docKey, onClose }: ProfileInfoModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const content = useMemo(() => {
    if (docKey === 'help') {
      return {
        title: tr('Help & Support', 'सहायता और समर्थन'),
        paragraphs: [
          tr(
            'For player verification, team roster corrections, tournament enquiries, or academy listings, use the dedicated portal inside My Sports.',
            'प्लेयर सत्यापन, टीम रोस्टर सुधार, टूर्नामेंट पूछताछ या एकेडमी लिस्टिंग के लिए My Sports के अंदर संबंधित पोर्टल का उपयोग करें।'
          ),
          tr(
            'Account security issues or abusive content reports should be reported using the report option on any post, profile, or match chat.',
            'सुरक्षा समस्या या आपत्तिजनक सामग्री की रिपोर्ट करने के लिए पोस्ट, प्रोफ़ाइल या मैच चैट के रिपोर्ट विकल्प का उपयोग करें।'
          ),
        ],
      };
    }
    if (docKey === 'terms') {
      return {
        title: tr('Terms & Conditions', 'नियम और शर्तें'),
        paragraphs: [
          tr(
            'Users must provide accurate information for player ID verification, team registration, and tournament entries.',
            'प्लेयर आईडी सत्यापन, टीम पंजीकरण और टूर्नामेंट एंट्री के लिए सही जानकारी देना अनिवार्य है।'
          ),
          tr(
            'Broadcast, live scoring, and tournament organizer tools are restricted to authorized accounts. Unauthorized access attempts are rejected by the server.',
            'ब्रॉडकास्ट, लाइव स्कोरिंग और टूर्नामेंट ऑर्गनाइज़र टूल्स केवल अधिकृत अकाउंट्स के लिए हैं।'
          ),
        ],
      };
    }
    return {
      title: tr('Privacy Policy', 'गोपनीयता नीति'),
      paragraphs: [
        tr(
          'Your account privacy setting controls who can view your profile activity and follow you without approval.',
          'आपकी अकाउंट प्राइवेसी सेटिंग नियंत्रित करती है कि कौन आपकी प्रोफ़ाइल गतिविधि देख सकता है और बिना अनुमति फ़ॉलो कर सकता है।'
        ),
        tr(
          'Story audience, Close Friends, Hide Story From, replies, and archive preferences can be managed anytime in Privacy & Security > Story Settings.',
          'स्टोरी ऑडियंस, क्लोज़ फ्रेंड्स, स्टोरी छुपाएं, रिप्लाई और आर्काइव सेटिंग्स कभी भी Privacy & Security > Story Settings में बदली जा सकती हैं।'
        ),
        tr(
          'Clearing app cache removes temporary offline data only and keeps your login session and preferences intact.',
          'ऐप कैश साफ़ करने से केवल अस्थायी ऑफ़लाइन डेटा हटता है; आपका लॉगिन और सेटिंग्स सुरक्षित रहती हैं।'
        ),
      ],
    };
  }, [docKey, tr]);

  return (
    <Modal visible={Boolean(docKey)} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{content.title}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={18} color={colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            {content.paragraphs.map((p, i) => (
              <Text key={i} style={styles.body}>
                {p}
              </Text>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(2, 6, 23, 0.55)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 16,
      paddingBottom: 28,
      gap: 12,
      maxHeight: '75%',
    },
    handle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    title: { fontSize: 17, fontWeight: '800', color: colors.text, flex: 1 },
    closeBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: { fontSize: 13.5, color: colors.textBody, lineHeight: 20 },
  });
