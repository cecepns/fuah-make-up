import { useState } from 'react';
import { resolveImageUrl } from '@/utils/format';

export default function GownImage({ src, alt = 'Gaun', className = '', compact = false }) {
  const [hasError, setHasError] = useState(false);
  const resolved = resolveImageUrl(src);

  if (!resolved || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FAF7F2] via-white to-[#F6EFE2] text-stone-400 select-none ${className}`}
      >
        <img
          src="/assets/icon-3d-dress.png"
          alt="Belum ada foto"
          className={`${compact ? 'w-7 h-7' : 'w-16 h-16'} object-contain drop-shadow-sm opacity-90`}
        />
        {!compact && <span className="text-[11px] font-medium text-stone-400 mt-1">Belum ada foto</span>}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
