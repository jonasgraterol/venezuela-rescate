'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';
import type { Urgency, BuildingType, SignOfLife, Hazard } from '@/lib/types';
import {
  URGENCY_CONFIG,
  BUILDING_TYPES,
  SIGNS_OF_LIFE,
  HAZARDS_CONFIG,
} from '@/lib/types';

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
  const [gpsStatus, setGpsStatus] = useState<'loading' | 'success' | 'error' | 'idle'>('idle');

  useEffect(() => {
    if ('geolocation' in navigator) {
      setGpsStatus('loading');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(pos.coords.latitude);
          setLng(pos.coords.longitude);
          setGpsStatus('success');
        },
        () => {
          setGpsStatus('error');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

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
      setError('Se necesita la ubicación. Permite el acceso GPS o ingresa las coordenadas manualmente.');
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
      <div className="text-center py-12">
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
          }}
          className="bg-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-700"
        >
          Reportar otra ubicación
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-lg mx-auto">
      {/* Location - GPS */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          📍 Ubicación del derrumbe *
        </label>
        {gpsStatus === 'loading' && (
          <p className="text-sm text-blue-600 animate-pulse">Obteniendo ubicación GPS...</p>
        )}
        {gpsStatus === 'success' && lat && lng && (
          <p className="text-sm text-green-600">
            GPS detectado: {lat.toFixed(6)}, {lng.toFixed(6)}
          </p>
        )}
        {gpsStatus === 'error' && (
          <p className="text-sm text-red-600">
            No se pudo obtener GPS. Ingresa las coordenadas manualmente.
          </p>
        )}
        <div className="grid grid-cols-2 gap-2 mt-2">
          <input
            type="number"
            step="any"
            placeholder="Latitud"
            value={lat ?? ''}
            onChange={(e) => setLat(parseFloat(e.target.value))}
            className="border rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="number"
            step="any"
            placeholder="Longitud"
            value={lng ?? ''}
            onChange={(e) => setLng(parseFloat(e.target.value))}
            className="border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <input
          type="text"
          placeholder="Dirección o referencia (ej: Av. Bolívar con Calle 5, frente al mercado)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm w-full mt-2"
        />
      </div>

      {/* Building type */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          🏗️ Tipo de estructura
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(Object.entries(BUILDING_TYPES) as [BuildingType, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setBuildingType(key)}
              className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${
                buildingType === key
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-gray-500'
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
          placeholder="Ej: Piso 2, parte trasera del edificio, sótano..."
          value={locationDetail}
          onChange={(e) => setLocationDetail(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm w-full"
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
                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all text-left ${
                  signsOfLife.includes(key)
                    ? key === 'ninguna'
                      ? 'bg-gray-600 text-white border-gray-600'
                      : 'bg-green-600 text-white border-green-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-gray-500'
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
              ¿Hace cuántas horas escuchaste/viste señales por última vez?
            </label>
            <input
              type="number"
              min={0}
              placeholder="Horas (0 = hace un momento)"
              value={hoursSinceLastSign}
              onChange={(e) => setHoursSinceLastSign(e.target.value ? parseInt(e.target.value) : '')}
              className="border rounded-lg px-3 py-2 text-sm w-40"
            />
          </div>
        )}
      </div>

      {/* Estimated people */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          👥 ¿Cuántas personas estimas atrapadas? *
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEstimatedPeople(Math.max(1, estimatedPeople - 1))}
            className="w-10 h-10 rounded-lg border text-lg font-bold hover:bg-gray-100"
          >
            -
          </button>
          <input
            type="number"
            min={1}
            value={estimatedPeople}
            onChange={(e) => setEstimatedPeople(parseInt(e.target.value) || 1)}
            className="border rounded-lg px-3 py-2 text-sm w-20 text-center font-bold text-lg"
          />
          <button
            type="button"
            onClick={() => setEstimatedPeople(estimatedPeople + 1)}
            className="w-10 h-10 rounded-lg border text-lg font-bold hover:bg-gray-100"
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
                className={`flex-1 py-3 rounded-lg font-bold text-white transition-all ${
                  config.color
                } ${urgency === key ? 'ring-4 ring-offset-2 ring-gray-800 scale-105' : 'opacity-60'}`}
              >
                {config.label}
              </button>
            )
          )}
        </div>
        <p className="text-xs text-gray-400 mt-1">
          Crítico = peligro inmediato de muerte. Alto = atrapados pero estables. Medio = posiblemente atrapados.
        </p>
      </div>

      {/* Hazards */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          ⚠️ Peligros en la zona
        </label>
        <div className="flex flex-wrap gap-2">
          {(Object.entries(HAZARDS_CONFIG) as [Hazard, { label: string; icon: string }][]).map(
            ([key, config]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleHazard(key)}
                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${
                  hazards.includes(key)
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-gray-500'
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
          📝 Descripción adicional *
        </label>
        <textarea
          required
          rows={3}
          placeholder="Describe lo que ves: estado de la estructura, accesibilidad, cualquier detalle que ayude a los rescatistas..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm w-full"
        />
      </div>

      {/* Photo */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          📷 Foto del lugar (ayuda mucho a los rescatistas)
        </label>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          className="text-sm"
        />
      </div>

      {/* Reporter info */}
      <div className="border-t pt-4">
        <p className="text-sm text-gray-500 mb-2">Tu contacto (opcional, por si el equipo necesita más info)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Tu nombre"
            value={reporterName}
            onChange={(e) => setReporterName(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="tel"
            placeholder="Tu teléfono"
            value={reporterPhone}
            onChange={(e) => setReporterPhone(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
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
        className="w-full bg-red-600 text-white py-4 rounded-lg font-bold text-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? 'Enviando...' : '🆘 ENVIAR REPORTE DE PERSONAS ATRAPADAS'}
      </button>
    </form>
  );
}
