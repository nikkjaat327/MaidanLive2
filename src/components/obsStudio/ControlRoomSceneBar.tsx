import {
  ArrowRightLeft,
  Check,
  Layers,
  Loader2,
  Plus,
  Radio,
  Eye,
  MonitorPlay,
} from "lucide-react";
import type {
  BroadcastSceneData,
  ObsControllerProfileData,
} from "../../types/obs.ts";

interface ControlRoomSceneBarProps {
  profile: ObsControllerProfileData;
  scenes: BroadcastSceneData[];
  obsConnected: boolean;
  switchingKey: string | null;
  applyingLayout: boolean;
  triggeringTransition?: boolean;
  onSwitchObsScene: (sceneName: string) => void;
  onApplySavedScene: (scene: BroadcastSceneData) => void;
  onTriggerSceneTransition?: () => void;
  onAddSceneClick: () => void;
}

export function ControlRoomSceneBar({
  profile,
  scenes,
  obsConnected,
  switchingKey,
  applyingLayout,
  triggeringTransition = false,
  onSwitchObsScene,
  onApplySavedScene,
  onTriggerSceneTransition,
  onAddSceneClick,
}: ControlRoomSceneBarProps) {
  const obsScenes = profile.obsScenes || [];
  const hasObsScenes = obsScenes.length > 0;
  const hasScenes = hasObsScenes || scenes.length > 0;
  const isBusy = switchingKey !== null || applyingLayout;

  const activeScene = hasObsScenes
    ? profile.activeObsScene
    : profile.activeObsScene;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] shadow-xl shadow-black/10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10 text-purple-300">
            <Layers className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-white">
                Live Scene Control
              </h3>

              {obsConnected ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  OBS Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                  OBS Offline
                </span>
              )}
            </div>

            <p className="mt-0.5 text-[11px] text-slate-500">
              Switch broadcast scenes and manage your live layout
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddSceneClick}
          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 text-xs font-semibold text-purple-200 transition hover:border-purple-400/60 hover:bg-purple-500/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
        >
          <Plus className="h-4 w-4" />
          Add Scene
        </button>
      </div>

      {/* Scene section */}
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Available Scenes
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Select a scene to control your broadcast layout
            </p>
          </div>

          {hasScenes && (
            <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-400">
              {hasObsScenes ? obsScenes.length : scenes.length} Scenes
            </span>
          )}
        </div>

        {!hasScenes ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-4 py-8 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
              <MonitorPlay className="h-5 w-5" />
            </div>

            <p className="text-sm font-semibold text-slate-200">
              No scenes available
            </p>

            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Connect OBS Studio or create a saved layout preset to start
              managing your live scenes.
            </p>

            <button
              type="button"
              onClick={onAddSceneClick}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-purple-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Your First Scene
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {hasObsScenes
              ? obsScenes.slice(0, 6).map((sceneName, idx) => {
                  const active = obsConnected && activeScene === sceneName;

                  const isPreview =
                    obsConnected &&
                    Boolean(profile.studioModeEnabled) &&
                    profile.previewObsScene === sceneName &&
                    !active;

                  const busy = switchingKey === `scene:${sceneName}`;
                  const friendly =
                    profile.sceneLabels?.[sceneName]?.trim() || sceneName;

                  return (
                    <button
                      key={sceneName}
                      type="button"
                      disabled={!obsConnected || switchingKey !== null}
                      onClick={() => onSwitchObsScene(sceneName)}
                      className={`group relative flex min-h-[76px] min-w-0 items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                        active
                          ? "border-purple-500/70 bg-purple-500/10 shadow-[0_0_18px_rgba(147,51,234,0.10)]"
                          : isPreview
                          ? "border-emerald-500/40 bg-emerald-500/[0.06] hover:border-emerald-400/70"
                          : "border-slate-800 bg-[#101624] hover:border-slate-600 hover:bg-slate-800/70"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            active
                              ? "bg-purple-500/20 text-purple-300"
                              : isPreview
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-slate-800 text-slate-400 group-hover:text-slate-200"
                          }`}
                        >
                          {busy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <MonitorPlay className="h-4 w-4" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-xs font-bold text-slate-100">
                              {friendly}
                            </span>
                          </div>

                          <p className="mt-1 truncate text-[10px] text-slate-500">
                            {busy ? "Switching scene..." : `Scene ${idx + 1}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center">
                        {active ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/15 px-2 py-1 text-[9px] font-bold tracking-wide text-purple-300">
                            <Radio className="h-3 w-3" />
                            LIVE
                          </span>
                        ) : isPreview ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-[9px] font-bold tracking-wide text-emerald-300">
                            <Eye className="h-3 w-3" />
                            PREVIEW
                          </span>
                        ) : (
                          <ArrowRightLeft className="h-3.5 w-3.5 text-slate-600 transition group-hover:text-slate-300" />
                        )}
                      </div>
                    </button>
                  );
                })
              : scenes.slice(0, 6).map((sc, idx) => {
                  const active =
                    obsConnected && profile.activeObsScene === sc.obsSceneName;

                  return (
                    <button
                      key={sc.id}
                      type="button"
                      disabled={!obsConnected || applyingLayout}
                      onClick={() => onApplySavedScene(sc)}
                      className={`group flex min-h-[76px] min-w-0 items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                        active
                          ? "border-purple-500/70 bg-purple-500/10"
                          : "border-slate-800 bg-[#101624] hover:border-slate-600 hover:bg-slate-800/70"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            active
                              ? "bg-purple-500/20 text-purple-300"
                              : "bg-slate-800 text-slate-400 group-hover:text-slate-200"
                          }`}
                        >
                          <MonitorPlay className="h-4 w-4" />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-100">
                            {sc.name}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            Saved Layout · Scene {idx + 1}
                          </p>
                        </div>
                      </div>

                      {active ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-purple-500/15 px-2 py-1 text-[9px] font-bold text-purple-300">
                          <Check className="h-3 w-3" />
                          ACTIVE
                        </span>
                      ) : (
                        <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 text-slate-600 transition group-hover:text-slate-300" />
                      )}
                    </button>
                  );
                })}
          </div>
        )}

        {!obsConnected && hasScenes && (
          <p className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-300">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
            Connect OBS Studio to enable scene switching.
          </p>
        )}
      </div>

      {/* Footer actions */}
      {onTriggerSceneTransition && (
        <div className="flex flex-col gap-3 border-t border-slate-800/80 bg-[#090E18] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-200">
              Studio Mode Transition
            </p>
            <p className="mt-0.5 text-[10px] text-slate-500">
              Send your OBS preview scene to the live program.
            </p>
          </div>

          <button
            type="button"
            disabled={
              !obsConnected || triggeringTransition || switchingKey !== null
            }
            onClick={onTriggerSceneTransition}
            title={
              profile.studioModeEnabled && profile.previewObsScene
                ? `Transition Preview (${profile.previewObsScene}) to Program via OBS Studio Mode`
                : "Trigger OBS Studio Mode Scene Transition"
            }
            className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 text-xs font-bold text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/40 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            {triggeringTransition ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRightLeft className="h-4 w-4" />
            )}
            {triggeringTransition ? "Transitioning..." : "Trigger Transition"}
          </button>
        </div>
      )}
    </section>
  );
}
