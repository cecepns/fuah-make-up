import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, FileDown } from 'lucide-react';
import toast from 'react-hot-toast';
import SelectInput from '@/components/common/SelectInput';
import Pagination from '@/components/common/Pagination';
import EmptyState from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingState';
import { PaymentStatusBadge } from '@/components/common/StatusBadge';
import { confirmToast } from '@/components/common/ConfirmToast';
import InvoiceFormModal from '@/components/invoices/InvoiceFormModal';
import InvoicePreviewModal from '@/components/invoices/InvoicePreviewModal';
import { useDebounce } from '@/hooks/useDebounce';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatDateID } from '@/utils/format';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [previewInvoice, setPreviewInvoice] = useState(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.INVOICES.LIST, {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        payment_status: paymentFilter,
      });
      if (res.success) {
        setInvoices(res.data || []);
        setPagination((prev) => ({
          ...prev,
          total: res.pagination?.total || 0,
          totalPages: res.pagination?.totalPages || 1,
        }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memuat data invoice'));
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, paymentFilter]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [debouncedSearch, paymentFilter]);

  const handleDelete = (item) => {
    confirmToast({
      title: 'Hapus Invoice',
      message: `Yakin ingin menghapus invoice ${item.invoice_code} (${item.customer_name})?`,
      onConfirm: async () => {
        try {
          const res = await request.delete(API_ENDPOINTS.INVOICES.DELETE(item.id));
          toast.success(res.message || 'Invoice berhasil dihapus');
          fetchInvoices();
        } catch (err) {
          toast.error(getErrorMessage(err, 'Gagal menghapus invoice'));
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900">Tagihan Invoice</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Buat invoice tagihan paket secara manual dan unduh sebagai PDF atau Gambar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingInvoice(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold shadow-sm whitespace-nowrap transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Invoice</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode invoice, nama klien, atau paket..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>
        <div className="sm:w-52">
          <SelectInput
            options={[
              { value: 'all', label: 'Semua Status' },
              { value: 'lunas', label: 'Lunas' },
              { value: 'dp', label: 'DP' },
              { value: 'belum_lunas', label: 'Belum Lunas' },
            ]}
            value={paymentFilter}
            onChange={setPaymentFilter}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : invoices.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Belum ada tagihan invoice"
              description="Klik 'Buat Invoice' untuk membuat tagihan paket pertama Anda."
            />
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-3">Invoice</th>
                    <th className="py-3 px-3">Klien &amp; Paket</th>
                    <th className="py-3 px-3">Tgl Acara</th>
                    <th className="py-3 px-3">Total / DP / Sisa</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {invoices.map((item) => {
                    const sisa = Math.max(0, Number(item.total_amount || 0) - Number(item.dp_amount || 0));
                    return (
                      <tr key={item.id} className="hover:bg-stone-50/70 transition-colors">
                        <td className="py-3 px-3 font-bold text-gold-700 text-xs whitespace-nowrap">
                          {item.invoice_code}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-stone-900">{item.customer_name}</p>
                          <p className="text-xs text-stone-500">{item.package_title}</p>
                        </td>
                        <td className="py-3 px-3 text-stone-700 whitespace-nowrap">
                          {item.event_date ? formatDateID(item.event_date) : '-'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <p className="font-semibold text-stone-900">Total: {formatRupiah(item.total_amount)}</p>
                          <p className="text-xs text-emerald-700">DP: {formatRupiah(item.dp_amount)}</p>
                          <p className="text-xs text-amber-700 font-semibold">Sisa: {formatRupiah(sisa)}</p>
                        </td>
                        <td className="py-3 px-3">
                          <PaymentStatusBadge status={item.payment_status} />
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewInvoice(item)}
                              className="p-2 rounded-lg text-stone-600 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                              title="Download PDF / Gambar"
                            >
                              <FileDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingInvoice(item);
                                setFormOpen(true);
                              }}
                              className="p-2 rounded-lg text-stone-600 hover:text-gold-700 hover:bg-gold-50 transition-colors"
                              title="Edit Invoice"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              className="p-2 rounded-lg text-stone-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Hapus Invoice"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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

      <InvoiceFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        initialData={editingInvoice}
        onSuccess={(saved) => {
          fetchInvoices();
          if (saved && !editingInvoice) {
            setPreviewInvoice(saved);
          }
        }}
      />

      <InvoicePreviewModal
        isOpen={Boolean(previewInvoice)}
        onClose={() => setPreviewInvoice(null)}
        invoice={previewInvoice}
      />
    </div>
  );
}
