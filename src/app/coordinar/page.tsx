import Link from 'next/link';
import CoordinationPanel from '@/components/CoordinationPanel';

export default function CoordinarPage() {
  return (
    <div className="h-screen flex flex-col bg-base">
      <header className="bg-surface border-b border-border px-4 py-2.5 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm font-bold text-text-primary tracking-tight hover:text-amber transition">
            VENEZUELARESCATE
          </Link>
          <span className="bg-surface-raised border border-border px-2 py-0.5 rounded-md text-[10px] text-text-muted font-mono uppercase tracking-wider">
            Coordinación
          </span>
        </div>
        <div className="flex gap-2">
          <Link href="/reportar" className="bg-amber text-base px-3 py-1.5 rounded-lg text-xs font-bold hover:brightness-110 transition">
            Reportar
          </Link>
          <Link href="/" className="bg-surface-raised border border-border text-text-secondary px-3 py-1.5 rounded-lg text-xs font-medium hover:text-text-primary transition">
            Mapa
          </Link>
        </div>
      </header>

      <main className="flex-1 overflow-hidden">
        <CoordinationPanel />
      </main>
    </div>
  );
}
