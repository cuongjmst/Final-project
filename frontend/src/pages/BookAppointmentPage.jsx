import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  Star,
} from 'lucide-react'
import { appointmentApi, extractErrorMessage, publicApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatDateVi, formatVnd, getTodayIso, getTomorrowIso } from '../utils/format'

export default function BookAppointmentPage() {
  const { doctorId } = useParams()
  const { user } = useAuth()

  const [doctor, setDoctor] = useState(null)
  const [date, setDate] = useState(getTomorrowIso())
  const [slotsData, setSlotsData] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState('')
  const [symptomsVi, setSymptomsVi] = useState('')
  const [loadingDoctor, setLoadingDoctor] = useState(true)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [bookingResult, setBookingResult] = useState(null)

  useEffect(() => {
    let active = true
    publicApi
      .doctor(doctorId)
      .then((doc) => {
        if (active) setDoctor(doc)
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Không tìm thấy thông tin bác sĩ.'))
      })
      .finally(() => {
        if (active) setLoadingDoctor(false)
      })
    return () => {
      active = false
    }
  }, [doctorId])

  useEffect(() => {
    if (!doctorId || !date) return
    let active = true
    publicApi
      .doctorSlots(doctorId, date)
      .then((res) => {
        if (active) setSlotsData(res)
      })
      .catch(() => {
        if (active) setSlotsData(null)
      })
      .finally(() => {
        if (active) setLoadingSlots(false)
      })
    return () => {
      active = false
    }
  }, [doctorId, date])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!selectedSlot) {
      setError('Vui lòng chọn một khung giờ khám còn trống.')
      return
    }
    if (symptomsVi.trim().length < 5) {
      setError('Vui lòng mô tả ngắn gọn triệu chứng hoặc lý do khám (tối thiểu 5 ký tự).')
      return
    }

    setSubmitting(true)
    try {
      const created = await appointmentApi.create({
        doctorId: Number(doctorId),
        appointmentDate: date,
        timeSlot: selectedSlot,
        symptomsVi: symptomsVi.trim(),
      })
      setBookingResult(created)
      // Refresh slots immediately so occupied state is synced
      publicApi.doctorSlots(doctorId, date).then(setSlotsData).catch(() => {})
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể đặt lịch khám. Vui lòng thử lại.'))
      // Reload slots in case slot was just taken
      publicApi.doctorSlots(doctorId, date).then(setSlotsData).catch(() => {})
    } finally {
      setSubmitting(false)
    }
  }

  if (loadingDoctor) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
      </div>
    )
  }

  if (!doctor) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-rose-700 font-semibold">{error || 'Không tìm thấy bác sĩ.'}</p>
        <Link to="/doctors" className="inline-block mt-4 text-teal-700 font-bold underline">
          Quay lại danh sách bác sĩ
        </Link>
      </div>
    )
  }

  const bookedSet = new Set(slotsData?.bookedSlots || [])

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/doctors"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách bác sĩ
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Doctor Card */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs sticky top-24">
            <span className="inline-block text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-md mb-2">
              {doctor.specialtyName}
            </span>
            <h1 className="text-xl font-extrabold text-slate-900">
              {doctor.degreeTitle} {doctor.fullName}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-teal-600" />
                {doctor.experienceYears} năm kinh nghiệm
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-teal-600" />
                Phòng {doctor.roomNumber}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {Number(doctor.rating).toFixed(2)}
              </span>
            </div>

            <p className="text-sm text-slate-600 mt-4 leading-relaxed">{doctor.bioVi}</p>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Phí khám niêm yết</span>
              <span className="text-xl font-extrabold text-teal-800">
                {formatVnd(doctor.consultationFee)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Booking Wizard or Confirmation */}
        <div className="lg:col-span-8">
          {bookingResult ? (
            <div
              data-testid="booking-confirmation-card"
              className="bg-white rounded-2xl p-8 border-2 border-emerald-200 shadow-sm"
            >
              <div className="flex items-center gap-3 text-emerald-700 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Đặt lịch khám thành công!
                  </h2>
                  <p className="text-sm text-slate-600">
                    Lịch hẹn của bạn đã được ghi nhận vào hệ thống MedCare HMS.
                  </p>
                </div>
              </div>

              <div className="my-6 p-5 rounded-xl bg-teal-50/80 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    Mã đặt lịch của bạn
                  </div>
                  <div
                    data-testid="booking-code-value"
                    className="font-mono text-2xl font-extrabold text-teal-950 mt-0.5"
                  >
                    {bookingResult.bookingCode}
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-slate-500">Ngày & Giờ khám</div>
                  <div className="text-base font-bold text-slate-900">
                    {formatDateVi(bookingResult.appointmentDate)} • {bookingResult.timeSlot}
                  </div>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-6">
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
                  <dt className="text-xs text-slate-500">Bác sĩ phụ trách</dt>
                  <dd className="font-bold text-slate-900 mt-0.5">
                    {bookingResult.doctorDegree} {bookingResult.doctorName}
                  </dd>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
                  <dt className="text-xs text-slate-500">Chuyên khoa / Phòng khám</dt>
                  <dd className="font-bold text-slate-900 mt-0.5">
                    {bookingResult.specialtyName} — Phòng {bookingResult.roomNumber}
                  </dd>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70 sm:col-span-2">
                  <dt className="text-xs text-slate-500">Triệu chứng đã mô tả</dt>
                  <dd className="text-slate-800 mt-0.5">{bookingResult.symptomsVi}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/patient"
                  data-testid="goto-patient-dashboard"
                  className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors"
                >
                  Xem lịch hẹn của tôi
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setBookingResult(null)
                    setSelectedSlot('')
                    setSymptomsVi('')
                  }}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
                >
                  Đặt thêm lịch khác
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6"
            >
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Đặt lịch Khám Thông minh
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Chọn ngày khám và khung giờ còn trống theo thời gian thực. Hệ thống tự động khóa
                  các khung giờ đã có bệnh nhân đặt.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm"
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Step 1: Date Picker */}
              <div>
                <label
                  htmlFor="booking-date"
                  className="block text-sm font-bold text-slate-800 mb-2"
                >
                  1. Chọn ngày khám
                </label>
                <div className="relative max-w-xs">
                  <Calendar className="w-4 h-4 text-teal-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="booking-date"
                    type="date"
                    min={getTodayIso()}
                    value={date}
                    onChange={(e) => {
                      setLoadingSlots(true)
                      setSelectedSlot('')
                      setDate(e.target.value)
                    }}
                    data-testid="booking-date-input"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Step 2: Live Slot Grid */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-bold text-slate-800">
                    2. Chọn khung giờ khám ({formatDateVi(date)})
                  </label>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-xs bg-teal-600" /> Đang chọn
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 border border-slate-300" />{' '}
                      Đã kín
                    </span>
                  </div>
                </div>

                {loadingSlots ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <div key={n} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {(slotsData?.allSlots || doctor.availableSlots || []).map((slot) => {
                      const isBooked = bookedSet.has(slot)
                      const isSelected = selectedSlot === slot
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setSelectedSlot(slot)}
                          data-testid={`slot-${slot}`}
                          className={`py-2.5 px-3 rounded-xl font-mono text-sm font-semibold border transition-all flex flex-col items-center justify-center ${
                            isBooked
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                              : isSelected
                                ? 'bg-teal-700 text-white border-teal-700 shadow-sm ring-2 ring-teal-200 cursor-pointer'
                                : 'bg-white text-slate-800 border-slate-300 hover:border-teal-500 hover:bg-teal-50/50 cursor-pointer'
                          }`}
                        >
                          <span>{slot}</span>
                          {isBooked && (
                            <span className="text-[10px] font-sans no-underline text-rose-500 font-semibold">
                              Đã kín
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Step 3: Symptoms */}
              <div>
                <label
                  htmlFor="booking-symptoms"
                  className="block text-sm font-bold text-slate-800 mb-2"
                >
                  3. Mô tả triệu chứng / Lý do khám
                </label>
                <textarea
                  id="booking-symptoms"
                  rows={4}
                  value={symptomsVi}
                  onChange={(e) => setSymptomsVi(e.target.value)}
                  data-testid="booking-symptoms-input"
                  placeholder="Ví dụ: Đau đầu âm ỉ 3 ngày nay, thỉnh thoảng chóng mặt khi đứng dậy, đo huyết áp tại nhà 145/90 mmHg..."
                  required
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Auth gate or Submit */}
              {!user ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5 text-sm text-amber-900">
                    <Lock className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
                    <div>
                      <div className="font-bold">Vui lòng đăng nhập tài khoản Bệnh nhân</div>
                      <div className="text-xs text-amber-800 mt-0.5">
                        Để bảo mật hồ sơ y tế và nhận mã đặt lịch, hãy đăng nhập hoặc đăng ký tài
                        khoản bệnh nhân miễn phí.
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/auth?redirect=${encodeURIComponent(`/book/${doctorId}`)}`}
                    className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shrink-0 text-center"
                  >
                    Đăng nhập / Đăng ký
                  </Link>
                </div>
              ) : user.role !== 'PATIENT' ? (
                <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-700">
                  Bạn đang đăng nhập với vai trò <strong>{user.role}</strong>. Chức năng đặt lịch
                  dành riêng cho tài khoản <strong>Bệnh nhân (PATIENT)</strong>.
                </div>
              ) : (
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100">
                  <div className="text-sm text-slate-600">
                    Tổng phí khám dự kiến:{' '}
                    <strong className="text-lg text-teal-800">
                      {formatVnd(doctor.consultationFee)}
                    </strong>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting || !selectedSlot}
                    data-testid="confirm-booking-btn"
                    className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    {submitting ? 'Đang xác nhận lịch...' : 'Xác nhận đặt lịch khám'}
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
