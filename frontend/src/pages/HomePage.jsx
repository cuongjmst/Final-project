import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileHeart,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react'
import { publicApi } from '../api/client'
import { formatVnd } from '../utils/format'

export default function HomePage() {
  const [specialties, setSpecialties] = useState([])
  const [doctors, setDoctors] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    Promise.all([publicApi.specialties(), publicApi.doctors()])
      .then(([specs, docs]) => {
        if (!active) return
        setSpecialties(specs)
        setDoctors(docs)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const q = searchTerm.trim()
    navigate(q ? `/doctors?q=${encodeURIComponent(q)}` : '/doctors')
  }

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-900 via-teal-800 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22 relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-700/60 border border-teal-500/40 text-teal-100 text-xs font-semibold mb-5">
              <ShieldCheck className="w-4 h-4 text-teal-300" />
              Hệ thống Quản lý Phòng khám & Đặt lịch Thông minh MedCare HMS
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Đặt lịch khám chuyên khoa trong 30 giây — Không cần chờ đợi
            </h1>
            <p className="mt-4 text-base sm:text-lg text-teal-100/90 leading-relaxed max-w-2xl">
              Kết nối trực tiếp với đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm, kiểm tra khung giờ
              trống theo thời gian thực và tra cứu hồ sơ bệnh án điện tử (EMR) mọi lúc mọi nơi.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl bg-white/10 backdrop-blur-sm p-2 rounded-2xl border border-white/15"
            >
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-teal-200 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm bác sĩ, chuyên khoa (Tim mạch, Nhi khoa, Da liễu...)"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-400"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer shrink-0"
              >
                Tìm kiếm bác sĩ
              </button>
            </form>

            <div className="mt-8 grid grid-cols-3 gap-4 max-w-xl">
              <div className="bg-white/10 rounded-xl px-4 py-3 border border-white/10">
                <div className="text-2xl font-extrabold text-white">{specialties.length || 6}</div>
                <div className="text-xs text-teal-200 mt-0.5">Chuyên khoa trọng điểm</div>
              </div>
              <div className="bg-white/10 rounded-xl px-4 py-3 border border-white/10">
                <div className="text-2xl font-extrabold text-white">{doctors.length || 6}+</div>
                <div className="text-xs text-teal-200 mt-0.5">Bác sĩ đầu ngành</div>
              </div>
              <div className="bg-white/10 rounded-xl px-4 py-3 border border-white/10">
                <div className="text-2xl font-extrabold text-white">100%</div>
                <div className="text-xs text-teal-200 mt-0.5">Bệnh án điện tử EMR</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Specialties Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Chuyên khoa Khám & Điều trị
            </h2>
            <p className="text-slate-600 text-sm mt-1">
              Chi phí khám minh bạch, niêm yết rõ ràng theo từng chuyên khoa.
            </p>
          </div>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-900"
          >
            Xem tất cả bác sĩ <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-40 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {specialties.map((spec) => (
              <Link
                key={spec.id}
                to={`/doctors?specialtyId=${spec.id}`}
                data-testid={`specialty-card-${spec.code}`}
                className="group bg-white rounded-2xl p-6 border border-slate-200/90 hover:border-teal-500 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center group-hover:bg-teal-700 group-hover:text-white transition-colors">
                      <Stethoscope className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {formatVnd(spec.consultationFee)}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-800">
                    {spec.nameVi}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed line-clamp-2">
                    {spec.descriptionVi}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-teal-700">
                  <span>{spec.doctorCount} bác sĩ phụ trách</span>
                  <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Chọn bác sĩ <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Doctors */}
      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Đội ngũ Bác sĩ Tiêu biểu
              </h2>
              <p className="text-slate-600 text-sm mt-1">
                Đặt lịch trực tiếp với bác sĩ mong muốn, kiểm tra khung giờ trống tức thì.
              </p>
            </div>
            <Link
              to="/doctors"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-900"
            >
              Khám phá toàn bộ đội ngũ <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctors.slice(0, 6).map((doc) => (
              <div
                key={doc.id}
                className="bg-slate-50/70 rounded-2xl p-6 border border-slate-200 hover:border-teal-400 hover:bg-white hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block text-xs font-bold text-teal-800 bg-teal-100/80 px-2.5 py-0.5 rounded-md mb-2">
                        {doc.specialtyName}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {doc.degreeTitle} {doc.fullName}
                      </h3>
                      <div className="text-xs text-slate-500 mt-1">
                        {doc.experienceYears} năm kinh nghiệm • Phòng {doc.roomNumber}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {Number(doc.rating).toFixed(2)}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-3 leading-relaxed line-clamp-3">
                    {doc.bioVi}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-slate-500">Phí khám</div>
                    <div className="text-sm font-extrabold text-teal-800">
                      {formatVnd(doc.consultationFee)}
                    </div>
                  </div>
                  <Link
                    to={`/book/${doc.id}`}
                    data-testid={`book-doctor-${doc.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors"
                  >
                    Đặt lịch khám <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Quy trình Khám Bệnh Thông Minh 3 Bước
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Chủ động chọn lịch khám, hạn chế tối đa thời gian chờ và lưu giữ toàn bộ bệnh án trực tuyến.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: CalendarClock,
              step: 'Bước 1',
              title: 'Chọn Bác sĩ & Khung giờ',
              desc: 'Lọc theo chuyên khoa, xem giá khám niêm yết và chọn chính xác khung giờ còn trống theo thời gian thực.',
            },
            {
              icon: CheckCircle2,
              step: 'Bước 2',
              title: 'Nhận mã đặt lịch tức thì',
              desc: 'Hệ thống tự động chống trùng lịch, cấp mã xác nhận đặt khám và chuyển thẳng vào hàng đợi của bác sĩ.',
            },
            {
              icon: FileHeart,
              step: 'Bước 3',
              title: 'Nhận Bệnh án & Đơn thuốc EMR',
              desc: 'Sau khi khám, xem lại chẩn đoán, lời dặn bác sĩ, lịch tái khám và in đơn thuốc điện tử bất kỳ lúc nào.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs"
            >
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
                <item.icon className="w-5 h-5" />
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                {item.step}
              </div>
              <h3 className="text-base font-extrabold text-slate-900 mt-1">{item.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
