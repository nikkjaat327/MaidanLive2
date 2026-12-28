import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { SportKey } from '../../types/models';

interface SportGlyphProps {
  sport: SportKey | string;
  size?: number;
}

export function SportGlyph({ sport, size = 24 }: SportGlyphProps) {
  if (sport === 'Cricket') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M15.8 3.6l4.6 4.6-8.7 8.7-4.6-4.6 8.7-8.7z"
          fill="#22C55E"
          stroke="#15803D"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <Path
          d="M7.8 16.2l-3.9 3.9"
          stroke="#F59E0B"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Circle
          cx={17.5}
          cy={17.5}
          r={2.7}
          fill="#EF4444"
          stroke="#B91C1C"
          strokeWidth={1.1}
        />
      </Svg>
    );
  }

  if (sport === 'Kabaddi') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={8.5} cy={6} r={2.3} fill="#EF4444" />
        <Circle cx={15.5} cy={6.5} r={2.1} fill="#F97316" />
        <Path
          d="M5 18l2.6-6.2 3.4 2.1L14.5 11l4.5 6.8"
          fill="none"
          stroke="#EF4444"
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (sport === 'Volleyball') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle
          cx={12}
          cy={12}
          r={8.5}
          fill="#F97316"
          stroke="#EA580C"
          strokeWidth={1.4}
        />
        <Path
          d="M4.2 10.5c3.8-.5 7.5 1 9.8 4.4M10 3.8c-.3 3.7 1.3 7.4 4.8 9.7M19.5 13.5c-3.4.5-7-1-9.3-4.3"
          fill="none"
          stroke="#FFF7ED"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle
        cx={12}
        cy={12}
        r={8.5}
        fill="#22C55E"
        stroke="#16A34A"
        strokeWidth={1.4}
      />
      <Polygon points="12,7.5 15.6,10.2 14.2,14.5 9.8,14.5 8.4,10.2" fill="#FFFFFF" />
    </Svg>
  );
}
