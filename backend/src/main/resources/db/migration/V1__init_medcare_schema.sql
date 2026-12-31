-- ============================================================================
-- MedCare HMS — V1 Initial Schema for SQL Server (medcare_hms)
-- Collation: Vietnamese_100_CI_AS_SC_UTF8
-- ============================================================================

CREATE TABLE users (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    email NVARCHAR(180) NOT NULL,
    password_hash NVARCHAR(255) NOT NULL,
    full_name NVARCHAR(150) NOT NULL,
    phone NVARCHAR(30) NULL,
    date_of_birth DATE NULL,
    gender NVARCHAR(20) NULL,
    role NVARCHAR(20) NOT NULL,
    active BIT NOT NULL CONSTRAINT DF_users_active DEFAULT 1,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_users_created_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_users_email UNIQUE (email),
    CONSTRAINT CK_users_role CHECK (role IN ('PATIENT', 'DOCTOR', 'ADMIN'))
);

CREATE TABLE specialties (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    code NVARCHAR(40) NOT NULL,
    name_vi NVARCHAR(120) NOT NULL,
    description_vi NVARCHAR(600) NOT NULL,
    consultation_fee BIGINT NOT NULL,
    CONSTRAINT UQ_specialties_code UNIQUE (code),
    CONSTRAINT CK_specialties_fee CHECK (consultation_fee > 0)
);

CREATE TABLE doctors (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    specialty_id BIGINT NOT NULL,
    degree_title NVARCHAR(120) NOT NULL,
    experience_years INT NOT NULL,
    room_number NVARCHAR(40) NOT NULL,
    bio_vi NVARCHAR(1000) NOT NULL,
    rating DECIMAL(3,2) NOT NULL CONSTRAINT DF_doctors_rating DEFAULT 4.90,
    available_slots_csv NVARCHAR(500) NOT NULL,
    CONSTRAINT UQ_doctors_user_id UNIQUE (user_id),
    CONSTRAINT FK_doctors_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT FK_doctors_specialty FOREIGN KEY (specialty_id) REFERENCES specialties(id)
);

CREATE TABLE appointments (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    booking_code NVARCHAR(40) NOT NULL,
    patient_id BIGINT NOT NULL,
    doctor_id BIGINT NOT NULL,
    specialty_id BIGINT NOT NULL,
    appointment_date DATE NOT NULL,
    time_slot NVARCHAR(20) NOT NULL,
    symptoms_vi NVARCHAR(1000) NULL,
    status NVARCHAR(20) NOT NULL CONSTRAINT DF_appointments_status DEFAULT 'PENDING',
    fee_vnd BIGINT NOT NULL,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_appointments_created_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_appointments_booking_code UNIQUE (booking_code),
    CONSTRAINT FK_appointments_patient FOREIGN KEY (patient_id) REFERENCES users(id),
    CONSTRAINT FK_appointments_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    CONSTRAINT FK_appointments_specialty FOREIGN KEY (specialty_id) REFERENCES specialties(id),
    CONSTRAINT CK_appointments_status CHECK (status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'))
);

CREATE UNIQUE INDEX UX_appointments_doctor_slot_active
    ON appointments (doctor_id, appointment_date, time_slot)
    WHERE status IN ('PENDING', 'CONFIRMED', 'COMPLETED');

CREATE INDEX IX_appointments_patient_date
    ON appointments (patient_id, appointment_date DESC);

CREATE INDEX IX_appointments_doctor_date
    ON appointments (doctor_id, appointment_date ASC);

CREATE TABLE medical_records (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    appointment_id BIGINT NOT NULL,
    patient_id BIGINT NOT NULL,
    doctor_id BIGINT NOT NULL,
    diagnosis_vi NVARCHAR(1000) NOT NULL,
    clinical_notes_vi NVARCHAR(2000) NULL,
    prescription_json NVARCHAR(MAX) NOT NULL,
    follow_up_date DATE NULL,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_medical_records_created_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_medical_records_appointment UNIQUE (appointment_id),
    CONSTRAINT FK_medical_records_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id),
    CONSTRAINT FK_medical_records_patient FOREIGN KEY (patient_id) REFERENCES users(id),
    CONSTRAINT FK_medical_records_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id)
);

CREATE TABLE audit_logs (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    actor_email NVARCHAR(180) NOT NULL,
    action NVARCHAR(80) NOT NULL,
    detail_vi NVARCHAR(1000) NOT NULL,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_audit_logs_created_at DEFAULT SYSUTCDATETIME()
);

CREATE INDEX IX_audit_logs_created_at
    ON audit_logs (created_at DESC);

-- Seed 6 core specialties
INSERT INTO specialties (code, name_vi, description_vi, consultation_fee) VALUES
    (N'NOI_TONG_QUAT', N'Nội tổng quát', N'Khám sức khỏe tổng quát, tầm soát bệnh lý nội khoa, tiểu đường, huyết áp và tư vấn dinh dưỡng.', 250000),
    (N'TIM_MACH', N'Tim mạch', N'Chẩn đoán và điều trị tăng huyết áp, rối loạn nhịp tim, bệnh mạch vành, suy tim và siêu âm tim.', 400000),
    (N'NHI_KHOA', N'Nhi khoa', N'Chăm sóc sức khỏe toàn diện cho trẻ sơ sinh và trẻ em, hô hấp nhi, tiêu hóa nhi và tư vấn tiêm chủng.', 300000),
    (N'DA_LIEU', N'Da liễu', N'Điều trị viêm da cơ địa, mụn trứng cá, nấm da, dị ứng da và chăm sóc phục hồi da chuyên sâu.', 280000),
    (N'TAI_MUI_HONG', N'Tai Mũi Họng', N'Nội soi tai mũi họng, điều trị viêm xoang, viêm amidan, viêm tai giữa và rối loạn thính lực.', 260000),
    (N'CO_XUONG_KHOP', N'Cơ Xương Khớp', N'Chẩn đoán thoái hóa khớp, thoát vị đĩa đệm, loãng xương, gút và phục hồi chức năng vận động.', 350000);
