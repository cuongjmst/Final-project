import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test, expect } from '@playwright/test'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function loadRootEnv() {
  const envPath = path.resolve(__dirname, '../../.env')
  const result = {}
  if (!fs.existsSync(envPath)) return result
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const idx = line.indexOf('=')
    if (idx > 0) {
      result[line.slice(0, idx).trim()] = line.slice(idx + 1).trim()
    }
  }
  return result
}

const rootEnv = loadRootEnv()
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || rootEnv.SEED_ADMIN_EMAIL || 'admin@medcare.vn'
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || rootEnv.SEED_ADMIN_PASSWORD
const DOCTOR_EMAIL = 'bs.minh@medcare.vn'
const DOCTOR_PASSWORD = process.env.SEED_DOCTOR_PASSWORD || rootEnv.SEED_DOCTOR_PASSWORD

function futureDateIso(daysAhead) {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

test.describe('MedCare HMS End-to-End Clinic Journey', () => {
  test('Full workflow: Public Directory -> Patient Register & Book -> Slot Lock -> Doctor Confirm & EMR -> Patient EMR & Cancel -> Admin KPIs', async ({
    page,
  }) => {
    expect(ADMIN_PASSWORD, 'SEED_ADMIN_PASSWORD must be available via .env or env').toBeTruthy()
    expect(DOCTOR_PASSWORD, 'SEED_DOCTOR_PASSWORD must be available via .env or env').toBeTruthy()

    const suffix = Date.now().toString().slice(-6)
    const patientEmail = `benhnhan.e2e.${suffix}@medcare.vn`
    const patientPass = `MedCare#${suffix}aA`
    const patientName = `Nguyễn Thị Lan ${suffix}`
    const visitDate = futureDateIso(5 + (Number(suffix) % 20))

    // 1. Public Homepage & Specialties/Doctors Directory
    await page.goto('/')
    await expect(page.getByText('MedCare').first()).toBeVisible()
    await expect(page.getByTestId('specialty-card-TIM_MACH')).toBeVisible()
    await expect(page.getByTestId('specialty-card-NOI_TONG_QUAT')).toBeVisible()
    await expect(page.getByTestId('specialty-card-NHI_KHOA')).toBeVisible()
    await expect(page.getByTestId('specialty-card-DA_LIEU')).toBeVisible()
    await expect(page.getByTestId('specialty-card-TAI_MUI_HONG')).toBeVisible()
    await expect(page.getByTestId('specialty-card-CO_XUONG_KHOP')).toBeVisible()

    // Navigate to Doctors directory and filter by Tim mạch
    await page.getByTestId('specialty-card-TIM_MACH').click()
    await expect(page).toHaveURL(/\/doctors\?specialtyId=/)
    await expect(page.getByText('Nguyễn Quang Minh')).toBeVisible()

    // Capture Dr. Minh's booking URL
    const bookLink = page.locator('a[href^="/book/"]').first()
    const bookHref = await bookLink.getAttribute('href')
    expect(bookHref).toBeTruthy()

    // 2. Security check on /auth (no passwordless demo login buttons or leaked credentials)
    await page.goto('/auth')
    await expect(page.getByText(ADMIN_PASSWORD)).toHaveCount(0)
    await expect(page.getByText(DOCTOR_PASSWORD)).toHaveCount(0)
    await expect(page.getByRole('button', { name: /demo/i })).toHaveCount(0)

    // Register a fresh patient account
    await page.getByTestId('tab-register').click()
    await page.getByTestId('reg-fullname').fill(patientName)
    await page.getByTestId('reg-email').fill(patientEmail)
    await page.getByTestId('reg-phone').fill('0912345678')
    await page.getByTestId('reg-dob').fill('1995-08-20')
    await page.getByTestId('reg-gender').selectOption('NU')
    await page.getByTestId('reg-password').fill(patientPass)
    await page.getByTestId('reg-confirm-password').fill(patientPass)
    await page.getByTestId('reg-submit').click()

    await expect(page).toHaveURL(/\/patient/)
    await expect(page.getByRole('heading', { name: new RegExp(patientName) })).toBeVisible()

    // 3. Smart Slot Booking with Dr. Minh
    await page.goto(bookHref)
    await expect(page.getByText('Nguyễn Quang Minh')).toBeVisible()
    await page.getByTestId('booking-date-input').fill(visitDate)

    const slot0900 = page.getByTestId('slot-09:00')
    await expect(slot0900).toBeEnabled()
    await slot0900.click()

    await page
      .getByTestId('booking-symptoms-input')
      .fill('Nhịp tim nhanh khi leo cầu thang, đo huyết áp 145/90 mmHg.')
    await page.getByTestId('confirm-booking-btn').click()

    await expect(page.getByTestId('booking-confirmation-card')).toBeVisible()
    const bookingCode = (await page.getByTestId('booking-code-value').textContent()).trim()
    expect(bookingCode).toMatch(/^MC-\d{8}-[A-Z0-9]{4}$/)

    // Verify 09:00 slot is immediately locked ("Đã kín") on the booking page
    await page.reload()
    await page.getByTestId('booking-date-input').fill(visitDate)
    await expect(page.getByTestId('slot-09:00')).toBeDisabled()

    // Book a second slot (10:30) to test cancellation flow later
    await page.getByTestId('slot-10:30').click()
    await page
      .getByTestId('booking-symptoms-input')
      .fill('Tư vấn tầm soát tim mạch định kỳ cuối năm.')
    await page.getByTestId('confirm-booking-btn').click()
    await expect(page.getByTestId('booking-confirmation-card')).toBeVisible()
    const cancelBookingCode = (await page.getByTestId('booking-code-value').textContent()).trim()

    // Cancel the second booking from Patient Dashboard
    await page.getByTestId('goto-patient-dashboard').click()
    await expect(page).toHaveURL(/\/patient/)
    await expect(page.getByTestId(`patient-appointment-${cancelBookingCode}`)).toBeVisible()
    await page.getByTestId(`cancel-appt-btn-${cancelBookingCode}`).click()
    await expect(
      page.getByTestId(`patient-appointment-${cancelBookingCode}`).getByText('Đã hủy'),
    ).toBeVisible()

    // Logout Patient
    await page.getByTestId('logout-btn').click()

    // 4. Doctor Workstation: Confirm + Write Electronic Medical Record & Prescription
    await page.goto('/auth')
    await page.getByTestId('login-email').fill(DOCTOR_EMAIL)
    await page.getByTestId('login-password').fill(DOCTOR_PASSWORD)
    await page.getByTestId('login-submit').click()

    await expect(page).toHaveURL(/\/doctor/)
    const docApptCard = page.getByTestId(`doctor-appt-${bookingCode}`)
    await expect(docApptCard).toBeVisible()

    await page.getByTestId(`confirm-appt-btn-${bookingCode}`).click()
    await expect(docApptCard.getByText('Đã xác nhận')).toBeVisible()

    await page.getByTestId(`write-emr-btn-${bookingCode}`).click()
    await page
      .getByTestId('emr-diagnosis-input')
      .fill('Tăng huyết áp giai đoạn 1 kèm nhịp xoang nhanh')
    await page
      .getByTestId('emr-notes-input')
      .fill('Giảm lượng muối dưới 5g/ngày, theo dõi huyết áp tại nhà mỗi sáng.')
    await page.getByTestId('emr-med-name-0').fill('Amlodipine 5mg')
    await page.getByTestId('emr-med-dosage-0').fill('1 viên')
    await page.getByTestId('emr-med-freq-0').fill('1 lần/ngày (sáng)')
    await page.getByTestId('emr-med-duration-0').fill('30 ngày')
    await page.getByTestId('emr-med-instructions-0').fill('Uống sau ăn sáng')
    await page.getByTestId('emr-submit-btn').click()

    await expect(docApptCard.getByText('Đã hoàn thành')).toBeVisible()

    // Logout Doctor
    await page.getByTestId('logout-btn').click()

    // 5. Patient views own EMR & Printable Prescription
    await page.goto('/auth')
    await page.getByTestId('login-email').fill(patientEmail)
    await page.getByTestId('login-password').fill(patientPass)
    await page.getByTestId('login-submit').click()

    await expect(page).toHaveURL(/\/patient/)
    await page.getByTestId('patient-tab-records').click()
    await expect(page.getByTestId(`emr-card-${bookingCode}`)).toBeVisible()
    await expect(page.getByText('Tăng huyết áp giai đoạn 1 kèm nhịp xoang nhanh')).toBeVisible()
    await expect(page.getByText('Amlodipine 5mg')).toBeVisible()

    await page.getByTestId(`open-print-emr-${bookingCode}`).click()
    await expect(page.getByTestId('print-prescription-btn')).toBeVisible()
    await expect(page.getByText('Phiếu Khám Bệnh & Đơn Thuốc Điện Tử')).toBeVisible()
    await page.getByRole('button', { name: 'Đóng' }).click()

    // Logout Patient
    await page.getByTestId('logout-btn').click()

    // 6. Admin Console: Verify KPIs, Revenue, Appointments, Users, Audit Log
    await page.goto('/auth')
    await page.getByTestId('login-email').fill(ADMIN_EMAIL)
    await page.getByTestId('login-password').fill(ADMIN_PASSWORD)
    await page.getByTestId('login-submit').click()

    await expect(page).toHaveURL(/\/admin/)
    await expect(page.getByTestId('kpi-doctors')).toHaveText('6')
    await expect(page.getByTestId('kpi-revenue')).toContainText('₫')
    await expect(page.getByText(bookingCode).first()).toBeVisible()

    await page.getByTestId('admin-tab-audit').click()
    await expect(page.getByText('EMR_CREATED').first()).toBeVisible()
    await expect(page.getByText('APPOINTMENT_BOOKED').first()).toBeVisible()
  })
})
