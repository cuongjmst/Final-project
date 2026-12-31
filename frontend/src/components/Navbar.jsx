import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Activity, CalendarCheck, LogOut, ShieldCheck, Stethoscope, UserCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ROLE_LABELS } from '../utils/format'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const dashboardPath =
    user?.role === 'ADMIN' ? '/admin' : user?.role === 'DOCTOR' ? '/doctor' : '/patient'
  const dashboardLabel =
    user?.role === 'ADMIN'
      ? 'Quản trị Phòng khám'
      : user?.role === 'DOCTOR'
        ? 'Bàn làm việc Bác sĩ'
        : 'Hồ sơ Bệnh nhân'

  const linkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-800 font-semibold'
        : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
    }`

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-teal-800 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Activity className="w-5 h-5" strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
              MedCare <span className="text-teal-700">HMS</span>
            </div>
            <div className="text-[11px] font-medium text-slate-500 mt-0.5">
              Phòng khám & Đặt lịch Thông minh
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" end className={linkClass}>
            Trang chủ
          </NavLink>
          <NavLink to="/doctors" className={linkClass}>
            Đội ngũ Bác sĩ
          </NavLink>
          {user && (
            <NavLink to={dashboardPath} className={linkClass}>
              <span className="inline-flex items-center gap-1.5">
                {user.role === 'ADMIN' ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : user.role === 'DOCTOR' ? (
                  <Stethoscope className="w-4 h-4" />
                ) : (
                  <CalendarCheck className="w-4 h-4" />
                )}
                {dashboardLabel}
              </span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-teal-50/70 border border-teal-100 hover:bg-teal-50 transition-colors"
              >
                <UserCircle className="w-5 h-5 text-teal-700 shrink-0" />
                <div className="text-left leading-tight hidden sm:block">
                  <div className="text-xs font-bold text-slate-800 max-w-[160px] truncate">
                    {user.fullName}
                  </div>
                  <div className="text-[11px] font-medium text-teal-700">
                    {ROLE_LABELS[user.role] || user.role}
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                data-testid="logout-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              data-testid="nav-auth-link"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-xs transition-colors"
            >
              Đăng nhập / Đăng ký
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
