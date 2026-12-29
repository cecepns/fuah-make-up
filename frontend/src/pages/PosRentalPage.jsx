import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Check,
  Ban,
  X,
  Loader2,
  ShoppingBag,
  RefreshCw,
  ArrowRight,
  CalendarDays,
  Crown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DatePickerInput from '@/components/common/DatePickerInput';
import SelectInput from '@/components/common/SelectInput';
import CurrencyInput from '@/components/common/CurrencyInput';
import GownImage from '@/components/common/GownImage';
import Pagination from '@/components/common/Pagination';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import ReceiptModal from '@/components/common/ReceiptModal';
import { SkeletonGrid } from '@/components/common/LoadingState';
import { useDebounce } from '@/hooks/useDebounce';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatDateID, toISODate } from '@/utils/format';

export default function PosRentalPage() {
  // Catalog state
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [category, setCategory] = useState('all');
  const [availability, setAvailability] = useState('');
  const [categories, setCategories] = useState([]);
  const [gowns, setGowns] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // POS checkout state
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [returnDate, setReturnDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d;
  });
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [bookingStatus, setBookingStatus] = useState('booked');
  const [paymentStatus, setPaymentStatus] = useState('dp');
  const [packagePrice, setPackagePrice] = useState('');
  const [dpAmount, setDpAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Mobile checkout modal & receipt modal
  const [mobileCheckoutOpen, setMobileCheckoutOpen] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const dateStr = toISODate(selectedDate);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await request.get(API_ENDPOINTS.GOWNS.CATEGORIES);
      if (res.success) setCategories(res.data || []);
    } catch {
      // ignore
    }
  }, []);

  const fetchGowns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.GOWNS.LIST, {
        date: dateStr,
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        category,
        availability,
      });
      if (res.success) {
        const list = res.data || [];
        setGowns(list);
        setPagination((prev) => ({
          ...prev,
          total: res.pagination?.total || 0,
          totalPages: res.pagination?.totalPages || 1,
        }));

        // Remove any cart item that turns out to be booked on the newly selected date
        setCart((prevCart) => {
          const bookedIds = new Set(list.filter((g) => g.is_booked).map((g) => g.id));
          const filtered = prevCart.filter((item) => !bookedIds.has(item.id));
          if (filtered.length !== prevCart.length) {
            toast.error('Beberapa gaun di daftar sewa sudah terbooking di tanggal ini dan dihapus otomatis');
          }
          return filtered;
        });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memuat daftar gaun'));
    } finally {
      setLoading(false);
    }
  }, [dateStr, pagination.page, pagination.limit, debouncedSearch, category, availability]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchGowns();
  }, [fetchGowns]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [dateStr, debouncedSearch, category, availability]);

  const totalPrice = Number(packagePrice) || 0;

  const handleDateChange = (newDate) => {
    if (!newDate) return;
    setSelectedDate(newDate);
    if (returnDate && returnDate < newDate) {
      const next = new Date(newDate);
      next.setDate(next.getDate() + 2);
      setReturnDate(next);
    }
  };

  const setQuickDate = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    handleDateChange(d);
  };

  const toggleCartItem = (gown) => {
    if (gown.is_booked) {
      toast.error(`Gaun sudah terbooking oleh ${gown.booked_by || 'pelanggan lain'} pada tanggal ini`);
      return;
    }

    setCart((prev) => {
      const exists = prev.some((i) => i.id === gown.id);
      if (exists) {
        return prev.filter((i) => i.id !== gown.id);
      }
      return [...prev, gown];
    });
  };

  const removeCartItem = (id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const handlePaymentStatusChange = (val) => {
    setPaymentStatus(val);
    if (val === 'lunas') {
      setDpAmount(String(totalPrice));
    } else if (val === 'belum_lunas') {
      setDpAmount('0');
    }
  };

  const handlePackagePriceChange = (val) => {
    setPackagePrice(val);
    if (paymentStatus === 'lunas') {
      setDpAmount(val);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error('Pilih minimal 1 gaun terlebih dahulu');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error('Nama penyewa dan No. HP / WhatsApp wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: cart.map((g) => ({ gown_id: g.id })),
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        rental_date: dateStr,
        return_date: returnDate ? toISODate(returnDate) : null,
        total_price: totalPrice,
        dp_amount: Number(dpAmount) || 0,
        payment_status: paymentStatus,
        booking_status: bookingStatus,
        notes: notes.trim(),
      };
      const res = await request.post(API_ENDPOINTS.BOOKINGS.CREATE_BATCH, payload);
      toast.success(res.message || 'Booking berhasil disimpan!');

      const firstCode = res.data?.[0]?.booking_code || `BK-${dateStr.replace(/-/g, '')}`;
      setReceiptData({
        booking_code: res.data?.length > 1 ? `${firstCode} (+${res.data.length - 1})` : firstCode,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        rental_date: dateStr,
        return_date: returnDate ? toISODate(returnDate) : null,
        total_price: totalPrice,
        dp_amount: paymentStatus === 'lunas' ? totalPrice : Number(dpAmount) || 0,
        payment_status: paymentStatus,
        notes: notes.trim(),
        items: cart.map((g) => ({
          gown_name: g.name,
          gown_code: g.code,
          rental_price: cart.length === 1 ? totalPrice : 0,
        })),
      });

      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setPackagePrice('');
      setDpAmount('');
      setNotes('');
      setMobileCheckoutOpen(false);
      fetchGowns();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan booking'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderCheckoutForm = (isMobileModal = false) => (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Customer Name & Phone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Nama Penyewa <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nama pelanggan"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            No. HP / WhatsApp <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="0857xxxxxxxx"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            required
          />
        </div>
      </div>

      {/* Rental Date & Return Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Tanggal Acara / Sewa <span className="text-red-500">*</span>
          </label>
          <DatePickerInput selected={selectedDate} onChange={handleDateChange} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Tanggal Kembali</label>
          <DatePickerInput
            selected={returnDate}
            onChange={setReturnDate}
            minDate={selectedDate}
            isClearable
          />
        </div>
      </div>

      {/* Daftar Sewa Box */}
      <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-gold-600" />
            Daftar Sewa ({cart.length} Item)
          </span>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-[11px] font-semibold text-red-600 hover:underline"
            >
              Kosongkan
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <p className="text-xs text-stone-400 py-4 text-center">
            {isMobileModal
              ? 'Belum ada gaun dipilih.'
              : 'Klik gaun yang Ready untuk menambahkan ke daftar sewa.'}
          </p>
        ) : (
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2.5 bg-white p-2 rounded-lg border border-stone-200/80"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <GownImage
                    src={item.image_url}
                    alt={item.name}
                    compact
                    iconSize="w-3.5 h-3.5"
                    className="w-9 h-11 rounded object-cover flex-shrink-0 border border-stone-200"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-900 truncate">{item.name}</p>
                    <p className="text-[11px] font-semibold text-stone-500">
                      Gaun {item.tier || 'Reguler'} • Uk. {item.size}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeCartItem(item.id)}
                  className="p-1 rounded-md text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Hapus"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Harga Paket Manual */}
      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1">
          Harga Paket Sewa (Input Manual) <span className="text-red-500">*</span>
        </label>
        <CurrencyInput value={packagePrice} onChange={handlePackagePriceChange} placeholder="Contoh: 2.500.000" />
      </div>

      {/* Status, Pembayaran, DP */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Status</label>
          <SelectInput
            options={[
              { value: 'booked', label: 'Terbooking' },
              { value: 'diambil', label: 'Diambil' },
            ]}
            value={bookingStatus}
            onChange={setBookingStatus}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Pembayaran</label>
          <SelectInput
            options={[
              { value: 'belum_lunas', label: 'Belum Lunas' },
              { value: 'dp', label: 'DP' },
              { value: 'lunas', label: 'Lunas' },
            ]}
            value={paymentStatus}
            onChange={handlePaymentStatusChange}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">DP / Dibayar</label>
          <CurrencyInput value={dpAmount} onChange={setDpAmount} placeholder="0" />
        </div>
      </div>

      <div>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Catatan tambahan (opsional)..."
          className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-gold-500"
        />
      </div>

      {/* Total & Save Footer */}
      <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-stone-500">Total Sewa:</p>
          <p className="text-xl font-bold text-stone-900">{formatRupiah(totalPrice)}</p>
        </div>
        <button
          type="submit"
          disabled={submitting || cart.length === 0}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{submitting ? 'Menyimpan...' : 'Simpan Booking'}</span>
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-4 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">Kasir Booking Gaun</h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Pilih tanggal sewa, lalu tap gaun yang <span className="text-emerald-700 font-semibold">Ready</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchGowns}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* MOBILE STEP 1: DatePicker Card (Shown only on < lg) */}
      <div className="lg:hidden bg-white rounded-2xl border border-gold-200 p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gold-800 flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-gold-600" />
            1. Pilih Tanggal Sewa
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQuickDate(0)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                dateStr === toISODate(new Date())
                  ? 'bg-gold-600 text-white'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setQuickDate(1)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-stone-100 text-stone-600"
            >
              Besok
            </button>
          </div>
        </div>
        <DatePickerInput selected={selectedDate} onChange={handleDateChange} />
      </div>

      {/* Split POS Container */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-3.5 sm:p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PANEL: Catalog & Filters */}
          <div className="lg:col-span-7 space-y-3.5">
            {/* Search & Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5 relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter daftar gaun..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                />
              </div>
              <div className="grid grid-cols-2 sm:col-span-7 sm:grid-cols-2 gap-2">
                <SelectInput
                  options={[
                    { value: 'all', label: 'Semua Kategori' },
                    ...categories.map((c) => ({ value: c, label: c })),
                  ]}
                  value={category}
                  onChange={setCategory}
                  isSearchable
                  placeholder="Kategori"
                />
                <SelectInput
                  options={[
                    { value: '', label: 'Semua Status' },
                    { value: 'ready', label: 'Ready' },
                    { value: 'booked', label: 'Terbooking' },
                  ]}
                  value={availability}
                  onChange={setAvailability}
                />
              </div>
            </div>

            {/* Product Grid Box */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50/50 p-2.5 sm:p-3.5">
              {loading ? (
                <SkeletonGrid count={6} />
              ) : gowns.length === 0 ? (
                <EmptyState
                  title="Gaun tidak ditemukan"
                  description="Coba ubah filter pencarian atau kategori."
                />
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                  {gowns.map((gown) => {
                    const isBooked = gown.is_booked;
                    const inCart = cart.some((c) => c.id === gown.id);

                    return (
                      <button
                        key={gown.id}
                        type="button"
                        disabled={isBooked}
                        onClick={() => toggleCartItem(gown)}
                        className={`group relative text-left rounded-xl border p-2 transition-all flex flex-col ${
                          isBooked
                            ? 'bg-stone-100 border-stone-200 cursor-not-allowed opacity-75'
                            : inCart
                            ? 'bg-emerald-50/40 border-emerald-500 ring-2 ring-emerald-400/40 shadow-sm'
                            : 'bg-white border-stone-200 hover:border-gold-400 hover:shadow-md cursor-pointer'
                        }`}
                      >
                        <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-stone-100 mb-2">
                          <GownImage
                            src={gown.image_url}
                            alt={gown.name}
                            iconSize="w-6 h-6"
                            className={`w-full h-full object-cover transition-transform duration-300 ${
                              isBooked ? 'grayscale opacity-45' : 'group-hover:scale-105'
                            }`}
                          />

                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-white/90 backdrop-blur-xs text-stone-700 text-[10px] font-bold shadow-2xs">
                            {gown.size}
                          </span>

                          {isBooked ? (
                            <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-stone-800/90 text-white text-[10px] font-bold">
                              <Ban className="w-2.5 h-2.5" />
                              Booked
                            </span>
                          ) : inCart ? (
                            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow">
                              <Check className="w-3 h-3" />
                            </span>
                          ) : null}

                          {isBooked && (
                            <div className="absolute inset-x-0 bottom-0 bg-stone-900/80 px-2 py-1 text-white">
                              <p className="text-[10px] font-semibold truncate">{gown.booked_by || 'Terbooking'}</p>
                            </div>
                          )}
                        </div>

                        <h3
                          className={`text-xs font-bold line-clamp-2 leading-snug ${
                            isBooked ? 'text-stone-400' : 'text-stone-900'
                          }`}
                        >
                          {gown.name}
                        </h3>
                        <div className="mt-auto pt-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              gown.tier === 'Premium'
                                ? isBooked
                                  ? 'bg-stone-200 text-stone-500'
                                  : 'bg-amber-100 text-amber-800'
                                : isBooked
                                ? 'bg-stone-200 text-stone-500'
                                : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {gown.tier === 'Premium' && <Crown className="w-2.5 h-2.5" />}
                            Gaun {gown.tier || 'Reguler'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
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

          {/* RIGHT PANEL: Desktop Only Checkout Form */}
          <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-6">
            {renderCheckoutForm(false)}
          </div>
        </div>
      </div>

      {/* MOBILE STICKY BOTTOM CHECKOUT BAR (positioned above Bottom Navigation) */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 px-4 py-2.5 shadow-[0_-6px_16px_-6px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3">
        {cart.length === 0 ? (
          <>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-stone-400">{formatDateID(dateStr)}</p>
              <p className="text-xs font-semibold text-stone-600">Silahkan pilih gaun yang akan di booking</p>
            </div>
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-200 text-stone-400 text-xs font-semibold cursor-not-allowed flex-shrink-0"
            >
              <span>Lanjut Booking</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-stone-500">
                {cart.length} Gaun • {formatDateID(dateStr)}
              </p>
              <p className="text-base font-bold text-stone-900 truncate">{formatRupiah(totalPrice)}</p>
            </div>
            <button
              type="button"
              onClick={() => setMobileCheckoutOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm flex-shrink-0 transition-colors"
            >
              <span>Lanjut Booking</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* MOBILE CHECKOUT MODAL */}
      <Modal
        isOpen={mobileCheckoutOpen}
        onClose={() => setMobileCheckoutOpen(false)}
        title="Detail Booking Penyewa"
        subtitle={`Tanggal Acara: ${formatDateID(dateStr)}`}
        maxWidth="max-w-lg"
      >
        {renderCheckoutForm(true)}
      </Modal>

      {/* RECEIPT MODAL (Bluetooth Thermal / Manual Print) */}
      <ReceiptModal
        isOpen={Boolean(receiptData)}
        onClose={() => setReceiptData(null)}
        receipt={receiptData}
      />
    </div>
  );
}
