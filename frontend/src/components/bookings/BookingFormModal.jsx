import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Loader2, Save } from 'lucide-react';
import Modal from '@/components/common/Modal';
import DatePickerInput from '@/components/common/DatePickerInput';
import SelectInput from '@/components/common/SelectInput';
import CurrencyInput from '@/components/common/CurrencyInput';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { toISODate, formatRupiah } from '@/utils/format';

export default function BookingFormModal({ isOpen, onClose, booking, onSuccess }) {
  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    rental_date: new Date(),
    return_date: null,
    total_price: '',
    dp_amount: '',
    payment_status: 'dp',
    booking_status: 'booked',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && booking) {
      setForm({
        customer_name: booking.customer_name || '',
        customer_phone: booking.customer_phone || '',
        rental_date: booking.rental_date ? new Date(`${booking.rental_date}T00:00:00`) : new Date(),
        return_date: booking.return_date ? new Date(`${booking.return_date}T00:00:00`) : null,
        total_price: String(booking.total_price || 0),
        dp_amount: String(booking.dp_amount || 0),
        payment_status: booking.payment_status || 'dp',
        booking_status: booking.booking_status || 'booked',
        notes: booking.notes || '',
      });
    }
  }, [isOpen, booking]);

  if (!booking) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.customer_name.trim() || !form.customer_phone.trim()) {
      toast.error('Nama dan nomor HP wajib diisi');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        rental_date: toISODate(form.rental_date),
        return_date: form.return_date ? toISODate(form.return_date) : null,
        total_price: Number(form.total_price) || 0,
        dp_amount: Number(form.dp_amount) || 0,
        payment_status: form.payment_status,
        booking_status: form.booking_status,
        notes: form.notes.trim(),
      };
      const res = await request.put(API_ENDPOINTS.BOOKINGS.UPDATE(booking.id), payload);
      toast.success(res.message || 'Booking berhasil diperbarui');
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memperbarui booking'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Edit Booking ${booking.booking_code}`}
      subtitle={`${booking.gown_code} - ${booking.gown_name}`}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Nama Penyewa</label>
            <input
              type="text"
              value={form.customer_name}
              onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">No. HP / WA</label>
            <input
              type="text"
              value={form.customer_phone}
              onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Tanggal Sewa</label>
            <DatePickerInput selected={form.rental_date} onChange={(d) => setForm({ ...form, rental_date: d })} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Tanggal Kembali</label>
            <DatePickerInput
              selected={form.return_date}
              onChange={(d) => setForm({ ...form, return_date: d })}
              minDate={form.rental_date}
              isClearable
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Status Booking</label>
            <SelectInput
              options={[
                { value: 'booked', label: 'Terbooking' },
                { value: 'diambil', label: 'Sudah Diambil' },
                { value: 'selesai', label: 'Selesai / Kembali' },
                { value: 'batal', label: 'Batal' },
              ]}
              value={form.booking_status}
              onChange={(val) => setForm({ ...form, booking_status: val })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Status Pembayaran</label>
            <SelectInput
              options={[
                { value: 'belum_lunas', label: 'Belum Lunas' },
                { value: 'dp', label: 'DP' },
                { value: 'lunas', label: 'Lunas' },
              ]}
              value={form.payment_status}
              onChange={(val) => {
                setForm((prev) => ({
                  ...prev,
                  payment_status: val,
                  dp_amount: val === 'lunas' ? prev.total_price : prev.dp_amount,
                }));
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Total Harga</label>
            <CurrencyInput
              value={form.total_price}
              onChange={(val) => setForm({ ...form, total_price: val })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Sudah Dibayar</label>
            <CurrencyInput
              value={form.dp_amount}
              onChange={(val) => setForm({ ...form, dp_amount: val })}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Catatan</label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white bg-gold-600 hover:bg-gold-700 disabled:opacity-60 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{submitting ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
