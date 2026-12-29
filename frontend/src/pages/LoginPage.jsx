import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock, Mail, Loader2, ArrowRight, Download, Share } from 'lucide-react';
import Modal from '@/components/common/Modal';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/utils/request';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // PWA Install state
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
    setIsStandalone(Boolean(standalone));

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      toast.success('Aplikasi berhasil diinstall!');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setInstallGuideOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Email dan password wajib diisi');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success('Selamat datang di Fuah Makeup!');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Login gagal, periksa email dan password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white relative overflow-hidden p-4">
      {/* Decorative Cream Waves */}
      <svg
        className="pointer-events-none absolute top-0 right-0 w-[520px] h-[360px] text-[#FDF6E7]"
        viewBox="0 0 600 400"
        fill="currentColor"
      >
        <path d="M80,0 C200,110 360,40 480,140 C560,205 550,310 600,380 L600,0 Z" />
      </svg>
      <svg
        className="pointer-events-none absolute bottom-0 left-0 w-[600px] h-[280px] text-[#FAF1DF] opacity-80"
        viewBox="0 0 700 320"
        fill="currentColor"
      >
        <path d="M0,160 C180,80 340,260 520,180 C610,140 660,200 700,240 L700,320 L0,320 Z" />
      </svg>

      <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-sm rounded-3xl shadow-xl border border-stone-200/80 p-7 sm:p-9">
        <div className="flex flex-col items-center text-center mb-7">
          <img
            src="/logo.png"
            alt="Fuah Makeup"
            className="h-24 w-auto max-w-full object-contain flex-shrink-0 mb-3"
          />
          <h1 className="text-xl font-bold text-stone-900">Management Gaun &amp; Perlengkapan</h1>
          <p className="text-xs text-stone-500 mt-1">Masuk untuk cek ketersediaan &amp; kelola booking</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Masukkan email Anda"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>{submitting ? 'Memproses...' : 'Masuk ke Aplikasi'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>

      {/* Floating PWA Install Button */}
      {!isStandalone && (
        <button
          type="button"
          onClick={handleInstallClick}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold shadow-xl border border-stone-700/50 transition-all hover:scale-105 active:scale-95"
        >
          <Download className="w-4 h-4 text-gold-400 flex-shrink-0" />
          <span>Install Aplikasi</span>
        </button>
      )}

      {/* Fallback Guide Modal for iOS Safari / browsers without native prompt */}
      <Modal
        isOpen={installGuideOpen}
        onClose={() => setInstallGuideOpen(false)}
        title="Install Aplikasi Fuah Makeup"
        subtitle="Pasang aplikasi di layar utama HP atau Desktop Anda"
        maxWidth="max-w-sm"
      >
        <div className="space-y-3 text-xs sm:text-sm text-stone-700">
          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
            <p className="font-bold text-stone-900">Untuk iPhone / iPad (Safari):</p>
            <p className="flex items-center gap-1.5">
              1. Tap tombol <Share className="w-4 h-4 text-blue-600 inline flex-shrink-0" /> <strong>Share</strong> di
              bagian bawah layar.
            </p>
            <p>
              2. Pilih <strong>&ldquo;Add to Home Screen&rdquo;</strong> /{' '}
              <strong>&ldquo;Tambahkan ke Layar Utama&rdquo;</strong>.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
            <p className="font-bold text-stone-900">Untuk Android / Chrome:</p>
            <p>1. Buka menu titik tiga (⋮) di pojok kanan atas browser.</p>
            <p>
              2. Pilih <strong>&ldquo;Install Aplikasi&rdquo;</strong> atau{' '}
              <strong>&ldquo;Tambahkan ke Layar Utama&rdquo;</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setInstallGuideOpen(false)}
            className="w-full py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white text-xs font-semibold transition-colors"
          >
            Mengerti
          </button>
        </div>
      </Modal>
    </div>
  );
}
