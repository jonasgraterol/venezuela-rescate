'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';
import type { Urgency } from '@/lib/types';
import { URGENCY_CONFIG } from '@/lib/types';

export default function ReportForm() {
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [estimatedPeople, setEstimatedPeople] = useState(1);
  const [urgency, setUrgency] = useState<Urgency>('alto');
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
          Tu reporte ha sido registrado y será visible en el mapa inmediatamente.
        </p>
        <button
          onClick={() => {
            setSubmitted(false);
            setDescription('');
            setPhoto(null);
            setEstimatedPeople(1);
          }}
          className="bg-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-700"
        >
          Enviar otro reporte
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-lg mx-auto">
      {/* Location */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          📍 Ubicación *
        </label>
        {gpsStatus === 'loading' && (
          <p className="text-sm text-blue-600">Obteniendo ubicación GPS...</p>
        )}
        {gpsStatus === 'success' && lat && lng && (
          <p className="text-sm text-green-600">
            GPS: {lat.toFixed(6)}, {lng.toFixed(6)}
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
          placeholder="Dirección / referencia (ej: Av. Bolívar con Calle 5, frente al mercado)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm w-full mt-2"
        />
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
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          📝 ¿Qué viste/escuchaste? *
        </label>
        <textarea
          required
          rows={3}
          placeholder="Ej: Edificio de 4 pisos colapsado, se escuchan voces pidiendo ayuda desde el segundo piso..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm w-full"
        />
      </div>

      {/* Estimated people */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          👥 Personas estimadas atrapadas
        </label>
        <input
          type="number"
          min={1}
          value={estimatedPeople}
          onChange={(e) => setEstimatedPeople(parseInt(e.target.value) || 1)}
          className="border rounded-lg px-3 py-2 text-sm w-24"
        />
      </div>

      {/* Photo */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          📷 Foto (opcional)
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
        <p className="text-sm text-gray-500 mb-2">Información de contacto (opcional)</p>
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
        {submitting ? 'Enviando...' : '🆘 ENVIAR REPORTE'}
      </button>
    </form>
  );
}
