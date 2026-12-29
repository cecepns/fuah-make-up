import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Download, FileImage, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '@/components/common/Modal';
import { formatRupiah, formatDateID } from '@/utils/format';

export default function InvoicePreviewModal({ isOpen, onClose, invoice }) {
  const exportRef = useRef(null);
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

  const captureInvoicePng = async () => {
    if (!exportRef.current) return null;
    return toPng(exportRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      width: 794,
      backgroundColor: '#ffffff',
    });
  };

  const handleDownloadImage = async () => {
    setExporting('png');
    try {
      const dataUrl = await captureInvoicePng();
      if (!dataUrl) return;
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
    setExporting('pdf');
    try {
      const dataUrl = await captureInvoicePng();
      if (!dataUrl) return;
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(dataUrl);
      const margin = 10;
      const maxWidth = pageWidth - margin * 2;
      const maxHeight = pageHeight - margin * 2;

      let imgWidth = maxWidth;
      let imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      if (imgHeight > maxHeight) {
        const ratio = maxHeight / imgHeight;
        imgHeight = maxHeight;
        imgWidth *= ratio;
      }

      const xOffset = (pageWidth - imgWidth) / 2;
      pdf.addImage(dataUrl, 'PNG', xOffset, margin, imgWidth, imgHeight);
      pdf.save(`${invoice.invoice_code || 'invoice-fuah-makeup'}.pdf`);
      toast.success('PDF invoice berhasil diunduh!');
    } catch {
      toast.error('Gagal mengunduh PDF invoice');
    } finally {
      setExporting('');
    }
  };

  const renderInvoiceSheet = (isExport = false) => (
    <div
      className={`bg-white border border-stone-200 text-stone-800 space-y-5 ${
        isExport ? 'p-10 rounded-none border-0 w-[794px]' : 'rounded-2xl p-5 sm:p-8'
      }`}
    >
      {/* Brand Header */}
      <div className="flex flex-row items-center justify-between gap-4 pb-5 border-b border-stone-200">
        <img
          src="/logo.png"
          alt="Fuah Makeup"
          className={`${isExport ? 'h-20' : 'h-14 sm:h-16'} w-auto max-w-full object-contain flex-shrink-0`}
        />
        <div className="text-right flex-shrink-0">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-gold-50 text-gold-800 border border-gold-200 whitespace-nowrap">
            INVOICE TAGIHAN
          </span>
          <p className="text-sm font-bold text-stone-900 mt-1.5 whitespace-nowrap">{invoice.invoice_code}</p>
          {invoice.event_date && (
            <p className="text-xs text-stone-500 whitespace-nowrap">Acara: {formatDateID(invoice.event_date)}</p>
          )}
        </div>
      </div>

      {/* Client Info */}
      <div className="grid grid-cols-2 gap-3 bg-stone-50 rounded-xl p-4 border border-stone-200/70">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-stone-400">Kepada Yth.</p>
          <p className="text-sm font-bold text-stone-900 mt-0.5">{invoice.customer_name}</p>
          {invoice.customer_phone && <p className="text-xs text-stone-600">{invoice.customer_phone}</p>}
        </div>
        <div className="text-right">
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
              <p className="whitespace-pre-line">{invoice.notes}</p>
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
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Preview ${invoice.invoice_code}`}
      subtitle="Unduh sebagai PDF atau Gambar (PNG) untuk dikirim ke klien"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Responsive Preview inside Modal */}
        {renderInvoiceSheet(false)}

        {/* Fixed-width 794px Off-screen Sheet for crisp, unclipped PDF & PNG export on mobile/desktop */}
        <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
          <div ref={exportRef} className="w-[794px] bg-white">
            {renderInvoiceSheet(true)}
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
