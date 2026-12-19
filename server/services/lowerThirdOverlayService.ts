import mongoose from 'mongoose';
import { LiveStream } from '../models/LiveStream.ts';
import {
  DEFAULT_LOWER_THIRD_SYSTEM,
  LOWER_THIRD_PRIORITY,
  type ActiveLowerThirdState,
  type LowerThirdAutoRule,
  type LowerThirdCategory,
  type LowerThirdMatchEventTrigger,
  type LowerThirdOverlayTemplate,
  type LowerThirdSystemConfig,
  type LowerThirdTriggerSource,
} from '../../src/types/scoreboardDesigner.ts';
import {
  mergeOverlayConfigPatch,
  normalizeOverlayConfig,
} from '../../src/utils/overlayConfig.ts';
import {
  normalizeLowerThirdOverlayTemplate,
  normalizeLowerThirdSystemConfig,
} from '../../src/utils/scoreboardCanvasNormalizer.ts';
import { emitBroadcastStudioEvent, emitStreamEvent } from '../socket/index.ts';
import { recordActivity } from '../utils/audit.ts';

export type LowerThirdControlCommand =
  | 'SHOW_SCOREBOARD'
  | 'HIDE_SCOREBOARD'
  | 'SHOW_OVERLAY'
  | 'RETURN_TO_SCOREBOARD'
  | 'STOP_CURRENT_OVERLAY'
  | 'PAUSE_AUTO_OVERLAYS'
  | 'RESUME_AUTO_OVERLAYS';

const expiryTimers = new Map<string, ReturnType<typeof setTimeout>>();
let schedulerTimer: ReturnType<typeof setInterval> | null = null;
let schedulerTickRunning = false;

export function resolveTriggerSourcePriority(source: LowerThirdTriggerSource): number {
  switch (source) {
    case 'emergency':
      return LOWER_THIRD_PRIORITY.EMERGENCY_INFO;
    case 'manual_announcement':
      return LOWER_THIRD_PRIORITY.MANUAL_ANNOUNCEMENT;
    case 'manual_ad':
      return LOWER_THIRD_PRIORITY.MANUAL_AD;
    case 'scheduled_time':
    case 'scheduled_event':
      return LOWER_THIRD_PRIORITY.SCHEDULED_OVERLAY;
    default:
      return LOWER_THIRD_PRIORITY.DEFAULT_FALLBACK;
  }
}

export function resolveTriggerSourceForCategory(category: LowerThirdCategory): LowerThirdTriggerSource {
  if (category === 'emergency_info') return 'emergency';
  if (
    category === 'custom_announcement' ||
    category === 'team_announcement' ||
    category === 'broadcaster_message'
  ) {
    return 'manual_announcement';
  }
  return 'manual_ad';
}

export function isActiveOverlayStillValid(
  active: ActiveLowerThirdState | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!active || !active.overlay) return false;
  if (!active.expiresAtIso) return true;
  const expMs = Date.parse(active.expiresAtIso);
  return Number.isFinite(expMs) && expMs > nowMs;
}

export function evaluateLowerThirdActivation(
  currentActive: ActiveLowerThirdState | null | undefined,
  incomingPriority: number,
  nowMs = Date.now()
): { allowed: boolean; reason?: string } {
  if (!isActiveOverlayStillValid(currentActive, nowMs)) {
    return { allowed: true };
  }
  const activePriority = Number(currentActive!.priority) || 0;
  if (incomingPriority < activePriority) {
    return {
      allowed: false,
      reason: `Active overlay "${currentActive!.overlay.name}" has higher priority (${activePriority} > ${incomingPriority}).`,
    };
  }
  return { allowed: true };
}

function clearStreamExpiryTimer(streamId: string): void {
  const existing = expiryTimers.get(streamId);
  if (existing) {
    clearTimeout(existing);
    expiryTimers.delete(streamId);
  }
}

function scheduleStreamExpiryTimer(
  streamId: string,
  instanceId: string,
  durationSeconds: number
): void {
  clearStreamExpiryTimer(streamId);
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return;

  const timer = setTimeout(() => {
    expiryTimers.delete(streamId);
    void expireActiveOverlayIfMatches(streamId, instanceId);
  }, Math.min(durationSeconds, 3600) * 1000 + 120);
  timer.unref?.();
  expiryTimers.set(streamId, timer);
}

function broadcastOverlayUpdate(streamId: string, nextConfig: any, showScoreboardOnYoutube: boolean, serverNowIso: string): void {
  const payload = {
    streamId,
    overlayConfig: nextConfig,
    version: nextConfig.version,
    showScoreboardOnYoutube,
    lowerThirdSystem: nextConfig.lowerThirdSystem,
    serverNowIso,
  };
  emitStreamEvent(streamId, 'overlay:config_updated', payload);
  emitBroadcastStudioEvent(streamId, 'overlay:config_updated', payload);
  emitStreamEvent(streamId, 'overlay:lower_third_updated', {
    streamId,
    lowerThirdSystem: nextConfig.lowerThirdSystem,
    version: nextConfig.version,
    serverNowIso,
  });
  emitBroadcastStudioEvent(streamId, 'overlay:lower_third_updated', {
    streamId,
    lowerThirdSystem: nextConfig.lowerThirdSystem,
    version: nextConfig.version,
    serverNowIso,
  });
}

async function expireActiveOverlayIfMatches(streamId: string, expectedInstanceId?: string): Promise<void> {
  try {
    if (!mongoose.Types.ObjectId.isValid(streamId)) return;
    const stream = await LiveStream.findById(streamId);
    if (!stream) return;

    const currentConfig = normalizeOverlayConfig((stream as any).overlayConfig);
    const lts = normalizeLowerThirdSystemConfig(currentConfig.lowerThirdSystem);
    if (!lts.activeOverlay) return;
    if (expectedInstanceId && lts.activeOverlay.instanceId !== expectedInstanceId) return;

    if (!expectedInstanceId && isActiveOverlayStillValid(lts.activeOverlay, Date.now())) {
      return;
    }

    const nextLts: LowerThirdSystemConfig = {
      ...lts,
      activeOverlay: null,
      scoreboardVisible: true,
    };
    const serverNowIso = new Date().toISOString();
    const nextConfig = mergeOverlayConfigPatch(
      currentConfig,
      { lowerThirdSystem: nextLts },
      { bumpVersion: true, updatedAt: serverNowIso }
    );
    (stream as any).overlayConfig = { ...nextConfig };
    stream.markModified?.('overlayConfig');
    await stream.save();
    broadcastOverlayUpdate(streamId, nextConfig, stream.showScoreboardOnYoutube !== false, serverNowIso);
  } catch (err) {
    console.warn('[LowerThird] Expire overlay check error:', err);
  }
}

export async function controlLowerThirdLive(params: {
  streamId: string;
  command: LowerThirdControlCommand;
  overlay?: Partial<LowerThirdOverlayTemplate> | null;
  overlayId?: string;
  durationSeconds?: number;
  actor?: any;
}): Promise<{
  ok: boolean;
  rejectedReason?: string;
  overlayConfig: any;
  lowerThirdSystem: LowerThirdSystemConfig;
}> {
  const { streamId, command, overlay, overlayId, durationSeconds, actor } = params;
  const stream = await LiveStream.findById(streamId);
  if (!stream) {
    throw new Error('Match broadcast not found.');
  }

  const currentConfig = normalizeOverlayConfig((stream as any).overlayConfig);
  const currentLts = normalizeLowerThirdSystemConfig(currentConfig.lowerThirdSystem);
  const nowMs = Date.now();
  const serverNowIso = new Date(nowMs).toISOString();

  let nextLts: LowerThirdSystemConfig = {
    ...DEFAULT_LOWER_THIRD_SYSTEM,
    ...currentLts,
  };

  if (command === 'SHOW_SCOREBOARD') {
    clearStreamExpiryTimer(streamId);
    nextLts.activeOverlay = null;
    nextLts.scoreboardVisible = true;
  } else if (command === 'HIDE_SCOREBOARD') {
    clearStreamExpiryTimer(streamId);
    nextLts.activeOverlay = null;
    nextLts.scoreboardVisible = false;
  } else if (command === 'RETURN_TO_SCOREBOARD' || command === 'STOP_CURRENT_OVERLAY') {
    clearStreamExpiryTimer(streamId);
    nextLts.activeOverlay = null;
    nextLts.scoreboardVisible = true;
  } else if (command === 'PAUSE_AUTO_OVERLAYS') {
    nextLts.autoOverlaysPaused = true;
  } else if (command === 'RESUME_AUTO_OVERLAYS') {
    nextLts.autoOverlaysPaused = false;
  } else if (command === 'SHOW_OVERLAY') {
    const matchedSaved = overlayId
      ? currentLts.savedOverlays.find((o) => o.id === overlayId) || null
      : null;
    const rawOverlay = overlay
      ? { ...(matchedSaved || {}), ...overlay }
      : matchedSaved;
    if (!rawOverlay) {
      throw new Error('Overlay template or payload is required to show an overlay.');
    }

    const normalizedOverlay = normalizeLowerThirdOverlayTemplate(rawOverlay, 0);
    const dur =
      typeof durationSeconds === 'number' && Number.isFinite(durationSeconds)
        ? Math.min(3600, Math.max(0, Math.round(durationSeconds)))
        : normalizedOverlay.durationSeconds;

    const triggerSource = resolveTriggerSourceForCategory(normalizedOverlay.category);
    const priority = resolveTriggerSourcePriority(triggerSource);

    const evaluation = evaluateLowerThirdActivation(currentLts.activeOverlay, priority, nowMs);
    if (!evaluation.allowed) {
      return {
        ok: false,
        rejectedReason: evaluation.reason,
        overlayConfig: currentConfig,
        lowerThirdSystem: currentLts,
      };
    }

    const instanceId = `lt_live_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;
    const expiresAtIso = dur > 0 ? new Date(nowMs + dur * 1000).toISOString() : null;
    const activeState: ActiveLowerThirdState = {
      instanceId,
      overlayId: normalizedOverlay.id,
      priority,
      triggerSource,
      startedAtIso: serverNowIso,
      expiresAtIso,
      durationSeconds: dur,
      overlay: normalizedOverlay,
    };

    nextLts.activeOverlay = activeState;
    if (normalizedOverlay.replaceScoreboardArea) {
      nextLts.scoreboardVisible = false;
    }

    if (dur > 0) {
      scheduleStreamExpiryTimer(streamId, instanceId, dur);
    } else {
      clearStreamExpiryTimer(streamId);
    }
  }

  const nextConfig = mergeOverlayConfigPatch(
    currentConfig,
    { lowerThirdSystem: nextLts },
    { bumpVersion: true, updatedAt: serverNowIso }
  );

  (stream as any).overlayConfig = { ...nextConfig };
  stream.markModified?.('overlayConfig');
  if (actor?._id) {
    stream.updatedBy = actor._id;
  }
  await stream.save();

  if (actor) {
    await recordActivity(
      actor,
      `LOWER_THIRD_${command}`,
      'LiveStream',
      stream._id.toString(),
      `Lower-third control: ${command}${nextLts.activeOverlay ? ` (${nextLts.activeOverlay.overlay.name})` : ''}`,
      {
        previousValue: { activeOverlayId: currentLts.activeOverlay?.overlayId || null },
        newValue: { activeOverlayId: nextLts.activeOverlay?.overlayId || null, command },
      }
    ).catch(() => {});
  }

  broadcastOverlayUpdate(
    streamId,
    nextConfig,
    stream.showScoreboardOnYoutube !== false,
    serverNowIso
  );

  return {
    ok: true,
    overlayConfig: nextConfig,
    lowerThirdSystem: nextConfig.lowerThirdSystem!,
  };
}

export async function saveLowerThirdLibrary(params: {
  streamId: string;
  savedOverlays?: LowerThirdOverlayTemplate[];
  autoRules?: LowerThirdAutoRule[];
  actor?: any;
}): Promise<{ overlayConfig: any; lowerThirdSystem: LowerThirdSystemConfig }> {
  const { streamId, savedOverlays, autoRules, actor } = params;
  const stream = await LiveStream.findById(streamId);
  if (!stream) {
    throw new Error('Match broadcast not found.');
  }

  const currentConfig = normalizeOverlayConfig((stream as any).overlayConfig);
  const currentLts = normalizeLowerThirdSystemConfig(currentConfig.lowerThirdSystem);
  const serverNowIso = new Date().toISOString();

  const nextLts = normalizeLowerThirdSystemConfig({
    ...currentLts,
    ...(Array.isArray(savedOverlays) ? { savedOverlays } : {}),
    ...(Array.isArray(autoRules) ? { autoRules } : {}),
  });

  const nextConfig = mergeOverlayConfigPatch(
    currentConfig,
    { lowerThirdSystem: nextLts },
    { bumpVersion: true, updatedAt: serverNowIso }
  );

  (stream as any).overlayConfig = { ...nextConfig };
  stream.markModified?.('overlayConfig');
  if (actor?._id) stream.updatedBy = actor._id;
  await stream.save();

  broadcastOverlayUpdate(
    streamId,
    nextConfig,
    stream.showScoreboardOnYoutube !== false,
    serverNowIso
  );

  return {
    overlayConfig: nextConfig,
    lowerThirdSystem: nextConfig.lowerThirdSystem!,
  };
}

const BREAK_SAFE_EVENTS = new Set<LowerThirdMatchEventTrigger>([
  'OVER_END',
  'INNINGS_BREAK',
  'TIMEOUT',
  'HALF_TIME',
  'SET_BREAK',
  'MATCH_STARTING',
  'MATCH_COMPLETED',
]);

export async function triggerLowerThirdMatchEvent(
  streamId: string,
  eventKey: LowerThirdMatchEventTrigger,
  context?: { isCriticalPlay?: boolean }
): Promise<{ triggered: boolean; overlayName?: string }> {
  try {
    if (!mongoose.Types.ObjectId.isValid(streamId)) return { triggered: false };
    const stream = await LiveStream.findById(streamId);
    if (!stream) return { triggered: false };

    const currentConfig = normalizeOverlayConfig((stream as any).overlayConfig);
    const lts = normalizeLowerThirdSystemConfig(currentConfig.lowerThirdSystem);
    if (lts.autoOverlaysPaused) return { triggered: false };

    const nowMs = Date.now();
    const ruleIdx = lts.autoRules.findIndex(
      (r) =>
        r.enabled &&
        r.triggerKind === 'match_event' &&
        r.matchEvent === eventKey &&
        lts.savedOverlays.some((o) => o.id === r.overlayId)
    );
    if (ruleIdx === -1) return { triggered: false };

    const rule = lts.autoRules[ruleIdx];
    const isCritical = Boolean(context?.isCriticalPlay) && !BREAK_SAFE_EVENTS.has(eventKey);
    if (rule.skipDuringCriticalPlay && isCritical) {
      return { triggered: false };
    }

    const scheduledPriority = LOWER_THIRD_PRIORITY.SCHEDULED_OVERLAY;
    const evaluation = evaluateLowerThirdActivation(lts.activeOverlay, scheduledPriority, nowMs);
    if (!evaluation.allowed) return { triggered: false };

    const targetOverlay = lts.savedOverlays.find((o) => o.id === rule.overlayId);
    if (!targetOverlay) return { triggered: false };

    const dur = rule.durationSeconds || targetOverlay.durationSeconds || 15;
    const serverNowIso = new Date(nowMs).toISOString();
    const instanceId = `lt_ev_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;

    const nextRules = lts.autoRules.map((r, i) =>
      i === ruleIdx ? { ...r, lastTriggeredAtIso: serverNowIso } : r
    );
    const nextLts: LowerThirdSystemConfig = {
      ...lts,
      autoRules: nextRules,
      scoreboardVisible: targetOverlay.replaceScoreboardArea ? false : lts.scoreboardVisible,
      activeOverlay: {
        instanceId,
        overlayId: targetOverlay.id,
        priority: scheduledPriority,
        triggerSource: 'scheduled_event',
        triggerEventKey: eventKey,
        startedAtIso: serverNowIso,
        expiresAtIso: dur > 0 ? new Date(nowMs + dur * 1000).toISOString() : null,
        durationSeconds: dur,
        overlay: targetOverlay,
      },
    };

    const nextConfig = mergeOverlayConfigPatch(
      currentConfig,
      { lowerThirdSystem: nextLts },
      { bumpVersion: true, updatedAt: serverNowIso }
    );
    (stream as any).overlayConfig = { ...nextConfig };
    stream.markModified?.('overlayConfig');
    await stream.save();

    if (dur > 0) {
      scheduleStreamExpiryTimer(streamId, instanceId, dur);
    }

    broadcastOverlayUpdate(
      streamId,
      nextConfig,
      stream.showScoreboardOnYoutube !== false,
      serverNowIso
    );

    return { triggered: true, overlayName: targetOverlay.name };
  } catch (err) {
    console.warn('[LowerThird] Match event trigger error:', err);
    return { triggered: false };
  }
}

export async function runLowerThirdSchedulerTick(): Promise<void> {
  if (schedulerTickRunning) return;
  schedulerTickRunning = true;
  try {
    const liveStreams = await LiveStream.find({ status: 'LIVE' })
      .select('_id overlayConfig showScoreboardOnYoutube')
      .lean();

    const nowMs = Date.now();
    const serverNowIso = new Date(nowMs).toISOString();

    for (const s of liveStreams as any[]) {
      const streamId = String(s._id || s.id);
      const currentConfig = normalizeOverlayConfig(s.overlayConfig);
      const lts = normalizeLowerThirdSystemConfig(currentConfig.lowerThirdSystem);

      // 1. Clean up any expired active overlay first
      if (lts.activeOverlay && !isActiveOverlayStillValid(lts.activeOverlay, nowMs)) {
        await expireActiveOverlayIfMatches(streamId, lts.activeOverlay.instanceId);
        continue;
      }

      if (lts.autoOverlaysPaused || lts.autoRules.length === 0) continue;

      // 2. Evaluate time_interval & time_window rules
      let matchedRuleIdx = -1;
      for (let i = 0; i < lts.autoRules.length; i++) {
        const rule = lts.autoRules[i];
        if (!rule.enabled) continue;
        if (!lts.savedOverlays.some((o) => o.id === rule.overlayId)) continue;

        if (rule.triggerKind === 'time_interval') {
          const lastMs = rule.lastTriggeredAtIso ? Date.parse(rule.lastTriggeredAtIso) : 0;
          const intervalMs = Math.max(1, rule.intervalMinutes) * 60_000;
          if (!lastMs || nowMs - lastMs >= intervalMs) {
            matchedRuleIdx = i;
            break;
          }
        } else if (rule.triggerKind === 'time_window') {
          const startMs = rule.startTimeIso ? Date.parse(rule.startTimeIso) : NaN;
          const endMs = rule.endTimeIso ? Date.parse(rule.endTimeIso) : NaN;
          const lastMs = rule.lastTriggeredAtIso ? Date.parse(rule.lastTriggeredAtIso) : 0;
          if (
            Number.isFinite(startMs) &&
            nowMs >= startMs &&
            (!Number.isFinite(endMs) || nowMs <= endMs) &&
            (!lastMs || lastMs < startMs)
          ) {
            matchedRuleIdx = i;
            break;
          }
        }
      }

      if (matchedRuleIdx === -1) continue;

      const scheduledPriority = LOWER_THIRD_PRIORITY.SCHEDULED_OVERLAY;
      const evalRes = evaluateLowerThirdActivation(lts.activeOverlay, scheduledPriority, nowMs);
      if (!evalRes.allowed) continue;

      const rule = lts.autoRules[matchedRuleIdx];
      const targetOverlay = lts.savedOverlays.find((o) => o.id === rule.overlayId);
      if (!targetOverlay) continue;

      const doc = await LiveStream.findById(streamId);
      if (!doc) continue;

      const dur = rule.durationSeconds || targetOverlay.durationSeconds || 15;
      const instanceId = `lt_sched_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;
      const nextRules = lts.autoRules.map((r, i) =>
        i === matchedRuleIdx ? { ...r, lastTriggeredAtIso: serverNowIso } : r
      );
      const nextLts: LowerThirdSystemConfig = {
        ...lts,
        autoRules: nextRules,
        scoreboardVisible: targetOverlay.replaceScoreboardArea ? false : lts.scoreboardVisible,
        activeOverlay: {
          instanceId,
          overlayId: targetOverlay.id,
          priority: scheduledPriority,
          triggerSource: 'scheduled_time',
          startedAtIso: serverNowIso,
          expiresAtIso: dur > 0 ? new Date(nowMs + dur * 1000).toISOString() : null,
          durationSeconds: dur,
          overlay: targetOverlay,
        },
      };

      const nextConfig = mergeOverlayConfigPatch(
        currentConfig,
        { lowerThirdSystem: nextLts },
        { bumpVersion: true, updatedAt: serverNowIso }
      );
      (doc as any).overlayConfig = { ...nextConfig };
      doc.markModified?.('overlayConfig');
      await doc.save();

      if (dur > 0) {
        scheduleStreamExpiryTimer(streamId, instanceId, dur);
      }

      broadcastOverlayUpdate(
        streamId,
        nextConfig,
        doc.showScoreboardOnYoutube !== false,
        serverNowIso
      );
    }
  } catch (err) {
    console.warn('[LowerThird] Scheduler tick error:', err);
  } finally {
    schedulerTickRunning = false;
  }
}

export function initLowerThirdScheduler(): void {
  if (schedulerTimer) return;
  schedulerTimer = setInterval(() => {
    void runLowerThirdSchedulerTick();
  }, 15_000);
  schedulerTimer.unref?.();
}

export function stopLowerThirdScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
  for (const timer of expiryTimers.values()) {
    clearTimeout(timer);
  }
  expiryTimers.clear();
}
