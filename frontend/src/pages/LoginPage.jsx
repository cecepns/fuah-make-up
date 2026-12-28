import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock, Mail, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/utils/request';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(''); //admin@fuahmakeup.com
  const [password, setPassword] = useState(''); //admin123
  const [submitting, setSubmitting] = useState(false);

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
          <img src="/logo.png" alt="Fuah Makeup" className="h-24 w-auto object-contain mb-3" />
          <h1 className="text-xl font-bold text-stone-900">Management Rental Gaun</h1>
          <p className="text-xs text-stone-500 mt-1">Masuk untuk cek ketersediaan & kelola booking</p>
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
                placeholder="admin@fuahmakeup.com"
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

        <div className="mt-6 pt-4 border-t border-stone-100 text-center">
          <p className="text-[11px] text-stone-400">
            Default Login: <span className="font-medium text-stone-600">admin@fuahmakeup.com</span> /{' '}
            <span className="font-medium text-stone-600">admin123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
