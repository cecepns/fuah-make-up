import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ text = 'Memuat data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-stone-500 gap-2">
      <Loader2 className="w-7 h-7 animate-spin text-gold-600" />
      <span className="text-sm font-medium">{text}</span>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="bg-white rounded-2xl border border-stone-200 overflow-hidden animate-pulse">
          <div className="aspect-[3/4] bg-stone-200" />
          <div className="p-3.5 space-y-2">
            <div className="h-4 bg-stone-200 rounded w-3/4" />
            <div className="h-3 bg-stone-200 rounded w-1/2" />
            <div className="h-5 bg-stone-200 rounded w-2/3 mt-2" />
          </div>
        </div>
      ))}
    </div>
  );
}
