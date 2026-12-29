import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Folder,
  FolderPlus,
  ArrowLeft,
  Ban,
  Sparkles,
  Crown,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Lightbox from 'yet-another-react-lightbox';
import Captions from 'yet-another-react-lightbox/plugins/captions';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/captions.css';
import DatePickerInput from '@/components/common/DatePickerInput';
import SelectInput from '@/components/common/SelectInput';
import GownImage from '@/components/common/GownImage';
import Pagination from '@/components/common/Pagination';
import EmptyState from '@/components/common/EmptyState';
import { LoadingSpinner, SkeletonGrid } from '@/components/common/LoadingState';
import { confirmToast } from '@/components/common/ConfirmToast';
import GownFormModal from '@/components/gowns/GownFormModal';
import CategoryFormModal from '@/components/categories/CategoryFormModal';
import { useDebounce } from '@/hooks/useDebounce';
import { request, getErrorMessage } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { toISODate, formatDateID, resolveImageUrl } from '@/utils/format';

export default function GownsPage({
  itemType = 'baju_pengantin',
  pageTitle = 'Baju Pengantin',
  itemLabel = 'Baju',
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const folderNameParam = searchParams.get('folder');

  // Level 1: Folder list state
  const [folders, setFolders] = useState([]);
  const [folderSearch, setFolderSearch] = useState('');
  const debouncedFolderSearch = useDebounce(folderSearch, 350);
  const [folderLoading, setFolderLoading] = useState(true);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState(null);

  const selectedFolder = folderNameParam
    ? folders.find((f) => f.name === folderNameParam) || { name: folderNameParam }
    : null;

  // Level 2: Inside folder state
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [gowns, setGowns] = useState([]);
  const [gownSearch, setGownSearch] = useState('');
  const debouncedGownSearch = useDebounce(gownSearch, 350);
  const [tierFilter, setTierFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [gownLoading, setGownLoading] = useState(false);

  const [gownModalOpen, setGownModalOpen] = useState(false);
  const [editingGown, setEditingGown] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  const dateStr = toISODate(selectedDate);

  const fetchFolders = useCallback(async () => {
    setFolderLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.CATEGORIES.LIST, {
        page: 1,
        limit: 100,
        search: debouncedFolderSearch,
        item_type: itemType,
      });
      if (res.success) setFolders(res.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, `Gagal memuat folder ${itemLabel.toLowerCase()}`));
    } finally {
      setFolderLoading(false);
    }
  }, [debouncedFolderSearch, itemType, itemLabel]);

  const fetchGownsInFolder = useCallback(async () => {
    if (!selectedFolder) return;
    setGownLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.GOWNS.LIST, {
        date: dateStr,
        item_type: itemType,
        category: selectedFolder.name,
        tier: tierFilter,
        availability: availabilityFilter,
        search: debouncedGownSearch,
        page: pagination.page,
        limit: pagination.limit,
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
      toast.error(getErrorMessage(err, 'Gagal memuat isi folder'));
    } finally {
      setGownLoading(false);
    }
  }, [
    selectedFolder,
    itemType,
    dateStr,
    tierFilter,
    availabilityFilter,
    debouncedGownSearch,
    pagination.page,
    pagination.limit,
  ]);

  useEffect(() => {
    fetchFolders();
  }, [fetchFolders]);

  useEffect(() => {
    if (selectedFolder) {
      fetchGownsInFolder();
    }
  }, [selectedFolder, fetchGownsInFolder]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [folderNameParam, dateStr, tierFilter, availabilityFilter, debouncedGownSearch]);

  const handleDeleteFolder = (e, folder) => {
    e.stopPropagation();
    confirmToast({
      title: 'Hapus Folder',
      message: `Yakin ingin menghapus folder "${folder.name}"?`,
      onConfirm: async () => {
        try {
          const res = await request.delete(API_ENDPOINTS.CATEGORIES.DELETE(folder.id));
          toast.success(res.message || 'Folder berhasil dihapus');
          fetchFolders();
        } catch (err) {
          toast.error(getErrorMessage(err, 'Gagal menghapus folder'));
        }
      },
    });
  };

  const handleDeleteGown = (gown) => {
    confirmToast({
      title: 'Hapus Gaun',
      message: `Yakin ingin menghapus "${gown.name}" (${gown.code})?`,
      onConfirm: async () => {
        try {
          const res = await request.delete(API_ENDPOINTS.GOWNS.DELETE(gown.id));
          toast.success(res.message || 'Gaun dihapus');
          fetchGownsInFolder();
          fetchFolders();
        } catch (err) {
          toast.error(getErrorMessage(err, 'Gagal menghapus gaun'));
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      {!selectedFolder ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900">{pageTitle}</h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
              Pilih folder untuk melihat koleksi foto {itemLabel.toLowerCase()}, tipe (Premium/Reguler), dan status ketersediaan.
            </p>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingFolder(null);
                setFolderModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <FolderPlus className="w-4 h-4 text-gold-600 flex-shrink-0" />
              <span>Tambah Folder</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingGown(null);
                setGownModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-xs sm:text-sm font-semibold shadow-sm whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4 flex-shrink-0" />
              <span>Tambah {itemLabel}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearchParams({});
                setGownSearch('');
                setTierFilter('all');
                setAvailabilityFilter('');
              }}
              className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 transition-colors"
              title="Kembali ke semua folder"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <p className="text-[11px] font-semibold text-gold-700 uppercase tracking-wider">Folder Gaun</p>
              <h1 className="text-xl sm:text-2xl font-bold text-stone-900">{selectedFolder.name}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingGown(null);
              setGownModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold shadow-sm whitespace-nowrap flex-shrink-0 transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 flex-shrink-0" />
            <span>Tambah {itemLabel}</span>
          </button>
        </div>
      )}

      {/* LEVEL 1: FOLDER LIST */}
      {!selectedFolder ? (
        <>
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={folderSearch}
                onChange={(e) => setFolderSearch(e.target.value)}
                placeholder="Cari folder gaun (misal: Gaun Merah, Kebaya)..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>
          </div>

          {folderLoading ? (
            <LoadingSpinner />
          ) : folders.length === 0 ? (
            <EmptyState
              title="Belum ada folder gaun"
              description="Buat folder pertama Anda, misalnya 'Gaun Merah' atau 'Wedding'."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {folders.map((folder) => (
                <div
                  key={folder.id}
                  onClick={() => setSearchParams({ folder: folder.name })}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSearchParams({ folder: folder.name });
                  }}
                  className="group text-left bg-white rounded-2xl border border-stone-200/90 p-4 sm:p-5 hover:border-gold-400 hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-600 group-hover:scale-105 transition-transform">
                      <Folder className="w-6 h-6 fill-amber-200/80" />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingFolder(folder);
                          setFolderModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-gold-700 hover:bg-gold-50 transition-colors"
                        title="Edit Folder"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteFolder(e, folder)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Hapus Folder"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900 group-hover:text-gold-700 transition-colors">
                      {folder.name}
                    </h3>
                    {folder.description && (
                      <p className="text-xs text-stone-500 mt-1 line-clamp-2">{folder.description}</p>
                    )}
                    <span className="inline-block mt-2.5 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-semibold">
                      {folder.gown_count || 0} Gaun
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* LEVEL 2: GOWNS INSIDE FOLDER (NO PRICE, WITH DATE FILTER & PREMIUM/REGULER) */
        <>
          <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gold-700 uppercase tracking-wider mb-1">
                  Cek Tanggal
                </label>
                <DatePickerInput
                  selected={selectedDate}
                  onChange={(d) => d && setSelectedDate(d)}
                  placeholder="Pilih tanggal"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                  Cari Gaun
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={gownSearch}
                    onChange={(e) => setGownSearch(e.target.value)}
                    placeholder="Nama / kode gaun..."
                    className="w-full pl-10 pr-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                  Tipe Gaun
                </label>
                <SelectInput
                  options={[
                    { value: 'all', label: 'Semua Tipe' },
                    { value: 'Premium', label: 'Gaun Premium' },
                    { value: 'Reguler', label: 'Gaun Reguler' },
                  ]}
                  value={tierFilter}
                  onChange={setTierFilter}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                  Ketersediaan
                </label>
                <SelectInput
                  options={[
                    { value: '', label: 'Semua Status' },
                    { value: 'ready', label: 'Ready' },
                    { value: 'booked', label: 'Tidak Tersedia / Booked' },
                  ]}
                  value={availabilityFilter}
                  onChange={setAvailabilityFilter}
                />
              </div>
            </div>

            <p className="text-xs text-stone-500 pt-1">
              Status ketersediaan untuk tanggal:{' '}
              <strong className="text-stone-900">{formatDateID(dateStr)}</strong>
            </p>
          </div>

          {gownLoading ? (
            <SkeletonGrid count={8} />
          ) : gowns.length === 0 ? (
            <EmptyState
              title={`Folder "${selectedFolder.name}" masih kosong`}
              description="Tambahkan gaun ke folder ini atau ubah filter pencarian/tanggal."
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {gowns.map((gown, idx) => {
                  const isBooked = gown.is_booked;
                  const isPremium = gown.tier === 'Premium';

                  return (
                    <div
                      key={gown.id}
                      className={`rounded-2xl border overflow-hidden flex flex-col transition-all ${
                        isBooked
                          ? 'bg-stone-100 border-stone-200'
                          : 'bg-white border-stone-200/90 hover:shadow-md'
                      }`}
                    >
                      {/* Photo (clickable to open Lightbox) */}
                      <div
                        onClick={() => setLightboxIndex(idx)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setLightboxIndex(idx);
                        }}
                        className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100 cursor-pointer group"
                      >
                        <GownImage
                          src={gown.image_url}
                          alt={gown.name}
                          className={`w-full h-full object-cover transition-all duration-300 ${
                            isBooked ? 'grayscale opacity-45' : 'group-hover:scale-105'
                          }`}
                        />

                        {/* Code & Status Badge */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1">
                          <span className="px-2 py-0.5 rounded-md bg-stone-900/75 text-white text-[10px] font-bold">
                            {gown.code}
                          </span>
                          {isBooked ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-stone-800/90 text-white text-[10px] font-bold uppercase">
                              <Ban className="w-3 h-3" />
                              Booked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase">
                              <Sparkles className="w-3 h-3" />
                              Ready
                            </span>
                          )}
                        </div>

                        {/* Booked Renter Info */}
                        {isBooked && (
                          <div className="absolute inset-x-0 bottom-0 bg-stone-900/85 px-3 py-2 text-white">
                            <p className="text-[10px] uppercase tracking-wider text-stone-300">Tidak Tersedia</p>
                            <p className="text-xs font-bold truncate">{gown.booked_by || 'Terbooking'}</p>
                          </div>
                        )}
                      </div>

                      {/* Footer: Name + Tier (Premium / Reguler) + Actions (NO PRICE) */}
                      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                        <div>
                          <h3
                            className={`text-xs sm:text-sm font-bold line-clamp-2 ${
                              isBooked ? 'text-stone-500' : 'text-stone-900'
                            }`}
                          >
                            {gown.name}
                          </h3>
                          <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                            Uk. {gown.size}
                            {gown.color ? ` • ${gown.color}` : ''}
                          </p>
                          <div className="mt-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold whitespace-nowrap ${
                                isPremium
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-stone-100 text-stone-700 border border-stone-200'
                              }`}
                            >
                              {isPremium && <Crown className="w-2.5 h-2.5 flex-shrink-0" />}
                              Gaun {gown.tier || 'Reguler'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1 pt-2 border-t border-stone-100">
                          <button
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-stone-600 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                            title="Lihat Detail"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat</span>
                          </button>
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGown(gown);
                                setGownModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-stone-500 hover:text-gold-700 hover:bg-gold-50 transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGown(gown)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Hapus</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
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
        </>
      )}

      <GownFormModal
        isOpen={gownModalOpen}
        onClose={() => setGownModalOpen(false)}
        initialData={editingGown}
        defaultCategory={selectedFolder?.name}
        itemType={itemType}
        itemLabel={itemLabel}
        onSuccess={() => {
          fetchFolders();
          if (selectedFolder) fetchGownsInFolder();
        }}
      />

      <CategoryFormModal
        isOpen={folderModalOpen}
        onClose={() => setFolderModalOpen(false)}
        initialData={editingFolder}
        itemType={itemType}
        onSuccess={fetchFolders}
      />

      {/* Lightbox Gallery Preview (Prev / Next / Zoom / Captions) */}
      <Lightbox
        open={lightboxIndex >= 0}
        close={() => setLightboxIndex(-1)}
        index={lightboxIndex}
        plugins={[Captions, Zoom]}
        captions={{ descriptionTextAlign: 'center' }}
        slides={gowns.map((g) => ({
          src: resolveImageUrl(g.image_url) || '/assets/icon-3d-dress.png',
          title: `${g.code} — ${g.name}`,
          description: [
            `Uk. ${g.size}${g.color ? ` • ${g.color}` : ''} • Gaun ${g.tier || 'Reguler'}`,
            g.is_booked
              ? `Status (${formatDateID(dateStr)}): TERBOOKING (${g.booked_by || 'Pelanggan'})`
              : `Status (${formatDateID(dateStr)}): READY`,
            g.description || '',
          ]
            .filter(Boolean)
            .join('\n'),
        }))}
      />
    </div>
  );
}
