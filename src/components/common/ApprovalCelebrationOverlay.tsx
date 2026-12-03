import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Award, Building2, ShieldCheck, Sparkles, Trophy, Users, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import type { ApprovalCelebrationData, CelebrationEntityType } from '../../types/index.ts';
import { celebrationService } from '../../services/celebrations/celebrationService.ts';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = () => setReduced(mq.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);
  return reduced;
}

function EntityEmblem({ type }: { type: CelebrationEntityType }) {
  switch (type) {
    case 'player':
      return (
        <div className="relative mx-auto w-24 h-24 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-emerald-500 p-[2px] shadow-[0_0_50px_rgba(249,115,22,0.45)] transition-transform duration-500">
          <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center">
            <ShieldCheck className="w-11 h-11 text-amber-400" />
          </div>
          <span className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center text-white shadow-lg animate-bounce motion-reduce:animate-none">
            <Award className="w-4 h-4" />
          </span>
        </div>
      );
    case 'team':
      return (
        <div className="relative mx-auto w-24 h-24 rounded-2xl bg-gradient-to-br from-teal-400 via-emerald-500 to-cyan-500 p-[2px] shadow-[0_0_50px_rgba(20,184,166,0.45)]">
          <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center">
            <Users className="w-11 h-11 text-teal-400" />
          </div>
        </div>
      );
    case 'tournament':
      return (
        <div className="relative mx-auto w-24 h-24 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 p-[2px] shadow-[0_0_50px_rgba(245,158,11,0.5)]">
          <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center">
            <Trophy className="w-11 h-11 text-amber-400" />
          </div>
        </div>
      );
    case 'academy':
      return (
        <div className="relative mx-auto w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-400 via-blue-500 to-emerald-400 p-[2px] shadow-[0_0_50px_rgba(59,130,246,0.45)]">
          <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center">
            <Building2 className="w-11 h-11 text-sky-400" />
          </div>
        </div>
      );
  }
}

function ConfettiCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const colors = ['#F97316', '#FBBF24', '#10B981', '#38BDF8', '#FB7185', '#FFFFFF'];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * (canvas.height * 0.6),
      vx: (Math.random() - 0.5) * 3.6,
      vy: 2.4 + Math.random() * 4.2,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: colors[Math.floor(Math.random() * colors.length)],
      opacity: 0.75 + Math.random() * 0.25,
    }));

    let frame = 0;
    const tick = () => {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > canvas.height + 30 && frame < 180) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = frame > 220 ? Math.max(0, p.opacity - (frame - 220) / 80) : p.opacity;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        ctx.restore();
      }

      if (frame < 320) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[201]"
    />
  );
}

interface QueuedCelebration extends ApprovalCelebrationData {
  _portal: 'customer' | 'admin';
}

export function ApprovalCelebrationOverlay() {
  const { customerUser, adminUser } = useAuth();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const [queue, setQueue] = useState<QueuedCelebration[]>([]);
  const [acknowledging, setAcknowledging] = useState(false);

  const loadPending = useCallback(async () => {
    const results: QueuedCelebration[] = [];
    if (customerUser) {
      try {
        const list = await celebrationService.getPending('customer');
        for (const item of list) {
          results.push({ ...item, _portal: 'customer' });
        }
      } catch {
        // ignore transient network errors
      }
    }
    if (adminUser) {
      try {
        const list = await celebrationService.getPending('admin');
        for (const item of list) {
          results.push({ ...item, _portal: 'admin' });
        }
      } catch {
        // ignore transient network errors
      }
    }
    if (results.length > 0) {
      setQueue((prev) => {
        const map = new Map<string, QueuedCelebration>();
        for (const item of [...prev, ...results]) {
          if (item?.id && item.status !== 'seen') map.set(item.id, item);
        }
        return Array.from(map.values()).sort(
          (a, b) => new Date(a.approvedAt).getTime() - new Date(b.approvedAt).getTime()
        );
      });
    }
  }, [customerUser?.id, adminUser?.id]);

  useEffect(() => {
    if (!customerUser && !adminUser) {
      setQueue([]);
      return;
    }
    loadPending();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        loadPending();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [customerUser?.id, adminUser?.id, loadPending]);

  useEffect(() => {
    const onRealtimeCelebration = (ev: Event) => {
      const detail = (ev as CustomEvent<{ celebration?: ApprovalCelebrationData }>).detail;
      const cel = detail?.celebration;
      if (!cel?.id) return;
      const portal: 'customer' | 'admin' = customerUser ? 'customer' : 'admin';
      setQueue((prev) => {
        if (prev.some((p) => p.id === cel.id)) return prev;
        return [...prev, { ...cel, _portal: portal }];
      });
    };
    window.addEventListener('maidanlive:celebration', onRealtimeCelebration);
    return () => window.removeEventListener('maidanlive:celebration', onRealtimeCelebration);
  }, [customerUser]);

  const current = queue[0] || null;
  if (!current) return null;

  async function acknowledgeAndAdvance(goToTarget: boolean) {
    if (!current || acknowledging) return;
    setAcknowledging(true);
    const portal = current._portal || (customerUser ? 'customer' : 'admin');
    try {
      await celebrationService.acknowledge(current.id, portal);
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
    } catch {
      // Allow modal dismissal cleanly even on network failure
    } finally {
      const nextRoute = current.targetRoute;
      setQueue((prev) => prev.filter((item) => item.id !== current.id));
      setAcknowledging(false);
      if (goToTarget) {
        navigate(nextRoute && nextRoute.startsWith('/') ? nextRoute : '/');
      }
    }
  }

  return (
    <div
      key={current.id}
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-celebration-backdrop motion-reduce:animate-none"
    >
      {!reducedMotion && <ConfettiCanvas active />}

      <div className="relative z-[202] w-full max-w-lg rounded-3xl border border-white/15 bg-gradient-to-b from-slate-900 via-[#0F172A] to-slate-950 p-7 sm:p-9 text-center shadow-[0_32px_90px_rgba(0,0,0,0.65)] overflow-hidden animate-celebration-pop motion-reduce:animate-none">
        {/* Radial Stadium Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-orange-500/20 blur-3xl animate-pulse motion-reduce:animate-none"
        />

        <button
          type="button"
          onClick={() => acknowledgeAndAdvance(false)}
          aria-label="Close celebration"
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="relative space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold tracking-wider uppercase">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping motion-reduce:animate-none" />
            <Sparkles className="w-3.5 h-3.5" />
            <span>Official MaidanLive Approval</span>
          </div>

          <EntityEmblem type={current.entityType} />

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
              {current.entityType} Approved · {current.entityName}
            </p>
            <h2
              id="celebration-title"
              className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight"
            >
              {current.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md mx-auto">
              {current.message}
            </p>
          </div>

          {Boolean(current.metadata?.uniquePlayerId) && (
            <div className="mx-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/80 border border-orange-500/40">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                Verified Player ID
              </span>
              <span className="font-mono text-sm font-extrabold text-orange-400 tabular-nums">
                {String(current.metadata?.uniquePlayerId)}
              </span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              disabled={acknowledging}
              onClick={() => acknowledgeAndAdvance(true)}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-orange-500 text-white text-sm font-bold shadow-lg shadow-orange-600/30 transition-all hover:scale-[1.01] active:scale-[0.99] whitespace-nowrap disabled:opacity-60"
            >
              <span>{current.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={acknowledging}
              onClick={() => acknowledgeAndAdvance(false)}
              className="min-h-[46px] inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-sm font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
            >
              Explore MaidanLive
            </button>
          </div>

          {queue.length > 1 && (
            <p className="text-[11px] font-medium text-slate-400">
              1 of {queue.length} milestone approvals waiting
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
