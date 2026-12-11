import React, { useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import { SovereignWorld, WorldSnapshot } from '../engine/SovereignWorld';
import {
  BuildToolId,
  CameraMode,
  Language,
  MaterialCategory,
  WeatherSeason,
} from '../types/simulation';
import {
  Activity,
  Award,
  Building2,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Construction,
  Crosshair,
  Droplets,
  Flame,
  Hammer,
  Layers,
  Pickaxe,
  ShieldCheck,
  Shovel,
  Truck,
  Wrench,
} from 'lucide-react';

interface BottomDockProps {
  lang: Language;
  world: SovereignWorld | null;
  snapshot: WorldSnapshot;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

type DockTab = 'tools' | 'machinery' | 'environment' | 'statics' | 'camera' | 'logistics';

const TOOL_LIST: Array<{ id: BuildToolId; icon: React.FC<{ className?: string }>; defaultMat?: MaterialCategory }> = [
  { id: 'soil_survey', icon: Crosshair },
  { id: 'excavate', icon: Shovel },
  { id: 'rebar', icon: Layers, defaultMat: 'rebar_cage' },
  { id: 'concrete', icon: Construction, defaultMat: 'foundation_concrete' },
  { id: 'stone_timber', icon: Pickaxe, defaultMat: 'cut_stone' },
  { id: 'steel_weld', icon: Flame, defaultMat: 'steel_ibeam' },
  { id: 'utilities', icon: Droplets, defaultMat: 'utility_pipe' },
  { id: 'scaffold', icon: Building2, defaultMat: 'scaffold_bay' },
  { id: 'laser_level', icon: Compass },
  { id: 'demolition', icon: Hammer },
  { id: 'landscape_plaque', icon: Award, defaultMat: 'plaque_monument' },
];

const MATERIAL_CHOICES: Record<BuildToolId, MaterialCategory[]> = {
  soil_survey: [],
  excavate: [],
  rebar: ['rebar_cage'],
  concrete: ['foundation_concrete', 'dam_arch'],
  stone_timber: ['cut_stone', 'keystone_arch', 'timber_beam'],
  steel_weld: ['steel_column', 'steel_ibeam', 'glass_facade', 'cable_pylon', 'tunnel_rib'],
  utilities: ['utility_pipe'],
  scaffold: ['scaffold_bay'],
  laser_level: [],
  demolition: [],
  landscape_plaque: ['paver_tile', 'landscape_tree', 'plaque_monument'],
};

export const BottomDock: React.FC<BottomDockProps> = ({
  lang,
  world,
  snapshot,
  collapsed,
  onToggleCollapse,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('tools');
  const t = TRANSLATIONS[lang];

  const subMaterials = MATERIAL_CHOICES[snapshot.activeTool] ?? [];

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ease-out"
      style={{
        width: 'min(960px, 95vw)',
        transform: collapsed ? 'translate(-50%, calc(100% - 28px))' : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="flex items-center gap-1.5 px-3.5 py-1 text-xs font-medium text-stone-200 bg-stone-950/92 border border-b-0 border-stone-800 rounded-t-lg hover:text-amber-400 transition-colors"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? t.showHud : t.hideHud}</span>
      </button>

      {/* Main Dock Panel (No backdrop-blur over WebGL) */}
      <div className="w-full rounded-xl bg-stone-950/92 border border-stone-800 shadow-2xl p-3">
        {/* Category Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-2.5 border-b border-stone-800/80">
          {(
            [
              { id: 'tools', label: t.toolsTab, icon: Hammer },
              { id: 'machinery', label: t.machineryTab, icon: Truck },
              { id: 'environment', label: t.environmentTab, icon: CloudRain },
              { id: 'statics', label: t.staticsTab, icon: Activity },
              { id: 'camera', label: t.cameraTab, icon: Camera },
              { id: 'logistics', label: t.logisticsTab, icon: Wrench },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-600 text-stone-950 font-semibold'
                    : 'text-stone-300 hover:text-stone-100 hover:bg-stone-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="pt-2.5">
          {activeTab === 'tools' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {TOOL_LIST.map((item) => {
                  const Icon = item.icon;
                  const active = snapshot.activeTool === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        world?.setTool(item.id);
                        if (item.defaultMat) world?.setMaterial(item.defaultMat);
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-2 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-stone-800 border-amber-500 text-amber-300 font-semibold'
                          : 'bg-stone-900/70 border-stone-800 text-stone-300 hover:border-stone-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t[`tool_${item.id}`]}</span>
                    </button>
                  );
                })}
              </div>

              {subMaterials.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-stone-900">
                  {subMaterials.map((mat) => (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => world?.setMaterial(mat)}
                      className={`px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap ${
                        snapshot.activeMaterial === mat
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-medium'
                          : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      {t[`mat_${mat}`]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'machinery' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1.5">
                <label className="flex justify-between text-stone-300">
                  <span>{t.craneSlew}</span>
                  <span className="font-mono-tech tabular-nums">{Math.round(snapshot.machinery.craneSlewingDeg)}°</span>
                </label>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={snapshot.machinery.craneSlewingDeg}
                  onChange={(e) => world?.updateMachinery({ craneSlewingDeg: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
                <label className="flex justify-between text-stone-300">
                  <span>{t.craneTrolley}</span>
                  <span className="font-mono-tech tabular-nums">{snapshot.machinery.craneTrolleyDist.toFixed(1)} m</span>
                </label>
                <input
                  type="range"
                  min={6}
                  max={26}
                  step={0.5}
                  value={snapshot.machinery.craneTrolleyDist}
                  onChange={(e) => world?.updateMachinery({ craneTrolleyDist: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex justify-between text-stone-300">
                  <span>{t.craneHoist}</span>
                  <span className="font-mono-tech tabular-nums">{snapshot.machinery.craneHoistHeight.toFixed(1)} m</span>
                </label>
                <input
                  type="range"
                  min={2}
                  max={20}
                  step={0.5}
                  value={snapshot.machinery.craneHoistHeight}
                  onChange={(e) => world?.updateMachinery({ craneHoistHeight: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
                <label className="flex justify-between text-stone-300">
                  <span>{t.excavatorYaw}</span>
                  <span className="font-mono-tech tabular-nums">{Math.round(snapshot.machinery.excavatorYawDeg)}°</span>
                </label>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={snapshot.machinery.excavatorYawDeg}
                  onChange={(e) => world?.updateMachinery({ excavatorYawDeg: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 items-center content-start">
                <button
                  type="button"
                  onClick={() =>
                    world?.updateMachinery({
                      craneHookLoad: snapshot.machinery.craneHookLoad ? null : 'steel_ibeam',
                    })
                  }
                  className="px-2.5 py-1.5 rounded bg-stone-900 border border-stone-700 hover:border-amber-500 text-stone-200 whitespace-nowrap"
                >
                  {t.craneGrabBeam}
                </button>
                <button
                  type="button"
                  onClick={() => world?.triggerExcavatorDig()}
                  className="px-2.5 py-1.5 rounded bg-stone-900 border border-stone-700 hover:border-amber-500 text-stone-200 whitespace-nowrap"
                >
                  {t.excavatorDig}
                </button>
                <button
                  type="button"
                  onClick={() => world?.triggerTruckDump()}
                  className="px-2.5 py-1.5 rounded bg-stone-900 border border-stone-700 hover:border-amber-500 text-stone-200 whitespace-nowrap"
                >
                  {t.truckDump} ({snapshot.machinery.truckBedLoadPct}%)
                </button>
                <button
                  type="button"
                  onClick={() => world?.updateMachinery({ pumpActive: !snapshot.machinery.pumpActive })}
                  className={`px-2.5 py-1.5 rounded border whitespace-nowrap ${
                    snapshot.machinery.pumpActive
                      ? 'bg-sky-600/30 border-sky-400 text-sky-200'
                      : 'bg-stone-900 border-stone-700 text-stone-300'
                  }`}
                >
                  {t.pumpToggle}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'environment' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {(
                  ['spring_clear', 'summer_sun', 'autumn_rain', 'winter_frost'] as WeatherSeason[]
                ).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => world?.setSeason(s)}
                    className={`px-2.5 py-1.5 rounded border transition-colors whitespace-nowrap ${
                      snapshot.environment.season === s
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-medium'
                        : 'bg-stone-900 border-stone-800 text-stone-300 hover:border-stone-700'
                    }`}
                  >
                    {t[`season_${s}`]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => world?.setFloodlights(true)}
                  className="px-2.5 py-1.5 rounded bg-stone-900 border border-stone-700 text-stone-200 hover:border-amber-500 whitespace-nowrap"
                >
                  {t.floodlightsLabel}
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-stone-300">
                  <span>{t.timeOfDayLabel}</span>
                  <span className="font-mono-tech tabular-nums">
                    {Math.floor(snapshot.environment.timeOfDay).toString().padStart(2, '0')}:
                    {Math.floor((snapshot.environment.timeOfDay % 1) * 60)
                      .toString()
                      .padStart(2, '0')}{' '}
                    · {snapshot.environment.temperatureC}°C
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={23.9}
                  step={0.2}
                  value={snapshot.environment.timeOfDay}
                  onChange={(e) => world?.setTimeOfDay(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-stone-400">{t.timeScaleLabel}:</span>
                  {[1, 10, 60].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => world?.setTimeScale(spd)}
                      className={`px-2 py-0.5 rounded font-mono-tech border ${
                        snapshot.environment.timeScale === spd
                          ? 'bg-amber-600 border-amber-500 text-stone-950 font-semibold'
                          : 'bg-stone-900 border-stone-800 text-stone-300'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'statics' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => world?.toggleHeatmap()}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded border whitespace-nowrap ${
                    snapshot.inspection.heatmapActive
                      ? 'bg-amber-600 border-amber-500 text-stone-950 font-semibold'
                      : 'bg-stone-900 border-stone-700 text-stone-200'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>{t.heatmapToggle}</span>
                </button>
                <button
                  type="button"
                  onClick={() => world?.runSeismicInspection()}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded border whitespace-nowrap ${
                    snapshot.inspection.seismicTesting
                      ? 'bg-red-600 border-red-500 text-white font-semibold'
                      : 'bg-stone-900 border-stone-700 text-stone-200 hover:border-amber-500'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t.seismicTest}</span>
                </button>
                <button
                  type="button"
                  onClick={() => world?.runWindTunnelInspection()}
                  className={`px-3 py-1.5 rounded border whitespace-nowrap ${
                    snapshot.inspection.windTesting
                      ? 'bg-sky-600 border-sky-500 text-white font-semibold'
                      : 'bg-stone-900 border-stone-700 text-stone-200 hover:border-amber-500'
                  }`}
                >
                  {t.windTest}
                </button>
                <button
                  type="button"
                  onClick={() => world?.triggerConvoyLoadTest()}
                  className="px-3 py-1.5 rounded bg-stone-900 border border-stone-700 text-stone-200 hover:border-amber-500 whitespace-nowrap"
                >
                  {t.convoyTest}
                </button>
                {snapshot.projectId === 'hydro_dam' && (
                  <button
                    type="button"
                    onClick={() => world?.toggleDamGates()}
                    className="px-3 py-1.5 rounded bg-sky-900/60 border border-sky-500 text-sky-200 whitespace-nowrap"
                  >
                    {t.damGateToggle}
                  </button>
                )}
                {snapshot.projectId === 'mountain_observatory' && (
                  <button
                    type="button"
                    onClick={() => world?.triggerTunnelBore()}
                    className="px-3 py-1.5 rounded bg-stone-900 border border-stone-700 text-stone-200 hover:border-amber-500 whitespace-nowrap"
                  >
                    {t.tunnelBlast}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => world?.recycleRubble()}
                  className="px-3 py-1.5 rounded bg-stone-900 border border-stone-700 text-stone-300 hover:border-amber-500 whitespace-nowrap"
                >
                  {t.clearCollapse}
                </button>
              </div>
              <div className="font-mono-tech text-stone-300 tabular-nums">
                Max FEM: {(snapshot.inspection.maxStressObserved * 100).toFixed(0)}% · Risk:{' '}
                <span className={snapshot.inspection.riskCount > 0 ? 'text-red-400' : 'text-emerald-400'}>
                  {snapshot.inspection.riskCount}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'camera' && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  'orbit',
                  'fps',
                  'tps',
                  'crane_cab',
                  'excavator_cab',
                  'blueprint_table',
                ] as CameraMode[]
              ).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => world?.setCameraMode(mode)}
                  className={`px-3 py-1.5 rounded border transition-colors whitespace-nowrap ${
                    snapshot.cameraMode === mode
                      ? 'bg-amber-600 border-amber-500 text-stone-950 font-semibold'
                      : 'bg-stone-900 border-stone-800 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  {t[`cam_${mode}`]}
                </button>
              ))}
              <span className="text-stone-400 ml-2">
                {lang === 'tr' ? 'WASD: Yürü · Q/E: Dön · V: Kamera' : 'WASD: Walk · Q/E: Turn · V: Camera'}
              </span>
            </div>
          )}

          {activeTab === 'logistics' && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4 text-stone-300 font-mono-tech tabular-nums">
                <span>
                  {lang === 'tr' ? 'Taş' : 'Stone'}: <strong>{snapshot.logistics.stoneStock}</strong>
                </span>
                <span>
                  {lang === 'tr' ? 'Kereste' : 'Timber'}: <strong>{snapshot.logistics.timberStock}</strong>
                </span>
                <span>
                  {lang === 'tr' ? 'Demir' : 'Rebar'}: <strong>{snapshot.logistics.rebarStock}</strong>
                </span>
                <span>
                  {lang === 'tr' ? 'Beton' : 'Concrete'}: <strong>{snapshot.logistics.concreteStock}</strong>
                </span>
                <span>
                  {lang === 'tr' ? 'Yakıt/Yağ' : 'Fuel/Oil'}:{' '}
                  <strong>
                    {Math.round(snapshot.machinery.fuelPct)}% / {Math.round(snapshot.machinery.oilConditionPct)}%
                  </strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => world?.deliverQuarryConvoy()}
                  className="px-3 py-1.5 rounded bg-stone-900 border border-stone-700 hover:border-amber-500 text-stone-200 whitespace-nowrap"
                >
                  {lang === 'tr' ? 'Taş Ocağı & Kereste Sevkiyatı' : 'Quarry & Sawmill Convoy'}
                </button>
                <button
                  type="button"
                  onClick={() => world?.performMaintenance()}
                  className="px-3 py-1.5 rounded bg-stone-900 border border-stone-700 hover:border-amber-500 text-stone-200 whitespace-nowrap"
                >
                  {t.maintenanceRepair}
                </button>
                <button
                  type="button"
                  onClick={() => world?.upgradeSiteOffice()}
                  className="px-3 py-1.5 rounded bg-amber-600/20 border border-amber-500 text-amber-300 whitespace-nowrap"
                >
                  {lang === 'tr'
                    ? `Enes Öztürk Ofisi Lv.${snapshot.logistics.officeLevel} Yükselt`
                    : `Upgrade Office Lv.${snapshot.logistics.officeLevel}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
