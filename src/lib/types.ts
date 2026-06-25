export type Urgency = 'critico' | 'alto' | 'medio';

export type ReportStatus =
  | 'reportado'
  | 'equipo_asignado'
  | 'en_rescate'
  | 'rescatado'
  | 'fallecido';

export type BuildingType = 'casa' | 'edificio' | 'comercio' | 'escuela' | 'otro';

export type SignOfLife = 'voces' | 'golpes' | 'movimiento' | 'ninguna';

export type Hazard = 'gas' | 'fuego' | 'inundacion' | 'estructura_inestable' | 'cables_electricos';

export interface Report {
  id: string;
  lat: number;
  lng: number;
  address: string | null;
  description: string;
  estimated_people: number;
  urgency: Urgency;
  status: ReportStatus;
  photo_url: string | null;
  reporter_name: string | null;
  reporter_phone: string | null;
  rescue_notes: string | null;
  duplicate_of: string | null;
  building_type: BuildingType | null;
  signs_of_life: SignOfLife[] | null;
  hours_since_last_sign: number | null;
  hazards: Hazard[] | null;
  location_detail: string | null;
  created_at: string;
  updated_at: string;
}

export const URGENCY_CONFIG: Record<Urgency, { label: string; color: string; mapColor: string }> = {
  critico: { label: 'Crítico', color: 'bg-red-600', mapColor: '#dc2626' },
  alto: { label: 'Alto', color: 'bg-orange-500', mapColor: '#f97316' },
  medio: { label: 'Medio', color: 'bg-yellow-500', mapColor: '#eab308' },
};

export const STATUS_CONFIG: Record<ReportStatus, { label: string; color: string }> = {
  reportado: { label: 'Reportado', color: 'bg-gray-500' },
  equipo_asignado: { label: 'Equipo Asignado', color: 'bg-blue-500' },
  en_rescate: { label: 'En Rescate', color: 'bg-purple-600' },
  rescatado: { label: 'Rescatado', color: 'bg-green-600' },
  fallecido: { label: 'Fallecido', color: 'bg-black' },
};

export const BUILDING_TYPES: Record<BuildingType, string> = {
  casa: 'Casa / Vivienda',
  edificio: 'Edificio de apartamentos',
  comercio: 'Comercio / Oficina',
  escuela: 'Escuela / Hospital',
  otro: 'Otro',
};

export const SIGNS_OF_LIFE: Record<SignOfLife, { label: string; icon: string }> = {
  voces: { label: 'Se escuchan voces', icon: '🗣️' },
  golpes: { label: 'Se escuchan golpes', icon: '🔨' },
  movimiento: { label: 'Se ve movimiento', icon: '👋' },
  ninguna: { label: 'Sin señales', icon: '⚠️' },
};

export const HAZARDS_CONFIG: Record<Hazard, { label: string; icon: string }> = {
  gas: { label: 'Fuga de gas', icon: '💨' },
  fuego: { label: 'Fuego / humo', icon: '🔥' },
  inundacion: { label: 'Inundación', icon: '🌊' },
  estructura_inestable: { label: 'Estructura inestable', icon: '🏚️' },
  cables_electricos: { label: 'Cables eléctricos', icon: '⚡' },
};
