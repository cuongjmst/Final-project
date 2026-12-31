import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Building2, Clock, Search, Star } from 'lucide-react'
import { publicApi } from '../api/client'
import { formatVnd } from '../utils/format'

export default function DoctorsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [specialties, setSpecialties] = useState([])
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)

  const selectedSpecialtyId = searchParams.get('specialtyId') || ''
  const queryParam = searchParams.get('q') || ''
  const [searchInput, setSearchInput] = useState(queryParam)

  useEffect(() => {
    publicApi.specialties().then(setSpecialties).catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    const params = {}
    if (selectedSpecialtyId) params.specialtyId = selectedSpecialtyId
    if (queryParam) params.q = queryParam

    publicApi
      .doctors(params)
      .then((data) => {
        if (active) setDoctors(data)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedSpecialtyId, queryParam])

  const updateFilter = (nextSpecialtyId, nextQ) => {
    setLoading(true)
    const next = new URLSearchParams()
    if (nextSpecialtyId) next.set('specialtyId', String(nextSpecialtyId))
    if (nextQ && nextQ.trim()) next.set('q', nextQ.trim())
    setSearchParams(next)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    updateFilter(selectedSpecialtyId, searchInput)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Đội ngũ Bác sĩ & Chuyên khoa</h1>
        <p className="text-slate-600 text-sm mt-1.5">
          Lọc nhanh theo chuyên khoa hoặc tên bác sĩ để chọn khung giờ khám phù hợp nhất.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs mb-8 space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              data-testid="doctor-search-input"
              placeholder="Tìm theo tên bác sĩ, học vị, phòng khám hoặc chuyên môn..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Tìm kiếm
          </button>
          {(selectedSpecialtyId || queryParam) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('')
                setSearchParams(new URLSearchParams())
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 text-sm font-medium cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          )}
        </form>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateFilter('', searchInput)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              !selectedSpecialtyId
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
            }`}
          >
            Tất cả chuyên khoa
          </button>
          {specialties.map((spec) => {
            const active = String(spec.id) === String(selectedSpecialtyId)
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => updateFilter(spec.id, searchInput)}
                data-testid={`filter-spec-${spec.code}`}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
                }`}
              >
                {spec.nameVi} ({formatVnd(spec.consultationFee)})
              </button>
            )
          })}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <p className="text-slate-700 font-semibold">Không tìm thấy bác sĩ phù hợp với bộ lọc.</p>
          <p className="text-sm text-slate-500 mt-1">Vui lòng thử từ khóa hoặc chuyên khoa khác.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              data-testid={`doctor-card-${doc.id}`}
              className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-teal-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="inline-block text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-md mb-2">
                      {doc.specialtyName}
                    </span>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {doc.degreeTitle} {doc.fullName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1.5">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-teal-600" />
                        {doc.experienceYears} năm kinh nghiệm
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-teal-600" />
                        Phòng khám {doc.roomNumber}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    {Number(doc.rating).toFixed(2)}
                  </div>
                </div>

                <p className="text-sm text-slate-600 mt-3.5 leading-relaxed">{doc.bioVi}</p>

                <div className="mt-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Khung giờ khám tiêu chuẩn
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(doc.availableSlots || []).slice(0, 8).map((slot) => (
                      <span
                        key={slot}
                        className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                      >
                        {slot}
                      </span>
                    ))}
                    {(doc.availableSlots || []).length > 8 && (
                      <span className="text-[11px] px-2 py-0.5 text-slate-500">
                        +{doc.availableSlots.length - 8} giờ khác
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">Phí khám chuyên khoa</div>
                  <div className="text-lg font-extrabold text-teal-800">
                    {formatVnd(doc.consultationFee)}
                  </div>
                </div>
                <Link
                  to={`/book/${doc.id}`}
                  data-testid={`select-doctor-book-${doc.id}`}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors"
                >
                  Chọn giờ & Đặt lịch <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
