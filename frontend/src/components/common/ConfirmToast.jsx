import toast from 'react-hot-toast';
import { AlertTriangle } from 'lucide-react';

export function confirmToast({ title = 'Konfirmasi Hapus', message = 'Apakah Anda yakin?', onConfirm }) {
  toast.custom(
    (t) => (
      <div
        className={`${
          t.visible ? 'animate-enter' : 'animate-leave'
        } max-w-sm w-full bg-white shadow-xl rounded-2xl pointer-events-auto border border-stone-200 p-4`}
      >
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-9 h-9 rounded-full bg-red-50 flex items-center justify-center text-red-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-stone-900">{title}</p>
            <p className="mt-1 text-xs text-stone-600">{message}</p>
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => toast.dismiss(t.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  toast.dismiss(t.id);
                  await onConfirm?.();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      </div>
    ),
    { duration: 8000 }
  );
}
