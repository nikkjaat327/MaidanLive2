import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { QueryClientProvider } from "@tanstack/react-query";
import { appQueryClient, startQueryPersistence } from "./cache/queryClient.ts";
import { attachSocketQueryCacheSync } from "./cache/socketCacheSync.ts";

import { AuthProvider } from "./context/AuthContext.tsx";
import { LanguageProvider } from "./context/LanguageContext.tsx";
import { AdminThemeProvider } from "./context/AdminThemeContext.tsx";
import { CustomerThemeProvider } from "./context/CustomerThemeContext.tsx";
import { LiveMonitorProvider } from "./context/LiveMonitorContext.tsx";
import { BroadcastPreviewProvider } from "./context/BroadcastPreviewContext.tsx";
import { FloatingCustomerPlayerProvider } from "./context/FloatingCustomerPlayerContext.tsx";
import { PullToRefreshProvider } from "./context/PullToRefreshContext.tsx";
import { UndoToastProvider } from "./context/UndoToastContext.tsx";

import { RouteErrorBoundary } from "./components/common/RouteErrorBoundary.tsx";
import { AppBootSplash } from "./components/common/AppBootSplash.tsx";
import { ApprovalCelebrationOverlay } from "./components/common/ApprovalCelebrationOverlay.tsx";
import { GlobalLiveMonitor } from "./components/streaming/GlobalLiveMonitor.tsx";
import { FloatingYouTubePreviewWindow } from "./components/streaming/FloatingYouTubePreviewWindow.tsx";
import { FloatingCustomerPlayer } from "./components/streaming/FloatingCustomerPlayer.tsx";
import { FloatingScoreboardLogoPreview } from "./components/broadcast/FloatingScoreboardLogoPreview.tsx";

import { offlineScoreService } from "./services/scoreboard/offlineScoreService.ts";
import { MaidanNative } from "./services/native/maidanNativePlugin.ts";
import { initializeNativePushListeners } from "./services/push/pushService.ts";
import { openExternalUrl } from "./services/native/fileAndShareService.ts";
import { useAuth } from "./hooks/useAuth.ts";
import { useEnvAssets } from "./hooks/useEnvAssets.ts";
import { preloadAuthHeroImage, preloadLiveHeroImage } from "./utils/authHeroPreload.ts";
import { clearScrollRestorationCache } from "./hooks/useScrollRestoration.ts";

import { CustomerLayout } from "./components/layout/CustomerLayout.tsx";
import {
  AdminLayout,
  RequireAdminAuth,
} from "./components/layout/AdminLayout.tsx";
import { BroadcasterLayout } from "./components/layout/BroadcasterLayout.tsx";

// Keep primary Customer landing eager for instant initial paint; lazy-load secondary & heavy studio portals
import { HomePage } from "./pages/customer/HomePage.tsx";
import { shouldApplyInitialDefaultRedirect } from "./utils/defaultTab.ts";

const UpdatesPage = lazyNamed(() => import("./pages/customer/UpdatesPage.tsx"), "UpdatesPage");
const ReelsPage = lazyNamed(() => import("./pages/customer/ReelsPage.tsx"), "ReelsPage");
const PostDetailPage = lazyNamed(() => import("./pages/customer/PostDetailPage.tsx"), "PostDetailPage");
const UserProfilePage = lazyNamed(() => import("./pages/customer/UserProfilePage.tsx"), "UserProfilePage");
const MessagesPage = lazyNamed(() => import("./pages/customer/MessagesPage.tsx"), "MessagesPage");
const GroupInvitePreviewPage = lazyNamed(() => import("./pages/customer/GroupInvitePreviewPage.tsx"), "GroupInvitePreviewPage");

function LegacySkillRedirect() {
  const { reelId } = useParams<{ reelId?: string }>();
  const target = reelId ? `/skills/${encodeURIComponent(reelId)}` : "/skills";
  return <Navigate to={target} replace />;
}

function LegacyPostRedirect() {
  const { postId } = useParams<{ postId?: string }>();
  const target = postId ? `/updates/${encodeURIComponent(postId)}` : "/updates";
  return <Navigate to={target} replace />;
}

const CHUNK_RELOAD_GUARD_KEY = "maidanlive_chunk_reload_at";

function isDynamicImportError(err: unknown): boolean {
  const msg = String((err as { message?: unknown } | null)?.message || err || "").toLowerCase();
  return (
    msg.includes("failed to fetch dynamically imported module") ||
    msg.includes("importing a module script failed") ||
    msg.includes("loading chunk") ||
    msg.includes("error loading dynamically imported module")
  );
}

function attemptSingleChunkReload(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const lastTs = Number(window.sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY) || "0");
    if (Number.isFinite(lastTs) && Date.now() - lastTs < 15000) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(Date.now()));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

function lazyNamed<T extends Record<string, any>>(
  loader: () => Promise<T>,
  exportName: keyof T
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const mod = await loader();
        return { default: mod[exportName] };
      } catch (err) {
        lastError = err;
        if (!isDynamicImportError(err) || attempt === 2) {
          break;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 250 * (attempt + 1)));
      }
    }
    if (isDynamicImportError(lastError) && attemptSingleChunkReload()) {
      return new Promise<never>(() => {});
    }
    throw lastError;
  });
}

function RouteLoadingFallback() {
  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-6 space-y-5 animate-pulse" aria-busy="true" aria-label="Loading view">
      <div className="flex items-center justify-between gap-3">
        <div className="h-6 w-40 rounded-lg bg-slate-200" />
        <div className="h-8 w-24 rounded-xl bg-slate-200" />
      </div>
      <div className="flex items-center gap-3 overflow-hidden py-1">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="w-14 h-14 rounded-full bg-slate-200" />
            <div className="h-2.5 w-11 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      {Array.from({ length: 2 }).map((_, idx) => (
        <div key={idx} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-200 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-32 rounded bg-slate-200" />
              <div className="h-3 w-24 rounded bg-slate-200" />
            </div>
          </div>
          <div className="aspect-[4/3] sm:aspect-video w-full bg-slate-200" />
          <div className="p-4 space-y-2">
            <div className="h-3.5 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

// Secondary Customer Portal Pages (code-split)
const LiveStreamsPage = lazyNamed(() => import("./pages/customer/LiveStreamsPage.tsx"), "LiveStreamsPage");
const LiveMatchDetailPage = lazyNamed(() => import("./pages/customer/LiveMatchDetailPage.tsx"), "LiveMatchDetailPage");
const TournamentsPage = lazyNamed(() => import("./pages/customer/TournamentsPage.tsx"), "TournamentsPage");
const TournamentDetailPage = lazyNamed(() => import("./pages/customer/TournamentDetailPage.tsx"), "TournamentDetailPage");
const TeamsPage = lazyNamed(() => import("./pages/customer/TeamsPage.tsx"), "TeamsPage");
const TeamDetailPage = lazyNamed(() => import("./pages/customer/TeamDetailPage.tsx"), "TeamDetailPage");
const TeamInvitePreviewPage = lazyNamed(() => import("./pages/customer/TeamInvitePreviewPage.tsx"), "TeamInvitePreviewPage");
const PlayersPage = lazyNamed(() => import("./pages/customer/PlayersPage.tsx"), "PlayersPage");
const PlayerDetailPage = lazyNamed(() => import("./pages/customer/PlayerDetailPage.tsx"), "PlayerDetailPage");
const PlayerRegistrationPage = lazyNamed(() => import("./pages/customer/PlayerRegistrationPage.tsx"), "PlayerRegistrationPage");
const MyPlayerIdPage = lazyNamed(() => import("./pages/customer/MyPlayerIdPage.tsx"), "MyPlayerIdPage");
const VerifiedPlayerProfilePage = lazyNamed(() => import("./pages/customer/VerifiedPlayerProfilePage.tsx"), "VerifiedPlayerProfilePage");
const AcademyDirectoryPage = lazyNamed(() => import("./pages/customer/AcademyDirectoryPage.tsx"), "AcademyDirectoryPage");
const AcademyRegistrationPage = lazyNamed(() => import("./pages/customer/AcademyRegistrationPage.tsx"), "AcademyRegistrationPage");
const AcademyDetailPage = lazyNamed(() => import("./pages/customer/AcademyDetailPage.tsx"), "AcademyDetailPage");
const MyAcademyDashboardPage = lazyNamed(() => import("./pages/customer/MyAcademyDashboardPage.tsx"), "MyAcademyDashboardPage");
const LeaderboardsPage = lazyNamed(() => import("./pages/customer/LeaderboardsPage.tsx"), "LeaderboardsPage");
const FollowingPage = lazyNamed(() => import("./pages/customer/FollowingPage.tsx"), "FollowingPage");
const FollowRequestsPage = lazyNamed(() => import("./pages/customer/FollowRequestsPage.tsx"), "FollowRequestsPage");
const NotificationsPage = lazyNamed(() => import("./pages/customer/NotificationsPage.tsx"), "NotificationsPage");
const ReplaysPage = lazyNamed(() => import("./pages/customer/ReplaysPage.tsx"), "ReplaysPage");
const SearchPage = lazyNamed(() => import("./pages/customer/SearchPage.tsx"), "SearchPage");
const CalendarPage = lazyNamed(() => import("./pages/customer/CalendarPage.tsx"), "CalendarPage");
const ProfilePage = lazyNamed(() => import("./pages/customer/ProfilePage.tsx"), "ProfilePage");
const CustomerLoginPage = lazyNamed(() => import("./pages/customer/CustomerLoginPage.tsx"), "CustomerLoginPage");
const CustomerRegisterPage = lazyNamed(() => import("./pages/customer/CustomerRegisterPage.tsx"), "CustomerRegisterPage");

// Admin Portal Pages (code-split)
const AdminLoginPage = lazyNamed(() => import("./pages/admin/AdminLoginPage.tsx"), "AdminLoginPage");
const AdminDashboardPage = lazyNamed(() => import("./pages/admin/AdminDashboardPage.tsx"), "AdminDashboardPage");
const AdminLiveStreamsPage = lazyNamed(() => import("./pages/admin/AdminLiveStreamsPage.tsx"), "AdminLiveStreamsPage");
const AdminMatchHealthPage = lazyNamed(() => import("./pages/admin/AdminMatchHealthPage.tsx"), "AdminMatchHealthPage");
const AdminScoreboardPage = lazyNamed(() => import("./pages/admin/AdminScoreboardPage.tsx"), "AdminScoreboardPage");
const AdminTournamentsPage = lazyNamed(() => import("./pages/admin/AdminTournamentsPage.tsx"), "AdminTournamentsPage");
const AdminFixturesPage = lazyNamed(() => import("./pages/admin/AdminFixturesPage.tsx"), "AdminFixturesPage");
const AdminTeamsPage = lazyNamed(() => import("./pages/admin/AdminTeamsPage.tsx"), "AdminTeamsPage");
const AdminPlayersPage = lazyNamed(() => import("./pages/admin/AdminPlayersPage.tsx"), "AdminPlayersPage");
const AdminPlayerRegistrationsPage = lazyNamed(() => import("./pages/admin/AdminPlayerRegistrationsPage.tsx"), "AdminPlayerRegistrationsPage");
const AdminPlayerVerificationDetailPage = lazyNamed(() => import("./pages/admin/AdminPlayerVerificationDetailPage.tsx"), "AdminPlayerVerificationDetailPage");
const AdminAcademyManagementPage = lazyNamed(() => import("./pages/admin/AdminAcademyManagementPage.tsx"), "AdminAcademyManagementPage");
const AdminAcademyVerificationDetailPage = lazyNamed(() => import("./pages/admin/AdminAcademyVerificationDetailPage.tsx"), "AdminAcademyVerificationDetailPage");
const AdminVerificationAuditLogsPage = lazyNamed(() => import("./pages/admin/AdminVerificationAuditLogsPage.tsx"), "AdminVerificationAuditLogsPage");
const AdminRegistrationsPage = lazyNamed(() => import("./pages/admin/AdminRegistrationsPage.tsx"), "AdminRegistrationsPage");
const AdminPaymentsPage = lazyNamed(() => import("./pages/admin/AdminPaymentsPage.tsx"), "AdminPaymentsPage");
const AdminNotificationsPage = lazyNamed(() => import("./pages/admin/AdminNotificationsPage.tsx"), "AdminNotificationsPage");
const AdminHighlightsPage = lazyNamed(() => import("./pages/admin/AdminHighlightsPage.tsx"), "AdminHighlightsPage");
const AdminVenuesPage = lazyNamed(() => import("./pages/admin/AdminVenuesPage.tsx"), "AdminVenuesPage");
const AdminSponsorsPage = lazyNamed(() => import("./pages/admin/AdminSponsorsPage.tsx"), "AdminSponsorsPage");
const AdminModerationPage = lazyNamed(() => import("./pages/admin/AdminModerationPage.tsx"), "AdminModerationPage");
const AdminReportsPage = lazyNamed(() => import("./pages/admin/AdminReportsPage.tsx"), "AdminReportsPage");
const AdminAnalyticsPage = lazyNamed(() => import("./pages/admin/AdminAnalyticsPage.tsx"), "AdminAnalyticsPage");
const AdminOrganizerMonetizationPage = lazyNamed(() => import("./pages/admin/AdminOrganizerMonetizationPage.tsx"), "AdminOrganizerMonetizationPage");
const AdminAuditLogsPage = lazyNamed(() => import("./pages/admin/AdminAuditLogsPage.tsx"), "AdminAuditLogsPage");
const AdminUsersPage = lazyNamed(() => import("./pages/admin/AdminUsersPage.tsx"), "AdminUsersPage");
const AdminPermissionsPage = lazyNamed(() => import("./pages/admin/AdminPermissionsPage.tsx"), "AdminPermissionsPage");
const AdminSettingsPage = lazyNamed(() => import("./pages/admin/AdminSettingsPage.tsx"), "AdminSettingsPage");

// Dedicated Broadcast Studio, Broadcaster Portal & OBS Browser Source Pages (code-split)
const BroadcastOverlayConfigPage = lazyNamed(() => import("./pages/broadcast/BroadcastOverlayConfigPage.tsx"), "BroadcastOverlayConfigPage");
const ObsOverlayViewerPage = lazyNamed(() => import("./pages/broadcast/ObsOverlayViewerPage.tsx"), "ObsOverlayViewerPage");
const AdminObsBroadcastStudioPage = lazyNamed(() => import("./pages/admin/AdminObsBroadcastStudioPage.tsx"), "AdminObsBroadcastStudioPage");
const AdminBroadcastersPage = lazyNamed(() => import("./pages/admin/AdminBroadcastersPage.tsx"), "AdminBroadcastersPage");
const BroadcasterDashboardPage = lazyNamed(() => import("./pages/broadcaster/BroadcasterDashboardPage.tsx"), "BroadcasterDashboardPage");
const BroadcasterStudioPage = lazyNamed(() => import("./pages/broadcaster/BroadcasterStudioPage.tsx"), "BroadcasterStudioPage");
const CameraCompanionPage = lazyNamed(() => import("./pages/broadcast/CameraCompanionPage.tsx"), "CameraCompanionPage");
const GraphicsStudioPage = lazyNamed(() => import("./pages/graphics/GraphicsStudioPage.tsx"), "GraphicsStudioPage");
const GraphicsProgramRendererPage = lazyNamed(() => import("./pages/graphics/GraphicsProgramRendererPage.tsx"), "GraphicsProgramRendererPage");

// Android Back Button Handler (non-blocking double-back exit toast instead of blocking window.confirm)
function AndroidBackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;
  const [exitHintVisible, setExitHintVisible] = useState(false);
  const lastBackPressRef = useRef<number>(0);
  const hintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    let cancelled = false;
    let listenerHandle: { remove: () => Promise<void> } | null = null;

    CapacitorApp.addListener("backButton", () => {
      if (document.documentElement.dataset.fullscreenDrawerOpen === "true") {
        window.dispatchEvent(new CustomEvent("maidanlive:close-fullscreen-drawer"));
        return;
      }
      if (document.documentElement.dataset.playerTouchLocked === "true") {
        window.dispatchEvent(new CustomEvent("maidanlive:unlock-touch"));
        return;
      }
      if (document.documentElement.dataset.broadcastFullscreen === "true") {
        window.dispatchEvent(new CustomEvent("maidanlive:exit-fullscreen"));
        return;
      }
      if (document.documentElement.dataset.huddleViewerOpen === "true") {
        window.dispatchEvent(new CustomEvent("maidanlive:close-huddle-viewer"));
        return;
      }
      if (document.documentElement.dataset.layoutOverlayOpen === "true") {
        window.dispatchEvent(new CustomEvent("maidanlive:close-layout-overlay"));
        return;
      }
      if (document.documentElement.dataset.modalOverlayOpen === "true") {
        window.dispatchEvent(new CustomEvent("maidanlive:close-modal-overlay"));
        return;
      }
      if (pathnameRef.current !== "/") {
        const historyIdx =
          typeof window.history.state?.idx === "number" ? window.history.state.idx : 0;
        if (historyIdx > 0) {
          navigate(-1);
        } else {
          navigate("/", { replace: true });
        }
        return;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        try {
          window.localStorage.removeItem("maidanlive_native_last_route");
        } catch {
          // Ignore storage error
        }
        CapacitorApp.exitApp().catch(() => {});
      } else {
        lastBackPressRef.current = now;
        setExitHintVisible(true);
        if (hintTimerRef.current) {
          window.clearTimeout(hintTimerRef.current);
        }
        hintTimerRef.current = window.setTimeout(() => {
          setExitHintVisible(false);
        }, 2000);
      }
    })
      .then((handle) => {
        if (cancelled) {
          handle.remove().catch(() => {});
          return;
        }
        listenerHandle = handle;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      listenerHandle?.remove().catch(() => {});
      if (hintTimerRef.current) {
        window.clearTimeout(hintTimerRef.current);
      }
    };
  }, [navigate]);

  if (!exitHintVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 rounded-full bg-slate-900/95 text-white text-xs font-semibold shadow-lg border border-white/10 pointer-events-none"
    >
      Press back again to exit MaidanLive
    </div>
  );
}

function sanitizePushNavPath(raw: unknown): string | null {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

function NativePushRouterBridge() {
  const navigate = useNavigate();

  useEffect(() => {
    const navigateSafe = (rawPath: unknown) => {
      const safe = sanitizePushNavPath(rawPath);
      if (safe) {
        navigate(safe);
      }
    };

    const stopPush = initializeNativePushListeners((targetPath) => {
      navigateSafe(targetPath);
    });

    const onWindowPushNavigate = (ev: Event) => {
      const detail = (ev as CustomEvent<{ url?: string }>)?.detail;
      navigateSafe(detail?.url);
    };
    window.addEventListener("maidanlive:push-navigate", onWindowPushNavigate as EventListener);

    let onSwMessage: ((ev: MessageEvent) => void) | null = null;
    if ("serviceWorker" in navigator) {
      onSwMessage = (ev: MessageEvent) => {
        if (ev.data && ev.data.type === "maidanlive:push-navigate") {
          navigateSafe(ev.data.url);
        }
      };
      navigator.serviceWorker.addEventListener("message", onSwMessage);
    }

    if (!Capacitor.isNativePlatform() || typeof document === 'undefined') {
      return () => {
        stopPush();
        window.removeEventListener("maidanlive:push-navigate", onWindowPushNavigate as EventListener);
        if (onSwMessage && "serviceWorker" in navigator) {
          navigator.serviceWorker.removeEventListener("message", onSwMessage);
        }
      };
    }

    const checkPendingNativeNav = () => {
      MaidanNative.getPendingNotificationUrl()
        .then((res) => {
          navigateSafe(res?.url);
        })
        .catch(() => {});
    };
    checkPendingNativeNav();

    let resumeHandle: { remove: () => Promise<void> } | null = null;
    CapacitorApp.addListener("resume", checkPendingNativeNav)
      .then((h) => {
        resumeHandle = h;
      })
      .catch(() => {});

    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a[target="_blank"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = (anchor.getAttribute('href') || '').trim();
      if (!href) return;
      if (!/^https?:\/\//i.test(href)) return;
      try {
        if (new URL(href).origin === window.location.origin) return;
      } catch {
        return;
      }
      e.preventDefault();
      void openExternalUrl(href);
    };

    document.addEventListener('click', onDocumentClick);
    return () => {
      stopPush();
      window.removeEventListener("maidanlive:push-navigate", onWindowPushNavigate as EventListener);
      if (onSwMessage && "serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", onSwMessage);
      }
      resumeHandle?.remove().catch(() => {});
      document.removeEventListener('click', onDocumentClick);
    };
  }, [navigate]);

  return null;
}

function BroadcasterIndexRoute() {
  const { adminUser } = useAuth();

  if (adminUser?.role === "BROADCASTER") {
    return <BroadcasterStudioPage />;
  }

  return <Navigate to="/broadcaster/dashboard" replace />;
}

function RequireNonBroadcasterOverlayAccess() {
  const { adminUser } = useAuth();

  if (adminUser?.role === "BROADCASTER") {
    return <Navigate to="/broadcaster" replace />;
  }

  return <BroadcastOverlayConfigPage />;
}

const NATIVE_LAST_ROUTE_KEY = "maidanlive_native_last_route";
const NATIVE_BOOT_SESSION_KEY = "maidanlive_native_boot_restored";

function readRestorableNativeRoute(): string | null {
  if (!Capacitor.isNativePlatform() || typeof window === "undefined") return null;
  try {
    if (window.sessionStorage.getItem(NATIVE_BOOT_SESSION_KEY) === "1") {
      return null;
    }
    window.sessionStorage.setItem(NATIVE_BOOT_SESSION_KEY, "1");
    const raw = window.localStorage.getItem(NATIVE_LAST_ROUTE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { path?: string; ts?: number };
    if (!parsed?.path || typeof parsed.path !== "string") return null;
    if (!parsed.path.startsWith("/") || parsed.path === "/" || parsed.path.startsWith("/login") || parsed.path.startsWith("/register")) {
      return null;
    }
    if (typeof parsed.ts === "number" && Date.now() - parsed.ts > 12 * 60 * 60 * 1000) {
      return null;
    }
    return parsed.path;
  } catch {
    return null;
  }
}

function NativeRoutePreserver() {
  const location = useLocation();
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || typeof window === "undefined") return;
    const fullPath = `${location.pathname}${location.search || ""}`;
    try {
      if (fullPath === "/") {
        window.localStorage.removeItem(NATIVE_LAST_ROUTE_KEY);
      } else if (!fullPath.startsWith("/login") && !fullPath.startsWith("/register")) {
        window.localStorage.setItem(
          NATIVE_LAST_ROUTE_KEY,
          JSON.stringify({ path: fullPath, ts: Date.now() })
        );
      }
    } catch {
      // Ignore storage error
    }
  }, [location.pathname, location.search]);
  return null;
}

function ScrollToTopOnNavigate() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    clearScrollRestorationCache();
  }, []);

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body) {
      document.body.scrollTop = 0;
    }
  }, [pathname]);

  return null;
}

function InitialHomeOrDefaultRoute() {
  const location = useLocation();
  const [target] = useState<string | null>(() => {
    const restored = readRestorableNativeRoute();
    if (restored) return restored;
    return shouldApplyInitialDefaultRedirect(location.pathname, location.search);
  });
  if (target) {
    return <Navigate to={target} replace />;
  }
  return <HomePage />;
}

function EnvHeadIconsSync() {
  const { rawOverrides } = useEnvAssets();

  useEffect(() => {
    if (typeof document === "undefined") return;

    const anyIcon = rawOverrides.faviconIco || rawOverrides.favicon;
    if (anyIcon) {
      const icoLink = document.querySelector<HTMLLinkElement>('link[rel="icon"][sizes="any"]');
      if (icoLink) icoLink.href = anyIcon;
    }

    const icon32 = rawOverrides.favicon32 || rawOverrides.favicon;
    if (icon32) {
      const link32 = document.querySelector<HTMLLinkElement>('link[rel="icon"][sizes="32x32"]');
      if (link32) link32.href = icon32;
    }

    const icon64 = rawOverrides.favicon64 || rawOverrides.favicon;
    if (icon64) {
      const link64 = document.querySelector<HTMLLinkElement>('link[rel="icon"][sizes="64x64"]');
      if (link64) link64.href = icon64;
    }

    if (rawOverrides.favicon) {
      const link512 = document.querySelector<HTMLLinkElement>('link[rel="icon"][sizes="512x512"]');
      if (link512) link512.href = rawOverrides.favicon;
    }

    if (rawOverrides.appleTouchIcon) {
      const appleLink = document.querySelector<HTMLLinkElement>(
        'link[rel="apple-touch-icon"]'
      );
      if (appleLink) appleLink.href = rawOverrides.appleTouchIcon;
    }

    const ogImg = rawOverrides.pwaIcon512 || rawOverrides.appIcon || rawOverrides.brandLogo;
    if (ogImg) {
      const ogMeta = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
      if (ogMeta) ogMeta.content = ogImg;
    }
  }, [
    rawOverrides.favicon,
    rawOverrides.faviconIco,
    rawOverrides.favicon32,
    rawOverrides.favicon64,
    rawOverrides.appleTouchIcon,
    rawOverrides.pwaIcon512,
    rawOverrides.appIcon,
    rawOverrides.brandLogo,
  ]);

  return null;
}

function RouterAwareErrorBoundary({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  useEffect(() => {
    const handlePreloadError = (event: Event) => {
      event.preventDefault();
      attemptSingleChunkReload();
    };
    window.addEventListener("vite:preloadError", handlePreloadError);
    return () => {
      window.removeEventListener("vite:preloadError", handlePreloadError);
    };
  }, []);
  return (
    <RouteErrorBoundary resetKey={`${location.pathname}${location.search}`}>
      {children}
    </RouteErrorBoundary>
  );
}

export default function App() {
  useEffect(() => {
    offlineScoreService.ensureLifecycleListeners();
    const stopPersistence = startQueryPersistence();
    const stopSocketSync = attachSocketQueryCacheSync();
    const isAuthRoute =
      typeof window !== "undefined" &&
      (window.location.pathname === "/login" || window.location.pathname === "/register");
    const isLiveRoute =
      typeof window !== "undefined" && window.location.pathname.startsWith("/live");
    let authPreloadTimer: number | null = null;
    let livePreloadTimer: number | null = null;
    if (isAuthRoute) {
      preloadAuthHeroImage();
    } else if (typeof window !== "undefined") {
      authPreloadTimer = window.setTimeout(() => {
        preloadAuthHeroImage();
      }, 300);
    }
    if (isLiveRoute) {
      preloadLiveHeroImage();
    } else if (typeof window !== "undefined") {
      livePreloadTimer = window.setTimeout(() => {
        preloadLiveHeroImage();
      }, 750);
    }
    return () => {
      if (authPreloadTimer !== null) window.clearTimeout(authPreloadTimer);
      if (livePreloadTimer !== null) window.clearTimeout(livePreloadTimer);
      stopPersistence();
      stopSocketSync();
    };
  }, []);

  return (
    <QueryClientProvider client={appQueryClient}>
      <LanguageProvider>
      <AdminThemeProvider>
        <CustomerThemeProvider>
          <AuthProvider>
          <LiveMonitorProvider>
            <BroadcastPreviewProvider>
              <FloatingCustomerPlayerProvider>
              <BrowserRouter>
                <PullToRefreshProvider>
                  <UndoToastProvider>
                  <EnvHeadIconsSync />
                  <ScrollToTopOnNavigate />
                  <NativeRoutePreserver />
                  <AndroidBackButtonHandler />
                  <NativePushRouterBridge />

                  <RouterAwareErrorBoundary>
                  <Suspense fallback={<RouteLoadingFallback />}>
                    <Routes>
                      {/* Isolated Public OBS Studio Browser Source Route */}
                      <Route
                        path="/broadcast/overlay/view/:matchId"
                        element={<ObsOverlayViewerPage />}
                      />

                      {/* Isolated Public OBS Hybrid Graphics Program Renderer (Program ONLY, never Preview) */}
                      <Route
                        path="/graphics/program/:matchId"
                        element={<GraphicsProgramRendererPage />}
                      />

                  {/* Standalone Mobile Camera Companion Route */}
                  <Route
                    path="/camera-connect/:cameraDocId"
                    element={<CameraCompanionPage />}
                  />

                  {/* OBS Broadcast Overlay Configuration Studio */}
                  <Route
                    path="/broadcast/overlay"
                    element={<RequireAdminAuth />}
                  >
                    <Route element={<AdminLayout />}>
                      <Route
                        index
                        element={<Navigate to="/admin/live-streams" replace />}
                      />
                      <Route
                        path=":matchId"
                        element={<RequireNonBroadcasterOverlayAccess />}
                      />
                    </Route>
                  </Route>

                  {/* Broadcaster Portal Routes */}
                  <Route path="/broadcaster" element={<RequireAdminAuth />}>
                    <Route element={<BroadcasterLayout />}>
                      <Route index element={<BroadcasterIndexRoute />} />
                      <Route
                        path="dashboard"
                        element={<BroadcasterDashboardPage />}
                      />
                      <Route
                        path="control-room"
                        element={<AdminObsBroadcastStudioPage />}
                      />
                      <Route
                        path="control-room/:matchId"
                        element={<AdminObsBroadcastStudioPage />}
                      />
                      <Route
                        path=":matchId"
                        element={<BroadcasterStudioPage />}
                      />
                    </Route>
                  </Route>

                  {/* Hybrid Graphics Studio (Full-Bleed, Authenticated) */}
                  <Route path="/broadcaster/graphics-studio" element={<RequireAdminAuth />}>
                    <Route index element={<GraphicsStudioPage />} />
                  </Route>

                  {/* Admin Portal Routes */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />

                  <Route path="/admin/graphics-studio" element={<RequireAdminAuth />}>
                    <Route index element={<GraphicsStudioPage />} />
                  </Route>

                  <Route path="/admin" element={<RequireAdminAuth />}>
                    <Route element={<AdminLayout />}>
                      <Route
                        index
                        element={<Navigate to="/admin/dashboard" replace />}
                      />
                      <Route
                        path="dashboard"
                        element={<AdminDashboardPage />}
                      />
                      <Route
                        path="live-streams"
                        element={<AdminLiveStreamsPage />}
                      />
                      <Route
                        path="broadcasters"
                        element={<AdminBroadcastersPage />}
                      />
                      <Route
                        path="broadcast-studio"
                        element={<AdminObsBroadcastStudioPage />}
                      />
                      <Route
                        path="broadcast-studio/:matchId"
                        element={<AdminObsBroadcastStudioPage />}
                      />
                      <Route
                        path="match-health"
                        element={<AdminMatchHealthPage />}
                      />
                      <Route
                        path="scoreboard"
                        element={<AdminScoreboardPage />}
                      />
                      <Route
                        path="scoreboard/:id"
                        element={<AdminScoreboardPage />}
                      />
                      <Route
                        path="tournaments"
                        element={<AdminTournamentsPage />}
                      />
                      <Route
                        path="tournaments/:id/fixtures"
                        element={<AdminFixturesPage />}
                      />
                      <Route path="fixtures" element={<AdminFixturesPage />} />
                      <Route path="teams" element={<AdminTeamsPage />} />
                      <Route path="players" element={<AdminPlayersPage />} />
                      <Route
                        path="player-registrations"
                        element={<AdminPlayerRegistrationsPage />}
                      />
                      <Route
                        path="player-registrations/:id"
                        element={<AdminPlayerVerificationDetailPage />}
                      />
                      <Route
                        path="achievement-verification"
                        element={<Navigate to="/admin/player-registrations" replace />}
                      />
                      <Route
                        path="academies"
                        element={<AdminAcademyManagementPage />}
                      />
                      <Route
                        path="academies/:id"
                        element={<AdminAcademyVerificationDetailPage />}
                      />
                      <Route
                        path="verification-audit-logs"
                        element={<AdminVerificationAuditLogsPage />}
                      />
                      <Route
                        path="registrations"
                        element={<AdminRegistrationsPage />}
                      />
                      <Route path="payments" element={<AdminPaymentsPage />} />
                      <Route
                        path="notifications"
                        element={<AdminNotificationsPage />}
                      />
                      <Route
                        path="highlights"
                        element={<AdminHighlightsPage />}
                      />
                      <Route path="venues" element={<AdminVenuesPage />} />
                      <Route path="sponsors" element={<AdminSponsorsPage />} />
                      <Route
                        path="moderation"
                        element={<AdminModerationPage />}
                      />
                      <Route path="reports" element={<AdminReportsPage />} />
                      <Route
                        path="analytics"
                        element={<AdminAnalyticsPage />}
                      />
                      <Route
                        path="organizer"
                        element={<AdminOrganizerMonetizationPage />}
                      />
                      <Route
                        path="audit-logs"
                        element={<AdminAuditLogsPage />}
                      />
                      <Route path="users" element={<AdminUsersPage />} />
                      <Route
                        path="permissions"
                        element={<AdminPermissionsPage />}
                      />
                      <Route path="settings" element={<AdminSettingsPage />} />
                    </Route>
                  </Route>

                  {/* Customer Portal Routes */}
                  <Route element={<CustomerLayout />}>
                    <Route path="/" element={<InitialHomeOrDefaultRoute />} />
                    <Route path="/updates" element={<UpdatesPage />} />
                    <Route path="/updates/:postId" element={<PostDetailPage />} />
                    <Route path="/posts/:postId" element={<LegacyPostRedirect />} />
                    <Route path="/skills" element={<ReelsPage />} />
                    <Route path="/skills/:reelId" element={<ReelsPage />} />
                    <Route path="/reels" element={<LegacySkillRedirect />} />
                    <Route path="/reels/:reelId" element={<LegacySkillRedirect />} />
                    <Route path="/u/:username" element={<UserProfilePage />} />
                    <Route path="/users/:id" element={<UserProfilePage />} />
                    <Route path="/messages" element={<MessagesPage />} />
                    <Route path="/messages/group-invite/:token" element={<GroupInvitePreviewPage />} />
                    <Route path="/messages/:conversationId" element={<MessagesPage />} />
                    <Route path="/live" element={<LiveStreamsPage />} />
                    <Route path="/live/:id" element={<LiveMatchDetailPage />} />
                    <Route path="/tournaments" element={<TournamentsPage />} />
                    <Route
                      path="/tournaments/:id"
                      element={<TournamentDetailPage />}
                    />
                    <Route path="/teams" element={<TeamsPage />} />
                    <Route path="/teams/invite/:token" element={<TeamInvitePreviewPage />} />
                    <Route path="/teams/:id" element={<TeamDetailPage />} />
                    <Route path="/players" element={<PlayersPage />} />
                    <Route
                      path="/players/register"
                      element={<PlayerRegistrationPage />}
                    />
                    <Route
                      path="/players/id/:identifier"
                      element={<VerifiedPlayerProfilePage />}
                    />
                    <Route path="/players/:id" element={<PlayerDetailPage />} />
                    <Route path="/my-player-id" element={<MyPlayerIdPage />} />
                    <Route path="/academies" element={<AcademyDirectoryPage />} />
                    <Route
                      path="/academies/register"
                      element={<AcademyRegistrationPage />}
                    />
                    <Route
                      path="/academies/:id/edit"
                      element={<AcademyRegistrationPage />}
                    />
                    <Route
                      path="/academies/:id"
                      element={<AcademyDetailPage />}
                    />
                    <Route
                      path="/my-academy"
                      element={<MyAcademyDashboardPage />}
                    />
                    <Route
                      path="/leaderboards"
                      element={<LeaderboardsPage />}
                    />
                    <Route path="/following" element={<FollowingPage />} />
                    <Route
                      path="/follow-requests"
                      element={<FollowRequestsPage />}
                    />
                    <Route
                      path="/notifications"
                      element={<NotificationsPage />}
                    />
                    <Route path="/replays" element={<ReplaysPage />} />
                    <Route path="/search" element={<SearchPage />} />
                    <Route path="/calendar" element={<CalendarPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/login" element={<CustomerLoginPage />} />
                    <Route
                      path="/register"
                      element={<CustomerRegisterPage />}
                    />
                  </Route>

                      {/* Fallback */}
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </RouterAwareErrorBoundary>

                  <AppBootSplash />
                  <ApprovalCelebrationOverlay />
                  <GlobalLiveMonitor />
                  <FloatingScoreboardLogoPreview />
                  <FloatingYouTubePreviewWindow />
                  <FloatingCustomerPlayer />
                  </UndoToastProvider>
                </PullToRefreshProvider>
              </BrowserRouter>
              </FloatingCustomerPlayerProvider>
            </BroadcastPreviewProvider>
          </LiveMonitorProvider>
        </AuthProvider>
      </CustomerThemeProvider>
      </AdminThemeProvider>
    </LanguageProvider>
    </QueryClientProvider>
  );
}
