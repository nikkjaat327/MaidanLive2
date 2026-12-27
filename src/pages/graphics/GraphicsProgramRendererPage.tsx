import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { graphicsEngineService } from '../../services/graphics/graphicsEngineService.ts';
import type { GraphicsProgramSlot } from '../../types/graphicsStudio.ts';
import { GraphicsTemplateCanvas } from '../../components/graphicsStudio/GraphicsTemplateCanvas.tsx';

/**
 * Dedicated, strictly isolated transparent OBS Studio Browser Source Renderer.
 * Connects ONLY to `graphics-program:<matchId>` and renders ONLY explicitly activated
 * TAKE / ON AIR Program graphics. Private Preview graphics NEVER reach this route.
 */
export function GraphicsProgramRendererPage() {
  const { matchId = '' } = useParams<{ matchId: string }>();
  const [program, setProgram] = useState<GraphicsProgramSlot | null>(null);
  const [liveData, setLiveData] = useState<Record<string, unknown>>({});
  const confirmedRef = useRef<Set<string>>(new Set());

  const loadInitialState = useCallback(async () => {
    if (!matchId) return;
    try {
      const res = await graphicsEngineService.getProgramRendererState(matchId);
      setProgram(res.program || null);
      setLiveData(res.liveData || {});
    } catch {
      // Keep canvas transparent on transient network failure
    }
  }, [matchId]);

  useEffect(() => {
    const prevBg = document.body.style.background;
    const prevHtmlBg = document.documentElement.style.background;
    document.body.style.background = 'transparent';
    document.documentElement.style.background = 'transparent';
    return () => {
      document.body.style.background = prevBg;
      document.documentElement.style.background = prevHtmlBg;
    };
  }, []);

  useEffect(() => {
    void loadInitialState();
    if (!matchId) return;
    const socket = getSocketClient();
    const join = () => {
      socket.emit('graphics-program:join', matchId);
    };
    if (socket.connected) join();
    socket.on('connect', join);

    const onProgramChange = (payload: any) => {
      if (payload?.matchId && payload.matchId !== matchId) return;
      if (payload?.program) setProgram(payload.program);
    };
    const onDataUpdated = (payload: any) => {
      if (payload?.matchId && payload.matchId !== matchId) return;
      if (payload?.liveData) setLiveData(payload.liveData);
    };

    socket.on('graphics:program:take', onProgramChange);
    socket.on('graphics:program:updated', onProgramChange);
    socket.on('graphics:program:hide', onProgramChange);
    socket.on('graphics:program:cleared', onProgramChange);
    socket.on('graphics:data:updated', onDataUpdated);

    return () => {
      socket.emit('graphics-program:leave', matchId);
      socket.off('connect', join);
      socket.off('graphics:program:take', onProgramChange);
      socket.off('graphics:program:updated', onProgramChange);
      socket.off('graphics:program:hide', onProgramChange);
      socket.off('graphics:program:cleared', onProgramChange);
      socket.off('graphics:data:updated', onDataUpdated);
    };
  }, [matchId, loadInitialState]);

  const handleRendered = useCallback(
    (activationId: string) => {
      if (!matchId || !activationId || confirmedRef.current.has(activationId)) return;
      confirmedRef.current.add(activationId);
      void graphicsEngineService.confirmProgramActivation(matchId, activationId).catch(() => {});
    },
    [matchId]
  );

  if (!program?.visible || !program?.templateSnapshot) {
    return <div className="w-screen h-screen bg-transparent overflow-hidden" />;
  }

  const mergedData: Record<string, unknown> = {
    ...liveData,
    ...(program.data || {}),
  };

  return (
    <div className="w-screen h-screen bg-transparent overflow-hidden">
      <GraphicsTemplateCanvas
        key={`${program.activationId}_${program.templateVersion}`}
        template={program.templateSnapshot}
        data={mergedData}
        activationId={program.activationId}
        transparent
        onRendered={handleRendered}
      />
    </div>
  );
}
