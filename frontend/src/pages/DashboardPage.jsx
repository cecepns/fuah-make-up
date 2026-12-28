import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { LoadingSpinner } from '@/components/common/LoadingState';
import GownImage from '@/components/common/GownImage';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatDateID } from '@/utils/format';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    request
      .get(API_ENDPOINTS.DASHBOARD.SUMMARY)
      .then((res) => {
        if (res.success) setSummary(res.data);
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Gagal memuat ringkasan')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const stats = [
    {
      label: 'Total Gaun Aktif',
      value: summary?.active_gowns || 0,
      iconImg: '/assets/icon-3d-dress.png',
    },
    {
      label: 'Ready Hari Ini',
      value: summary?.ready_on_date || 0,
      iconImg: '/assets/icon-3d-pos.png',
    },
    {
      label: 'Terbooking Hari Ini',
      value: summary?.booked_on_date || 0,
      iconImg: '/assets/icon-3d-booking.png',
    },
    {
      label: 'Omzet Bulan Ini',
      value: formatRupiah(summary?.revenue_month || 0),
      iconImg: '/assets/icon-3d-report.png',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900">Dashboard</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Pantau stok gaun hari ini dan jadwal sewa terdekat.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold shadow-sm transition-colors self-start sm:self-auto"
        >
          <span>Buka Kasir & Cek Gaun</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-[0_2px_12px_-4px_rgba(28,25,23,0.06)] hover:shadow-md transition-shadow"
          >
            <div className="w-12 h-12 rounded-2xl bg-white border border-stone-100 flex items-center justify-center mb-3 shadow-sm">
              <img src={s.iconImg} alt="" className="w-9 h-9 object-contain drop-shadow-sm" />
            </div>
            <p className="text-xs font-medium text-stone-500">{s.label}</p>
            <p className="text-lg sm:text-2xl font-bold text-stone-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Upcoming Bookings */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-stone-900">Jadwal Sewa Terdekat</h2>
          <Link to="/bookings" className="text-xs font-semibold text-gold-700 hover:underline">
            Lihat Semua →
          </Link>
        </div>

        {!summary?.upcoming_bookings?.length ? (
          <p className="text-sm text-stone-500 py-6 text-center">Belum ada jadwal sewa mendatang.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {summary.upcoming_bookings.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <GownImage
                    src={b.gown_image}
                    alt={b.gown_name}
                    compact
                    iconSize="w-4 h-4"
                    className="w-11 h-14 rounded-lg object-cover border border-stone-200 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 truncate">{b.gown_name}</p>
                    <p className="text-xs text-stone-500 truncate">
                      {b.customer_name} • {formatDateID(b.rental_date)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <BookingStatusBadge status={b.booking_status} />
                  <PaymentStatusBadge status={b.payment_status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
