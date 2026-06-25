'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { createClient } from '@/lib/supabase';
import type { Urgency, BuildingType, SignOfLife, Hazard, Report } from '@/lib/types';
import {
  URGENCY_CONFIG,
  BUILDING_TYPES,
  SIGNS_OF_LIFE,
  HAZARDS_CONFIG,
} from '@/lib/types';
import { timeAgo } from '@/lib/timeago';

const LocationPicker = dynamic(() => import('@/components/LocationPicker'), {
  ssr: false,
  loading: () => (
    <div className="h-[200px] bg-surface rounded-xl flex items-center justify-center border border-border">
      <div className="w-5 h-5 border-2 border-amber border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
      {children}
    </label>
  );
}

export default function ReportForm() {
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [address, setAddress] = useState('');
  const [buildingType, setBuildingType] = useState<BuildingType | ''>('');
  const [locationDetail, setLocationDetail] = useState('');
  const [signsOfLife, setSignsOfLife] = useState<SignOfLife[]>([]);
  const [hoursSinceLastSign, setHoursSinceLastSign] = useState<number | ''>('');
  const [description, setDescription] = useState('');
  const [estimatedPeople, setEstimatedPeople] = useState(1);
  const [urgency, setUrgency] = useState<Urgency>('alto');
  const [hazards, setHazards] = useState<Hazard[]>([]);
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [nearbyReports, setNearbyReports] = useState<Report[]>([]);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);

  const checkNearbyReports = useCallback(async (checkLat: number, checkLng: number) => {
    try {
      const res = await fetch(`/api/reports?active=true`);
      const raw = await res.json();
      const allReports: Report[] = Array.isArray(raw) ? raw : [];
      const nearby = allReports.filter((r) => {
        const dist = Math.sqrt(
          Math.pow((r.lat - checkLat) * 111320, 2) +
          Math.pow((r.lng - checkLng) * 111320 * Math.cos(checkLat * Math.PI / 180), 2)
        );
        return dist < 100;
      });
      setNearbyReports(nearby);
      setShowDuplicateWarning(nearby.length > 0);
    } catch { /* silent */ }
  }, []);

  function handleLocationChange(newLat: number, newLng: number) {
    setLat(newLat);
    setLng(newLng);
    checkNearbyReports(newLat, newLng);
  }

  function toggleSignOfLife(sign: SignOfLife) {
    setSignsOfLife((prev) => {
      if (sign === 'ninguna') return ['ninguna'];
      const without = prev.filter((s) => s !== 'ninguna');
      return without.includes(sign) ? without.filter((s) => s !== sign) : [...without, sign];
    });
  }

  function toggleHazard(hazard: Hazard) {
    setHazards((prev) => prev.includes(hazard) ? prev.filter((h) => h !== hazard) : [...prev, hazard]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!lat || !lng) {
      setError('Selecciona la ubicación en el mapa o usa el GPS.');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      let photoUrl: string | null = null;
      if (photo) {
        const supabase = createClient();
        const ext = photo.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('report-photos').upload(fileName, photo);
        if (!uploadError) {
          const { data: urlData } = supabase.storage.from('report-photos').getPublicUrl(fileName);
          photoUrl = urlData.publicUrl;
        }
      }

      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat, lng,
          address: address || null,
          description,
          estimated_people: estimatedPeople,
          urgency,
          photo_url: photoUrl,
          reporter_name: reporterName || null,
          reporter_phone: reporterPhone || null,
          building_type: buildingType || null,
          signs_of_life: signsOfLife.length > 0 ? signsOfLife : null,
          hours_since_last_sign: hoursSinceLastSign !== '' ? hoursSinceLastSign : null,
          hazards: hazards.length > 0 ? hazards : null,
          location_detail: locationDetail || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al enviar reporte');
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar reporte');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="text-center py-16 px-4">
        <div className="w-16 h-16 rounded-full bg-green-safe/20 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-safe" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-text-primary mb-2">Reporte enviado</h2>
        <p className="text-text-secondary text-sm mb-8">
          Los equipos de rescate pueden verlo en el mapa ahora mismo.
        </p>
        <button
          onClick={() => {
            setSubmitted(false);
            setDescription('');
            setPhoto(null);
            setEstimatedPeople(1);
            setBuildingType('');
            setSignsOfLife([]);
            setHazards([]);
            setLocationDetail('');
            setHoursSinceLastSign('');
            setNearbyReports([]);
            setShowDuplicateWarning(false);
          }}
          className="bg-surface-raised border border-border text-text-primary px-6 py-3 rounded-xl font-semibold hover:bg-surface-overlay transition active:scale-95"
        >
          Reportar otra ubicación
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* LOCATION */}
      <section className="space-y-2">
        <SectionLabel>Ubicación del derrumbe</SectionLabel>
        <LocationPicker lat={lat} lng={lng} onLocationChange={handleLocationChange} />
        <input
          type="text"
          placeholder="Dirección o referencia (ej: Av. Bolívar con Calle 5)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="border rounded-xl px-3.5 py-3 text-sm w-full"
        />
      </section>

      {/* DUPLICATE WARNING */}
      {showDuplicateWarning && nearbyReports.length > 0 && (
        <div className="bg-amber/8 border border-amber/20 rounded-xl p-3 space-y-2">
          <p className="text-xs font-semibold text-amber">
            {nearbyReports.length} reporte{nearbyReports.length > 1 ? 's' : ''} cerca de aquí
          </p>
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {nearbyReports.map((r) => (
              <div key={r.id} className="text-[11px] text-text-secondary bg-surface rounded-lg px-2.5 py-1.5">
                {r.description.slice(0, 80)}...
                <span className="text-text-muted ml-1">({timeAgo(r.created_at)})</span>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setShowDuplicateWarning(false)} className="text-[11px] text-amber font-medium">
            Es un reporte nuevo, continuar →
          </button>
        </div>
      )}

      {/* BUILDING TYPE */}
      <section>
        <SectionLabel>Tipo de estructura</SectionLabel>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(Object.entries(BUILDING_TYPES) as [BuildingType, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setBuildingType(key)}
              className={`py-3 px-3 rounded-xl text-sm font-medium border transition-all active:scale-95 ${
                buildingType === key
                  ? 'bg-amber/15 text-amber border-amber/30'
                  : 'bg-surface border-border text-text-secondary hover:text-text-primary hover:border-text-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* LOCATION DETAIL */}
      <section>
        <SectionLabel>Ubicación dentro de la estructura</SectionLabel>
        <input
          type="text"
          placeholder="Ej: Piso 2, parte trasera, sótano..."
          value={locationDetail}
          onChange={(e) => setLocationDetail(e.target.value)}
          className="border rounded-xl px-3.5 py-3 text-sm w-full"
        />
      </section>

      {/* SIGNS OF LIFE */}
      <section>
        <SectionLabel>Señales de vida</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          {(Object.entries(SIGNS_OF_LIFE) as [SignOfLife, { label: string; icon: string }][]).map(
            ([key, config]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleSignOfLife(key)}
                className={`py-3 px-3 rounded-xl text-sm font-medium border transition-all text-left active:scale-95 ${
                  signsOfLife.includes(key)
                    ? key === 'ninguna'
                      ? 'bg-red-alert/15 text-red-alert border-red-alert/30'
                      : 'bg-green-safe/15 text-green-safe border-green-safe/30'
                    : 'bg-surface border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                <span className="mr-1">{config.icon}</span> {config.label}
              </button>
            )
          )}
        </div>
        {signsOfLife.length > 0 && !signsOfLife.includes('ninguna') && (
          <div className="mt-2">
            <label className="block text-[11px] text-text-muted mb-1">Horas desde última señal</label>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="0 = ahora mismo"
              value={hoursSinceLastSign}
              onChange={(e) => setHoursSinceLastSign(e.target.value ? parseInt(e.target.value) : '')}
              className="border rounded-xl px-3.5 py-3 text-sm w-32"
            />
          </div>
        )}
      </section>

      {/* PEOPLE COUNT */}
      <section>
        <SectionLabel>Personas atrapadas (estimado)</SectionLabel>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setEstimatedPeople(Math.max(1, estimatedPeople - 1))}
            className="w-12 h-12 rounded-xl bg-surface border border-border text-text-primary text-xl font-bold active:bg-surface-raised transition"
          >
            −
          </button>
          <span className="text-3xl font-extrabold text-text-primary w-12 text-center font-mono">
            {estimatedPeople}
          </span>
          <button
            type="button"
            onClick={() => setEstimatedPeople(estimatedPeople + 1)}
            className="w-12 h-12 rounded-xl bg-surface border border-border text-text-primary text-xl font-bold active:bg-surface-raised transition"
          >
            +
          </button>
        </div>
      </section>

      {/* URGENCY */}
      <section>
        <SectionLabel>Urgencia</SectionLabel>
        <div className="flex gap-2">
          {(Object.entries(URGENCY_CONFIG) as [Urgency, typeof URGENCY_CONFIG[Urgency]][]).map(
            ([key, config]) => (
              <button
                key={key}
                type="button"
                onClick={() => setUrgency(key)}
                className={`flex-1 py-3.5 rounded-xl font-bold text-sm transition-all active:scale-95 ${
                  urgency === key
                    ? 'text-white shadow-lg scale-[1.02]'
                    : 'bg-surface border border-border text-text-muted'
                }`}
                style={urgency === key ? {
                  background: config.mapColor,
                  boxShadow: `0 0 24px ${config.mapColor}44`,
                } : undefined}
              >
                {config.label}
              </button>
            )
          )}
        </div>
        <p className="text-[11px] text-text-muted mt-1.5">
          Crítico = peligro inmediato · Alto = atrapados estables · Medio = posiblemente atrapados
        </p>
      </section>

      {/* HAZARDS */}
      <section>
        <SectionLabel>Peligros en la zona</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          {(Object.entries(HAZARDS_CONFIG) as [Hazard, { label: string; icon: string }][]).map(
            ([key, config]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleHazard(key)}
                className={`py-3 px-3 rounded-xl text-sm font-medium border transition-all active:scale-95 ${
                  hazards.includes(key)
                    ? 'bg-red-alert/15 text-red-alert border-red-alert/30'
                    : 'bg-surface border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                <span className="mr-1">{config.icon}</span> {config.label}
              </button>
            )
          )}
        </div>
      </section>

      {/* DESCRIPTION */}
      <section>
        <SectionLabel>Descripción</SectionLabel>
        <textarea
          required
          rows={3}
          placeholder="Estado de la estructura, accesibilidad, detalles para rescatistas..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border rounded-xl px-3.5 py-3 text-sm w-full"
        />
      </section>

      {/* PHOTO */}
      <section>
        <SectionLabel>Foto del lugar</SectionLabel>
        <label className="flex items-center gap-3 bg-surface border border-border border-dashed rounded-xl px-4 py-3 cursor-pointer hover:border-text-muted transition">
          <svg className="w-5 h-5 text-text-muted shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="text-sm text-text-muted">{photo ? photo.name : 'Tomar o subir foto'}</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            className="hidden"
          />
        </label>
      </section>

      {/* CONTACT */}
      <section className="border-t border-border pt-5">
        <SectionLabel>Tu contacto (opcional)</SectionLabel>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input type="text" placeholder="Nombre" value={reporterName} onChange={(e) => setReporterName(e.target.value)} className="border rounded-xl px-3.5 py-3 text-sm" />
          <input type="tel" inputMode="tel" placeholder="Teléfono" value={reporterPhone} onChange={(e) => setReporterPhone(e.target.value)} className="border rounded-xl px-3.5 py-3 text-sm" />
        </div>
      </section>

      {/* ERROR */}
      {error && (
        <div className="bg-red-alert/10 border border-red-alert/20 text-red-alert px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* SUBMIT */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-amber text-base py-4 rounded-xl font-extrabold text-base hover:brightness-110 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-[0_0_32px_rgba(245,158,11,0.3)] sticky bottom-3 z-10"
      >
        {submitting ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-base border-t-transparent rounded-full animate-spin" />
            Enviando...
          </span>
        ) : (
          'ENVIAR REPORTE'
        )}
      </button>
    </form>
  );
}
