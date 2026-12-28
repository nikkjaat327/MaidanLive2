import { useLocalSearchParams } from 'expo-router';
import { ComingNextScreen } from '../../src/components/ComingNextScreen';

export default function TournamentDetailStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ComingNextScreen
      pageNumber={6}
      title="Tournament Detail"
      description={`Tournament #${id || '—'} with fixtures, points table, teams, and live streams is queued.`}
    />
  );
}
