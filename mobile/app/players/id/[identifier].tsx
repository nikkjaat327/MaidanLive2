import { Redirect, useLocalSearchParams } from 'expo-router';

export default function LegacyVerifiedPlayerRedirect() {
  const params = useLocalSearchParams<{ identifier?: string | string[] }>();
  const raw = Array.isArray(params.identifier) ? params.identifier[0] : params.identifier;
  const cleaned = String(raw || '').trim();

  if (!cleaned) {
    return <Redirect href="/players" />;
  }

  return <Redirect href={`/verified-player/${encodeURIComponent(cleaned)}`} />;
}
