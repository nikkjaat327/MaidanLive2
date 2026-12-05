import os from 'node:os';
import { monitorEventLoopDelay, type IntervalHistogram } from 'node:perf_hooks';

const MAX_LATENCY_SAMPLES = 512;
const latencyRing = new Float64Array(MAX_LATENCY_SAMPLES);
let sampleCount = 0;
let sampleCursor = 0;

let totalApiRequests = 0;
let totalApi4xxErrors = 0;
let totalApi5xxErrors = 0;

let eldHistogram: IntervalHistogram | null = null;
let lastCpuUsage = process.cpuUsage();
let lastCpuAtNs = process.hrtime.bigint();
let startedAtIso = new Date().toISOString();

export function initServerTelemetry(): void {
  startedAtIso = new Date().toISOString();
  lastCpuUsage = process.cpuUsage();
  lastCpuAtNs = process.hrtime.bigint();
  if (!eldHistogram) {
    try {
      eldHistogram = monitorEventLoopDelay({ resolution: 20 });
      eldHistogram.enable();
    } catch {
      eldHistogram = null;
    }
  }
}

export function stopServerTelemetry(): void {
  if (eldHistogram) {
    try {
      eldHistogram.disable();
    } catch {
      // Ignore shutdown cleanup errors
    }
    eldHistogram = null;
  }
}

export function resetServerTelemetry(): void {
  latencyRing.fill(0);
  sampleCount = 0;
  sampleCursor = 0;
  totalApiRequests = 0;
  totalApi4xxErrors = 0;
  totalApi5xxErrors = 0;
  lastCpuUsage = process.cpuUsage();
  lastCpuAtNs = process.hrtime.bigint();
  if (eldHistogram) {
    try {
      eldHistogram.reset();
    } catch {
      // Ignore reset errors
    }
  }
}

export function recordApiMetric(durationMs: number, statusCode: number): void {
  if (!Number.isFinite(durationMs) || durationMs < 0) return;
  totalApiRequests += 1;
  if (statusCode >= 500) {
    totalApi5xxErrors += 1;
  } else if (statusCode >= 400) {
    totalApi4xxErrors += 1;
  }
  latencyRing[sampleCursor] = durationMs;
  sampleCursor = (sampleCursor + 1) % MAX_LATENCY_SAMPLES;
  if (sampleCount < MAX_LATENCY_SAMPLES) {
    sampleCount += 1;
  }
}

function round2(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val * 100) / 100;
}

function computePercentile(sorted: Float64Array, length: number, percentile: number): number {
  if (length <= 0) return 0;
  const idx = Math.min(length - 1, Math.max(0, Math.ceil((percentile / 100) * length) - 1));
  return sorted[idx];
}

export function getServerTelemetrySnapshot() {
  const mem = process.memoryUsage();
  const toMb = (bytes: number) => round2(bytes / (1024 * 1024));

  const nowNs = process.hrtime.bigint();
  const elapsedUs = Math.max(1, Number(nowNs - lastCpuAtNs) / 1000);
  const deltaCpu = process.cpuUsage(lastCpuUsage);
  lastCpuUsage = process.cpuUsage();
  lastCpuAtNs = nowNs;
  const cpuPct = round2(((deltaCpu.user + deltaCpu.system) / elapsedUs) * 100);

  const count = sampleCount;
  let p50 = 0;
  let p95 = 0;
  let maxMs = 0;
  let avgMs = 0;
  if (count > 0) {
    const slice = latencyRing.slice(0, count);
    slice.sort();
    p50 = round2(computePercentile(slice, count, 50));
    p95 = round2(computePercentile(slice, count, 95));
    maxMs = round2(slice[count - 1]);
    let sum = 0;
    for (let i = 0; i < count; i += 1) {
      sum += slice[i];
    }
    avgMs = round2(sum / count);
  }

  let eldP50 = 0;
  let eldP95 = 0;
  let eldMax = 0;
  let eldMean = 0;
  if (eldHistogram) {
    const rawMean = eldHistogram.mean;
    const rawMax = eldHistogram.max;
    const rawP50 = eldHistogram.percentile(50);
    const rawP95 = eldHistogram.percentile(95);
    eldMean = Number.isFinite(rawMean) ? round2(rawMean / 1_000_000) : 0;
    eldMax = Number.isFinite(rawMax) ? round2(rawMax / 1_000_000) : 0;
    eldP50 = Number.isFinite(rawP50) ? round2(rawP50 / 1_000_000) : 0;
    eldP95 = Number.isFinite(rawP95) ? round2(rawP95 / 1_000_000) : 0;
  }

  const load = os.loadavg();
  const errorRate5xxPct =
    totalApiRequests > 0 ? round2((totalApi5xxErrors / totalApiRequests) * 100) : 0;

  return {
    process: {
      pid: process.pid,
      nodeVersion: process.version,
      startedAt: startedAtIso,
      uptimeSec: Math.round(process.uptime()),
    },
    memory: {
      rssMb: toMb(mem.rss),
      heapUsedMb: toMb(mem.heapUsed),
      heapTotalMb: toMb(mem.heapTotal),
      externalMb: toMb(mem.external),
      arrayBuffersMb: toMb(mem.arrayBuffers || 0),
    },
    cpu: {
      processCpuPct: cpuPct,
      userMs: Math.round(process.cpuUsage().user / 1000),
      systemMs: Math.round(process.cpuUsage().system / 1000),
      loadAvg1m: round2(load[0] || 0),
      loadAvg5m: round2(load[1] || 0),
      cpuCount: os.cpus().length,
    },
    eventLoopDelayMs: {
      mean: eldMean,
      p50: eldP50,
      p95: eldP95,
      max: eldMax,
    },
    api: {
      totalRequests: totalApiRequests,
      errors4xx: totalApi4xxErrors,
      errors5xx: totalApi5xxErrors,
      errorRate5xxPct,
      latencyMs: {
        avg: avgMs,
        p50,
        p95,
        max: maxMs,
        sampleSize: count,
      },
    },
  };
}
