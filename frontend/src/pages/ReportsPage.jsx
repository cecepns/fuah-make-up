import { useState, useEffect, useCallback } from 'react';
import { Download, Search, FileSpreadsheet, Wallet, CheckCircle2, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import DatePickerInput from '@/components/common/DatePickerInput';
import SelectInput from '@/components/common/SelectInput';
import Pagination from '@/components/common/Pagination';
import EmptyState from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingState';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge';
import { useDebounce } from '@/hooks/useDebounce';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatDateID, toISODate } from '@/utils/format';

export default function ReportsPage() {
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1); // Start of current month
    return d;
  });
  const [endDate, setEndDate] = useState(() => new Date());
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({
    total_transactions: 0,
    total_revenue: 0,
    total_paid: 0,
    total_remaining: 0,
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.REPORTS.BOOKINGS, {
        startDate: startDate ? toISODate(startDate) : '',
        endDate: endDate ? toISODate(endDate) : '',
        status: statusFilter,
        payment_status: paymentFilter,
        search: debouncedSearch,
        page: pagination.page,
        limit: pagination.limit,
      });
      if (res.success) {
        setRows(res.data || []);
        if (res.summary) setSummary(res.summary);
        setPagination((prev) => ({
          ...prev,
          total: res.pagination?.total || 0,
          totalPages: res.pagination?.totalPages || 1,
        }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memuat laporan'));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, statusFilter, paymentFilter, debouncedSearch, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [startDate, endDate, statusFilter, paymentFilter, debouncedSearch]);

  const applyPreset = (preset) => {
    const now = new Date();
    if (preset === 'today') {
      setStartDate(new Date());
      setEndDate(new Date());
    } else if (preset === '7days') {
      const s = new Date();
      s.setDate(now.getDate() - 6);
      setStartDate(s);
      setEndDate(new Date());
    } else if (preset === 'thisMonth') {
      setStartDate(new Date(now.getFullYear(), now.getMonth(), 1));
      setEndDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    } else if (preset === 'lastMonth') {
      setStartDate(new Date(now.getFullYear(), now.getMonth() - 1, 1));
      setEndDate(new Date(now.getFullYear(), now.getMonth(), 0));
    }
  };

  const handleExportCSV = async () => {
    try {
      const res = await request.get(API_ENDPOINTS.REPORTS.BOOKINGS, {
        startDate: startDate ? toISODate(startDate) : '',
        endDate: endDate ? toISODate(endDate) : '',
        status: statusFilter,
        payment_status: paymentFilter,
        search: debouncedSearch,
        page: 1,
        limit: 100,
      });
      const exportData = res.data || [];
      if (exportData.length === 0) {
        toast.error('Tidak ada data untuk diexport');
        return;
      }

      const headers = [
        'Kode Booking',
        'Tanggal Sewa',
        'Kode Gaun',
        'Nama Gaun',
        'Penyewa',
        'No HP',
        'Total Harga',
        'Sudah Dibayar',
        'Status Pembayaran',
        'Status Booking',
      ];
      const csvRows = [
        headers.join(','),
        ...exportData.map((r) =>
          [
            r.booking_code,
            r.rental_date,
            r.gown_code,
            `"${(r.gown_name || '').replace(/"/g, '""')}"`,
            `"${(r.customer_name || '').replace(/"/g, '""')}"`,
            r.customer_phone,
            r.total_price,
            r.dp_amount,
            r.payment_status,
            r.booking_status,
          ].join(',')
        ),
      ];

      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `laporan-rental-${toISODate(startDate) || 'all'}_sd_${toISODate(endDate) || 'all'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Laporan CSV berhasil diunduh');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengexport laporan'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900">Laporan Rental Gaun</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Filter transaksi dan omzet berdasarkan rentang tanggal (date range).
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Date Range & Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-500 mr-1">Filter Cepat:</span>
          {[
            { id: 'today', label: 'Hari Ini' },
            { id: '7days', label: '7 Hari Terakhir' },
            { id: 'thisMonth', label: 'Bulan Ini' },
            { id: 'lastMonth', label: 'Bulan Lalu' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-gold-50 hover:text-gold-800 text-stone-700 transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">Tanggal Mulai</label>
            <DatePickerInput selected={startDate} onChange={setStartDate} placeholder="Dari tanggal" isClearable />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">Tanggal Akhir</label>
            <DatePickerInput
              selected={endDate}
              onChange={setEndDate}
              minDate={startDate}
              placeholder="Sampai tanggal"
              isClearable
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">Status Booking</label>
            <SelectInput
              options={[
                { value: 'all', label: 'Semua Status' },
                { value: 'booked', label: 'Terbooking' },
                { value: 'diambil', label: 'Diambil' },
                { value: 'selesai', label: 'Selesai' },
                { value: 'batal', label: 'Batal' },
              ]}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">Pembayaran</label>
            <SelectInput
              options={[
                { value: 'all', label: 'Semua' },
                { value: 'lunas', label: 'Lunas' },
                { value: 'dp', label: 'DP' },
                { value: 'belum_lunas', label: 'Belum Lunas' },
              ]}
              value={paymentFilter}
              onChange={setPaymentFilter}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">Cari</label>
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Kode / penyewa..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="w-9 h-9 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center mb-2">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <p className="text-xs text-stone-500">Total Transaksi</p>
          <p className="text-lg sm:text-xl font-bold text-stone-900 mt-0.5">{summary.total_transactions}</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="w-9 h-9 rounded-xl bg-gold-50 text-gold-700 flex items-center justify-center mb-2">
            <Wallet className="w-4 h-4" />
          </div>
          <p className="text-xs text-stone-500">Total Omzet (Non-Batal)</p>
          <p className="text-lg sm:text-xl font-bold text-stone-900 mt-0.5">{formatRupiah(summary.total_revenue)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-xs text-stone-500">Uang Masuk (DP/Lunas)</p>
          <p className="text-lg sm:text-xl font-bold text-emerald-700 mt-0.5">{formatRupiah(summary.total_paid)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-2">
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-xs text-stone-500">Sisa Pelunasan</p>
          <p className="text-lg sm:text-xl font-bold text-amber-700 mt-0.5">{formatRupiah(summary.total_remaining)}</p>
        </div>
      </div>

      {/* Report Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Tidak ada transaksi pada rentang tanggal ini"
              description="Coba perluas rentang tanggal atau ubah filter status."
            />
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-3">Kode Booking</th>
                    <th className="py-3 px-3">Tgl Sewa</th>
                    <th className="py-3 px-3">Gaun</th>
                    <th className="py-3 px-3">Penyewa</th>
                    <th className="py-3 px-3">Total Harga</th>
                    <th className="py-3 px-3">Dibayar</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 px-3 font-bold text-gold-700 text-xs">{r.booking_code}</td>
                      <td className="py-3 px-3 text-stone-700 whitespace-nowrap">{formatDateID(r.rental_date)}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-stone-900">{r.gown_name}</p>
                        <p className="text-xs text-stone-500">{r.gown_code}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-stone-900">{r.customer_name}</p>
                        <p className="text-xs text-stone-500">{r.customer_phone}</p>
                      </td>
                      <td className="py-3 px-3 font-semibold text-stone-900">{formatRupiah(r.total_price)}</td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-stone-700 mb-1">{formatRupiah(r.dp_amount)}</p>
                        <PaymentStatusBadge status={r.payment_status} />
                      </td>
                      <td className="py-3 px-3">
                        <BookingStatusBadge status={r.booking_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              limit={pagination.limit}
              total={pagination.total}
              totalPages={pagination.totalPages}
              onPageChange={(p) => setPagination((prev) => ({ ...prev, page: p }))}
              onLimitChange={(l) => setPagination((prev) => ({ ...prev, limit: l, page: 1 }))}
            />
          </div>
        )}
      </div>
    </div>
  );
}
