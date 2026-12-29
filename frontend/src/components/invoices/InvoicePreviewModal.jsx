import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Download, FileImage, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '@/components/common/Modal';
import { formatRupiah, formatDateID } from '@/utils/format';

export default function InvoicePreviewModal({ isOpen, onClose, invoice }) {
  const invoiceRef = useRef(null);
  const [exporting, setExporting] = useState('');

  if (!invoice) return null;

  const items = invoice.items || {};
  const rows = [
    { label: 'Harga Paket', amount: Number(items.harga) || 0 },
    { label: 'Gaun Premium', amount: Number(items.gaun_premium) || 0 },
    { label: 'Makeup Tambahan', amount: Number(items.makeup_tambahan) || 0 },
    { label: 'Henna', amount: Number(items.henna) || 0 },
    { label: 'Transport', amount: Number(items.transport) || 0 },
    { label: 'Lainnya', amount: Number(items.lainnya) || 0 },
  ];

  const totalAmount = Number(invoice.total_amount) || 0;
  const dpAmount = Number(invoice.dp_amount) || 0;
  const sisaAmount = Math.max(0, totalAmount - dpAmount);

  const handleDownloadImage = async () => {
    if (!invoiceRef.current) return;
    setExporting('png');
    try {
      const dataUrl = await toPng(invoiceRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `${invoice.invoice_code || 'invoice-fuah-makeup'}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Gambar invoice berhasil diunduh!');
    } catch {
      toast.error('Gagal mengunduh gambar invoice');
    } finally {
      setExporting('');
    }
  };

  const handleDownloadPdf = async () => {
    if (!invoiceRef.current) return;
    setExporting('pdf');
    try {
      const dataUrl = await toPng(invoiceRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const imgProps = pdf.getImageProperties(dataUrl);
      const margin = 12;
      const imgWidth = pageWidth - margin * 2;
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      pdf.addImage(dataUrl, 'PNG', margin, margin, imgWidth, imgHeight);
      pdf.save(`${invoice.invoice_code || 'invoice-fuah-makeup'}.pdf`);
      toast.success('PDF invoice berhasil diunduh!');
    } catch {
      toast.error('Gagal mengunduh PDF invoice');
    } finally {
      setExporting('');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Preview ${invoice.invoice_code}`}
      subtitle="Unduh sebagai PDF atau Gambar (PNG) untuk dikirim ke klien"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Printable / Exportable Invoice Sheet */}
        <div
          ref={invoiceRef}
          className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 text-stone-800 space-y-5"
        >
          {/* Brand Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-200">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="Fuah Makeup" className="h-14 w-auto object-contain" />
              <div>
                <h2 className="text-lg font-bold text-stone-900">Fuah Makeup</h2>
                <p className="text-xs text-gold-700 font-semibold">Wedding Makeup &amp; Gallery</p>
                <p className="text-[11px] text-stone-500 mt-0.5">WA: 0857-7898-4046 • IG: @fuah_makeup</p>
              </div>
            </div>
            <div className="sm:text-right">
              <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-gold-50 text-gold-800 border border-gold-200">
                INVOICE TAGIHAN
              </span>
              <p className="text-sm font-bold text-stone-900 mt-1.5">{invoice.invoice_code}</p>
              {invoice.event_date && (
                <p className="text-xs text-stone-500">Acara: {formatDateID(invoice.event_date)}</p>
              )}
            </div>
          </div>

          {/* Client Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-stone-50 rounded-xl p-4 border border-stone-200/70">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-stone-400">Kepada Yth.</p>
              <p className="text-sm font-bold text-stone-900 mt-0.5">{invoice.customer_name}</p>
              {invoice.customer_phone && <p className="text-xs text-stone-600">{invoice.customer_phone}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-stone-400">Paket</p>
              <p className="text-sm font-bold text-stone-900 mt-0.5">{invoice.package_title || 'Paket Wedding'}</p>
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="border border-stone-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  <th className="py-2.5 px-4 text-left">Keterangan</th>
                  <th className="py-2.5 px-4 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td className="py-2.5 px-4 text-stone-700 font-medium">{r.label}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-stone-900">
                      {r.amount > 0 ? formatRupiah(r.amount) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Box */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
            <div className="flex-1">
              {invoice.notes && (
                <div className="text-xs text-stone-600 bg-stone-50 rounded-xl p-3 border border-stone-200/70">
                  <p className="font-bold text-stone-700 mb-0.5">Catatan:</p>
                  <p>{invoice.notes}</p>
                </div>
              )}
            </div>

            <div className="w-full sm:w-64 space-y-2 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Total Tagihan</span>
                <span className="font-bold text-stone-900">{formatRupiah(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>DP / Dibayar</span>
                <span className="font-semibold text-emerald-700">{formatRupiah(dpAmount)}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-stone-200">
                <span className="font-bold text-stone-900">Sisa Tagihan</span>
                <span className="text-base font-bold text-gold-700">{formatRupiah(sisaAmount)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-dashed border-stone-200 text-center text-[11px] text-stone-400">
            Terima kasih telah mempercayakan momen spesial Anda kepada Fuah Makeup.
          </div>
        </div>

        {/* Download Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={Boolean(exporting)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-sm disabled:opacity-60 transition-colors"
          >
            {exporting === 'png' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileImage className="w-4 h-4" />}
            <span>{exporting === 'png' ? 'Memproses...' : 'Download Gambar (PNG)'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={Boolean(exporting)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm disabled:opacity-60 transition-colors"
          >
            {exporting === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{exporting === 'pdf' ? 'Memproses...' : 'Download PDF'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
