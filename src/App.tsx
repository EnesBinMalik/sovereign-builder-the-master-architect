/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { BlueprintModal } from './components/BlueprintModal';
import { BottomDock } from './components/BottomDock';
import { HandbookModal } from './components/HandbookModal';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { TitleOverlay } from './components/TitleOverlay';
import { TopCornerBar } from './components/TopCornerBar';
import { SovereignWorld, WorldSnapshot } from './engine/SovereignWorld';
import { TRANSLATIONS } from './i18n/translations';
import { EnesBuildArchive, Language, ProjectId, SoilAnalysisResult } from './types/simulation';

const INITIAL_SNAPSHOT: WorldSnapshot = {
  projectId: 'stone_manor',
  elements: [],
  machinery: {
    craneSlewingDeg: 25,
    craneTrolleyDist: 14,
    craneHoistHeight: 11,
    craneHookLoad: null,
    excavatorYawDeg: -35,
    excavatorBoomDeg: 14,
    excavatorStickDeg: 8,
    excavatorBucketDeg: -10,
    excavatorPosX: -9,
    excavatorPosZ: -6,
    truckBedLoadPct: 20,
    truckDumping: false,
    mixerSpinning: true,
    pumpActive: false,
    fuelPct: 92,
    oilConditionPct: 94,
    hydraulicsHealthPct: 96,
  },
  logistics: {
    stoneStock: 80,
    timberStock: 65,
    rebarStock: 90,
    concreteStock: 100,
    budget: 850000,
    spent: 0,
    wastePct: 2.1,
    officeLevel: 1,
  },
  environment: {
    season: 'spring_clear',
    timeOfDay: 10.5,
    timeScale: 1,
    windSpeedKmh: 18,
    waterPitLevel: 0,
    reservoirLevel: 1.5,
    turbineMw: 0,
    temperatureC: 19,
  },
  inspection: {
    heatmapActive: false,
    seismicTesting: false,
    windTesting: false,
    certified: false,
    maxStressObserved: 0.2,
    riskCount: 0,
    plaquePlaced: false,
    lastNotice: null,
  },
  cameraMode: 'orbit',
  activeTool: 'soil_survey',
  activeMaterial: 'foundation_concrete',
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<SovereignWorld | null>(null);

  const [lang, setLang] = useState<Language>('tr');
  const [showTitle, setShowTitle] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ProjectId>('stone_manor');
  const [snapshot, setSnapshot] = useState<WorldSnapshot>(INITIAL_SNAPSHOT);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [showHandbook, setShowHandbook] = useState(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [soilResult, setSoilResult] = useState<SoilAnalysisResult | null>(null);
  const langRef = useRef<Language>(lang);
  langRef.current = lang;

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const world = new SovereignWorld(mount, {
      onStateSync: (snap) => setSnapshot(snap),
      onNotice: (key) => {
        const msg = TRANSLATIONS[langRef.current][key] ?? key;
        setNoticeText(msg);
        window.setTimeout(() => {
          setNoticeText((prev) => (prev === msg ? null : prev));
        }, 4800);
      },
      onSoilSurvey: (res) => {
        setSoilResult(res);
        window.setTimeout(() => {
          setSoilResult((prev) => (prev === res ? null : prev));
        }, 5500);
      },
    });
    worldRef.current = world;

    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  const handleToggleLang = () => {
    setLang((prev) => (prev === 'tr' ? 'en' : 'tr'));
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    worldRef.current?.audio.setMuted(next);
  };

  const handleSelectProject = (id: ProjectId) => {
    setSelectedProject(id);
    worldRef.current?.loadProject(id);
  };

  const handleExportEnesBuild = () => {
    if (!worldRef.current) return;
    const archive = worldRef.current.exportArchive();
    // Also persist quick autosave in localStorage
    try {
      localStorage.setItem('sovereign_builder_autosave', JSON.stringify(archive));
    } catch {
      // Ignore quota errors
    }
    const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EnesOzturk_${archive.projectId}.enesbuild`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportEnesBuild = (archive: EnesBuildArchive) => {
    setSelectedProject(archive.projectId);
    worldRef.current?.importArchive(archive);
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-stone-950">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Title Screen */}
      {showTitle && (
        <TitleOverlay
          lang={lang}
          onToggleLang={handleToggleLang}
          selectedProject={selectedProject}
          onSelectProject={handleSelectProject}
          onStart={() => {
            worldRef.current?.audio.init();
            setShowTitle(false);
          }}
          onImportArchive={handleImportEnesBuild}
        />
      )}

      {/* Active HUD */}
      {!showTitle && (
        <>
          <TopCornerBar
            lang={lang}
            snapshot={snapshot}
            muted={muted}
            onToggleMute={handleToggleMute}
            onToggleLang={handleToggleLang}
            onOpenBlueprint={() => setShowBlueprint(true)}
            onOpenHandbook={() => setShowHandbook(true)}
            onOpenPhoto={() => worldRef.current?.setCameraMode('photo')}
            onExportArchive={handleExportEnesBuild}
            onReturnTitle={() => setShowTitle(true)}
          />

          {/* Engineering Rule / Soil Survey Toast */}
          {(noticeText || soilResult) && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 max-w-lg w-[90vw] pointer-events-none">
              {noticeText && (
                <div className="rounded-lg border border-amber-500/70 bg-stone-950/92 px-4 py-2.5 text-xs text-amber-200 shadow-lg text-center">
                  {noticeText}
                </div>
              )}
              {soilResult && (
                <div className="mt-2 rounded-lg border border-stone-700 bg-stone-950/92 px-4 py-3 text-xs text-stone-200 shadow-lg">
                  <p className="font-display font-semibold text-amber-400">
                    {lang === 'tr' ? 'Geoteknik Zemin Sondaj Raporu' : 'Geotechnical Soil Borehole Report'}
                  </p>
                  <p className="font-mono-tech text-stone-300 mt-1 tabular-nums">
                    {lang === 'tr' ? 'Bitkisel Toprak' : 'Topsoil'}: {soilResult.topsoilDepth}m ·{' '}
                    {lang === 'tr' ? 'Kil' : 'Clay'}: {soilResult.clayDepth}m ·{' '}
                    {lang === 'tr' ? 'Anakaya' : 'Bedrock'}: {soilResult.bedrockDepth}m ·{' '}
                    {lang === 'tr' ? 'Taşıma Gücü' : 'Bearing'}: {soilResult.bearingCapacityKpa} kPa
                  </p>
                  <p className="text-stone-400 mt-1">{soilResult.recommendation}</p>
                </div>
              )}
            </div>
          )}

          {snapshot.cameraMode === 'photo' ? (
            <PhotoModeOverlay
              lang={lang}
              world={worldRef.current}
              onClose={() => worldRef.current?.setCameraMode('orbit')}
            />
          ) : (
            <BottomDock
              lang={lang}
              world={worldRef.current}
              snapshot={snapshot}
              collapsed={dockCollapsed}
              onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
            />
          )}
        </>
      )}

      {showBlueprint && (
        <BlueprintModal
          lang={lang}
          projectId={snapshot.projectId}
          onSelectProject={handleSelectProject}
          onClose={() => setShowBlueprint(false)}
        />
      )}

      {showHandbook && <HandbookModal lang={lang} onClose={() => setShowHandbook(false)} />}
    </main>
  );
}
