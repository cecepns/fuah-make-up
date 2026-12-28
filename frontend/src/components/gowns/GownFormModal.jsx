import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Loader2, Upload, Save } from 'lucide-react';
import Modal from '@/components/common/Modal';
import SelectInput from '@/components/common/SelectInput';
import CurrencyInput from '@/components/common/CurrencyInput';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { resolveImageUrl } from '@/utils/format';

const DEFAULT_CATEGORIES = ['Wedding', 'Kebaya', 'Gaun Pesta', 'Prewedding', 'Bridesmaid'];
const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'All Size'];

export default function GownFormModal({ isOpen, onClose, initialData, onSuccess }) {
  const isEdit = Boolean(initialData?.id);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'Wedding',
    size: 'All Size',
    color: '',
    rental_price: '',
    deposit_price: '',
    description: '',
    is_active: true,
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    request
      .get(API_ENDPOINTS.GOWNS.CATEGORIES)
      .then((res) => {
        if (res.success && res.data?.length) {
          setCategories(res.data);
        }
      })
      .catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({
          code: initialData.code || '',
          name: initialData.name || '',
          category: initialData.category || 'Wedding',
          size: initialData.size || 'All Size',
          color: initialData.color || '',
          rental_price: String(initialData.rental_price || ''),
          deposit_price: String(initialData.deposit_price || ''),
          description: initialData.description || '',
          is_active: initialData.is_active !== 0,
        });
        setPreviewUrl(initialData.image_url ? resolveImageUrl(initialData.image_url) || '' : '');
      } else {
        setForm({
          code: `GN-${Math.floor(100 + Math.random() * 900)}`,
          name: '',
          category: categories[0] || 'Wedding',
          size: 'All Size',
          color: '',
          rental_price: '',
          deposit_price: '0',
          description: '',
          is_active: true,
        });
        setPreviewUrl('');
      }
      setImageFile(null);
    }
  }, [isOpen, initialData]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran foto maksimal 5MB');
      return;
    }
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim() || Number(form.rental_price) <= 0) {
      toast.error('Kode gaun, nama gaun, dan harga sewa (> 0) wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('code', form.code.trim().toUpperCase());
      fd.append('name', form.name.trim());
      fd.append('category', form.category);
      fd.append('size', form.size);
      fd.append('color', form.color.trim());
      fd.append('rental_price', form.rental_price);
      fd.append('deposit_price', form.deposit_price || '0');
      fd.append('description', form.description.trim());
      fd.append('is_active', form.is_active ? '1' : '0');
      if (imageFile) {
        fd.append('image', imageFile);
      }

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      const res = isEdit
        ? await request.put(API_ENDPOINTS.GOWNS.UPDATE(initialData.id), fd, config)
        : await request.post(API_ENDPOINTS.GOWNS.CREATE, fd, config);

      toast.success(res.message || 'Data gaun berhasil disimpan');
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan data gaun'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Data Gaun' : 'Tambah Gaun Baru'}
      subtitle="Lengkapi informasi dan foto gaun agar mudah dilihat saat transaksi"
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Image Upload */}
        <div className="flex items-center gap-4">
          <div className="w-24 h-32 rounded-xl border border-dashed border-stone-300 bg-stone-50 overflow-hidden flex items-center justify-center flex-shrink-0">
            {previewUrl ? (
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[11px] text-stone-400 text-center px-2">Belum ada foto</span>
            )}
          </div>
          <div className="flex-1">
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Foto Gaun</label>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-gold-600" />
              <span>{imageFile ? imageFile.name : 'Pilih Foto (JPG/PNG/WEBP)'}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
            </label>
            <p className="text-[11px] text-stone-400 mt-1">Maksimal 5MB. Disarankan foto portrait (3:4).</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Kode Gaun <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="GN-001"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-gold-500"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Nama Gaun <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Gaun Pengantin Ivory Pearl"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Kategori</label>
            <SelectInput
              options={categories.map((c) => ({ value: c, label: c }))}
              value={form.category}
              onChange={(val) => setForm({ ...form, category: val })}
              isSearchable
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Ukuran</label>
            <SelectInput
              options={SIZES.map((s) => ({ value: s, label: s }))}
              value={form.size}
              onChange={(val) => setForm({ ...form, size: val })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Warna</label>
            <input
              type="text"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              placeholder="Ivory / Gold"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Harga Sewa <span className="text-red-500">*</span>
            </label>
            <CurrencyInput
              value={form.rental_price}
              onChange={(val) => setForm({ ...form, rental_price: val })}
              placeholder="1.500.000"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Uang Jaminan / Deposit</label>
            <CurrencyInput
              value={form.deposit_price}
              onChange={(val) => setForm({ ...form, deposit_price: val })}
              placeholder="500.000"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Deskripsi / Catatan</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Detail bahan, kelengkapan (veil, crown, dll)"
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>

        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            className="rounded border-stone-300 text-gold-600 focus:ring-gold-500"
          />
          <span className="text-xs font-medium text-stone-700">Gaun aktif & tampil di kasir</span>
        </label>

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
            <span>{submitting ? 'Menyimpan...' : isEdit ? 'Perbarui Gaun' : 'Simpan Gaun'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
