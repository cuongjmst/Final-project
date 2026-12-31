import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Activity, AlertCircle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { extractErrorMessage } from '../api/client'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [searchParams] = useSearchParams()
  const redirectUrl = searchParams.get('redirect')
  const navigate = useNavigate()
  const { login, register } = useAuth()

  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: 'NAM',
    password: '',
    confirmPassword: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const passwordChecks = [
    { label: 'Tối thiểu 8 ký tự', ok: regForm.password.length >= 8 },
    { label: 'Có chữ hoa (A-Z)', ok: /[A-Z]/.test(regForm.password) },
    { label: 'Có chữ thường (a-z)', ok: /[a-z]/.test(regForm.password) },
    { label: 'Có chữ số (0-9)', ok: /\d/.test(regForm.password) },
    { label: 'Có ký tự đặc biệt (@$!%*?&#...)', ok: /[@$!%*?&#^()_+\-=]/.test(regForm.password) },
  ]

  const routeByRole = (loggedInUser) => {
    if (redirectUrl && redirectUrl.startsWith('/')) {
      navigate(redirectUrl)
      return
    }
    if (loggedInUser.role === 'ADMIN') navigate('/admin')
    else if (loggedInUser.role === 'DOCTOR') navigate('/doctor')
    else navigate('/patient')
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user = await login(loginForm)
      routeByRole(user)
    } catch (err) {
      setError(extractErrorMessage(err, 'Email hoặc mật khẩu không chính xác.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')

    if (regForm.password !== regForm.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }
    if (!passwordChecks.every((c) => c.ok)) {
      setError('Mật khẩu chưa đáp ứng đủ chính sách bảo mật.')
      return
    }

    setSubmitting(true)
    try {
      const user = await register({
        fullName: regForm.fullName.trim(),
        email: regForm.email.trim(),
        phone: regForm.phone.trim() || null,
        dateOfBirth: regForm.dateOfBirth || null,
        gender: regForm.gender,
        password: regForm.password,
      })
      routeByRole(user)
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể đăng ký tài khoản.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-800 to-teal-700 px-6 py-6 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold">Cổng Xác Thực MedCare HMS</h1>
              <p className="text-xs text-teal-100 mt-0.5">
                Bảo mật chuẩn y tế — Mã hóa BCrypt-12 & Phiên JWT
              </p>
            </div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setError('')
            }}
            data-testid="tab-login"
            className={`py-3.5 text-sm font-bold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-teal-800 border-b-2 border-teal-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register')
              setError('')
            }}
            data-testid="tab-register"
            className={`py-3.5 text-sm font-bold transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-teal-800 border-b-2 border-teal-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Đăng ký Bệnh nhân
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Địa chỉ Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  data-testid="login-email"
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Mật khẩu
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  data-testid="login-password"
                  placeholder="Nhập mật khẩu của bạn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                data-testid="login-submit"
                className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                {submitting ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}
              </button>
              <p className="text-xs text-slate-500 text-center pt-2 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                Dành cho Bệnh nhân, Bác sĩ và Quản trị viên phòng khám
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="reg-fullname" className="block text-sm font-semibold text-slate-700 mb-1">
                  Họ và tên bệnh nhân *
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={regForm.fullName}
                  onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                  data-testid="reg-fullname"
                  placeholder="Nguyễn Minh Anh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-700 mb-1">
                    Email *
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    data-testid="reg-email"
                    placeholder="benhnhan@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="reg-phone" className="block text-sm font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    data-testid="reg-phone"
                    placeholder="0912345678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="reg-dob" className="block text-sm font-semibold text-slate-700 mb-1">
                    Ngày sinh
                  </label>
                  <input
                    id="reg-dob"
                    type="date"
                    value={regForm.dateOfBirth}
                    onChange={(e) => setRegForm({ ...regForm, dateOfBirth: e.target.value })}
                    data-testid="reg-dob"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="reg-gender" className="block text-sm font-semibold text-slate-700 mb-1">
                    Giới tính
                  </label>
                  <select
                    id="reg-gender"
                    value={regForm.gender}
                    onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                    data-testid="reg-gender"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="NAM">Nam</option>
                    <option value="NU">Nữ</option>
                    <option value="KHAC">Khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-semibold text-slate-700 mb-1">
                  Mật khẩu bảo mật *
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  data-testid="reg-password"
                  placeholder="Tối thiểu 8 ký tự, gồm hoa, thường, số, ký tự đặc biệt"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
                  {passwordChecks.map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-1 ${
                        item.ok ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-sm font-semibold text-slate-700 mb-1">
                  Xác nhận mật khẩu *
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  value={regForm.confirmPassword}
                  onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                  data-testid="reg-confirm-password"
                  placeholder="Nhập lại mật khẩu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-testid="reg-submit"
                className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                {submitting ? 'Đang tạo hồ sơ bệnh nhân...' : 'Đăng ký tài khoản Bệnh nhân'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
