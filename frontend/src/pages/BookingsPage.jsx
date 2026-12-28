import { useState, useEffect, useCallback } from 'react';
import { Search, Pencil, Trash2, Phone, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import DatePickerInput from '@/components/common/DatePickerInput';
import SelectInput from '@/components/common/SelectInput';
import Pagination from '@/components/common/Pagination';
import ReceiptModal from '@/components/common/ReceiptModal';
import EmptyState from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingState';
import GownImage from '@/components/common/GownImage';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge';
import { confirmToast } from '@/components/common/ConfirmToast';
import BookingFormModal from '@/components/bookings/BookingFormModal';
import { useDebounce } from '@/hooks/useDebounce';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatDateID, toISODate } from '@/utils/format';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [receiptBooking, setReceiptBooking] = useState(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.BOOKINGS.LIST, {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        status: statusFilter,
        date: dateFilter ? toISODate(dateFilter) : '',
      });
      if (res.success) {
        setBookings(res.data || []);
        setPagination((prev) => ({
          ...prev,
          total: res.pagination?.total || 0,
          totalPages: res.pagination?.totalPages || 1,
        }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memuat daftar booking'));
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, statusFilter, dateFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [debouncedSearch, statusFilter, dateFilter]);

  const handleDelete = (booking) => {
    confirmToast({
      title: 'Hapus Data Booking',
      message: `Hapus booking ${booking.booking_code} atas nama ${booking.customer_name}?`,
      onConfirm: async () => {
        try {
          const res = await request.delete(API_ENDPOINTS.BOOKINGS.DELETE(booking.id));
          toast.success(res.message || 'Booking berhasil dihapus');
          fetchBookings();
        } catch (err) {
          toast.error(getErrorMessage(err, 'Gagal menghapus booking'));
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-stone-900">Daftar Booking & Transaksi</h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
          Pantau status penyewaan, pembayaran DP/Lunas, dan jadwal pengembalian gaun.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode booking, nama penyewa, gaun..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>

        <div className="sm:col-span-4">
          <DatePickerInput
            selected={dateFilter}
            onChange={setDateFilter}
            placeholder="Filter tanggal acara"
            isClearable
          />
        </div>

        <div className="sm:col-span-3">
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
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : bookings.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Tidak ada data booking"
              description="Belum ada transaksi booking yang sesuai dengan filter Anda."
            />
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-3">Kode & Gaun</th>
                    <th className="py-3 px-3">Penyewa</th>
                    <th className="py-3 px-3">Tgl Acara</th>
                    <th className="py-3 px-3">Total / DP</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {bookings.map((item) => (
                    <tr key={item.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <GownImage
                            src={item.gown_image}
                            alt={item.gown_name}
                            compact
                            iconSize="w-4 h-4"
                            className="w-11 h-14 rounded-lg object-cover border border-stone-200 flex-shrink-0"
                          />
                          <div>
                            <span className="text-[11px] font-bold text-gold-700">{item.booking_code}</span>
                            <p className="font-semibold text-stone-900">{item.gown_name}</p>
                            <p className="text-xs text-stone-500">{item.gown_code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-stone-900">{item.customer_name}</p>
                        <p className="text-xs text-stone-500 inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {item.customer_phone}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-stone-900">{formatDateID(item.rental_date)}</p>
                        {item.return_date && (
                          <p className="text-xs text-stone-500">Kembali: {formatDateID(item.return_date)}</p>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-stone-900">{formatRupiah(item.total_price)}</p>
                        <p className="text-xs text-stone-500 mb-1">Dibayar: {formatRupiah(item.dp_amount)}</p>
                        <PaymentStatusBadge status={item.payment_status} />
                      </td>
                      <td className="py-3 px-3">
                        <BookingStatusBadge status={item.booking_status} />
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setReceiptBooking({
                                ...item,
                                items: [
                                  {
                                    gown_name: item.gown_name,
                                    gown_code: item.gown_code,
                                    rental_price: item.total_price,
                                  },
                                ],
                              })
                            }
                            className="p-2 rounded-lg text-stone-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                            title="Cetak Struk"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBooking(item);
                              setModalOpen(true);
                            }}
                            className="p-2 rounded-lg text-stone-600 hover:text-gold-700 hover:bg-gold-50 transition-colors"
                            title="Edit Booking"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="p-2 rounded-lg text-stone-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Hapus Booking"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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

      <BookingFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        booking={editingBooking}
        onSuccess={fetchBookings}
      />

      <ReceiptModal
        isOpen={Boolean(receiptBooking)}
        onClose={() => setReceiptBooking(null)}
        receipt={receiptBooking}
      />
    </div>
  );
}
