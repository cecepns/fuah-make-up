import { ChevronLeft, ChevronRight } from 'lucide-react';
import SelectInput from '@/components/common/SelectInput';

const LIMIT_OPTIONS = [
  { value: 10, label: '10' },
  { value: 25, label: '25' },
  { value: 50, label: '50' },
  { value: 100, label: '100' },
];

export default function Pagination({ page, limit, total, totalPages, onPageChange, onLimitChange }) {
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  };

  if (total === 0) return null;

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(total, page * limit);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-200/80">
      <div className="flex items-center gap-3 text-xs text-stone-600 whitespace-nowrap">
        <span>
          <strong className="text-stone-900">{startItem}-{endItem}</strong> dari{' '}
          <strong className="text-stone-900">{total}</strong> data
        </span>
        {onLimitChange && (
          <div className="flex items-center gap-1.5">
            <span className="text-stone-500">Tampil:</span>
            <div className="w-[72px]">
              <SelectInput
                compact
                options={LIMIT_OPTIONS}
                value={limit}
                onChange={(val) => onLimitChange(Number(val))}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 ml-auto">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center justify-center h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline ml-0.5">Prev</span>
        </button>

        {getPageNumbers().map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold transition-colors ${
              num === page
                ? 'bg-gold-600 text-white shadow-xs'
                : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center justify-center h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <span className="hidden sm:inline mr-0.5">Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
