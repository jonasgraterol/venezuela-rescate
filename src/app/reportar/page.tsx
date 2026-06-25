import Link from 'next/link';
import ReportForm from '@/components/ReportForm';

export default function ReportarPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-red-700 text-white px-4 py-3 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold hover:text-red-200">
          🆘 VenezuelaRescate
        </Link>
        <Link
          href="/"
          className="bg-red-800 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-red-900"
        >
          ← Ver Mapa
        </Link>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 rounded">
          <p className="text-sm text-yellow-800">
            <strong>⚠️ IMPORTANTE:</strong> Este formulario es para reportar personas atrapadas entre escombros.
            Solo reporta lo que has visto o escuchado directamente. Los reportes falsos retrasan el rescate de personas que realmente necesitan ayuda.
          </p>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Reportar personas atrapadas
        </h2>

        <ReportForm />
      </main>
    </div>
  );
}
