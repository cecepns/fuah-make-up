import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Loader2, Save } from 'lucide-react';
import Modal from '@/components/common/Modal';
import SelectInput from '@/components/common/SelectInput';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';

export default function UserFormModal({ isOpen, onClose, initialData, onSuccess }) {
  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({
          name: initialData.name || '',
          email: initialData.email || '',
          password: '',
          role: initialData.role || 'staff',
        });
      } else {
        setForm({ name: '', email: '', password: '', role: 'staff' });
      }
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Nama dan email wajib diisi');
      return;
    }
    if (!isEdit && form.password.length < 6) {
      toast.error('Password minimal 6 karakter');
      return;
    }
    if (isEdit && form.password && form.password.length < 6) {
      toast.error('Password baru minimal 6 karakter');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
      };
      if (form.password) payload.password = form.password;

      const res = isEdit
        ? await request.put(API_ENDPOINTS.USERS.UPDATE(initialData.id), payload)
        : await request.post(API_ENDPOINTS.USERS.CREATE, payload);

      toast.success(res.message || 'Data user berhasil disimpan');
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan data user'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit User' : 'Tambah User Baru'}
      subtitle="Kelola akses admin atau staff kasir"
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Nama Lengkap <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Contoh: Admin Kasir"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="kasir@fuahmakeup.com"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Role</label>
          <SelectInput
            options={[
              { value: 'staff', label: 'Staff / Kasir' },
              { value: 'admin', label: 'Admin' },
            ]}
            value={form.role}
            onChange={(val) => setForm({ ...form, role: val })}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Password {isEdit ? '(Kosongkan jika tidak diubah)' : <span className="text-red-500">*</span>}
          </label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={isEdit ? 'Isi jika ingin mengganti password' : 'Minimal 6 karakter'}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            required={!isEdit}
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
            <span>{submitting ? 'Menyimpan...' : isEdit ? 'Perbarui User' : 'Simpan User'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
