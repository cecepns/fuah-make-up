import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Pagination from '@/components/common/Pagination';
import SelectInput from '@/components/common/SelectInput';
import EmptyState from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingState';
import GownImage from '@/components/common/GownImage';
import { confirmToast } from '@/components/common/ConfirmToast';
import GownFormModal from '@/components/gowns/GownFormModal';
import { useDebounce } from '@/hooks/useDebounce';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah } from '@/utils/format';

export default function GownsPage() {
  const [gowns, setGowns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [category, setCategory] = useState('all');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGown, setEditingGown] = useState(null);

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
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        category,
        includeInactive: true,
      });
      if (res.success) {
        setGowns(res.data || []);
        setPagination((prev) => ({
          ...prev,
          total: res.pagination?.total || 0,
          totalPages: res.pagination?.totalPages || 1,
        }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memuat data gaun'));
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, category]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchGowns();
  }, [fetchGowns]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [debouncedSearch, category]);

  const handleDelete = (gown) => {
    confirmToast({
      title: 'Hapus Gaun',
      message: `Yakin ingin menghapus "${gown.name}" (${gown.code})?`,
      onConfirm: async () => {
        try {
          const res = await request.delete(API_ENDPOINTS.GOWNS.DELETE(gown.id));
          toast.success(res.message || 'Gaun dihapus');
          fetchGowns();
        } catch (err) {
          toast.error(getErrorMessage(err, 'Gagal menghapus gaun'));
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900">Kelola Data Gaun</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Tambah, ubah foto, ukuran, dan harga sewa gaun Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingGown(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Gaun</span>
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
            placeholder="Cari kode, nama gaun, atau warna..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>
        <div className="sm:w-56">
          <SelectInput
            options={[
              { value: 'all', label: 'Semua Kategori' },
              ...categories.map((c) => ({ value: c, label: c })),
            ]}
            value={category}
            onChange={setCategory}
            isSearchable
            placeholder="Pilih Kategori"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : gowns.length === 0 ? (
          <div className="p-6">
            <EmptyState title="Belum ada data gaun" description="Tambahkan gaun pertama Anda menggunakan tombol di atas." />
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-3">Gaun</th>
                    <th className="py-3 px-3">Kategori</th>
                    <th className="py-3 px-3">Ukuran</th>
                    <th className="py-3 px-3">Harga Sewa</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {gowns.map((gown) => (
                    <tr key={gown.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <GownImage
                            src={gown.image_url}
                            alt={gown.name}
                            compact
                            iconSize="w-4 h-4"
                            className="w-12 h-14 rounded-lg object-cover border border-stone-200 flex-shrink-0"
                          />
                          <div>
                            <span className="text-[11px] font-bold text-gold-700">{gown.code}</span>
                            <p className="font-semibold text-stone-900">{gown.name}</p>
                            {gown.color && <p className="text-xs text-stone-500">{gown.color}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-stone-700">{gown.category}</td>
                      <td className="py-3 px-3 text-stone-700">{gown.size}</td>
                      <td className="py-3 px-3 font-semibold text-stone-900">{formatRupiah(gown.rental_price)}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            gown.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
                          }`}
                        >
                          {gown.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGown(gown);
                              setModalOpen(true);
                            }}
                            className="p-2 rounded-lg text-stone-600 hover:text-gold-700 hover:bg-gold-50 transition-colors"
                            title="Edit Gaun"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(gown)}
                            className="p-2 rounded-lg text-stone-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Hapus Gaun"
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

      <GownFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingGown}
        onSuccess={() => {
          fetchGowns();
          fetchCategories();
        }}
      />
    </div>
  );
}
