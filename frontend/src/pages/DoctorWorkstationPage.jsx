import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPlus,
  FileText,
  Plus,
  Printer,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react'
import { appointmentApi, extractErrorMessage, recordApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import PrescriptionPrintModal from '../components/PrescriptionPrintModal'
import { formatDateVi } from '../utils/format'

const emptyPrescriptionRow = () => ({
  medicineName: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
})

export default function DoctorWorkstationPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState('queue')
  const [statusFilter, setStatusFilter] = useState('')
  const [appointments, setAppointments] = useState([])
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  // EMR modal state
  const [emrTarget, setEmrTarget] = useState(null)
  const [diagnosisVi, setDiagnosisVi] = useState('')
  const [clinicalNotesVi, setClinicalNotesVi] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [prescriptions, setPrescriptions] = useState([emptyPrescriptionRow()])
  const [submittingEmr, setSubmittingEmr] = useState(false)
  const [emrError, setEmrError] = useState('')

  const [printRecord, setPrintRecord] = useState(null)

  const loadData = useCallback(async () => {
    try {
      const [appts, emrs] = await Promise.all([appointmentApi.list(), recordApi.list()])
      setAppointments(appts)
      setRecords(emrs)
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải hàng đợi bệnh nhân.'))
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
        if (active) setError(extractErrorMessage(err, 'Không thể tải hàng đợi bệnh nhân.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleConfirm = async (id) => {
    setBusyId(id)
    setError('')
    try {
      await appointmentApi.confirm(id)
      await loadData()
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể xác nhận lịch hẹn.'))
    } finally {
      setBusyId(null)
    }
  }

  const openEmrModal = (appt) => {
    setEmrTarget(appt)
    setDiagnosisVi('')
    setClinicalNotesVi('')
    setFollowUpDate('')
    setPrescriptions([emptyPrescriptionRow()])
    setEmrError('')
  }

  const updateRow = (idx, field, value) => {
    setPrescriptions((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)))
  }

  const handleSubmitEmr = async (e) => {
    e.preventDefault()
    setEmrError('')

    const validRows = prescriptions.filter(
      (r) => r.medicineName.trim() && r.dosage.trim() && r.frequency.trim() && r.duration.trim(),
    )
    if (validRows.length === 0) {
      setEmrError('Vui lòng nhập đầy đủ ít nhất 1 mục thuốc (Tên thuốc, Liều, Tần suất, Thời gian).')
      return
    }

    setSubmittingEmr(true)
    try {
      await recordApi.create({
        appointmentId: emrTarget.id,
        diagnosisVi: diagnosisVi.trim(),
        clinicalNotesVi: clinicalNotesVi.trim() || null,
        prescriptions: validRows,
        followUpDate: followUpDate || null,
      })
      setEmrTarget(null)
      await loadData()
    } catch (err) {
      setEmrError(extractErrorMessage(err, 'Không thể lưu hồ sơ bệnh án.'))
    } finally {
      setSubmittingEmr(false)
    }
  }

  const pendingCount = appointments.filter((a) => a.status === 'PENDING').length
  const confirmedCount = appointments.filter((a) => a.status === 'CONFIRMED').length
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length

  const filteredAppointments = statusFilter
    ? appointments.filter((a) => a.status === statusFilter)
    : appointments

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Doctor Header */}
      <div className="bg-gradient-to-r from-teal-900 to-teal-700 rounded-2xl p-6 text-white mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-teal-200 uppercase tracking-wider">
              Bàn làm việc Bác sĩ
            </div>
            <h1 className="text-2xl font-extrabold">{user?.fullName}</h1>
            <p className="text-xs text-teal-100 mt-0.5">
              Chuyên khoa: {user?.specialtyName || '—'} • Phòng khám {user?.roomNumber || '—'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white/10 rounded-xl px-4 py-2.5 text-center border border-white/15">
            <div className="text-xl font-extrabold">{pendingCount}</div>
            <div className="text-[11px] text-teal-100">Chờ xác nhận</div>
          </div>
          <div className="bg-white/10 rounded-xl px-4 py-2.5 text-center border border-white/15">
            <div className="text-xl font-extrabold">{confirmedCount}</div>
            <div className="text-[11px] text-teal-100">Đã xác nhận</div>
          </div>
          <div className="bg-white/10 rounded-xl px-4 py-2.5 text-center border border-white/15">
            <div className="text-xl font-extrabold">{completedCount}</div>
            <div className="text-[11px] text-teal-100">Đã hoàn thành</div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 mb-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'queue'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ClipboardPlus className="w-4 h-4" />
            Hàng đợi Khám bệnh ({appointments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('emrs')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'emrs'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            Bệnh án đã lập ({records.length})
          </button>
        </div>

        {tab === 'queue' && (
          <div className="flex items-center gap-1.5 pb-2">
            {[
              { value: '', label: 'Tất cả' },
              { value: 'PENDING', label: 'Chờ xác nhận' },
              { value: 'CONFIRMED', label: 'Đã xác nhận' },
              { value: 'COMPLETED', label: 'Hoàn thành' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === opt.value
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-teal-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : tab === 'queue' ? (
        filteredAppointments.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-slate-600">
            Hiện không có lịch hẹn nào trong danh sách lọc.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAppointments.map((appt) => (
              <div
                key={appt.id}
                data-testid={`doctor-appt-${appt.bookingCode}`}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                      {appt.bookingCode}
                    </span>
                    <StatusBadge status={appt.status} />
                    <span className="text-xs font-semibold text-slate-600">
                      {formatDateVi(appt.appointmentDate)} •{' '}
                      <strong className="font-mono text-slate-900">{appt.timeSlot}</strong>
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Bệnh nhân: {appt.patientName}
                  </h3>
                  <div className="text-xs text-slate-500">
                    Email: {appt.patientEmail}
                    {appt.patientPhone ? ` • SĐT: ${appt.patientPhone}` : ''}
                  </div>
                  {appt.symptomsVi && (
                    <p className="text-sm text-slate-700 pt-1">
                      <strong>Triệu chứng:</strong> {appt.symptomsVi}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {appt.status === 'PENDING' && (
                    <button
                      type="button"
                      disabled={busyId === appt.id}
                      onClick={() => handleConfirm(appt.id)}
                      data-testid={`confirm-appt-btn-${appt.bookingCode}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Xác nhận lịch
                    </button>
                  )}

                  {!appt.hasMedicalRecord && appt.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => openEmrModal(appt)}
                      data-testid={`write-emr-btn-${appt.bookingCode}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <ClipboardPlus className="w-4 h-4" />
                      Khám & Kê đơn (EMR)
                    </button>
                  )}

                  {appt.hasMedicalRecord && (
                    <button
                      type="button"
                      onClick={() => {
                        const found = records.find((r) => r.appointmentId === appt.id)
                        if (found) setPrintRecord(found)
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 text-xs font-bold cursor-pointer hover:bg-teal-100"
                    >
                      <Printer className="w-4 h-4" />
                      Xem bệnh án
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : records.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-slate-600">
          Chưa có hồ sơ bệnh án nào được lập.
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((rec) => (
            <div
              key={rec.id}
              className="bg-white rounded-2xl p-6 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                    {rec.bookingCode}
                  </span>
                  <span className="text-xs text-slate-500">
                    {formatDateVi(rec.appointmentDate)} ({rec.timeSlot})
                  </span>
                </div>
                <div className="font-extrabold text-slate-900">
                  Bệnh nhân: {rec.patientName} — Chẩn đoán: {rec.diagnosisVi}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Đơn thuốc: {rec.prescriptions?.length || 0} mục
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrintRecord(rec)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                <Printer className="w-4 h-4" />
                Xem & In
              </button>
            </div>
          ))}
        </div>
      )}

      {/* EMR & Prescription Modal */}
      {emrTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 border border-slate-200 my-auto">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Lập Hồ sơ Bệnh án Điện tử (EMR) & Kê đơn
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Bệnh nhân: <strong>{emrTarget.patientName}</strong> • Mã khám:{' '}
                  <span className="font-mono font-bold text-teal-700">{emrTarget.bookingCode}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmrTarget(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {emrError && (
              <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                {emrError}
              </div>
            )}

            <form onSubmit={handleSubmitEmr} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Chẩn đoán lâm sàng *
                </label>
                <input
                  type="text"
                  required
                  value={diagnosisVi}
                  onChange={(e) => setDiagnosisVi(e.target.value)}
                  data-testid="emr-diagnosis-input"
                  placeholder="Ví dụ: Tăng huyết áp độ 1, rối loạn nhịp xoang nhẹ"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Ghi chú lâm sàng & Lời dặn bệnh nhân
                </label>
                <textarea
                  rows={3}
                  value={clinicalNotesVi}
                  onChange={(e) => setClinicalNotesVi(e.target.value)}
                  data-testid="emr-notes-input"
                  placeholder="Chế độ ăn giảm muối, đo huyết áp sáng/tối và tái khám đúng hẹn..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Dynamic Prescription Rows */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-bold text-slate-800">
                    Đơn thuốc chỉ định *
                  </label>
                  <button
                    type="button"
                    onClick={() => setPrescriptions((prev) => [...prev, emptyPrescriptionRow()])}
                    className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-900 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Thêm thuốc
                  </button>
                </div>

                <div className="space-y-3">
                  {prescriptions.map((row, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <input
                          type="text"
                          required
                          placeholder="Tên thuốc (VD: Amlodipine 5mg)"
                          value={row.medicineName}
                          onChange={(e) => updateRow(idx, 'medicineName', e.target.value)}
                          data-testid={`emr-med-name-${idx}`}
                          className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Liều (VD: 1 viên)"
                          value={row.dosage}
                          onChange={(e) => updateRow(idx, 'dosage', e.target.value)}
                          data-testid={`emr-med-dosage-${idx}`}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Tần suất (VD: 1 lần/ngày)"
                          value={row.frequency}
                          onChange={(e) => updateRow(idx, 'frequency', e.target.value)}
                          data-testid={`emr-med-freq-${idx}`}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          required
                          placeholder="Thời gian (VD: 30 ngày)"
                          value={row.duration}
                          onChange={(e) => updateRow(idx, 'duration', e.target.value)}
                          data-testid={`emr-med-duration-${idx}`}
                          className="sm:w-1/3 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <input
                          type="text"
                          placeholder="Hướng dẫn sử dụng (VD: Uống sau ăn sáng)"
                          value={row.instructions}
                          onChange={(e) => updateRow(idx, 'instructions', e.target.value)}
                          data-testid={`emr-med-instructions-${idx}`}
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        {prescriptions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPrescriptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer self-end sm:self-auto"
                            aria-label="Xóa dòng thuốc"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="max-w-xs">
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Ngày tái khám dự kiến (tùy chọn)
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  data-testid="emr-followup-input"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEmrTarget(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={submittingEmr}
                  data-testid="emr-submit-btn"
                  className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-bold cursor-pointer"
                >
                  {submittingEmr ? 'Đang lưu bệnh án...' : 'Lưu Bệnh án & Hoàn thành khám'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PrescriptionPrintModal record={printRecord} onClose={() => setPrintRecord(null)} />
    </div>
  )
}
