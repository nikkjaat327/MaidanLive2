import { useLocalSearchParams } from 'expo-router';
import { ComingNextScreen } from '../../src/components/ComingNextScreen';

export default function MatchDetailStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ComingNextScreen
      pageNumber={3}
      title="Live Match Detail"
      description={`Match room #${id || '—'} with live stream player, scoreboard, commentary, and chat is queued.`}
    />
  );
}
