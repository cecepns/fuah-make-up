import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, ShieldCheck, User as UserIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import Pagination from '@/components/common/Pagination';
import SelectInput from '@/components/common/SelectInput';
import EmptyState from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingState';
import { confirmToast } from '@/components/common/ConfirmToast';
import UserFormModal from '@/components/users/UserFormModal';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatDateID } from '@/utils/format';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [roleFilter, setRoleFilter] = useState('all');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.USERS.LIST, {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        role: roleFilter,
      });
      if (res.success) {
        setUsers(res.data || []);
        setPagination((prev) => ({
          ...prev,
          total: res.pagination?.total || 0,
          totalPages: res.pagination?.totalPages || 1,
        }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memuat data users'));
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [debouncedSearch, roleFilter]);

  const handleDelete = (item) => {
    confirmToast({
      title: 'Hapus User',
      message: `Yakin ingin menghapus akun "${item.name}" (${item.email})?`,
      onConfirm: async () => {
        try {
          const res = await request.delete(API_ENDPOINTS.USERS.DELETE(item.id));
          toast.success(res.message || 'User berhasil dihapus');
          fetchUsers();
        } catch (err) {
          toast.error(getErrorMessage(err, 'Gagal menghapus user'));
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900">Management Users</h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Kelola akun admin dan staff yang dapat mengakses aplikasi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah User</span>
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
            placeholder="Cari nama atau email user..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>
        <div className="sm:w-48">
          <SelectInput
            options={[
              { value: 'all', label: 'Semua Role' },
              { value: 'admin', label: 'Admin' },
              { value: 'staff', label: 'Staff' },
            ]}
            value={roleFilter}
            onChange={setRoleFilter}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState title="User tidak ditemukan" description="Belum ada user yang sesuai filter pencarian." />
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-3">Nama</th>
                    <th className="py-3 px-3">Email</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Terdaftar</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {users.map((item) => {
                    const isSelf = currentUser?.id === item.id;
                    return (
                      <tr key={item.id} className="hover:bg-stone-50/70 transition-colors">
                        <td className="py-3 px-3 font-semibold text-stone-900">
                          {item.name}{' '}
                          {isSelf && (
                            <span className="ml-1.5 text-[10px] px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 font-bold">
                              Anda
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-stone-600">{item.email}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              item.role === 'admin'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {item.role === 'admin' ? (
                              <ShieldCheck className="w-3.5 h-3.5" />
                            ) : (
                              <UserIcon className="w-3.5 h-3.5" />
                            )}
                            {item.role === 'admin' ? 'Admin' : 'Staff'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-stone-500 text-xs">{formatDateID(item.created_at)}</td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUser(item);
                                setModalOpen(true);
                              }}
                              className="p-2 rounded-lg text-stone-600 hover:text-gold-700 hover:bg-gold-50 transition-colors"
                              title="Edit User"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleDelete(item)}
                              className="p-2 rounded-lg text-stone-600 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title={isSelf ? 'Tidak bisa menghapus akun sendiri' : 'Hapus User'}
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

      <UserFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingUser}
        onSuccess={fetchUsers}
      />
    </div>
  );
}
