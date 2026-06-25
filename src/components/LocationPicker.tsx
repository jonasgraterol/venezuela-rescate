'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Custom red marker icon
const pinIcon = L.divIcon({
  html: `<div style="
    width: 30px; height: 30px;
    background: #dc2626;
    border: 3px solid white;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 2px 6px rgba(0,0,0,0.4);
  "></div>`,
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

function DragMarker({
  position,
  onPositionChange,
}: {
  position: [number, number];
  onPositionChange: (lat: number, lng: number) => void;
}) {
  const markerRef = useRef<L.Marker>(null);

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={pinIcon}
      draggable
      eventHandlers={{
        dragend: () => {
          const marker = markerRef.current;
          if (marker) {
            const pos = marker.getLatLng();
            onPositionChange(pos.lat, pos.lng);
          }
        },
      }}
    />
  );
}

function MapClickHandler({ onPositionChange }: { onPositionChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onPositionChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function FlyToPosition({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(position, 15, { duration: 1 });
  }, [position, map]);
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
    if (!('geolocation' in navigator)) {
      setGpsStatus('error');
      return;
    }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onLocationChange(pos.coords.latitude, pos.coords.longitude);
        setGpsStatus('success');
        setHasUserPosition(true);
      },
      () => {
        setGpsStatus('error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  useEffect(() => {
    requestGPS();
  }, []);

  const position: [number, number] = lat && lng ? [lat, lng] : [10.4806, -66.9036];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={requestGPS}
          disabled={gpsStatus === 'loading'}
          className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
        >
          {gpsStatus === 'loading' ? (
            <span className="animate-pulse">📍 Obteniendo GPS...</span>
          ) : (
            <span>📍 Usar mi ubicación</span>
          )}
        </button>
        {gpsStatus === 'success' && (
          <span className="text-green-600 text-xs font-medium">GPS detectado</span>
        )}
        {gpsStatus === 'error' && (
          <span className="text-orange-600 text-xs">GPS no disponible — arrastra el pin en el mapa</span>
        )}
      </div>

      <div className="rounded-lg overflow-hidden border border-gray-300" style={{ height: '200px' }}>
        <MapContainer
          center={position}
          zoom={lat && lng ? 15 : 8}
          style={{ height: '100%', width: '100%' }}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapClickHandler onPositionChange={(newLat, newLng) => {
            onLocationChange(newLat, newLng);
            setHasUserPosition(true);
          }} />
          {lat && lng && (
            <>
              <DragMarker
                position={[lat, lng]}
                onPositionChange={onLocationChange}
              />
              {hasUserPosition && <FlyToPosition position={[lat, lng]} />}
            </>
          )}
        </MapContainer>
      </div>

      {!lat && !lng && (
        <p className="text-xs text-red-500">
          Toca el mapa o usa el GPS para marcar la ubicación del derrumbe
        </p>
      )}
      {lat && lng && (
        <p className="text-xs text-gray-400">
          Arrastra el pin o toca otro punto del mapa para ajustar la ubicación
        </p>
      )}
    </div>
  );
}
