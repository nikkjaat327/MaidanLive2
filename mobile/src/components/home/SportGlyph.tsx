import { useMemo } from "react";
import Svg, {
  Circle,
  Ellipse,
  Line,
  Path,
  Polygon,
  Rect,
} from "react-native-svg";
import { SportKey } from "../../types/models";
import { useTheme } from "../../context/ThemeContext";

interface SportGlyphProps {
  sport: SportKey | string;
  size?: number;
}

/**
 * Sport-specific SVG glyphs.
 * All icons are drawn on a 24×24 grid and scaled via viewBox,
 * so they stay crisp at any size (14px–48px).
 */
export function SportGlyph({ sport, size = 24 }: SportGlyphProps) {
  const { isDark } = useTheme();

  // Theme-aware palette for the glyph background ring
  const ringStroke = isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.08)";

  const normalized = useMemo(() => {
    if (!sport) return "Other";
    const lower = sport.toLowerCase();
    if (lower.includes("cricket")) return "Cricket";
    if (lower.includes("kabaddi")) return "Kabaddi";
    if (lower.includes("volleyball")) return "Volleyball";
    if (lower.includes("football") || lower.includes("soccer"))
      return "Football";
    return "Other";
  }, [sport]);

  // ──────────────── CRICKET ────────────────
  if (normalized === "Cricket") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        accessibilityLabel="Cricket"
        accessibilityRole="image"
      >
        {/* Bat handle */}
        <Line
          x1={4.5}
          y1={19.5}
          x2={8}
          y2={16}
          stroke="#F59E0B"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        {/* Bat body */}
        <Path
          d="M15.8 3.6l4.6 4.6-8.7 8.7-4.6-4.6 8.7-8.7z"
          fill="#22C55E"
          stroke="#15803D"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        {/* Ball */}
        <Circle
          cx={17.5}
          cy={17.5}
          r={2.8}
          fill="#EF4444"
          stroke="#B91C1C"
          strokeWidth={1.2}
        />
        {/* Ball seam */}
        <Path
          d="M15.4 17.5c1.2-.6 2.8-.6 4 0"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={0.7}
          strokeLinecap="round"
          opacity={0.85}
        />
      </Svg>
    );
  }

  // ──────────────── KABADDI ────────────────
  if (normalized === "Kabaddi") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        accessibilityLabel="Kabaddi"
        accessibilityRole="image"
      >
        {/* Raider (red) */}
        <Circle cx={8.5} cy={6.5} r={2.4} fill="#EF4444" />
        {/* Defender (orange) */}
        <Circle cx={15.5} cy={6.5} r={2.2} fill="#F97316" />
        {/* Arms of raider */}
        <Path
          d="M4.5 18l2.8-6.4 3.4 2.1 3-2.9"
          fill="none"
          stroke="#EF4444"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Defender arm reaching */}
        <Path
          d="M18.5 17.8l-4.5-6.7"
          fill="none"
          stroke="#F97316"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  // ──────────────── VOLLEYBALL ────────────────
  if (normalized === "Volleyball") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        accessibilityLabel="Volleyball"
        accessibilityRole="image"
      >
        {/* Ball base */}
        <Circle
          cx={12}
          cy={12}
          r={8.8}
          fill="#F97316"
          stroke="#EA580C"
          strokeWidth={1.5}
        />
        {/* Classic volleyball seam curves */}
        <Path
          d="M4.5 10.5c4-.5 7.8 1 10.2 4.5"
          fill="none"
          stroke="#FFF7ED"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Path
          d="M10 3.8c-.3 3.9 1.4 7.7 5 10.1"
          fill="none"
          stroke="#FFF7ED"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Path
          d="M19.5 13.5c-3.6.5-7.4-1.1-9.8-4.5"
          fill="none"
          stroke="#FFF7ED"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  // ──────────────── FOOTBALL ────────────────
  if (normalized === "Football") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        accessibilityLabel="Football"
        accessibilityRole="image"
      >
        {/* Ball base */}
        <Circle
          cx={12}
          cy={12}
          r={8.8}
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth={1.6}
        />
        {/* Center pentagon */}
        <Polygon
          points="12,8.3 14.7,10.4 13.7,13.6 10.3,13.6 9.3,10.4"
          fill="#0F172A"
        />
        {/* Corner pentagon hints (small dots) */}
        <Circle cx={6.8} cy={9} r={1.4} fill="#0F172A" />
        <Circle cx={17.2} cy={9} r={1.4} fill="#0F172A" />
        <Circle cx={7.5} cy={16} r={1.4} fill="#0F172A" />
        <Circle cx={16.5} cy={16} r={1.4} fill="#0F172A" />
        {/* Top dot */}
        <Circle cx={12} cy={5.5} r={1.2} fill="#0F172A" />
        {/* Bottom dot */}
        <Circle cx={12} cy={18.5} r={1.2} fill="#0F172A" />
      </Svg>
    );
  }

  // ──────────────── OTHER / DEFAULT ────────────────
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityLabel="Sports"
      accessibilityRole="image"
    >
      {/* Background ball */}
      <Circle
        cx={12}
        cy={12}
        r={8.8}
        fill="#22C55E"
        stroke="#16A34A"
        strokeWidth={1.5}
      />
      {/* Center star */}
      <Polygon points="12,7 15.8,10 14.4,14.6 9.6,14.6 8.2,10" fill="#FFFFFF" />
      {/* Subtle ring */}
      <Circle
        cx={12}
        cy={12}
        r={7}
        fill="none"
        stroke={ringStroke}
        strokeWidth={1}
      />
    </Svg>
  );
}
