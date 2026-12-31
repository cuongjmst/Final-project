-- ============================================================================
-- MedCare HMS — V2 SSMS Management Views
-- ============================================================================

CREATE OR ALTER VIEW vw_doctor_directory AS
SELECT
    d.id AS doctor_id,
    u.full_name AS doctor_name,
    u.email AS doctor_email,
    u.phone AS doctor_phone,
    d.degree_title,
    s.code AS specialty_code,
    s.name_vi AS specialty_name,
    s.consultation_fee,
    d.experience_years,
    d.room_number,
    d.rating,
    d.available_slots_csv,
    u.active
FROM doctors d
INNER JOIN users u ON d.user_id = u.id
INNER JOIN specialties s ON d.specialty_id = s.id;
GO

CREATE OR ALTER VIEW vw_appointment_schedule AS
SELECT
    a.id AS appointment_id,
    a.booking_code,
    a.appointment_date,
    a.time_slot,
    a.status,
    a.fee_vnd,
    a.symptoms_vi,
    p.full_name AS patient_name,
    p.email AS patient_email,
    p.phone AS patient_phone,
    du.full_name AS doctor_name,
    d.degree_title,
    d.room_number,
    s.name_vi AS specialty_name,
    CASE WHEN mr.id IS NOT NULL THEN 1 ELSE 0 END AS has_emr,
    mr.diagnosis_vi,
    mr.follow_up_date,
    a.created_at
FROM appointments a
INNER JOIN users p ON a.patient_id = p.id
INNER JOIN doctors d ON a.doctor_id = d.id
INNER JOIN users du ON d.user_id = du.id
INNER JOIN specialties s ON a.specialty_id = s.id
LEFT JOIN medical_records mr ON mr.appointment_id = a.id;
GO

CREATE OR ALTER VIEW vw_clinic_revenue_by_specialty AS
SELECT
    s.id AS specialty_id,
    s.code AS specialty_code,
    s.name_vi AS specialty_name,
    s.consultation_fee,
    COUNT(a.id) AS total_appointments,
    SUM(CASE WHEN a.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_appointments,
    SUM(CASE WHEN a.status = 'CONFIRMED' THEN 1 ELSE 0 END) AS confirmed_appointments,
    SUM(CASE WHEN a.status = 'PENDING' THEN 1 ELSE 0 END) AS pending_appointments,
    SUM(CASE WHEN a.status = 'CANCELLED' THEN 1 ELSE 0 END) AS cancelled_appointments,
    ISNULL(SUM(CASE WHEN a.status IN ('CONFIRMED', 'COMPLETED') THEN a.fee_vnd ELSE 0 END), 0) AS projected_revenue_vnd,
    ISNULL(SUM(CASE WHEN a.status = 'COMPLETED' THEN a.fee_vnd ELSE 0 END), 0) AS realized_revenue_vnd
FROM specialties s
LEFT JOIN appointments a ON a.specialty_id = s.id
GROUP BY s.id, s.code, s.name_vi, s.consultation_fee;
GO
