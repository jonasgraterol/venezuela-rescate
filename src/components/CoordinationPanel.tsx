'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';
import type { Report, ReportStatus } from '@/lib/types';
import { URGENCY_CONFIG, STATUS_CONFIG, BUILDING_TYPES, SIGNS_OF_LIFE, HAZARDS_CONFIG } from '@/lib/types';
import { timeAgo } from '@/lib/timeago';

const STATUS_ORDER: ReportStatus[] = ['reportado', 'equipo_asignado', 'en_rescate', 'rescatado', 'fallecido'];

const STATUS_DARK_COLORS: Record<ReportStatus, string> = {
  reportado: 'bg-text-muted/20 text-text-secondary',
  equipo_asignado: 'bg-blue-info/20 text-blue-info',
  en_rescate: 'bg-purple-500/20 text-purple-400',
  rescatado: 'bg-green-safe/20 text-green-safe',
  fallecido: 'bg-text-muted/10 text-text-muted',
};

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

  useEffect(() => { checkAuth(); }, []);

  async function checkAuth() {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (session) { setIsLoggedIn(true); fetchReports(); }
    setLoading(false);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setAuthError(error.message); }
    else { setIsLoggedIn(true); fetchReports(); }
  }

  async function fetchReports() {
    try { const res = await fetch('/api/reports'); const data = await res.json(); setReports(data); } catch { /* retry */ }
  }

  async function updateReport(id: string, updates: Partial<Report>) {
    setUpdating(true);
    try {
      const res = await fetch('/api/reports', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }) });
      if (res.ok) {
        const updated = await res.json();
        setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
        if (selectedReport?.id === id) setSelectedReport(updated);
      }
    } finally { setUpdating(false); }
  }

  async function markDuplicate(reportId: string, duplicateOfId: string) {
    await updateReport(reportId, { duplicate_of: duplicateOfId } as Partial<Report>);
    fetchReports();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-amber border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="max-w-sm mx-auto mt-20 px-4">
        <div className="bg-surface rounded-2xl border border-border p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-text-primary mb-1">Acceso Coordinadores</h2>
            <p className="text-text-muted text-xs">Credenciales de Supabase Auth</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-3">
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-xl px-3.5 py-3 text-sm" required />
            <input type="password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-xl px-3.5 py-3 text-sm" required />
            {authError && <p className="text-red-alert text-xs">{authError}</p>}
            <button type="submit" className="w-full bg-amber text-base py-3 rounded-xl font-bold text-sm hover:brightness-110 transition">
              Ingresar
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredReports = filterStatus === 'all' ? reports : reports.filter((r) => r.status === filterStatus);

  return (
    <div className="flex h-full">
      {/* List */}
      <div className="w-1/2 border-r border-border overflow-y-auto">
        <div className="p-3 border-b border-border bg-surface sticky top-0 z-10">
          <div className="flex gap-1 flex-wrap">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                filterStatus === 'all' ? 'bg-text-primary text-base' : 'bg-surface-raised text-text-muted'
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
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                    filterStatus === s ? STATUS_DARK_COLORS[s] + ' ring-1 ring-current' : 'bg-surface-raised text-text-muted'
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
            onClick={() => { setSelectedReport(report); setRescueNotes(report.rescue_notes || ''); }}
            className={`p-3 border-b border-border cursor-pointer transition hover:bg-surface-raised ${
              selectedReport?.id === report.id ? 'bg-surface-raised border-l-2 border-l-amber' : ''
            }`}
          >
            <div className="flex items-center gap-1.5 mb-1">
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white" style={{ background: URGENCY_CONFIG[report.urgency].mapColor }}>
                {URGENCY_CONFIG[report.urgency].label.toUpperCase()}
              </span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${STATUS_DARK_COLORS[report.status]}`}>
                {STATUS_CONFIG[report.status].label}
              </span>
              <span className="text-[10px] text-text-muted font-mono ml-auto">{timeAgo(report.updated_at)}</span>
            </div>
            <p className="text-sm text-text-primary line-clamp-2 leading-snug">{report.description}</p>
            <p className="text-[11px] text-text-muted mt-1">
              {report.estimated_people} persona{report.estimated_people > 1 ? 's' : ''}
              {report.address && ` · ${report.address}`}
            </p>
          </div>
        ))}
      </div>

      {/* Detail */}
      <div className="w-1/2 overflow-y-auto p-4 bg-base">
        {selectedReport ? (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-text-primary">Detalle del Reporte</h3>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-text-muted text-xs">Urgencia</span>
                <div className="mt-0.5">
                  <span className="px-2 py-0.5 rounded text-xs font-bold text-white" style={{ background: URGENCY_CONFIG[selectedReport.urgency].mapColor }}>
                    {URGENCY_CONFIG[selectedReport.urgency].label}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-text-muted text-xs">Personas</span>
                <p className="text-text-primary font-bold text-lg mt-0.5">~{selectedReport.estimated_people}</p>
              </div>
              <div>
                <span className="text-text-muted text-xs">Coordenadas</span>
                <p className="text-text-secondary text-xs font-mono mt-0.5">{selectedReport.lat.toFixed(6)}, {selectedReport.lng.toFixed(6)}</p>
              </div>
              {selectedReport.address && (
                <div>
                  <span className="text-text-muted text-xs">Dirección</span>
                  <p className="text-text-secondary text-sm mt-0.5">{selectedReport.address}</p>
                </div>
              )}
              {selectedReport.building_type && (
                <div>
                  <span className="text-text-muted text-xs">Estructura</span>
                  <p className="text-text-secondary text-sm mt-0.5">{BUILDING_TYPES[selectedReport.building_type]}</p>
                </div>
              )}
              {selectedReport.location_detail && (
                <div>
                  <span className="text-text-muted text-xs">Ubicación</span>
                  <p className="text-text-secondary text-sm mt-0.5">{selectedReport.location_detail}</p>
                </div>
              )}
            </div>

            {/* Signs of life */}
            {selectedReport.signs_of_life && selectedReport.signs_of_life.length > 0 && (
              <div className="rounded-xl p-3 border" style={{
                background: selectedReport.signs_of_life.includes('ninguna') ? 'var(--red-glow)' : 'rgba(34,197,94,0.08)',
                borderColor: selectedReport.signs_of_life.includes('ninguna') ? 'var(--red-alert-dim)' : 'var(--green-dim)',
              }}>
                <p className="text-xs font-semibold mb-1" style={{ color: selectedReport.signs_of_life.includes('ninguna') ? 'var(--red-alert)' : 'var(--green-safe)' }}>
                  Señales de vida
                </p>
                <p className="text-sm" style={{ color: selectedReport.signs_of_life.includes('ninguna') ? 'var(--red-alert)' : 'var(--green-safe)' }}>
                  {selectedReport.signs_of_life.map((s) => `${SIGNS_OF_LIFE[s]?.icon || ''} ${SIGNS_OF_LIFE[s]?.label || s}`).join(', ')}
                  {selectedReport.hours_since_last_sign != null && (
                    <span className="text-text-muted"> — hace {selectedReport.hours_since_last_sign}h</span>
                  )}
                </p>
              </div>
            )}

            {/* Hazards */}
            {selectedReport.hazards && selectedReport.hazards.length > 0 && (
              <div className="rounded-xl p-3 border" style={{ background: 'var(--red-glow)', borderColor: 'var(--red-alert-dim)' }}>
                <p className="text-xs font-semibold text-red-alert mb-1">Peligros</p>
                <p className="text-sm text-red-alert">
                  {selectedReport.hazards.map((h) => `${HAZARDS_CONFIG[h]?.icon || ''} ${HAZARDS_CONFIG[h]?.label || h}`).join(', ')}
                </p>
              </div>
            )}

            <div>
              <p className="text-text-muted text-xs mb-1">Descripción</p>
              <p className="text-text-primary text-sm leading-relaxed">{selectedReport.description}</p>
            </div>

            {selectedReport.photo_url && (
              <img src={selectedReport.photo_url} alt="" className="rounded-xl max-h-48 object-cover border border-border" />
            )}

            {selectedReport.reporter_name && (
              <p className="text-xs text-text-muted">
                Reportado por {selectedReport.reporter_name}
                {selectedReport.reporter_phone && ` — ${selectedReport.reporter_phone}`}
              </p>
            )}

            {/* Status change */}
            <div>
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Cambiar estado</p>
              <div className="flex gap-1.5 flex-wrap">
                {STATUS_ORDER.map((s) => (
                  <button
                    key={s}
                    disabled={updating || selectedReport.status === s}
                    onClick={() => updateReport(selectedReport.id, { status: s })}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                      selectedReport.status === s
                        ? STATUS_DARK_COLORS[s] + ' ring-1 ring-current'
                        : 'bg-surface-raised text-text-muted hover:text-text-primary'
                    } disabled:cursor-not-allowed`}
                  >
                    {STATUS_CONFIG[s].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rescue notes */}
            <div>
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Notas del equipo</p>
              <textarea
                rows={3}
                value={rescueNotes}
                onChange={(e) => setRescueNotes(e.target.value)}
                className="w-full border rounded-xl px-3.5 py-2.5 text-sm"
                placeholder="Notas sobre el rescate..."
              />
              <button
                onClick={() => updateReport(selectedReport.id, { rescue_notes: rescueNotes })}
                disabled={updating}
                className="mt-2 bg-blue-info/20 text-blue-info px-4 py-1.5 rounded-lg text-xs font-semibold hover:bg-blue-info/30 disabled:opacity-40 transition"
              >
                Guardar notas
              </button>
            </div>

            {/* Mark duplicate */}
            <details className="border-t border-border pt-4">
              <summary className="text-xs text-text-muted cursor-pointer hover:text-text-secondary transition">
                Marcar como duplicado
              </summary>
              <div className="mt-2">
                <select
                  className="border rounded-xl px-3 py-2 text-sm w-full"
                  onChange={(e) => { if (e.target.value) markDuplicate(selectedReport.id, e.target.value); }}
                  defaultValue=""
                >
                  <option value="">Seleccionar reporte original...</option>
                  {reports.filter((r) => r.id !== selectedReport.id && !r.duplicate_of).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.address || `${r.lat.toFixed(4)}, ${r.lng.toFixed(4)}`} — {r.description.slice(0, 50)}
                    </option>
                  ))}
                </select>
              </div>
            </details>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-text-muted text-sm">Selecciona un reporte</p>
          </div>
        )}
      </div>
    </div>
  );
}
