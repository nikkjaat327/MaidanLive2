import type { MatchDetailBundleResponse } from '../services/liveStream/liveStreamService.ts';
import { getSocketClient } from '../services/socket/socketClient.ts';
import type { LiveScoreData, LiveStreamData } from '../types/index.ts';
import { pickFresherScore } from '../utils/viewerCache.ts';
import { appQueryClient } from './queryClient.ts';
import { queryKeys } from './queryKeys.ts';

let socketSyncAttached = false;

function extractStreamId(payload: any): string {
  if (!payload || typeof payload !== 'object') return '';
  return String(payload.streamId || payload.id || payload._id || payload.stream?.id || payload.stream?._id || '');
}

function patchStreamObject(
  current: LiveStreamData,
  incoming: Partial<LiveStreamData>,
  forceEnded = false
): LiveStreamData {
  const mergedScore = incoming.score
    ? pickFresherScore(current.score || null, incoming.score) || incoming.score
    : forceEnded && current.score && current.score.matchStatus === 'Live'
      ? { ...current.score, matchStatus: 'Completed' }
      : current.score;

  return {
    ...current,
    ...incoming,
    ...(forceEnded
      ? {
          status: 'ENDED' as const,
          broadcastPublished: false,
          broadcastPhase: 'BROADCAST_ENDED' as const,
        }
      : {}),
    ...(mergedScore ? { score: mergedScore } : {}),
  };
}

function patchStreamLists(
  eventType: 'started' | 'updated' | 'ended' | 'deleted',
  payload: any
) {
  const targetId = extractStreamId(payload);
  if (!targetId) return;

  const incomingStream: Partial<LiveStreamData> =
    payload?.stream && typeof payload.stream === 'object' ? payload.stream : payload;

  appQueryClient.setQueriesData<LiveStreamData[]>(
    { queryKey: ['matches', 'list'] },
    (old) => {
      if (!Array.isArray(old)) return old;
      if (eventType === 'deleted') {
        return old.filter((s) => String(s.id || s._id) !== targetId);
      }
      const forceEnded = eventType === 'ended';
      const exists = old.some((s) => String(s.id || s._id) === targetId);
      if (!exists) {
        if (eventType === 'started' && incomingStream.broadcastPublished !== false) {
          return [{ ...(incomingStream as LiveStreamData), id: targetId }, ...old];
        }
        return old;
      }
      return old.map((s) =>
        String(s.id || s._id) === targetId ? patchStreamObject(s, incomingStream, forceEnded) : s
      );
    }
  );

  if (eventType === 'deleted') {
    appQueryClient.removeQueries({ queryKey: ['matches', 'detail', targetId] });
  } else {
    const forceEnded = eventType === 'ended';
    appQueryClient.setQueriesData<MatchDetailBundleResponse>(
      { queryKey: ['matches', 'detail', targetId] },
      (old) => {
        if (!old || !old.stream) return old;
        const nextStream = patchStreamObject(old.stream, incomingStream, forceEnded);
        const nextScore = incomingStream.score
          ? pickFresherScore(old.score || null, incomingStream.score) || incomingStream.score
          : forceEnded && old.score && old.score.matchStatus === 'Live'
            ? { ...old.score, matchStatus: 'Completed' }
            : old.score;
        return {
          ...old,
          stream: nextStream,
          score: nextScore,
        };
      }
    );
  }
}

function patchScoreInQueries(payload: any, allowOlder = false) {
  if (!payload || typeof payload !== 'object') return;
  const incomingScore: LiveScoreData | null =
    payload.score && typeof payload.score === 'object'
      ? (payload.score as LiveScoreData)
      : typeof payload.liveStreamId === 'string' || typeof payload.sportType === 'string'
        ? (payload as LiveScoreData)
        : null;
  const targetId = String(
    payload.streamId || incomingScore?.liveStreamId || payload.id || ''
  );
  if (!targetId || !incomingScore) return;

  appQueryClient.setQueriesData<LiveStreamData[]>(
    { queryKey: ['matches', 'list'] },
    (old) => {
      if (!Array.isArray(old)) return old;
      let changed = false;
      const next = old.map((s) => {
        if (String(s.id || s._id) !== targetId) return s;
        changed = true;
        return {
          ...s,
          score: pickFresherScore(s.score || null, incomingScore, { allowOlder }) || incomingScore,
        };
      });
      return changed ? next : old;
    }
  );

  appQueryClient.setQueriesData<MatchDetailBundleResponse>(
    { queryKey: ['matches', 'detail', targetId] },
    (old) => {
      if (!old) return old;
      const fresher = pickFresherScore(old.score || null, incomingScore, { allowOlder }) || incomingScore;
      return {
        ...old,
        score: fresher,
        stream: old.stream ? { ...old.stream, score: fresher } : old.stream,
      };
    }
  );
}

export function attachSocketQueryCacheSync(): () => void {
  if (typeof window === 'undefined' || socketSyncAttached) {
    return () => {};
  }
  socketSyncAttached = true;

  const socket = getSocketClient();

  const onLiveStarted = (payload: any) => {
    patchStreamLists('started', payload);
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.adminRoot, exact: false });
  };

  const onLiveUpdated = (payload: any) => {
    patchStreamLists('updated', payload);
    if (payload?.replayPublished !== undefined) {
      void appQueryClient.invalidateQueries({ queryKey: ['matches', 'replays'] });
    }
  };

  const onLiveEnded = (payload: any) => {
    patchStreamLists('ended', payload);
    void appQueryClient.invalidateQueries({ queryKey: ['matches', 'replays'] });
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.adminRoot });
  };

  const onLiveDeleted = (payload: any) => {
    patchStreamLists('deleted', payload);
    void appQueryClient.invalidateQueries({ queryKey: ['matches', 'replays'] });
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.adminRoot });
  };

  const onScoreFresh = (payload: any) => patchScoreInQueries(payload, false);
  const onScoreUndoOrReset = (payload: any) => patchScoreInQueries(payload, true);

  const onTournamentUpdated = () => {
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot });
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.leaderboards() });
  };

  const onNotificationNew = () => {
    void appQueryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const onDmActivity = (payload?: { conversationId?: string }) => {
    void appQueryClient.invalidateQueries({ queryKey: ['chat', 'unreadCount'] });
    void appQueryClient.invalidateQueries({ queryKey: ['chat', 'conversations'] });
    if (payload?.conversationId) {
      void appQueryClient.invalidateQueries({
        queryKey: ['chat', 'messages', String(payload.conversationId)],
      });
    }
  };

  const onCommunityPostChanged = (payload?: { postId?: string; post?: { id?: string } }) => {
    void appQueryClient.invalidateQueries({ queryKey: ['community', 'posts'] });
    const pid = payload?.postId || payload?.post?.id;
    if (pid) {
      void appQueryClient.invalidateQueries({ queryKey: ['community', 'post', String(pid)] });
    }
  };

  const onHuddleNew = () => {
    void appQueryClient.invalidateQueries({ queryKey: ['community', 'huddles'] });
  };

  socket.on('live:started', onLiveStarted);
  socket.on('live:updated', onLiveUpdated);
  socket.on('stream:created', onLiveStarted);
  socket.on('stream:updated', onLiveUpdated);
  socket.on('streaming_provider_changed', onLiveUpdated);
  socket.on('live:ended', onLiveEnded);
  socket.on('live:deleted', onLiveDeleted);

  socket.on('score:updated', onScoreFresh);
  socket.on('score:event:created', onScoreFresh);
  socket.on('kabaddi:state', onScoreFresh);
  socket.on('live:score_updated', onScoreFresh);
  socket.on('match:result:declared', onScoreFresh);
  socket.on('match:result:updated', onScoreFresh);
  socket.on('score:undo', onScoreUndoOrReset);
  socket.on('score:reset', onScoreUndoOrReset);

  socket.on('tournament:updated', onTournamentUpdated);
  socket.on('notification:new', onNotificationNew);

  socket.on('dm:message', onDmActivity);
  socket.on('dm:seen', onDmActivity);
  socket.on('dm:group-invite', onDmActivity);
  socket.on('dm:group-removed', onDmActivity);
  socket.on('dm:unread-update', () => {
    void appQueryClient.invalidateQueries({ queryKey: ['chat', 'unreadCount'] });
  });

  socket.on('community:post:approved', onCommunityPostChanged);
  socket.on('community:post:deleted', onCommunityPostChanged);
  socket.on('community:huddle:new', onHuddleNew);

  return () => {
    socketSyncAttached = false;
    socket.off('live:started', onLiveStarted);
    socket.off('live:updated', onLiveUpdated);
    socket.off('stream:created', onLiveStarted);
    socket.off('stream:updated', onLiveUpdated);
    socket.off('streaming_provider_changed', onLiveUpdated);
    socket.off('live:ended', onLiveEnded);
    socket.off('live:deleted', onLiveDeleted);
    socket.off('score:updated', onScoreFresh);
    socket.off('score:event:created', onScoreFresh);
    socket.off('kabaddi:state', onScoreFresh);
    socket.off('live:score_updated', onScoreFresh);
    socket.off('match:result:declared', onScoreFresh);
    socket.off('match:result:updated', onScoreFresh);
    socket.off('score:undo', onScoreUndoOrReset);
    socket.off('score:reset', onScoreUndoOrReset);
    socket.off('tournament:updated', onTournamentUpdated);
    socket.off('notification:new', onNotificationNew);
    socket.off('dm:message', onDmActivity);
    socket.off('dm:seen', onDmActivity);
    socket.off('dm:group-invite', onDmActivity);
    socket.off('dm:group-removed', onDmActivity);
    socket.off('community:post:approved', onCommunityPostChanged);
    socket.off('community:post:deleted', onCommunityPostChanged);
    socket.off('community:huddle:new', onHuddleNew);
  };
}
