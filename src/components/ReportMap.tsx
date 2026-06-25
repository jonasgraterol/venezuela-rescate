'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import type { Report, Urgency } from '@/lib/types';
import { URGENCY_CONFIG, STATUS_CONFIG, BUILDING_TYPES, SIGNS_OF_LIFE, HAZARDS_CONFIG } from '@/lib/types';
import { timeAgo } from '@/lib/timeago';
import 'leaflet/dist/leaflet.css';

function FitBounds({ reports }: { reports: Report[] }) {
  const map = useMap();
  useEffect(() => {
    if (reports.length > 0) {
      const lats = reports.map((r) => r.lat);
      const lngs = reports.map((r) => r.lng);
      map.fitBounds([
        [Math.min(...lats) - 0.01, Math.min(...lngs) - 0.01],
        [Math.max(...lats) + 0.01, Math.max(...lngs) + 0.01],
      ]);
    }
  }, [reports, map]);
  return null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function createClusterIcon(cluster: any) {
  const childCount = cluster.getChildCount();
  let color = '#f97316';
  let size = 38;

  if (childCount >= 20) {
    color = '#ef4444';
    size = 52;
  } else if (childCount >= 5) {
    color = '#ea580c';
    size = 44;
  }

  return L.divIcon({
    html: `<div style="
      background: ${color};
      color: white;
      border-radius: 50%;
      width: ${size}px;
      height: ${size}px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: ${size > 48 ? '18px' : '14px'};
      font-family: var(--font-dm-sans), system-ui;
      border: 2px solid rgba(255,255,255,0.3);
      box-shadow: 0 0 20px ${color}66, 0 2px 8px rgba(0,0,0,0.5);
    ">${childCount}</div>`,
    className: '',
    iconSize: L.point(size, size),
  });
}

function ReportUpdateButton({ reportId, onUpdated }: { reportId: string; onUpdated: () => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleUpdate() {
    if (!note.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/reports/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reportId, description: note }),
      });
      if (res.ok) {
        setDone(true);
        onUpdated();
        setTimeout(() => { setOpen(false); setDone(false); setNote(''); }, 2000);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (done) return <p className="text-green-safe text-xs mt-2 font-medium">Actualizado</p>;

  if (!open) {
    return (
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        className="mt-2 text-xs text-amber font-medium hover:underline"
      >
        + Actualizar info
      </button>
    );
  }

  return (
    <div className="mt-2 space-y-1.5" onClick={(e) => e.stopPropagation()}>
      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Info nueva sobre este reporte..."
        className="w-full rounded-lg px-2.5 py-1.5 text-xs"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
      />
      <div className="flex gap-1.5">
        <button
          onClick={handleUpdate}
          disabled={submitting || !note.trim()}
          className="bg-amber text-base px-2.5 py-1 rounded text-xs font-semibold disabled:opacity-40"
        >
          {submitting ? '...' : 'Enviar'}
        </button>
        <button onClick={() => setOpen(false)} className="text-text-muted text-xs px-2">
          Cancelar
        </button>
      </div>
    </div>
  );
}

interface ReportMapProps {
  onSelectReport?: (report: Report) => void;
}

export default function ReportMap({ onSelectReport }: ReportMapProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterUrgency, setFilterUrgency] = useState<Urgency | 'all'>('all');

  const fetchReports = useCallback(async () => {
    try {
      const params = new URLSearchParams({ active: 'true' });
      if (filterUrgency !== 'all') {
        params.set('urgency', filterUrgency);
      }
      const res = await fetch(`/api/reports?${params}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setReports(data);
      }
    } catch {
      // retry next interval
    } finally {
      setLoading(false);
    }
  }, [filterUrgency]);

  useEffect(() => {
    fetchReports();
    const interval = setInterval(fetchReports, 15000);
    return () => clearInterval(interval);
  }, [fetchReports]);

  const activeReports = reports.filter((r) => !['rescatado', 'fallecido'].includes(r.status));
  const totalPeople = useMemo(() => activeReports.reduce((sum, r) => sum + r.estimated_people, 0), [activeReports]);
  const criticoCount = useMemo(() => activeReports.filter((r) => r.urgency === 'critico').length, [activeReports]);

  const urgencyFilters: { key: Urgency | 'all'; label: string; color: string }[] = [
    { key: 'all', label: 'Todos', color: '' },
    { key: 'critico', label: 'Crit', color: 'bg-red-alert' },
    { key: 'alto', label: 'Alto', color: 'bg-orange-high' },
    { key: 'medio', label: 'Med', color: 'bg-amber' },
  ];

  return (
    <div className="relative w-full h-full">
      {/* Stats Panel */}
      <div className="absolute top-3 left-3 z-[1000] bg-surface/95 backdrop-blur-md rounded-xl border border-border shadow-2xl p-3 space-y-2.5 max-w-[260px]">
        {/* Live indicator */}
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-safe animate-pulse" />
          <span className="text-[10px] text-text-muted font-mono uppercase tracking-wider">En vivo</span>
        </div>

        {/* Stats row */}
        <div className="flex gap-3">
          <div>
            <div className="text-2xl font-extrabold text-text-primary leading-none">{activeReports.length}</div>
            <div className="text-[10px] text-text-muted mt-0.5">reportes</div>
          </div>
          <div className="border-l border-border pl-3">
            <div className="text-2xl font-extrabold text-text-primary leading-none">~{totalPeople}</div>
            <div className="text-[10px] text-text-muted mt-0.5">personas</div>
          </div>
          {criticoCount > 0 && (
            <div className="border-l border-border pl-3">
              <div className="text-2xl font-extrabold text-red-alert leading-none animate-pulse-amber">{criticoCount}</div>
              <div className="text-[10px] text-red-alert/70 mt-0.5">críticos</div>
            </div>
          )}
        </div>

        {/* Urgency filters */}
        <div className="flex gap-1">
          {urgencyFilters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilterUrgency(f.key)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                filterUrgency === f.key
                  ? f.key === 'all'
                    ? 'bg-text-primary text-base'
                    : `${f.color} text-white`
                  : 'bg-surface-raised text-text-muted hover:text-text-secondary'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-full bg-base">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-amber border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-text-muted text-sm">Cargando mapa...</p>
          </div>
        </div>
      ) : (
        <MapContainer
          center={[10.4806, -66.9036]}
          zoom={8}
          className="w-full h-full"
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds reports={reports} />
          <MarkerClusterGroup
            chunkedLoading
            iconCreateFunction={createClusterIcon}
            maxClusterRadius={60}
            spiderfyOnMaxZoom
            showCoverageOnHover={false}
            disableClusteringAtZoom={16}
          >
            {reports.map((report) => (
              <CircleMarker
                key={report.id}
                center={[report.lat, report.lng]}
                radius={report.urgency === 'critico' ? 12 : report.urgency === 'alto' ? 9 : 7}
                pathOptions={{
                  color: URGENCY_CONFIG[report.urgency].mapColor,
                  fillColor: URGENCY_CONFIG[report.urgency].mapColor,
                  fillOpacity: 0.85,
                  weight: 2,
                }}
                eventHandlers={{ click: () => onSelectReport?.(report) }}
              >
                <Popup>
                  <div className="text-[13px] max-w-[280px] space-y-1.5">
                    {/* Badges */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] text-white font-bold" style={{ background: URGENCY_CONFIG[report.urgency].mapColor }}>
                        {URGENCY_CONFIG[report.urgency].label.toUpperCase()}
                      </span>
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-medium" style={{ background: 'var(--surface-overlay)', color: 'var(--text-secondary)' }}>
                        {STATUS_CONFIG[report.status].label}
                      </span>
                    </div>

                    {/* People count */}
                    <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                      {report.estimated_people} persona{report.estimated_people > 1 ? 's' : ''} atrapada{report.estimated_people > 1 ? 's' : ''}
                    </p>

                    {/* Building + location */}
                    {report.building_type && (
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {BUILDING_TYPES[report.building_type]}
                        {report.location_detail && ` — ${report.location_detail}`}
                      </p>
                    )}

                    {/* Signs of life */}
                    {report.signs_of_life && report.signs_of_life.length > 0 && (
                      <div className="rounded-lg px-2.5 py-1.5 text-xs" style={{ background: report.signs_of_life.includes('ninguna') ? 'var(--red-glow)' : 'rgba(34,197,94,0.12)', border: report.signs_of_life.includes('ninguna') ? '1px solid var(--red-alert-dim)' : '1px solid var(--green-dim)' }}>
                        <span style={{ color: report.signs_of_life.includes('ninguna') ? 'var(--red-alert)' : 'var(--green-safe)' }}>
                          {report.signs_of_life.map((s) => `${SIGNS_OF_LIFE[s]?.icon || ''} ${SIGNS_OF_LIFE[s]?.label || s}`).join(', ')}
                        </span>
                        {report.hours_since_last_sign != null && (
                          <span style={{ color: 'var(--text-muted)' }}> — hace {report.hours_since_last_sign}h</span>
                        )}
                      </div>
                    )}

                    {/* Hazards */}
                    {report.hazards && report.hazards.length > 0 && (
                      <div className="rounded-lg px-2.5 py-1.5 text-xs" style={{ background: 'var(--red-glow)', border: '1px solid var(--red-alert-dim)' }}>
                        <span style={{ color: 'var(--red-alert)' }}>
                          {report.hazards.map((h) => `${HAZARDS_CONFIG[h]?.icon || ''} ${HAZARDS_CONFIG[h]?.label || h}`).join(', ')}
                        </span>
                      </div>
                    )}

                    {/* Description */}
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{report.description}</p>

                    {report.address && (
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>📍 {report.address}</p>
                    )}

                    {/* Time */}
                    <p className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                      {timeAgo(report.created_at)}
                      {report.updated_at !== report.created_at && ` · act. ${timeAgo(report.updated_at)}`}
                    </p>

                    {report.photo_url && (
                      <img src={report.photo_url} alt="" className="rounded-lg w-full max-h-28 object-cover" />
                    )}

                    <ReportUpdateButton reportId={report.id} onUpdated={fetchReports} />
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MarkerClusterGroup>
        </MapContainer>
      )}
    </div>
  );
}
