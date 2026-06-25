'use client';

import dynamic from 'next/dynamic';

const ReportMap = dynamic(() => import('@/components/ReportMap'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-gray-100">
      <p className="text-gray-500 text-lg">Cargando mapa...</p>
    </div>
  ),
});

export default function MapLoader() {
  return <ReportMap />;
}
