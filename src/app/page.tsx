import Link from 'next/link';
import MapLoader from '@/components/MapLoader';

export default function HomePage() {
  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="bg-red-700 text-white px-4 py-3 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-bold">🆘 VenezuelaRescate</h1>
          <p className="text-red-200 text-sm">Mapa de personas atrapadas — Terremoto Jun 2026</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/reportar"
            className="bg-white text-red-700 px-4 py-2 rounded-lg font-bold text-sm hover:bg-red-50 transition"
          >
            📢 Reportar
          </Link>
          <Link
            href="/coordinar"
            className="bg-red-800 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-red-900 transition"
          >
            🎯 Coordinar
          </Link>
        </div>
      </header>

      {/* Map */}
      <main className="flex-1">
        <MapLoader />
      </main>
    </div>
  );
}
