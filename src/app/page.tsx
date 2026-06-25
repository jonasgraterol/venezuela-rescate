import Link from 'next/link';
import MapLoader from '@/components/MapLoader';

export default function HomePage() {
  return (
    <div className="h-screen flex flex-col bg-base">
      {/* Header — compact, dark, utilitarian */}
      <header className="bg-surface border-b border-border px-4 py-2.5 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-red-alert animate-pulse-ring" />
          <div>
            <h1 className="text-base font-bold tracking-tight text-text-primary">
              VENEZUELARESCATE
            </h1>
            <p className="text-[11px] text-text-muted font-mono tracking-wide uppercase">
              Terremoto Jun 2026 — Mapa en vivo
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href="/reportar"
            className="bg-amber text-base px-4 py-2 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all shadow-[0_0_20px_rgba(245,158,11,0.25)]"
          >
            REPORTAR
          </Link>
          <Link
            href="/coordinar"
            className="bg-surface-raised text-text-secondary border border-border px-3 py-2 rounded-lg font-medium text-sm hover:text-text-primary hover:border-text-muted transition-all hidden sm:flex items-center"
          >
            Coordinar
          </Link>
        </div>
      </header>

      {/* Map */}
      <main className="flex-1 relative">
        <MapLoader />
      </main>

      {/* Mobile bottom bar */}
      <nav className="sm:hidden bg-surface border-t border-border px-4 py-2 flex justify-around shrink-0 z-10">
        <Link href="/" className="flex flex-col items-center gap-0.5 text-amber">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <span className="text-[10px] font-semibold">Mapa</span>
        </Link>
        <Link href="/reportar" className="flex flex-col items-center gap-0.5 text-text-muted">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-[10px] font-medium">Reportar</span>
        </Link>
        <Link href="/coordinar" className="flex flex-col items-center gap-0.5 text-text-muted">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <span className="text-[10px] font-medium">Coordinar</span>
        </Link>
      </nav>
    </div>
  );
}
