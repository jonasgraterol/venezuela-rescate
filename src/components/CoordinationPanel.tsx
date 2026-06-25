'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';
import type { Report, ReportStatus } from '@/lib/types';
import { URGENCY_CONFIG, STATUS_CONFIG, BUILDING_TYPES, SIGNS_OF_LIFE, HAZARDS_CONFIG } from '@/lib/types';
import { timeAgo } from '@/lib/timeago';

const STATUS_ORDER: ReportStatus[] = [
  'reportado',
  'equipo_asignado',
  'en_rescate',
  'rescatado',
  'fallecido',
];

export default function CoordinationPanel() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [rescueNotes, setRescueNotes] = useState('');
  const [updating, setUpdating] = useState(false);
  const [filterStatus, setFilterStatus] = useState<ReportStatus | 'all'>('all');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      setIsLoggedIn(true);
      fetchReports();
    }
    setLoading(false);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
    } else {
      setIsLoggedIn(true);
      fetchReports();
    }
  }

  async function fetchReports() {
    try {
      const res = await fetch('/api/reports');
      const data = await res.json();
      setReports(data);
    } catch {
      // retry on next refresh
    }
  }

  async function updateReport(id: string, updates: Partial<Report>) {
    setUpdating(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...updates }),
      });
      if (res.ok) {
        const updated = await res.json();
        setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
        if (selectedReport?.id === id) {
          setSelectedReport(updated);
        }
      }
    } finally {
      setUpdating(false);
    }
  }

  async function markDuplicate(reportId: string, duplicateOfId: string) {
    await updateReport(reportId, { duplicate_of: duplicateOfId } as Partial<Report>);
    fetchReports();
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Cargando...</div>;
  }

  if (!isLoggedIn) {
    return (
      <div className="max-w-sm mx-auto mt-20">
        <h2 className="text-xl font-bold mb-4">🔐 Acceso Coordinadores</h2>
        <p className="text-gray-600 text-sm mb-6">
          Ingresa con tus credenciales de Supabase para acceder al panel de coordinación.
        </p>
        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
          {authError && (
            <p className="text-red-600 text-sm">{authError}</p>
          )}
          <button
            type="submit"
            className="w-full bg-red-600 text-white py-2 rounded-lg font-semibold hover:bg-red-700"
          >
            Ingresar
          </button>
        </form>
      </div>
    );
  }

  const filteredReports =
    filterStatus === 'all' ? reports : reports.filter((r) => r.status === filterStatus);

  return (
    <div className="flex h-full">
      {/* List */}
      <div className="w-1/2 border-r overflow-y-auto">
        <div className="p-3 border-b bg-gray-50 sticky top-0">
          <div className="flex gap-1 flex-wrap">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-2 py-1 rounded text-xs font-semibold ${
                filterStatus === 'all' ? 'bg-gray-800 text-white' : 'bg-gray-200'
              }`}
            >
              Todos ({reports.length})
            </button>
            {STATUS_ORDER.map((s) => {
              const count = reports.filter((r) => r.status === s).length;
              return (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-2 py-1 rounded text-xs font-semibold text-white ${STATUS_CONFIG[s].color} ${
                    filterStatus === s ? 'ring-2 ring-offset-1 ring-gray-800' : 'opacity-60'
                  }`}
                >
                  {STATUS_CONFIG[s].label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {filteredReports.map((report) => (
          <div
            key={report.id}
            onClick={() => {
              setSelectedReport(report);
              setRescueNotes(report.rescue_notes || '');
            }}
            className={`p-3 border-b cursor-pointer hover:bg-gray-50 ${
              selectedReport?.id === report.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`px-2 py-0.5 rounded text-xs text-white font-bold ${URGENCY_CONFIG[report.urgency].color}`}
              >
                {URGENCY_CONFIG[report.urgency].label}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-xs text-white ${STATUS_CONFIG[report.status].color}`}
              >
                {STATUS_CONFIG[report.status].label}
              </span>
              <span className="text-xs text-gray-400 ml-auto">
                {timeAgo(report.updated_at)}
              </span>
            </div>
            <p className="text-sm text-gray-800 line-clamp-2">{report.description}</p>
            <p className="text-xs text-gray-500 mt-1">
              👥 ~{report.estimated_people} persona{report.estimated_people > 1 ? 's' : ''}
              {report.address && ` · 📍 ${report.address}`}
            </p>
          </div>
        ))}
      </div>

      {/* Detail */}
      <div className="w-1/2 overflow-y-auto p-4">
        {selectedReport ? (
          <div className="space-y-4">
            <h3 className="text-lg font-bold">Detalle del Reporte</h3>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-500">Urgencia:</span>
                <span
                  className={`ml-2 px-2 py-0.5 rounded text-white text-xs font-bold ${URGENCY_CONFIG[selectedReport.urgency].color}`}
                >
                  {URGENCY_CONFIG[selectedReport.urgency].label}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Personas:</span>
                <span className="ml-2 font-semibold">~{selectedReport.estimated_people}</span>
              </div>
              <div>
                <span className="text-gray-500">Coordenadas:</span>
                <span className="ml-2">{selectedReport.lat.toFixed(6)}, {selectedReport.lng.toFixed(6)}</span>
              </div>
              {selectedReport.address && (
                <div>
                  <span className="text-gray-500">Dirección:</span>
                  <span className="ml-2">{selectedReport.address}</span>
                </div>
              )}
              {selectedReport.building_type && (
                <div>
                  <span className="text-gray-500">Estructura:</span>
                  <span className="ml-2">{BUILDING_TYPES[selectedReport.building_type]}</span>
                </div>
              )}
              {selectedReport.location_detail && (
                <div>
                  <span className="text-gray-500">Ubicación:</span>
                  <span className="ml-2">{selectedReport.location_detail}</span>
                </div>
              )}
            </div>

            {/* Rescue-critical info */}
            {selectedReport.signs_of_life && selectedReport.signs_of_life.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-sm font-semibold text-green-800 mb-1">Señales de vida:</p>
                <p className="text-sm">
                  {selectedReport.signs_of_life.map((s) => `${SIGNS_OF_LIFE[s]?.icon || ''} ${SIGNS_OF_LIFE[s]?.label || s}`).join(', ')}
                  {selectedReport.hours_since_last_sign != null && (
                    <span className="text-gray-500"> (hace {selectedReport.hours_since_last_sign}h)</span>
                  )}
                </p>
              </div>
            )}

            {selectedReport.hazards && selectedReport.hazards.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm font-semibold text-red-800 mb-1">Peligros en la zona:</p>
                <p className="text-sm">
                  {selectedReport.hazards.map((h) => `${HAZARDS_CONFIG[h]?.icon || ''} ${HAZARDS_CONFIG[h]?.label || h}`).join(', ')}
                </p>
              </div>
            )}

            <div>
              <p className="text-gray-500 text-sm mb-1">Descripción:</p>
              <p className="text-gray-800">{selectedReport.description}</p>
            </div>

            {selectedReport.photo_url && (
              <img
                src={selectedReport.photo_url}
                alt="Foto"
                className="rounded-lg max-h-48 object-cover"
              />
            )}

            {selectedReport.reporter_name && (
              <p className="text-sm text-gray-500">
                Reportado por: {selectedReport.reporter_name}
                {selectedReport.reporter_phone && ` — ${selectedReport.reporter_phone}`}
              </p>
            )}

            {/* Status change */}
            <div>
              <p className="text-sm font-semibold mb-2">Cambiar estado:</p>
              <div className="flex gap-1 flex-wrap">
                {STATUS_ORDER.map((s) => (
                  <button
                    key={s}
                    disabled={updating || selectedReport.status === s}
                    onClick={() => updateReport(selectedReport.id, { status: s })}
                    className={`px-3 py-1.5 rounded text-xs font-semibold text-white ${STATUS_CONFIG[s].color} ${
                      selectedReport.status === s
                        ? 'ring-2 ring-offset-1 ring-gray-800'
                        : 'opacity-70 hover:opacity-100'
                    } disabled:cursor-not-allowed`}
                  >
                    {STATUS_CONFIG[s].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rescue notes */}
            <div>
              <p className="text-sm font-semibold mb-1">Notas del equipo de rescate:</p>
              <textarea
                rows={3}
                value={rescueNotes}
                onChange={(e) => setRescueNotes(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Notas sobre el rescate..."
              />
              <button
                onClick={() => updateReport(selectedReport.id, { rescue_notes: rescueNotes })}
                disabled={updating}
                className="mt-2 bg-blue-600 text-white px-4 py-1.5 rounded text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                Guardar notas
              </button>
            </div>

            {/* Mark duplicate */}
            <div className="border-t pt-4">
              <details>
                <summary className="text-sm text-gray-500 cursor-pointer">
                  Marcar como duplicado
                </summary>
                <div className="mt-2">
                  <select
                    className="border rounded px-2 py-1 text-sm w-full"
                    onChange={(e) => {
                      if (e.target.value) {
                        markDuplicate(selectedReport.id, e.target.value);
                      }
                    }}
                    defaultValue=""
                  >
                    <option value="">Seleccionar reporte original...</option>
                    {reports
                      .filter((r) => r.id !== selectedReport.id && !r.duplicate_of)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.address || `${r.lat.toFixed(4)}, ${r.lng.toFixed(4)}`} — {r.description.slice(0, 50)}
                        </option>
                      ))}
                  </select>
                </div>
              </details>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            Selecciona un reporte de la lista para ver detalles
          </div>
        )}
      </div>
    </div>
  );
}
