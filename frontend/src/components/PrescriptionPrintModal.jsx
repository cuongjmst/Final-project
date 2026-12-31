import { Printer, X, Activity } from 'lucide-react'
import { formatDateVi, formatDateTimeVi, GENDER_LABELS } from '../utils/format'

export default function PrescriptionPrintModal({ record, onClose }) {
  if (!record) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Hồ sơ bệnh án và đơn thuốc"
    >
      <div className="printable-prescription bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 border border-slate-200 my-auto">
        {/* Top toolbar (hidden on print) */}
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200 no-print">
          <div className="text-sm font-semibold text-teal-800">
            Hồ sơ Bệnh án Điện tử & Đơn thuốc
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              data-testid="print-prescription-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In đơn thuốc
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clinic Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-teal-700">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">PHÒNG KHÁM ĐA KHOA MEDCARE HMS</h2>
              <p className="text-xs text-slate-600">
                128 Nguyễn Du, Hai Bà Trưng, Hà Nội • Tổng đài: 1900 6886
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <div className="text-xs uppercase font-bold tracking-wider text-teal-700">
              Mã lịch khám
            </div>
            <div className="font-mono font-bold text-base text-slate-900">{record.bookingCode}</div>
            <div className="text-xs text-slate-500">Ngày lập: {formatDateTimeVi(record.createdAt)}</div>
          </div>
        </div>

        <h3 className="text-center text-lg font-extrabold tracking-wide text-slate-900 my-5 uppercase">
          Phiếu Khám Bệnh & Đơn Thuốc Điện Tử
        </h3>

        {/* Patient & Doctor info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-200 text-sm mb-5">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase text-slate-500">Thông tin Bệnh nhân</div>
            <div className="font-bold text-slate-900">{record.patientName}</div>
            <div className="text-slate-600">
              Email: {record.patientEmail} {record.patientPhone ? `• SĐT: ${record.patientPhone}` : ''}
            </div>
            <div className="text-slate-600">
              Giới tính: {GENDER_LABELS[record.patientGender] || '—'} • Ngày sinh:{' '}
              {formatDateVi(record.patientDob)}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase text-slate-500">Bác sĩ phụ trách</div>
            <div className="font-bold text-slate-900">
              {record.doctorDegree} {record.doctorName}
            </div>
            <div className="text-slate-600">
              Chuyên khoa: {record.specialtyName} • Phòng {record.roomNumber}
            </div>
            <div className="text-slate-600">
              Ngày khám: {formatDateVi(record.appointmentDate)} ({record.timeSlot})
            </div>
          </div>
        </div>

        {/* Diagnosis */}
        <div className="space-y-3 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-teal-800 mb-1">
              Chẩn đoán lâm sàng
            </div>
            <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200 text-sm font-semibold text-slate-900">
              {record.diagnosisVi}
            </div>
          </div>

          {record.clinicalNotesVi && (
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Ghi chú & Lời dặn của Bác sĩ
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {record.clinicalNotesVi}
              </p>
            </div>
          )}
        </div>

        {/* Prescription table */}
        <div className="mb-6">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Đơn thuốc chỉ định ({record.prescriptions?.length || 0} mục)
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                <tr>
                  <th className="px-3.5 py-2.5">#</th>
                  <th className="px-3.5 py-2.5">Tên thuốc / Hoạt chất</th>
                  <th className="px-3.5 py-2.5">Liều dùng</th>
                  <th className="px-3.5 py-2.5">Tần suất</th>
                  <th className="px-3.5 py-2.5">Thời gian</th>
                  <th className="px-3.5 py-2.5">Hướng dẫn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(record.prescriptions || []).map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-3.5 py-2.5 text-slate-500 font-mono">{idx + 1}</td>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900">{item.medicineName}</td>
                    <td className="px-3.5 py-2.5 text-slate-700">{item.dosage}</td>
                    <td className="px-3.5 py-2.5 text-slate-700">{item.frequency}</td>
                    <td className="px-3.5 py-2.5 text-slate-700">{item.duration}</td>
                    <td className="px-3.5 py-2.5 text-slate-600">{item.instructions || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Follow-up & Signature */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pt-4 border-t border-slate-200 text-sm">
          <div>
            <span className="font-semibold text-slate-700">Lịch tái khám dự kiến: </span>
            <span className="font-bold text-teal-700">
              {record.followUpDate ? formatDateVi(record.followUpDate) : 'Theo chỉ định khi có triệu chứng'}
            </span>
          </div>
          <div className="text-center sm:text-right">
            <div className="text-xs text-slate-500">Bác sĩ ký tên điện tử</div>
            <div className="font-bold text-slate-900 mt-1">
              {record.doctorDegree} {record.doctorName}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
