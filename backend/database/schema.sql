-- ============================================================================
-- SKINNOVA AI : POSTGRESQL 16 + PGVECTOR CLINICAL HEALTHCARE SCHEMA
-- Compliance: ABDM Milestone 1/2/3, DISHA (India), HIPAA
-- Features: HNSW Vector Store, ACID Pessimistic Concurrency, Immutable Audit Log
-- ============================================================================

-- 1. Enable Core Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 2. Custom Enumerated Types
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('PATIENT', 'DOCTOR', 'ADMIN', 'CLINICAL_AUDITOR');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE fitzpatrick_scale AS ENUM ('TYPE_I', 'TYPE_II', 'TYPE_III', 'TYPE_IV', 'TYPE_V', 'TYPE_VI');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE skin_classification AS ENUM ('OILY', 'DRY', 'COMBINATION', 'SENSITIVE', 'NORMAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE appointment_status AS ENUM ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE severity_grade AS ENUM ('MILD', 'MODERATE', 'SEVERE', 'CRITICAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Users Table (Core Identity & ABDM ABHA Link)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    abha_id VARCHAR(32) UNIQUE, -- Ayushman Bharat Health Account ID (14-digit)
    full_name VARCHAR(128) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    role user_role DEFAULT 'PATIENT' NOT NULL,
    fitzpatrick_type fitzpatrick_scale DEFAULT 'TYPE_IV',
    skin_type skin_classification DEFAULT 'COMBINATION',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Doctor Profiles Table (NMC Verified Practitioners)
CREATE TABLE IF NOT EXISTS doctor_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    medical_reg_no VARCHAR(64) UNIQUE NOT NULL, -- National Medical Commission (NMC) License
    state_medical_council VARCHAR(128) NOT NULL,
    specialization VARCHAR(128) NOT NULL, -- e.g. Clinical Dermatology, Pediatric Dermatology
    years_experience INT NOT NULL CHECK (years_experience >= 0),
    consultation_fee DECIMAL(10,2) NOT NULL CHECK (consultation_fee >= 0),
    is_verified BOOLEAN DEFAULT FALSE,
    rating_avg DECIMAL(3,2) DEFAULT 5.00 CHECK (rating_avg BETWEEN 1.00 AND 5.00),
    total_reviews INT DEFAULT 0,
    languages_spoken TEXT[] DEFAULT ARRAY['English', 'Hindi'],
    bio TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Doctor Availability Slots Table (ACID Concurrency Target)
CREATE TABLE IF NOT EXISTS doctor_availability_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID NOT NULL REFERENCES doctor_profiles(id) ON DELETE CASCADE,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    is_booked BOOLEAN DEFAULT FALSE,
    locked_until TIMESTAMP WITH TIME ZONE DEFAULT NULL, -- 10-minute pessimistic reservation lock
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT chk_slot_duration CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_open_slots ON doctor_availability_slots(doctor_id, start_time) WHERE is_booked = FALSE;

-- 6. Diagnostic Scans Table (AI Inference & Multi-Model Consensus)
CREATE TABLE IF NOT EXISTS diagnostic_scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    detected_condition VARCHAR(128) NOT NULL,
    confidence_score DECIMAL(5,4) NOT NULL CHECK (confidence_score BETWEEN 0.0000 AND 1.0000),
    epistemic_variance DECIMAL(5,4) NOT NULL, -- Bayesian Monte Carlo Dropout Variance (UQ)
    severity severity_grade DEFAULT 'MILD' NOT NULL,
    top_3_predictions JSONB NOT NULL, -- Array of { condition: string, probability: number }
    is_doctor_escalated BOOLEAN DEFAULT FALSE,
    escalation_reason TEXT,
    ai_routine JSONB NOT NULL, -- Chrono-dermatology { am_steps: [...], pm_steps: [...] }
    optical_metrics JSONB, -- { laplacian_variance: number, mean_luminance: number }
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scans_user ON diagnostic_scans(user_id, created_at DESC);

-- 7. Appointments & Teleconsultations Table
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id),
    doctor_id UUID NOT NULL REFERENCES doctor_profiles(id),
    slot_id UUID NOT NULL REFERENCES doctor_availability_slots(id),
    scan_id UUID REFERENCES diagnostic_scans(id),
    status appointment_status DEFAULT 'PENDING' NOT NULL,
    payment_status VARCHAR(32) DEFAULT 'ESCROW_HELD', -- ESCROW_HELD, RELEASED, REFUNDED
    razorpay_order_id VARCHAR(128) UNIQUE,
    razorpay_payment_id VARCHAR(128),
    webrtc_room_hash VARCHAR(128) UNIQUE NOT NULL, -- Cryptographic hash: HMAC-SHA256(id, secret)
    scheduled_start TIMESTAMP WITH TIME ZONE NOT NULL,
    scheduled_end TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id, scheduled_start);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments(doctor_id, scheduled_start);

-- 8. Longitudinal Disease Progression Tracking (Siamese Metric Learning)
CREATE TABLE IF NOT EXISTS longitudinal_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    baseline_scan_id UUID NOT NULL REFERENCES diagnostic_scans(id),
    followup_scan_id UUID NOT NULL REFERENCES diagnostic_scans(id),
    days_elapsed INT NOT NULL,
    erythema_index_reduction DECIMAL(5,2) NOT NULL, -- Delta EI percentage (e.g. +64.2%)
    cosine_vector_shift DECIMAL(5,4) NOT NULL, -- Embedding distance shift toward healthy tissue
    involution_confirmed BOOLEAN DEFAULT TRUE,
    clinical_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Clinical Prescriptions Table (ABDM FHIR-JSON Compliance)
CREATE TABLE IF NOT EXISTS clinical_prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctor_profiles(id),
    patient_id UUID NOT NULL REFERENCES users(id),
    fhir_bundle JSONB NOT NULL, -- Fast Healthcare Interoperability Resources (FHIR) JSON
    medications JSONB NOT NULL, -- Array of { drug_name, dosage, frequency, duration_days }
    doctor_digital_signature VARCHAR(256) NOT NULL, -- SHA-256 HMAC digital signature
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Products Catalog (Dermatologically Certified Formulations)
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_name VARCHAR(128) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    category VARCHAR(64) NOT NULL, -- Cleanser, Serum, Moisturizer, Sunscreen, Balm
    active_ingredients TEXT[] NOT NULL,
    target_conditions TEXT[] NOT NULL,
    comedogenic_index INT NOT NULL CHECK (comedogenic_index BETWEEN 0 AND 5),
    price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    stock_quantity INT DEFAULT 100,
    image_url TEXT,
    is_fragrance_free BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Deterministic Active Ingredient Conflict Matrix
CREATE TABLE IF NOT EXISTS ingredient_conflict_matrix (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    compound_a VARCHAR(64) NOT NULL,
    compound_b VARCHAR(64) NOT NULL,
    risk_level VARCHAR(32) NOT NULL, -- HARD_BLOCK, WARNING, COMPATIBLE
    biological_mechanism TEXT NOT NULL,
    enforced_action TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT uq_compound_pair UNIQUE (compound_a, compound_b)
);

-- 12. Dermatological Vector Knowledge Base (pgvector HNSW Store)
CREATE TABLE IF NOT EXISTS dermatological_kb (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category VARCHAR(64) NOT NULL, -- CONDITION_PATHOLOGY, ACTIVE_INGREDIENT, CLINICAL_PROTOCOL
    source_citation TEXT NOT NULL, -- e.g. Indian Pharmacopoeia 2022 / Fitzpatrick 10th Ed
    condition_code VARCHAR(32), -- e.g. ICD11_EA80 (Acne Vulgaris)
    content_chunk TEXT NOT NULL,
    metadata JSONB NOT NULL, -- { safe_combinations: [...], contraindications: [...], ph_range: "3.5-4.0" }
    embedding vector(1536) NOT NULL
);

-- High-Performance HNSW Vector Index for Sub-Millisecond Cosine Similarity
CREATE INDEX IF NOT EXISTS idx_kb_hnsw_cosine 
ON dermatological_kb 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- 13. Immutable Clinical Audit Log (HIPAA / DISHA Requirement)
CREATE TABLE IF NOT EXISTS clinical_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    user_role VARCHAR(32),
    action VARCHAR(64) NOT NULL, -- PHI_VIEW, SCAN_INSPECT, RX_ISSUED, APPOINTMENT_LOCK
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(128),
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    phi_accessed_fields TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Security Trigger: Prevent UPDATE or DELETE on Audit Logs (Tamper-Proof)
CREATE OR REPLACE FUNCTION prevent_audit_tampering()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'CLINICAL AUDIT LOG TAMPERING PREVENTED: Logs are append-only under HIPAA & DISHA regulation.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_tamper ON clinical_audit_logs;
CREATE TRIGGER trg_audit_tamper
BEFORE UPDATE OR DELETE ON clinical_audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_audit_tampering();
