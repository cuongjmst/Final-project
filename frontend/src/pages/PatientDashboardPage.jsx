import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarPlus,
  ClipboardList,
  FileText,
  Printer,
  XCircle,
} from 'lucide-react'
import { appointmentApi, extractErrorMessage, recordApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import PrescriptionPrintModal from '../components/PrescriptionPrintModal'
import { formatDateVi, formatVnd } from '../utils/format'

export default function PatientDashboardPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState('appointments')
  const [appointments, setAppointments] = useState([])
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [activeRecord, setActiveRecord] = useState(null)

  const loadData = useCallback(async () => {
    try {
      const [appts, emrs] = await Promise.all([appointmentApi.list(), recordApi.list()])
      setAppointments(appts)
      setRecords(emrs)
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải dữ liệu hồ sơ bệnh nhân.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([appointmentApi.list(), recordApi.list()])
      .then(([appts, emrs]) => {
        if (!active) return
        setAppointments(appts)
        setRecords(emrs)
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Không thể tải dữ liệu hồ sơ bệnh nhân.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleCancel = async (apptId) => {
    setBusyId(apptId)
    setError('')
    try {
      await appointmentApi.cancel(apptId)
      await loadData()
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể hủy lịch hẹn.'))
    } finally {
      setBusyId(null)
    }
  }

  const openRecordForAppointment = async (appointmentId) => {
    const cached = records.find((r) => r.appointmentId === appointmentId)
    if (cached) {
      setActiveRecord(cached)
      return
    }
    try {
      const rec = await recordApi.getByAppointment(appointmentId)
      setActiveRecord(rec)
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể mở hồ sơ bệnh án.'))
    }
  }

  const activeCount = appointments.filter(
    (a) => a.status === 'PENDING' || a.status === 'CONFIRMED',
  ).length
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Hồ sơ Bệnh nhân — {user?.fullName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Quản lý lịch hẹn khám bệnh, theo dõi trạng thái và tra cứu bệnh án điện tử (EMR).
          </p>
        </div>
        <Link
          to="/doctors"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-xs transition-colors shrink-0"
        >
          <CalendarPlus className="w-4 h-4" />
          Đặt lịch khám mới
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Tổng lịch hẹn</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{appointments.length}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Sắp tới / Chờ khám</div>
          <div className="text-2xl font-extrabold text-sky-700 mt-1">{activeCount}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Đã hoàn thành</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{completedCount}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Hồ sơ bệnh án EMR</div>
          <div className="text-2xl font-extrabold text-teal-700 mt-1">{records.length}</div>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 mb-6">
        <button
          type="button"
          onClick={() => setTab('appointments')}
          data-testid="patient-tab-appointments"
          className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
            tab === 'appointments'
              ? 'border-teal-700 text-teal-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          Lịch hẹn của tôi ({appointments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('records')}
          data-testid="patient-tab-records"
          className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
            tab === 'records'
              ? 'border-teal-700 text-teal-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          Hồ sơ bệnh án & Đơn thuốc ({records.length})
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : tab === 'appointments' ? (
        appointments.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
            <p className="font-bold text-slate-800">Bạn chưa có lịch hẹn khám nào.</p>
            <p className="text-sm text-slate-500 mt-1">
              Chọn chuyên khoa và bác sĩ phù hợp để đặt lịch trực tuyến ngay.
            </p>
            <Link
              to="/doctors"
              className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-bold"
            >
              Tìm bác sĩ ngay
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((appt) => (
              <div
                key={appt.id}
                data-testid={`patient-appointment-${appt.bookingCode}`}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                      {appt.bookingCode}
                    </span>
                    <StatusBadge status={appt.status} />
                    <span className="text-xs font-semibold text-slate-500">
                      {formatDateVi(appt.appointmentDate)} •{' '}
                      <strong className="font-mono text-slate-800">{appt.timeSlot}</strong>
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {appt.doctorDegree} {appt.doctorName}{' '}
                    <span className="text-teal-700 font-semibold">• {appt.specialtyName}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Phòng khám {appt.roomNumber} • Phí khám:{' '}
                    <strong className="text-slate-800">{formatVnd(appt.feeVnd)}</strong>
                  </p>
                  {appt.symptomsVi && (
                    <p className="text-sm text-slate-600 pt-1">
                      <span className="font-semibold text-slate-700">Triệu chứng:</span>{' '}
                      {appt.symptomsVi}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {appt.hasMedicalRecord && (
                    <button
                      type="button"
                      onClick={() => openRecordForAppointment(appt.id)}
                      data-testid={`view-emr-btn-${appt.bookingCode}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      Xem bệnh án & Đơn thuốc
                    </button>
                  )}
                  {(appt.status === 'PENDING' || appt.status === 'CONFIRMED') && (
                    <button
                      type="button"
                      disabled={busyId === appt.id}
                      onClick={() => handleCancel(appt.id)}
                      data-testid={`cancel-appt-btn-${appt.bookingCode}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      {busyId === appt.id ? 'Đang hủy...' : 'Hủy lịch hẹn'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : records.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <p className="font-bold text-slate-800">Chưa có hồ sơ bệnh án điện tử nào.</p>
          <p className="text-sm text-slate-500 mt-1">
            Sau khi bác sĩ hoàn tất khám và kê đơn, hồ sơ bệnh án sẽ hiển thị tự động tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((rec) => (
            <div
              key={rec.id}
              data-testid={`emr-card-${rec.bookingCode}`}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                      {rec.bookingCode}
                    </span>
                    <span className="text-xs text-slate-500">
                      Ngày khám: {formatDateVi(rec.appointmentDate)} ({rec.timeSlot})
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Chẩn đoán: {rec.diagnosisVi}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Bác sĩ: {rec.doctorDegree} {rec.doctorName} — {rec.specialtyName} (Phòng{' '}
                    {rec.roomNumber})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRecord(rec)}
                  data-testid={`open-print-emr-${rec.bookingCode}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Xem & In đơn thuốc
                </button>
              </div>

              {rec.clinicalNotesVi && (
                <p className="text-sm text-slate-700 mt-3">
                  <strong>Lời dặn bác sĩ:</strong> {rec.clinicalNotesVi}
                </p>
              )}

              <div className="mt-4">
                <div className="text-xs font-bold uppercase text-slate-500 mb-2">
                  Đơn thuốc ({rec.prescriptions?.length || 0} loại)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {(rec.prescriptions || []).map((med, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                    >
                      <div className="font-bold text-slate-900">{med.medicineName}</div>
                      <div className="text-slate-600 mt-0.5">
                        Liều: {med.dosage} • {med.frequency} • {med.duration}
                      </div>
                      {med.instructions && (
                        <div className="text-teal-700 mt-0.5">Hướng dẫn: {med.instructions}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <PrescriptionPrintModal record={activeRecord} onClose={() => setActiveRecord(null)} />
    </div>
  )
}
