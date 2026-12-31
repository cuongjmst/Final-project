import { Link } from 'react-router-dom'
import { Activity, Clock, MapPin, Phone } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-16 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2.5 text-white mb-3">
            <div className="w-9 h-9 rounded-lg bg-teal-600 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">MedCare HMS</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Hệ thống quản lý phòng khám đa khoa, đặt lịch khám trực tuyến theo thời gian thực và
            lưu trữ hồ sơ bệnh án điện tử (EMR) an toàn, chuẩn bảo mật y tế.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
            Thông tin Phòng khám
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
              Số 128 Nguyễn Du, Quận Hai Bà Trưng, Hà Nội
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-teal-400 shrink-0" />
              Tổng đài đặt lịch: 1900 6886 (07:30 – 20:00)
            </li>
            <li className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-400 shrink-0" />
              Thứ 2 – Chủ Nhật: 08:00 – 17:00
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
            Truy cập nhanh
          </h3>
          <div className="flex flex-col space-y-2 text-sm">
            <Link to="/doctors" className="text-slate-400 hover:text-teal-300 transition-colors">
              Danh sách Bác sĩ & Chuyên khoa
            </Link>
            <Link to="/auth" className="text-slate-400 hover:text-teal-300 transition-colors">
              Cổng Đăng nhập Bệnh nhân / Bác sĩ
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} MedCare HMS — Hệ thống Quản lý Phòng khám & Đặt lịch Khám Bệnh Thông Minh.
      </div>
    </footer>
  )
}
