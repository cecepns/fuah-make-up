import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
  { to: '/', label: 'Kasir & Cek Gaun', shortLabel: 'Kasir', iconImg: '/assets/icon-3d-pos.png', end: true },
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Dashboard', iconImg: '/assets/icon-3d-dashboard.png' },
  { to: '/bookings', label: 'Daftar Booking', shortLabel: 'Booking', iconImg: '/assets/icon-3d-booking.png' },
  { to: '/baju-pengantin', label: 'Baju Pengantin', shortLabel: 'Pengantin', iconImg: '/assets/icon-3d-dress.png' },
  { to: '/baju-ortu', label: 'Baju Ortu', shortLabel: 'Baju Ortu', iconImg: '/assets/icon-3d-ortu.png' },
  { to: '/baju-pagar-ayu', label: 'Baju Pagar Ayu', shortLabel: 'Pagar Ayu', iconImg: '/assets/icon-3d-pagar-ayu.png' },
  { to: '/mahkota', label: 'Mahkota', shortLabel: 'Mahkota', iconImg: '/assets/icon-3d-mahkota.png' },
  { to: '/invoices', label: 'Tagihan Invoice', shortLabel: 'Invoice', iconImg: '/assets/icon-3d-report.png' },
  { to: '/reports', label: 'Laporan', shortLabel: 'Laporan', iconImg: '/assets/icon-3d-report.png', adminOnly: true },
  { to: '/users', label: 'Management Users', shortLabel: 'Users', iconImg: '/assets/icon-3d-users.png', adminOnly: true },
];

const BOTTOM_NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Dashboard', iconImg: '/assets/icon-3d-dashboard.png' },
  { to: '/bookings', label: 'Daftar Booking', shortLabel: 'Booking', iconImg: '/assets/icon-3d-booking.png' },
  { to: '/', label: 'Kasir & Cek Gaun', shortLabel: 'Kasir', iconImg: '/assets/icon-3d-pos.png', end: true, isCenter: true },
  { to: '/baju-pengantin', label: 'Baju Pengantin', shortLabel: 'Pengantin', iconImg: '/assets/icon-3d-dress.png' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isAdmin = user?.role === 'admin';
  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const handleLogout = () => {
    logout();
    toast.success('Berhasil keluar');
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-white relative overflow-x-hidden">
      {/* Subtle Decorative Cream Waves on White Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <svg
          className="absolute -top-24 -right-24 w-[620px] h-[420px] text-[#FDF6E7] opacity-90"
          viewBox="0 0 600 400"
          fill="currentColor"
        >
          <path d="M120,0 C220,90 360,30 470,120 C560,190 540,320 600,380 L600,0 Z" />
        </svg>
        <svg
          className="absolute -bottom-24 left-0 lg:left-56 w-[680px] h-[320px] text-[#FAF1DF] opacity-70"
          viewBox="0 0 700 320"
          fill="currentColor"
        >
          <path d="M0,180 C160,90 320,270 500,190 C600,145 660,210 700,250 L700,320 L0,320 Z" />
        </svg>
      </div>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-900/40 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white/95 backdrop-blur-md border-r border-stone-200/80 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.06)] transition-all duration-300 ease-in-out lg:static ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-20' : 'lg:w-64'} w-64`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-stone-100">
          <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? 'lg:justify-center lg:w-full' : ''}`}>
            <img src="/logo.png" alt="Fuah Makeup" className="h-10 w-auto object-contain flex-shrink-0" />
            {!collapsed && (
              <div className="leading-tight truncate">
                <p className="text-sm font-bold text-stone-900 truncate">Fuah Makeup</p>
                <p className="text-[11px] text-gold-700 font-semibold truncate">Wedding &amp; Gallery</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links with 3D Icons */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2 rounded-2xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FDF8EE] to-white text-gold-800 border border-gold-200/90 shadow-[0_2px_10px_-3px_rgba(180,111,26,0.16)]'
                    : 'text-stone-600 hover:bg-stone-100/70 hover:text-stone-900 border border-transparent'
                } ${collapsed ? 'lg:justify-center lg:px-2' : ''}`
              }
              title={collapsed ? item.label : undefined}
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-200 ${
                      isActive ? 'scale-105 bg-white shadow-xs' : 'group-hover:scale-105'
                    }`}
                  >
                    <img
                      src={item.iconImg}
                      alt=""
                      className="w-7 h-7 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.12)]"
                    />
                  </div>
                  {!collapsed && <span className="truncate font-semibold">{item.label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer User & Collapse */}
        <div className="p-3 border-t border-stone-100 space-y-2">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-800 transition-colors"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            {!collapsed && <span>Kecilkan Menu</span>}
          </button>

          <p className="text-[10px] font-medium text-stone-400 text-center tracking-wide">
            {collapsed ? 'v1.0.0' : 'Fuah Makeup App • v1.0.0'}
          </p>

          <div
            className={`flex items-center gap-2.5 p-2.5 rounded-2xl bg-stone-50/90 border border-stone-200/70 ${
              collapsed ? 'lg:justify-center' : 'justify-between'
            }`}
          >
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-900 truncate">{user?.name || 'Admin'}</p>
                <p className="text-[11px] text-stone-500 truncate">{user?.email || ''}</p>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors flex-shrink-0"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Top Mobile Bar */}
        <header className="h-14 bg-white/95 backdrop-blur-md border-b border-stone-200/80 flex items-center justify-between px-4 lg:hidden sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-xl text-stone-700 hover:bg-stone-100 transition-colors"
            aria-label="Buka menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <img src="/logo.png" alt="Fuah Makeup" className="h-9 w-auto object-contain" />
          <div className="w-8" />
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile & Tablet Bottom Navigation (< lg) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-stone-200/90 shadow-[0_-4px_20px_-6px_rgba(0,0,0,0.08)] px-2 flex items-center justify-around">
        {BOTTOM_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 min-w-[58px] py-1 px-2 rounded-xl transition-all ${
                item.isCenter ? '-mt-4' : ''
              } ${
                isActive && !item.isCenter
                  ? 'text-gold-700 bg-gold-50/70'
                  : isActive && item.isCenter
                  ? 'text-emerald-700'
                  : 'text-stone-500 hover:text-stone-800'
              }`
            }
          >
            {({ isActive }) =>
              item.isCenter ? (
                <>
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-md border transition-transform ${
                      isActive
                        ? 'bg-emerald-50 border-emerald-300 scale-105'
                        : 'bg-white border-stone-200'
                    }`}
                  >
                    <img src={item.iconImg} alt="" className="w-8 h-8 object-contain" />
                  </div>
                  <span className={`text-[10px] leading-tight ${isActive ? 'font-bold text-emerald-700' : 'font-semibold text-stone-600'}`}>
                    {item.shortLabel}
                  </span>
                </>
              ) : (
                <>
                  <img
                    src={item.iconImg}
                    alt=""
                    className={`w-6 h-6 object-contain transition-transform ${
                      isActive ? 'scale-110 drop-shadow-sm' : 'opacity-85'
                    }`}
                  />
                  <span className={`text-[10px] leading-tight ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {item.shortLabel}
                  </span>
                </>
              )
            }
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 min-w-[58px] py-1 px-2 rounded-xl text-stone-500 hover:text-stone-800 transition-colors"
        >
          <div className="w-6 h-6 rounded-lg bg-stone-100 flex items-center justify-center">
            <Menu className="w-4 h-4 text-stone-600" />
          </div>
          <span className="text-[10px] font-medium leading-tight">Lainnya</span>
        </button>
      </nav>
    </div>
  );
}
