'use client';

import { useState, useEffect, useCallback } from 'react';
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
    <div className="h-[200px] bg-gray-100 rounded-lg flex items-center justify-center">
      <p className="text-gray-400 text-sm">Cargando mapa...</p>
    </div>
  ),
});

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

  // Duplicate detection
  const [nearbyReports, setNearbyReports] = useState<Report[]>([]);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);

  const checkNearbyReports = useCallback(async (checkLat: number, checkLng: number) => {
    try {
      const res = await fetch(`/api/reports?active=true`);
      const allReports: Report[] = await res.json();
      const nearby = allReports.filter((r) => {
        const dist = Math.sqrt(
          Math.pow((r.lat - checkLat) * 111320, 2) +
          Math.pow((r.lng - checkLng) * 111320 * Math.cos(checkLat * Math.PI / 180), 2)
        );
        return dist < 100; // Within 100 meters
      });
      setNearbyReports(nearby);
      setShowDuplicateWarning(nearby.length > 0);
    } catch {
      // silent fail
    }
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
      return without.includes(sign)
        ? without.filter((s) => s !== sign)
        : [...without, sign];
    });
  }

  function toggleHazard(hazard: Hazard) {
    setHazards((prev) =>
      prev.includes(hazard) ? prev.filter((h) => h !== hazard) : [...prev, hazard]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!lat || !lng) {
      setError('Se necesita la ubicación. Usa el GPS o arrastra el pin en el mapa.');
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
        const { error: uploadError } = await supabase.storage
          .from('report-photos')
          .upload(fileName, photo);

        if (!uploadError) {
          const { data: urlData } = supabase.storage
            .from('report-photos')
            .getPublicUrl(fileName);
          photoUrl = urlData.publicUrl;
        }
      }

      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat,
          lng,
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
      <div className="text-center py-12 px-4">
        <div className="text-6xl mb-4">✅</div>
        <h2 className="text-2xl font-bold text-green-700 mb-2">Reporte enviado</h2>
        <p className="text-gray-600 mb-6">
          Tu reporte ha sido registrado. Los equipos de rescate podrán verlo en el mapa inmediatamente.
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
          className="bg-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-700 active:scale-95 transition"
        >
          Reportar otra ubicación
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Location - Map with draggable pin */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          📍 Ubicación del derrumbe *
        </label>
        <LocationPicker
          lat={lat}
          lng={lng}
          onLocationChange={handleLocationChange}
        />
        <input
          type="text"
          placeholder="Dirección o referencia (ej: Av. Bolívar con Calle 5)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="border rounded-lg px-3 py-3 text-base w-full mt-2"
        />
      </div>

      {/* Duplicate warning */}
      {showDuplicateWarning && nearbyReports.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-3">
          <p className="text-sm font-semibold text-amber-800 mb-2">
            ⚠️ Ya hay {nearbyReports.length} reporte{nearbyReports.length > 1 ? 's' : ''} cerca de esta ubicación:
          </p>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {nearbyReports.map((r) => (
              <div key={r.id} className="text-xs text-amber-700 bg-amber-100 rounded px-2 py-1">
                <span className="font-medium">{r.description.slice(0, 80)}...</span>
                <span className="text-amber-500 ml-1">({timeAgo(r.created_at)})</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-amber-600 mt-2">
            Si estás reportando el mismo lugar, considera actualizar el reporte existente desde el mapa. Si es un lugar diferente, continúa.
          </p>
          <button
            type="button"
            onClick={() => setShowDuplicateWarning(false)}
            className="text-xs text-amber-800 underline mt-1"
          >
            Entendido, es un reporte nuevo
          </button>
        </div>
      )}

      {/* Building type */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          🏗️ Tipo de estructura
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(Object.entries(BUILDING_TYPES) as [BuildingType, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setBuildingType(key)}
              className={`py-3 px-3 rounded-lg text-sm font-medium border transition-all active:scale-95 ${
                buildingType === key
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-700 border-gray-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Location detail */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          📍 ¿En qué parte de la estructura?
        </label>
        <input
          type="text"
          placeholder="Ej: Piso 2, parte trasera, sótano..."
          value={locationDetail}
          onChange={(e) => setLocationDetail(e.target.value)}
          className="border rounded-lg px-3 py-3 text-base w-full"
        />
      </div>

      {/* Signs of life */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          🔊 Señales de vida detectadas
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(Object.entries(SIGNS_OF_LIFE) as [SignOfLife, { label: string; icon: string }][]).map(
            ([key, config]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleSignOfLife(key)}
                className={`py-3 px-3 rounded-lg text-sm font-medium border transition-all text-left active:scale-95 ${
                  signsOfLife.includes(key)
                    ? key === 'ninguna'
                      ? 'bg-gray-600 text-white border-gray-600'
                      : 'bg-green-600 text-white border-green-600'
                    : 'bg-white text-gray-700 border-gray-300'
                }`}
              >
                {config.icon} {config.label}
              </button>
            )
          )}
        </div>
        {signsOfLife.length > 0 && !signsOfLife.includes('ninguna') && (
          <div className="mt-2">
            <label className="block text-xs text-gray-500 mb-1">
              ¿Hace cuántas horas escuchaste/viste señales?
            </label>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Horas (0 = hace un momento)"
              value={hoursSinceLastSign}
              onChange={(e) => setHoursSinceLastSign(e.target.value ? parseInt(e.target.value) : '')}
              className="border rounded-lg px-3 py-3 text-base w-40"
            />
          </div>
        )}
      </div>

      {/* Estimated people */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          👥 Personas estimadas atrapadas *
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEstimatedPeople(Math.max(1, estimatedPeople - 1))}
            className="w-12 h-12 rounded-lg border text-xl font-bold active:bg-gray-200 transition"
          >
            -
          </button>
          <span className="text-2xl font-bold w-12 text-center">{estimatedPeople}</span>
          <button
            type="button"
            onClick={() => setEstimatedPeople(estimatedPeople + 1)}
            className="w-12 h-12 rounded-lg border text-xl font-bold active:bg-gray-200 transition"
          >
            +
          </button>
        </div>
      </div>

      {/* Urgency */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          🚨 Nivel de urgencia *
        </label>
        <div className="flex gap-2">
          {(Object.entries(URGENCY_CONFIG) as [Urgency, typeof URGENCY_CONFIG[Urgency]][]).map(
            ([key, config]) => (
              <button
                key={key}
                type="button"
                onClick={() => setUrgency(key)}
                className={`flex-1 py-3 rounded-lg font-bold text-white transition-all active:scale-95 ${
                  config.color
                } ${urgency === key ? 'ring-4 ring-offset-2 ring-gray-800 scale-105' : 'opacity-60'}`}
              >
                {config.label}
              </button>
            )
          )}
        </div>
        <p className="text-xs text-gray-400 mt-1">
          Crítico = peligro inmediato. Alto = atrapados estables. Medio = posiblemente atrapados.
        </p>
      </div>

      {/* Hazards */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          ⚠️ Peligros en la zona
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(Object.entries(HAZARDS_CONFIG) as [Hazard, { label: string; icon: string }][]).map(
            ([key, config]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleHazard(key)}
                className={`py-3 px-3 rounded-lg text-sm font-medium border transition-all active:scale-95 ${
                  hazards.includes(key)
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-white text-gray-700 border-gray-300'
                }`}
              >
                {config.icon} {config.label}
              </button>
            )
          )}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          📝 Descripción *
        </label>
        <textarea
          required
          rows={3}
          placeholder="Describe lo que ves: estado de la estructura, accesibilidad, detalles para rescatistas..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border rounded-lg px-3 py-3 text-base w-full"
        />
      </div>

      {/* Photo */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          📷 Foto del lugar
        </label>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          className="text-sm w-full"
        />
      </div>

      {/* Reporter info */}
      <div className="border-t pt-4">
        <p className="text-sm text-gray-500 mb-2">Tu contacto (opcional)</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Tu nombre"
            value={reporterName}
            onChange={(e) => setReporterName(e.target.value)}
            className="border rounded-lg px-3 py-3 text-base"
          />
          <input
            type="tel"
            placeholder="Tu teléfono"
            inputMode="tel"
            value={reporterPhone}
            onChange={(e) => setReporterPhone(e.target.value)}
            className="border rounded-lg px-3 py-3 text-base"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-red-600 text-white py-4 rounded-lg font-bold text-lg hover:bg-red-700 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition sticky bottom-4"
      >
        {submitting ? 'Enviando...' : '🆘 ENVIAR REPORTE'}
      </button>
    </form>
  );
}
