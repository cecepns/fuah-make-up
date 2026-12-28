import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Tags } from 'lucide-react';
import toast from 'react-hot-toast';
import Pagination from '@/components/common/Pagination';
import EmptyState from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingState';
import { confirmToast } from '@/components/common/ConfirmToast';
import CategoryFormModal from '@/components/categories/CategoryFormModal';
import { useDebounce } from '@/hooks/useDebounce';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.CATEGORIES.LIST, {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
      });
      if (res.success) {
        setCategories(res.data || []);
        setPagination((prev) => ({
          ...prev,
          total: res.pagination?.total || 0,
          totalPages: res.pagination?.totalPages || 1,
        }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memuat data kategori'));
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [debouncedSearch]);

  const handleDelete = (item) => {
    confirmToast({
      title: 'Hapus Kategori',
      message: `Yakin ingin menghapus kategori "${item.name}"?`,
      onConfirm: async () => {
        try {
          const res = await request.delete(API_ENDPOINTS.CATEGORIES.DELETE(item.id));
          toast.success(res.message || 'Kategori berhasil dihapus');
          fetchCategories();
        } catch (err) {
          toast.error(getErrorMessage(err, 'Gagal menghapus kategori'));
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900">Kelola Kategori Gaun</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Atur daftar kategori gaun untuk filter kasir dan katalog.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingCategory(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau deskripsi kategori..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : categories.length === 0 ? (
          <div className="p-6">
            <EmptyState title="Belum ada kategori" description="Tambahkan kategori baru untuk mengelompokkan gaun." />
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-3">Nama Kategori</th>
                    <th className="py-3 px-3">Deskripsi</th>
                    <th className="py-3 px-3">Jumlah Gaun</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 px-3 font-semibold text-stone-900">
                        <span className="inline-flex items-center gap-2">
                          <Tags className="w-4 h-4 text-gold-600" />
                          {cat.name}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-stone-600">{cat.description || '-'}</td>
                      <td className="py-3 px-3">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-700">
                          {cat.gown_count || 0} gaun
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategory(cat);
                              setModalOpen(true);
                            }}
                            className="p-2 rounded-lg text-stone-600 hover:text-gold-700 hover:bg-gold-50 transition-colors"
                            title="Edit Kategori"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
                            className="p-2 rounded-lg text-stone-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Hapus Kategori"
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

      <CategoryFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingCategory}
        onSuccess={fetchCategories}
      />
    </div>
  );
}
