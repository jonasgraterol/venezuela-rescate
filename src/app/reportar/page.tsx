import Link from 'next/link';
import type { Metadata, Viewport } from 'next';
import ReportForm from '@/components/ReportForm';

export const metadata: Metadata = {
  title: 'Reportar — VenezuelaRescate',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function ReportarPage() {
  return (
    <div className="min-h-screen bg-base">
      {/* Header */}
      <header className="bg-surface border-b border-border px-4 py-2.5 flex items-center justify-between sticky top-0 z-50">
        <Link href="/" className="flex items-center gap-2 group">
          <svg className="w-4 h-4 text-text-muted group-hover:text-amber transition" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="text-sm font-bold text-text-primary tracking-tight">VENEZUELARESCATE</span>
        </Link>
        <Link
          href="/"
          className="text-text-muted text-xs font-medium hover:text-text-primary transition"
        >
          Ver mapa
        </Link>
      </header>

      <main className="max-w-lg mx-auto px-3 sm:px-4 py-5 pb-24 sm:pb-8">
        {/* Alert banner */}
        <div className="bg-amber/10 border border-amber/20 rounded-xl p-3 mb-5 flex gap-2.5 items-start">
          <div className="w-5 h-5 shrink-0 mt-0.5 rounded-full bg-amber/20 flex items-center justify-center">
            <span className="text-amber text-xs font-bold">!</span>
          </div>
          <p className="text-xs text-amber/80 leading-relaxed">
            Solo reporta personas atrapadas que hayas visto o escuchado directamente. Los reportes falsos retrasan rescates reales.
          </p>
        </div>

        {/* Title */}
        <div className="mb-6">
          <h2 className="text-xl font-extrabold text-text-primary tracking-tight">
            Reportar personas atrapadas
          </h2>
          <p className="text-xs text-text-muted mt-1">
            Tu reporte será visible inmediatamente para los equipos de rescate
          </p>
        </div>

        <ReportForm />
      </main>
    </div>
  );
}
