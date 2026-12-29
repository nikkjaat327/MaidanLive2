import { useEffect, useState, useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { resolveApiMediaUrl } from '../../api/client';
import { COLORS } from '../../theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../theme/themedPalette';
import { getTeamInitials } from '../../utils/formatters';

interface TeamAvatarProps {
  name: string;
  logoUrl?: string | null;
  size?: number;
}

export function TeamAvatar({ name, logoUrl, size = 36 }: TeamAvatarProps) {
  const styles = useScreenStyles();
  const [failed, setFailed] = useState(false);
  const uri = resolveApiMediaUrl(logoUrl);
  const radius = size / 2;

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        style={[
          styles.image,
          { width: size, height: size, borderRadius: radius },
        ]}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        { width: size, height: size, borderRadius: radius },
      ]}
    >
      <Text style={[styles.initials, { fontSize: Math.max(11, Math.round(size * 0.34)) }]}>
        {getTeamInitials(name)}
      </Text>
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  image: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  fallback: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
