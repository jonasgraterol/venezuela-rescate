'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import type { Report, Urgency } from '@/lib/types';
import { URGENCY_CONFIG, STATUS_CONFIG } from '@/lib/types';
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
    const interval = setInterval(fetchReports, 15000); // Refresh every 15s
    return () => clearInterval(interval);
  }, [filterUrgency]);

  const activeReports = reports.filter((r) => !['rescatado', 'fallecido'].includes(r.status));

  return (
    <div className="relative w-full h-full">
      {/* Filters */}
      <div className="absolute top-3 left-3 z-[1000] bg-white/95 backdrop-blur rounded-lg shadow-lg p-3 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold">
          <span className="text-red-600">🆘</span>
          <span>{activeReports.length} reportes activos</span>
        </div>
        <div className="flex gap-1">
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
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-full bg-gray-100">
          <p className="text-gray-500">Cargando mapa...</p>
        </div>
      ) : (
        <MapContainer
          center={[10.4806, -66.9036]} // Caracas default
          zoom={8}
          className="w-full h-full"
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds reports={reports} />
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
                <div className="text-sm max-w-[250px]">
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
                    👥 ~{report.estimated_people} persona{report.estimated_people > 1 ? 's' : ''}
                  </p>
                  <p className="text-gray-700 mb-1">{report.description}</p>
                  {report.address && (
                    <p className="text-gray-500 text-xs">📍 {report.address}</p>
                  )}
                  <p className="text-gray-400 text-xs mt-1">
                    {new Date(report.created_at).toLocaleString('es-VE')}
                  </p>
                  {report.photo_url && (
                    <img
                      src={report.photo_url}
                      alt="Foto del reporte"
                      className="mt-2 rounded w-full max-h-32 object-cover"
                    />
                  )}
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      )}
    </div>
  );
}
