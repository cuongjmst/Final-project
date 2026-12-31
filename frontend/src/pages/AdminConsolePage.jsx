import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  AlertCircle,
  Banknote,
  CalendarCheck2,
  PlusCircle,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react'
import { adminApi, appointmentApi, extractErrorMessage, publicApi } from '../api/client'
import StatusBadge from '../components/StatusBadge'
import { formatDateTimeVi, formatDateVi, formatVnd, ROLE_LABELS } from '../utils/format'

export default function AdminConsolePage() {
  const [tab, setTab] = useState('appointments')
  const [dashboard, setDashboard] = useState(null)
  const [users, setUsers] = useState([])
  const [specialties, setSpecialties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const [showAddDoctor, setShowAddDoctor] = useState(false)
  const [docForm, setDocForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    specialtyId: '',
    degreeTitle: 'ThS.BS',
    experienceYears: 8,
    roomNumber: '',
    bioVi: '',
  })
  const [creatingDoc, setCreatingDoc] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      const [dash, userList, specList] = await Promise.all([
        adminApi.dashboard(),
        adminApi.users(),
        publicApi.specialties(),
      ])
      setDashboard(dash)
      setUsers(userList)
      setSpecialties(specList)
      setError('')
      if (specList.length > 0) {
        setDocForm((prev) => (prev.specialtyId ? prev : { ...prev, specialtyId: String(specList[0].id) }))
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải dữ liệu quản trị phòng khám.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([adminApi.dashboard(), adminApi.users(), publicApi.specialties()])
      .then(([dash, userList, specList]) => {
        if (!active) return
        setDashboard(dash)
        setUsers(userList)
        setSpecialties(specList)
        if (specList.length > 0) {
          setDocForm((prev) =>
            prev.specialtyId ? prev : { ...prev, specialtyId: String(specList[0].id) },
          )
        }
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Không thể tải dữ liệu quản trị phòng khám.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleToggleUser = async (userId) => {
    setError('')
    setSuccessMsg('')
    try {
      await adminApi.toggleUserActive(userId)
      await loadAll()
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể cập nhật trạng thái tài khoản.'))
    }
  }

  const handleCreateDoctor = async (e) => {
    e.preventDefault()
    setCreatingDoc(true)
    setError('')
    setSuccessMsg('')
    try {
      await adminApi.createDoctor({
        ...docForm,
        specialtyId: Number(docForm.specialtyId),
        experienceYears: Number(docForm.experienceYears),
      })
      setSuccessMsg('Đã thêm hồ sơ bác sĩ mới thành công.')
      setShowAddDoctor(false)
      setDocForm({
        fullName: '',
        email: '',
        password: '',
        phone: '',
        specialtyId: specialties[0] ? String(specialties[0].id) : '',
        degreeTitle: 'ThS.BS',
        experienceYears: 8,
        roomNumber: '',
        bioVi: '',
      })
      await loadAll()
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tạo tài khoản bác sĩ.'))
    } finally {
      setCreatingDoc(false)
    }
  }

  const handleAdminCancelAppt = async (id) => {
    try {
      await appointmentApi.cancel(id)
      await loadAll()
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể hủy lịch hẹn.'))
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-slate-200/70 animate-pulse" />
      </div>
    )
  }

  const maxRev = Math.max(
    1,
    ...(dashboard?.revenueBySpecialty || []).map((item) => Number(item.revenueVnd || 0)),
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700 mb-1">
            <ShieldCheck className="w-4 h-4" /> Trung tâm Điều hành Phòng khám
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Quản trị Hệ thống MedCare HMS
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('users')
            setShowAddDoctor((v) => !v)
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold cursor-pointer self-start"
        >
          <PlusCircle className="w-4 h-4" />
          Thêm Bác sĩ mới
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {successMsg}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng Bệnh nhân</span>
            <Users className="w-5 h-5 text-teal-600" />
          </div>
          <div data-testid="kpi-patients" className="text-3xl font-extrabold text-slate-900 mt-2">
            {dashboard?.totalPatients ?? 0}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đội ngũ Bác sĩ</span>
            <Stethoscope className="w-5 h-5 text-sky-600" />
          </div>
          <div data-testid="kpi-doctors" className="text-3xl font-extrabold text-slate-900 mt-2">
            {dashboard?.totalDoctors ?? 0}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng Lịch hẹn / EMR</span>
            <CalendarCheck2 className="w-5 h-5 text-indigo-600" />
          </div>
          <div data-testid="kpi-appointments" className="text-3xl font-extrabold text-slate-900 mt-2">
            {dashboard?.totalAppointments ?? 0}{' '}
            <span className="text-sm font-semibold text-slate-500">
              ({dashboard?.totalMedicalRecords ?? 0} EMR)
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Doanh thu Thực thu (VND)</span>
            <Banknote className="w-5 h-5 text-emerald-600" />
          </div>
          <div data-testid="kpi-revenue" className="text-2xl font-extrabold text-emerald-700 mt-2">
            {formatVnd(dashboard?.completedRevenueVnd)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Dự kiến (Đã xác nhận + Hoàn thành): {formatVnd(dashboard?.projectedRevenueVnd)}
          </div>
        </div>
      </div>

      {/* Status breakdown + Specialty Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200">
          <h2 className="text-base font-extrabold text-slate-900 mb-4">
            Thống kê Lịch hẹn theo Trạng thái
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'PENDING', label: 'Chờ xác nhận', cls: 'bg-amber-50 border-amber-200 text-amber-800' },
              { key: 'CONFIRMED', label: 'Đã xác nhận', cls: 'bg-sky-50 border-sky-200 text-sky-800' },
              { key: 'COMPLETED', label: 'Đã hoàn thành', cls: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
              { key: 'CANCELLED', label: 'Đã hủy', cls: 'bg-rose-50 border-rose-200 text-rose-700' },
            ].map((item) => (
              <div key={item.key} className={`p-4 rounded-xl border ${item.cls}`}>
                <div className="text-xs font-semibold">{item.label}</div>
                <div className="text-2xl font-extrabold mt-1">
                  {dashboard?.appointmentsByStatus?.[item.key] ?? 0}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200">
          <h2 className="text-base font-extrabold text-slate-900 mb-4">
            Doanh thu & Lưu lượng theo Chuyên khoa
          </h2>
          <div className="space-y-3">
            {(dashboard?.revenueBySpecialty || []).map((item) => {
              const pct = Math.round(((item.revenueVnd || 0) / maxRev) * 100)
              return (
                <div key={item.specialtyId}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-800">
                      {item.specialtyName}{' '}
                      <span className="font-normal text-slate-500">
                        ({item.appointmentCount} lịch • {item.completedCount} hoàn thành)
                      </span>
                    </span>
                    <span className="font-bold text-teal-800">{formatVnd(item.revenueVnd)}</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-600 to-emerald-500 rounded-full"
                      style={{ width: `${Math.max(item.revenueVnd > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 mb-6">
        {[
          { key: 'appointments', label: `Lịch hẹn gần đây (${dashboard?.recentAppointments?.length || 0})` },
          { key: 'users', label: `Tài khoản & Bác sĩ (${users.length})` },
          { key: 'audit', label: `Nhật ký Kiểm toán (${dashboard?.recentAuditLogs?.length || 0})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            data-testid={`admin-tab-${t.key}`}
            className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              tab === t.key
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'appointments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Mã khám</th>
                <th className="px-4 py-3">Bệnh nhân</th>
                <th className="px-4 py-3">Bác sĩ / Chuyên khoa</th>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Phí khám</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(dashboard?.recentAppointments || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    Chưa có lịch hẹn nào trong hệ thống.
                  </td>
                </tr>
              ) : (
                dashboard.recentAppointments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-teal-800">{a.bookingCode}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{a.patientName}</div>
                      <div className="text-xs text-slate-500">{a.patientEmail}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">
                        {a.doctorDegree} {a.doctorName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {a.specialtyName} • {a.roomNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-slate-800">
                        {formatDateVi(a.appointmentDate)}
                      </div>
                      <div className="font-mono text-slate-500">{a.timeSlot}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {formatVnd(a.feeVnd)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {(a.status === 'PENDING' || a.status === 'CONFIRMED') && (
                        <button
                          type="button"
                          onClick={() => handleAdminCancelAppt(a.id)}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          Hủy
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-6">
          {showAddDoctor && (
            <form
              onSubmit={handleCreateDoctor}
              className="bg-white rounded-2xl p-6 border-2 border-teal-200 space-y-4"
            >
              <h3 className="text-base font-extrabold text-slate-900">
                Tạo Hồ sơ Bác sĩ Chuyên khoa mới
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Họ và tên bác sĩ *"
                  value={docForm.fullName}
                  onChange={(e) => setDocForm({ ...docForm, fullName: e.target.value })}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder="Email đăng nhập *"
                  value={docForm.email}
                  onChange={(e) => setDocForm({ ...docForm, email: e.target.value })}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="password"
                  required
                  placeholder="Mật khẩu mạnh *"
                  value={docForm.password}
                  onChange={(e) => setDocForm({ ...docForm, password: e.target.value })}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={docForm.specialtyId}
                  onChange={(e) => setDocForm({ ...docForm, specialtyId: e.target.value })}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameVi}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Học vị (VD: TS.BS, BSCKII) *"
                  value={docForm.degreeTitle}
                  onChange={(e) => setDocForm({ ...docForm, degreeTitle: e.target.value })}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    required
                    placeholder="Năm KN"
                    value={docForm.experienceYears}
                    onChange={(e) => setDocForm({ ...docForm, experienceYears: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Phòng (VD: P305)"
                    value={docForm.roomNumber}
                    onChange={(e) => setDocForm({ ...docForm, roomNumber: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                required
                placeholder="Giới thiệu chuyên môn bác sĩ *"
                value={docForm.bioVi}
                onChange={(e) => setDocForm({ ...docForm, bioVi: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDoctor(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creatingDoc}
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold cursor-pointer"
                >
                  {creatingDoc ? 'Đang tạo...' : 'Lưu Bác sĩ mới'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Họ tên</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Vai trò</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Ngày tạo</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{u.fullName}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          u.active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.active ? 'Đang hoạt động' : 'Tạm khóa'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTimeVi(u.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => handleToggleUser(u.id)}
                          className="text-xs font-bold text-teal-700 hover:text-teal-900 cursor-pointer"
                        >
                          {u.active ? 'Tạm khóa' : 'Mở khóa'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {(dashboard?.recentAuditLogs || []).map((log) => (
            <div key={log.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-3">
                <Activity className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {log.action}
                    </span>
                    <span className="text-xs font-semibold text-teal-800">{log.actorEmail}</span>
                  </div>
                  <p className="text-sm text-slate-700 mt-0.5">{log.detailVi}</p>
                </div>
              </div>
              <span className="text-xs text-slate-400 shrink-0 font-mono">
                {formatDateTimeVi(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
