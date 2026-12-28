import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Loader2, CalendarCheck } from 'lucide-react';
import Modal from '@/components/common/Modal';
import DatePickerInput from '@/components/common/DatePickerInput';
import SelectInput from '@/components/common/SelectInput';
import CurrencyInput from '@/components/common/CurrencyInput';
import GownImage from '@/components/common/GownImage';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatDateID, toISODate } from '@/utils/format';

export default function QuickBookingModal({ isOpen, onClose, gown, selectedDate, onSuccess }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [returnDate, setReturnDate] = useState(null);
  const [dpAmount, setDpAmount] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('dp');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && gown) {
      setCustomerName('');
      setCustomerPhone('');
      const nextDay = selectedDate ? new Date(selectedDate) : new Date();
      nextDay.setDate(nextDay.getDate() + 2);
      setReturnDate(nextDay);
      setDpAmount(String(Math.round(Number(gown.rental_price || 0) * 0.5)));
      setPaymentStatus('dp');
      setNotes('');
    }
  }, [isOpen, gown, selectedDate]);

  if (!gown) return null;

  const rentalDateStr = toISODate(selectedDate);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error('Nama penyewa dan nomor WA/HP wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        gown_id: gown.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        rental_date: rentalDateStr,
        return_date: returnDate ? toISODate(returnDate) : null,
        total_price: Number(gown.rental_price),
        dp_amount: Number(dpAmount) || 0,
        payment_status: paymentStatus,
        notes: notes.trim(),
      };
      const res = await request.post(API_ENDPOINTS.BOOKINGS.CREATE, payload);
      toast.success(res.message || 'Booking berhasil disimpan!');
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal membuat booking'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Booking Gaun"
      subtitle={`Tanggal Acara: ${formatDateID(rentalDateStr)}`}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Selected Gown Summary */}
        <div className="flex items-center gap-3.5 p-3 rounded-xl bg-gold-50/70 border border-gold-200">
          <GownImage
            src={gown.image_url}
            alt={gown.name}
            compact
            iconSize="w-5 h-5"
            className="w-16 h-20 object-cover rounded-lg border border-gold-200 flex-shrink-0"
          />
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-700">{gown.code}</span>
            <h4 className="text-sm font-bold text-stone-900 truncate">{gown.name}</h4>
            <p className="text-xs text-stone-600">
              {gown.category} • Ukuran {gown.size}
            </p>
            <p className="text-sm font-bold text-gold-700 mt-1">{formatRupiah(gown.rental_price)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Nama Penyewa <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Contoh: Siti Aminah"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              No. WhatsApp / HP <span className="text-red-500">*</span>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Tanggal Kembali (Opsional)</label>
            <DatePickerInput
              selected={returnDate}
              onChange={setReturnDate}
              minDate={selectedDate}
              placeholder="Pilih tgl kembali"
              isClearable
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Status Pembayaran</label>
            <SelectInput
              options={[
                { value: 'dp', label: 'DP (Uang Muka)' },
                { value: 'lunas', label: 'Lunas' },
                { value: 'belum_lunas', label: 'Belum Lunas' },
              ]}
              value={paymentStatus}
              onChange={(val) => {
                setPaymentStatus(val);
                if (val === 'lunas') setDpAmount(String(gown.rental_price));
                if (val === 'belum_lunas') setDpAmount('0');
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Nominal DP / Dibayar</label>
          <CurrencyInput value={dpAmount} onChange={setDpAmount} placeholder="0" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Catatan (Opsional)</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Misal: fitting H-3, tambah veil, dll."
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-100">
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
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white bg-gold-600 hover:bg-gold-700 disabled:opacity-60 transition-colors shadow-sm"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarCheck className="w-4 h-4" />}
            <span>{submitting ? 'Menyimpan...' : 'Simpan Booking'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
