import { useState } from 'react';
import { Bluetooth, Printer, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '@/components/common/Modal';
import { printReceiptBluetooth, printReceiptManual } from '@/utils/thermalPrinter';
import { formatRupiah, formatDateID } from '@/utils/format';

export default function ReceiptModal({ isOpen, onClose, receipt }) {
  const [printingBt, setPrintingBt] = useState(false);

  if (!receipt) return null;

  const items = receipt.items || [];
  const total = Number(receipt.total_price || 0);
  const paid = Number(receipt.dp_amount || 0);
  const remaining = Math.max(0, total - paid);

  const handleBluetoothPrint = async () => {
    setPrintingBt(true);
    try {
      await printReceiptBluetooth(receipt);
      toast.success('Struk berhasil dikirim ke printer Bluetooth!');
    } catch (err) {
      toast.error(err?.message || 'Gagal mencetak via Bluetooth');
    } finally {
      setPrintingBt(false);
    }
  };

  const handleManualPrint = () => {
    try {
      printReceiptManual(receipt);
    } catch (err) {
      toast.error(err?.message || 'Gagal membuka dialog print');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Struk Booking Rental"
      subtitle="Pilih cetak via Printer Thermal Bluetooth atau Print Manual"
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        {/* 58mm Thermal Preview */}
        <div className="mx-auto max-w-[280px] bg-stone-50 border border-dashed border-stone-300 rounded-xl p-4 font-mono text-xs text-stone-800 space-y-2">
          <div className="text-center">
            <p className="text-sm font-bold tracking-wide">FUAH MAKEUP</p>
            <p className="text-[11px] text-stone-500">Wedding Makeup &amp; Gallery</p>
          </div>

          <div className="border-t border-dashed border-stone-300 pt-2 space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-stone-500">Kode</span>
              <span className="font-bold">{receipt.booking_code}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-stone-500">Penyewa</span>
              <span className="truncate">{receipt.customer_name}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-stone-500">HP/WA</span>
              <span>{receipt.customer_phone}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-stone-500">Tgl Sewa</span>
              <span>{formatDateID(receipt.rental_date)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-stone-500">Kembali</span>
              <span>{receipt.return_date ? formatDateID(receipt.return_date) : '-'}</span>
            </div>
          </div>

          <div className="border-t border-dashed border-stone-300 pt-2 space-y-1.5">
            {items.map((item, idx) => (
              <div key={idx}>
                <p className="font-bold truncate">{item.gown_name || item.name}</p>
                <div className="flex justify-between text-[11px] text-stone-600">
                  <span>{item.gown_code || item.code || '-'}</span>
                  <span>{formatRupiah(item.rental_price)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed border-stone-300 pt-2 space-y-1">
            <div className="flex justify-between font-bold">
              <span>TOTAL</span>
              <span>{formatRupiah(total)}</span>
            </div>
            <div className="flex justify-between">
              <span>DIBAYAR / DP</span>
              <span>{formatRupiah(paid)}</span>
            </div>
            <div className="flex justify-between">
              <span>SISA</span>
              <span>{formatRupiah(remaining)}</span>
            </div>
            <div className="flex justify-between">
              <span>STATUS</span>
              <span className="uppercase font-semibold">{receipt.payment_status || 'dp'}</span>
            </div>
          </div>

          {receipt.notes && (
            <div className="border-t border-dashed border-stone-300 pt-2 text-[11px] text-stone-600">
              Catatan: {receipt.notes}
            </div>
          )}

          <div className="border-t border-dashed border-stone-300 pt-2 text-center text-[11px] text-stone-500">
            <p>Terima kasih atas kepercayaan Anda</p>
          </div>
        </div>

        {/* Print Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleBluetoothPrint}
            disabled={printingBt}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm disabled:opacity-60 transition-colors"
          >
            {printingBt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bluetooth className="w-4 h-4" />}
            <span>{printingBt ? 'Menghubungkan...' : 'Printer Bluetooth'}</span>
          </button>

          <button
            type="button"
            onClick={handleManualPrint}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Manual</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
