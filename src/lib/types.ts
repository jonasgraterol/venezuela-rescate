export type Urgency = 'critico' | 'alto' | 'medio';

export type ReportStatus =
  | 'reportado'
  | 'equipo_asignado'
  | 'en_rescate'
  | 'rescatado'
  | 'fallecido';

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
