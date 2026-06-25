import Link from 'next/link';
import type { Metadata, Viewport } from 'next';
import ReportForm from '@/components/ReportForm';

export const metadata: Metadata = {
  title: 'Reportar Personas Atrapadas — VenezuelaRescate',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function ReportarPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-red-700 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <Link href="/" className="text-lg sm:text-xl font-bold hover:text-red-200">
          🆘 VenezuelaRescate
        </Link>
        <Link
          href="/"
          className="bg-red-800 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-red-900 active:scale-95 transition"
        >
          ← Mapa
        </Link>
      </header>

      <main className="max-w-lg mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 mb-4 rounded">
          <p className="text-xs sm:text-sm text-yellow-800">
            <strong>⚠️</strong> Solo reporta personas atrapadas que hayas visto o escuchado. Los reportes falsos retrasan rescates reales.
          </p>
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">
          Reportar personas atrapadas
        </h2>

        <ReportForm />
      </main>
    </div>
  );
}
