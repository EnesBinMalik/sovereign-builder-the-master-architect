export type Language = 'tr' | 'en';

export type ProjectId =
  | 'stone_manor'
  | 'suspension_bridge'
  | 'mountain_observatory'
  | 'hydro_dam'
  | 'autonomous_campus'
  | 'free_architect';

export type BuildToolId =
  | 'soil_survey'
  | 'excavate'
  | 'rebar'
  | 'concrete'
  | 'stone_timber'
  | 'steel_weld'
  | 'utilities'
  | 'scaffold'
  | 'laser_level'
  | 'demolition'
  | 'landscape_plaque';

export type CameraMode =
  | 'orbit'
  | 'fps'
  | 'tps'
  | 'crane_cab'
  | 'excavator_cab'
  | 'blueprint_table'
  | 'photo';

export type WeatherSeason =
  | 'spring_clear'
  | 'summer_sun'
  | 'autumn_rain'
  | 'winter_frost';

export type HandToolId =
  | 'none'
  | 'chisel'
  | 'trowel'
  | 'plumb_bob'
  | 'laser'
  | 'chainsaw'
  | 'welder'
  | 'sledgehammer';

export type MaterialCategory =
  | 'foundation_concrete'
  | 'rebar_cage'
  | 'cut_stone'
  | 'keystone_arch'
  | 'timber_beam'
  | 'steel_ibeam'
  | 'steel_column'
  | 'glass_facade'
  | 'utility_pipe'
  | 'scaffold_bay'
  | 'dam_arch'
  | 'cable_pylon'
  | 'tunnel_rib'
  | 'paver_tile'
  | 'landscape_tree'
  | 'plaque_monument';

export interface StructuralElement {
  id: string;
  category: MaterialCategory;
  x: number;
  y: number;
  z: number;
  rotY: number;
  width: number;
  height: number;
  depth: number;
  hasRebar: boolean;
  cureProgress: number; // 0..1 (1 = fully cured 28-day strength)
  stressRatio: number; // 0..1.5+ (>1.0 = failure)
  isGrounded: boolean;
  hasUtilities: boolean;
  isDamaged: boolean;
  isCollapsing: boolean;
  velY: number;
  velX: number;
  velZ: number;
  rotVelX: number;
  rotVelZ: number;
  createdAt: number;
}

export interface SoilAnalysisResult {
  x: number;
  z: number;
  topsoilDepth: number; // meters
  clayDepth: number; // meters
  bedrockDepth: number; // meters
  bearingCapacityKpa: number;
  moisturePct: number;
  recommendation: string;
}

export interface MachineryState {
  craneSlewingDeg: number; // -180..180
  craneTrolleyDist: number; // 6..26m
  craneHoistHeight: number; // 2..20m
  craneHookLoad: string | null;
  excavatorYawDeg: number;
  excavatorBoomDeg: number;
  excavatorStickDeg: number;
  excavatorBucketDeg: number;
  excavatorPosX: number;
  excavatorPosZ: number;
  truckBedLoadPct: number; // 0..100
  truckDumping: boolean;
  mixerSpinning: boolean;
  pumpActive: boolean;
  fuelPct: number;
  oilConditionPct: number;
  hydraulicsHealthPct: number;
}

export interface LogisticsState {
  stoneStock: number;
  timberStock: number;
  rebarStock: number;
  concreteStock: number;
  budget: number;
  spent: number;
  wastePct: number;
  officeLevel: number;
}

export interface EnvironmentState {
  season: WeatherSeason;
  timeOfDay: number; // 0..24
  timeScale: number; // 1, 10, 60
  windSpeedKmh: number;
  waterPitLevel: number; // 0..2.2m inside excavation
  reservoirLevel: number; // 0..14m for hydro dam
  turbineMw: number;
  temperatureC: number;
}

export interface InspectionState {
  heatmapActive: boolean;
  seismicTesting: boolean;
  windTesting: boolean;
  certified: boolean;
  maxStressObserved: number;
  riskCount: number;
  plaquePlaced: boolean;
  lastNotice: string | null;
}

export interface CampaignProject {
  id: ProjectId;
  code: string;
  titleTr: string;
  titleEn: string;
  regionTr: string;
  regionEn: string;
  summaryTr: string;
  summaryEn: string;
  budget: number;
  targetElements: number;
  requiresBridge?: boolean;
  requiresDam?: boolean;
  requiresTunnel?: boolean;
  requiresSteelTower?: boolean;
  milestonesTr: string[];
  milestonesEn: string[];
  blueprintNotesTr: string;
  blueprintNotesEn: string;
}

export interface EnesBuildArchive {
  format: 'ENESBUILD_V1';
  signature: 'ENES OZTURK — SOVEREIGN BUILDER v1.0';
  studio: 'E-Studios';
  savedAt: string;
  projectId: ProjectId;
  terrainDeltas: Array<{ index: number; delta: number }>;
  elements: StructuralElement[];
  machinery: MachineryState;
  logistics: LogisticsState;
  environment: EnvironmentState;
  certified: boolean;
  plaquePlaced: boolean;
}
