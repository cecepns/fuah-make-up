import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Loader2, Save } from 'lucide-react';
import Modal from '@/components/common/Modal';
import DatePickerInput from '@/components/common/DatePickerInput';
import CurrencyInput from '@/components/common/CurrencyInput';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, toISODate } from '@/utils/format';

export default function InvoiceFormModal({ isOpen, onClose, initialData, onSuccess }) {
  const isEdit = Boolean(initialData?.id);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [eventDate, setEventDate] = useState(() => new Date());
  const [packageTitle, setPackageTitle] = useState('Paket Wedding & Makeup');
  const [harga, setHarga] = useState('');
  const [gaunPremium, setGaunPremium] = useState('');
  const [makeupTambahan, setMakeupTambahan] = useState('');
  const [henna, setHenna] = useState('');
  const [transport, setTransport] = useState('');
  const [lainnya, setLainnya] = useState('');
  const [dpAmount, setDpAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const items = initialData.items || {};
        setCustomerName(initialData.customer_name || '');
        setCustomerPhone(initialData.customer_phone || '');
        setEventDate(initialData.event_date ? new Date(`${initialData.event_date}T00:00:00`) : new Date());
        setPackageTitle(initialData.package_title || 'Paket Wedding & Makeup');
        setHarga(items.harga ? String(items.harga) : '');
        setGaunPremium(items.gaun_premium ? String(items.gaun_premium) : '');
        setMakeupTambahan(items.makeup_tambahan ? String(items.makeup_tambahan) : '');
        setHenna(items.henna ? String(items.henna) : '');
        setTransport(items.transport ? String(items.transport) : '');
        setLainnya(items.lainnya ? String(items.lainnya) : '');
        setDpAmount(initialData.dp_amount ? String(initialData.dp_amount) : '');
        setNotes(initialData.notes || '');
      } else {
        setCustomerName('');
        setCustomerPhone('');
        setEventDate(new Date());
        setPackageTitle('Paket Wedding & Makeup');
        setHarga('');
        setGaunPremium('');
        setMakeupTambahan('');
        setHenna('');
        setTransport('');
        setLainnya('');
        setDpAmount('');
        setNotes('');
      }
    }
  }, [isOpen, initialData]);

  const totalTagihan =
    (Number(harga) || 0) +
    (Number(gaunPremium) || 0) +
    (Number(makeupTambahan) || 0) +
    (Number(henna) || 0) +
    (Number(transport) || 0) +
    (Number(lainnya) || 0);

  const dpNum = Number(dpAmount) || 0;
  const sisaTagihan = Math.max(0, totalTagihan - dpNum);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim()) {
      toast.error('Nama klien / penyewa wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        event_date: eventDate ? toISODate(eventDate) : null,
        package_title: packageTitle.trim() || 'Paket Wedding & Makeup',
        items: {
          harga: Number(harga) || 0,
          gaun_premium: Number(gaunPremium) || 0,
          makeup_tambahan: Number(makeupTambahan) || 0,
          henna: Number(henna) || 0,
          transport: Number(transport) || 0,
          lainnya: Number(lainnya) || 0,
        },
        dp_amount: dpNum,
        notes: notes.trim(),
      };

      const res = isEdit
        ? await request.put(API_ENDPOINTS.INVOICES.UPDATE(initialData.id), payload)
        : await request.post(API_ENDPOINTS.INVOICES.CREATE, payload);

      toast.success(res.message || 'Invoice berhasil disimpan');
      onSuccess?.(res.data);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan invoice'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Invoice ${initialData.invoice_code}` : 'Buat Invoice Tagihan'}
      subtitle="Ketik manual rincian biaya paket, DP, dan sisa tagihan"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Info Klien */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Nama Klien / Pengantin <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Contoh: Siti & Ahmad"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">No. HP / WhatsApp</label>
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="0857xxxxxxxx"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Nama Paket</label>
            <input
              type="text"
              value={packageTitle}
              onChange={(e) => setPackageTitle(e.target.value)}
              placeholder="Paket Wedding & Makeup"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Tanggal Acara</label>
            <DatePickerInput selected={eventDate} onChange={setEventDate} isClearable />
          </div>
        </div>

        {/* Rincian Biaya Manual */}
        <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-gold-800">Rincian Tagihan Paket</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Harga</label>
              <CurrencyInput value={harga} onChange={setHarga} placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Gaun Premium</label>
              <CurrencyInput value={gaunPremium} onChange={setGaunPremium} placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Makeup Tambahan</label>
              <CurrencyInput value={makeupTambahan} onChange={setMakeupTambahan} placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Henna</label>
              <CurrencyInput value={henna} onChange={setHenna} placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Transport</label>
              <CurrencyInput value={transport} onChange={setTransport} placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Lainnya</label>
              <CurrencyInput value={lainnya} onChange={setLainnya} placeholder="0" />
            </div>
          </div>

          {/* DP & Sisa */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-stone-200">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">DP</label>
              <CurrencyInput value={dpAmount} onChange={setDpAmount} placeholder="0" />
            </div>
            <div className="bg-white rounded-xl border border-stone-200 px-3.5 py-2 flex flex-col justify-center">
              <span className="text-[11px] font-medium text-stone-500">Total Tagihan</span>
              <span className="text-sm font-bold text-stone-900">{formatRupiah(totalTagihan)}</span>
            </div>
            <div className="bg-amber-50 rounded-xl border border-amber-200 px-3.5 py-2 flex flex-col justify-center">
              <span className="text-[11px] font-semibold text-amber-800">Sisa</span>
              <span className="text-sm font-bold text-amber-900">{formatRupiah(sisaTagihan)}</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Catatan (Opsional)</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Misal: Pelunasan maksimal H-3 acara / Transfer BCA ..."
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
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
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white bg-gold-600 hover:bg-gold-700 disabled:opacity-60 transition-colors shadow-sm"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{submitting ? 'Menyimpan...' : isEdit ? 'Perbarui Invoice' : 'Simpan Invoice'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
