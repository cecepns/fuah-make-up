const BOOKING_STATUS_MAP = {
  booked: { label: 'Terbooking', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  diambil: { label: 'Diambil', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  selesai: { label: 'Selesai', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  batal: { label: 'Batal', cls: 'bg-red-100 text-red-700 border-red-200' },
};

const PAYMENT_STATUS_MAP = {
  lunas: { label: 'Lunas', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  dp: { label: 'DP', cls: 'bg-gold-100 text-gold-800 border-gold-200' },
  belum_lunas: { label: 'Belum Lunas', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
};

export function BookingStatusBadge({ status }) {
  const cfg = BOOKING_STATUS_MAP[status] || { label: status, cls: 'bg-stone-100 text-stone-700 border-stone-200' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const cfg = PAYMENT_STATUS_MAP[status] || { label: status, cls: 'bg-stone-100 text-stone-700 border-stone-200' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
