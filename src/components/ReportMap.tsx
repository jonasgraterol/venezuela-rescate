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

interface ReportMapProps {
  onSelectReport?: (report: Report) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function createClusterIcon(cluster: any) {
  const childCount = cluster.getChildCount();
  let size = 'small';
  let color = '#f97316'; // orange

  if (childCount >= 20) {
    size = 'large';
    color = '#dc2626'; // red
  } else if (childCount >= 5) {
    size = 'medium';
    color = '#ea580c'; // dark orange
  }

  const dimensions = size === 'large' ? 56 : size === 'medium' ? 46 : 36;

  return L.divIcon({
    html: `<div style="
      background: ${color};
      color: white;
      border-radius: 50%;
      width: ${dimensions}px;
      height: ${dimensions}px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: ${size === 'large' ? '18px' : '14px'};
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.4);
    ">${childCount}</div>`,
    className: '',
    iconSize: L.point(dimensions, dimensions),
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

  if (done) return <p className="text-green-600 text-xs mt-2">✅ Actualizado</p>;

  if (!open) {
    return (
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        className="mt-2 text-xs text-blue-600 underline"
      >
        Actualizar este reporte
      </button>
    );
  }

  return (
    <div className="mt-2 space-y-1" onClick={(e) => e.stopPropagation()}>
      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Agrega información nueva..."
        className="w-full border rounded px-2 py-1 text-xs"
      />
      <div className="flex gap-1">
        <button
          onClick={handleUpdate}
          disabled={submitting || !note.trim()}
          className="bg-blue-600 text-white px-2 py-1 rounded text-xs disabled:opacity-50"
        >
          {submitting ? '...' : 'Enviar'}
        </button>
        <button
          onClick={() => setOpen(false)}
          className="text-gray-500 text-xs px-2"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

export default function ReportMap({ onSelectReport }: ReportMapProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterUrgency, setFilterUrgency] = useState<Urgency | 'all'>('all');

  async function fetchReports() {
    try {
      const params = new URLSearchParams({ active: 'true' });
      if (filterUrgency !== 'all') {
        params.set('urgency', filterUrgency);
      }
      const res = await fetch(`/api/reports?${params}`);
      const data = await res.json();
      setReports(data);
    } catch {
      // silent retry on next interval
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReports();
    const interval = setInterval(fetchReports, 15000);
    return () => clearInterval(interval);
  }, [filterUrgency]);

  const activeReports = reports.filter((r) => !['rescatado', 'fallecido'].includes(r.status));

  const totalPeople = useMemo(
    () => activeReports.reduce((sum, r) => sum + r.estimated_people, 0),
    [activeReports]
  );

  const criticoCount = useMemo(
    () => activeReports.filter((r) => r.urgency === 'critico').length,
    [activeReports]
  );

  return (
    <div className="relative w-full h-full">
      {/* Stats + Filters Panel */}
      <div className="absolute top-3 left-3 z-[1000] bg-white/95 backdrop-blur rounded-lg shadow-lg p-3 space-y-2 max-w-[280px]">
        <div className="text-sm font-bold text-gray-900">
          🆘 {activeReports.length} reportes activos
        </div>
        <div className="flex gap-3 text-xs text-gray-600">
          <span>👥 ~{totalPeople} personas</span>
          {criticoCount > 0 && (
            <span className="text-red-600 font-bold">🔴 {criticoCount} críticos</span>
          )}
        </div>
        <div className="flex gap-1 flex-wrap">
          <button
            onClick={() => setFilterUrgency('all')}
            className={`px-2 py-1 rounded text-xs font-semibold ${
              filterUrgency === 'all' ? 'bg-gray-800 text-white' : 'bg-gray-100'
            }`}
          >
            Todos
          </button>
          {(Object.entries(URGENCY_CONFIG) as [Urgency, typeof URGENCY_CONFIG[Urgency]][]).map(
            ([key, config]) => (
              <button
                key={key}
                onClick={() => setFilterUrgency(key)}
                className={`px-2 py-1 rounded text-xs font-semibold text-white ${config.color} ${
                  filterUrgency === key ? 'ring-2 ring-offset-1 ring-gray-800' : 'opacity-60'
                }`}
              >
                {config.label}
              </button>
            )
          )}
        </div>
        <p className="text-[10px] text-gray-400">
          Los círculos numerados agrupan reportes cercanos. Haz zoom para ver cada uno.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-full bg-gray-100">
          <p className="text-gray-500">Cargando mapa...</p>
        </div>
      ) : (
        <MapContainer
          center={[10.4806, -66.9036]}
          zoom={8}
          className="w-full h-full"
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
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
                  fillOpacity: 0.8,
                  weight: 2,
                }}
                eventHandlers={{
                  click: () => onSelectReport?.(report),
                }}
              >
                <Popup>
                  <div className="text-sm max-w-[280px]">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs text-white font-bold ${URGENCY_CONFIG[report.urgency].color}`}
                      >
                        {URGENCY_CONFIG[report.urgency].label}
                      </span>
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs text-white ${STATUS_CONFIG[report.status].color}`}
                      >
                        {STATUS_CONFIG[report.status].label}
                      </span>
                    </div>

                    <p className="font-semibold mb-1">
                      👥 ~{report.estimated_people} persona{report.estimated_people > 1 ? 's' : ''} atrapada{report.estimated_people > 1 ? 's' : ''}
                    </p>

                    {report.building_type && (
                      <p className="text-xs text-gray-600 mb-1">
                        🏗️ {BUILDING_TYPES[report.building_type]}
                        {report.location_detail && ` — ${report.location_detail}`}
                      </p>
                    )}

                    {report.signs_of_life && report.signs_of_life.length > 0 && (
                      <p className="text-xs mb-1">
                        {report.signs_of_life.map((s) => `${SIGNS_OF_LIFE[s]?.icon || ''} ${SIGNS_OF_LIFE[s]?.label || s}`).join(', ')}
                        {report.hours_since_last_sign != null && (
                          <span className="text-gray-500"> (hace {report.hours_since_last_sign}h)</span>
                        )}
                      </p>
                    )}

                    {report.hazards && report.hazards.length > 0 && (
                      <p className="text-xs text-red-600 mb-1">
                        ⚠️ {report.hazards.map((h) => HAZARDS_CONFIG[h]?.label || h).join(', ')}
                      </p>
                    )}

                    <p className="text-gray-700 mb-1">{report.description}</p>

                    {report.address && (
                      <p className="text-gray-500 text-xs">📍 {report.address}</p>
                    )}

                    <p className="text-gray-400 text-xs mt-1">
                      Reportado {timeAgo(report.created_at)}
                      {report.updated_at !== report.created_at && (
                        <span> · Actualizado {timeAgo(report.updated_at)}</span>
                      )}
                    </p>

                    {report.photo_url && (
                      <img
                        src={report.photo_url}
                        alt="Foto del reporte"
                        className="mt-2 rounded w-full max-h-32 object-cover"
                      />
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
