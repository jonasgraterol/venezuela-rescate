'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const pinIcon = L.divIcon({
  html: `<div style="
    width: 28px; height: 28px;
    background: #f59e0b;
    border: 3px solid rgba(255,255,255,0.9);
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 0 16px rgba(245,158,11,0.5), 0 2px 6px rgba(0,0,0,0.4);
  "></div>`,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function DragMarker({ position, onPositionChange }: { position: [number, number]; onPositionChange: (lat: number, lng: number) => void }) {
  const markerRef = useRef<L.Marker>(null);
  return (
    <Marker ref={markerRef} position={position} icon={pinIcon} draggable eventHandlers={{
      dragend: () => { const m = markerRef.current; if (m) { const p = m.getLatLng(); onPositionChange(p.lat, p.lng); } },
    }} />
  );
}

function MapClickHandler({ onPositionChange }: { onPositionChange: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPositionChange(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FlyToPosition({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => { map.flyTo(position, 15, { duration: 1 }); }, [position, map]);
  return null;
}

interface LocationPickerProps {
  lat: number | null;
  lng: number | null;
  onLocationChange: (lat: number, lng: number) => void;
}

export default function LocationPicker({ lat, lng, onLocationChange }: LocationPickerProps) {
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [hasUserPosition, setHasUserPosition] = useState(false);

  function requestGPS() {
    if (!('geolocation' in navigator)) { setGpsStatus('error'); return; }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => { onLocationChange(pos.coords.latitude, pos.coords.longitude); setGpsStatus('success'); setHasUserPosition(true); },
      () => { setGpsStatus('error'); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  useEffect(() => { requestGPS(); }, []);

  const position: [number, number] = lat && lng ? [lat, lng] : [10.4806, -66.9036];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={requestGPS}
          disabled={gpsStatus === 'loading'}
          className="bg-surface-raised border border-border text-text-primary px-3 py-2 rounded-xl text-sm font-medium hover:border-amber hover:text-amber disabled:opacity-50 transition flex items-center gap-1.5 active:scale-95"
        >
          {gpsStatus === 'loading' ? (
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 border-2 border-amber border-t-transparent rounded-full animate-spin" />
              Obteniendo GPS...
            </span>
          ) : (
            <span>📍 Usar mi ubicación</span>
          )}
        </button>
        {gpsStatus === 'success' && <span className="text-green-safe text-xs font-medium">GPS detectado</span>}
        {gpsStatus === 'error' && <span className="text-amber text-[11px]">Toca el mapa para marcar la ubicación</span>}
      </div>

      <div className="rounded-xl overflow-hidden border border-border" style={{ height: '200px' }}>
        <MapContainer
          center={position}
          zoom={lat && lng ? 15 : 8}
          style={{ height: '100%', width: '100%' }}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapClickHandler onPositionChange={(newLat, newLng) => { onLocationChange(newLat, newLng); setHasUserPosition(true); }} />
          {lat && lng && (
            <>
              <DragMarker position={[lat, lng]} onPositionChange={onLocationChange} />
              {hasUserPosition && <FlyToPosition position={[lat, lng]} />}
            </>
          )}
        </MapContainer>
      </div>

      {!lat && !lng && <p className="text-[11px] text-red-alert">Toca el mapa o usa el GPS para marcar la ubicación</p>}
      {lat && lng && <p className="text-[11px] text-text-muted">Arrastra el pin o toca otro punto para ajustar</p>}
    </div>
  );
}
