export default function EmptyState({ title = 'Belum ada data', description = 'Data tidak ditemukan.', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-4 text-center bg-white/80 rounded-2xl border border-dashed border-stone-200">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FAF7F2] to-[#F4E9D4] flex items-center justify-center mb-3 shadow-xs border border-gold-100">
        <img src="/assets/icon-3d-dress.png" alt="Kosong" className="w-12 h-12 object-contain drop-shadow-sm" />
      </div>
      <h3 className="text-base font-semibold text-stone-900">{title}</h3>
      <p className="text-sm text-stone-500 mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
