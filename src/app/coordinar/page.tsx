import Link from 'next/link';
import CoordinationPanel from '@/components/CoordinationPanel';

export default function CoordinarPage() {
  return (
    <div className="h-screen flex flex-col">
      <header className="bg-gray-900 text-white px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-xl font-bold hover:text-gray-300">
            🆘 VenezuelaRescate
          </Link>
          <span className="bg-gray-700 px-2 py-0.5 rounded text-xs">Panel de Coordinación</span>
        </div>
        <div className="flex gap-2">
          <Link
            href="/reportar"
            className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-red-700"
          >
            📢 Reportar
          </Link>
          <Link
            href="/"
            className="bg-gray-700 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-gray-600"
          >
            🗺️ Mapa
          </Link>
        </div>
      </header>

      <main className="flex-1 overflow-hidden">
        <CoordinationPanel />
      </main>
    </div>
  );
}
