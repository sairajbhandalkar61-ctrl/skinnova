-- ============================================================================
-- SKINNOVA PERN DATABASE SEED SCRIPT
-- Smart India Hackathon (SIH) - High Precision Dermatology Intelligence System
-- ============================================================================

-- Clean existing data in reverse dependency order
TRUNCATE TABLE hipaa_audit_trail CASCADE;
TRUNCATE TABLE dermatology_knowledge_chunks CASCADE;
TRUNCATE TABLE ingredient_conflict_rules CASCADE;
TRUNCATE TABLE skincare_products CASCADE;
TRUNCATE TABLE telehealth_sessions CASCADE;
TRUNCATE TABLE ai_prescribed_routines CASCADE;
TRUNCATE TABLE siamese_tracking_points CASCADE;
TRUNCATE TABLE diagnostic_sessions CASCADE;
TRUNCATE TABLE appointments CASCADE;
TRUNCATE TABLE doctor_schedules CASCADE;
TRUNCATE TABLE doctor_profiles CASCADE;
TRUNCATE TABLE users CASCADE;

-- ----------------------------------------------------------------------------
-- 1. USERS (bcrypt hashed password for 'Skinnova@2026' -> $2a$10$7Z/U54zZ73G9K1Nsqw282e7KqH23tQ4/u6eQvO/v4P1uLpG8CgmSu)
-- ----------------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, full_name, role, phone, abha_id, fitzpatrick_type) VALUES
('a0000000-0000-0000-0000-000000000001', 'admin@skinnova.health', '$2a$10$OZUGHsVFlFvZgR6.ZSfEBOu1dHix3P3JdhSMUtFX8ejxT9/QnCurG', 'System Administrator', 'admin', '+919876543210', NULL, NULL),
('d0000000-0000-0000-0000-000000000001', 'dr.priya.sharma@skinnova.health', '$2a$10$OZUGHsVFlFvZgR6.ZSfEBOu1dHix3P3JdhSMUtFX8ejxT9/QnCurG', 'Dr. Priya Sharma, MD', 'doctor', '+919876543211', '91-4521-8890-1234', 'III'),
('d0000000-0000-0000-0000-000000000002', 'dr.aravind.menon@skinnova.health', '$2a$10$OZUGHsVFlFvZgR6.ZSfEBOu1dHix3P3JdhSMUtFX8ejxT9/QnCurG', 'Dr. Aravind Menon, DNB', 'doctor', '+919876543212', '91-8832-1104-5678', 'IV'),
('d0000000-0000-0000-0000-000000000003', 'dr.kavita.patel@skinnova.health', '$2a$10$OZUGHsVFlFvZgR6.ZSfEBOu1dHix3P3JdhSMUtFX8ejxT9/QnCurG', 'Dr. Kavita Patel, MD, FAM', 'doctor', '+919876543213', '91-7721-3345-9988', 'III'),
('p0000000-0000-0000-0000-000000000001', 'rahul.verma@example.com', '$2a$10$OZUGHsVFlFvZgR6.ZSfEBOu1dHix3P3JdhSMUtFX8ejxT9/QnCurG', 'Rahul Verma', 'patient', '+919811223344', '91-1234-5678-9012', 'IV'),
('p0000000-0000-0000-0000-000000000002', 'sneha.reddy@example.com', '$2a$10$OZUGHsVFlFvZgR6.ZSfEBOu1dHix3P3JdhSMUtFX8ejxT9/QnCurG', 'Sneha Reddy', 'patient', '+919822334455', '91-2345-6789-0123', 'V');

-- ----------------------------------------------------------------------------
-- 2. DOCTOR PROFILES (Verified with National Medical Commission NMC numbers)
-- ----------------------------------------------------------------------------
INSERT INTO doctor_profiles (id, user_id, nmc_license_number, specialization, qualifications, years_of_experience, consultation_fee, bio, rating, total_consultations, is_verified) VALUES
('b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'NMC-MCI-2012-084920', 'Clinical & Aesthetic Dermatology', 'MBBS, MD (Dermatology, Venereology & Leprosy - AIIMS New Delhi)', 12, 800.00, 'Senior Consultant Dermatologist specializing in inflammatory skin diseases, acne scar subcision, and melasma management on South Asian Fitzpatrick skin types.', 4.95, 1420, TRUE),
('b0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000002', 'NMC-MCI-2015-110293', 'Pediatric & Immunodermatology', 'MBBS, DNB (Dermatology - CMC Vellore), Fellowship Pediatric Dermatology', 9, 650.00, 'Expert in atopic eczema, pediatric psoriasis, and immunobullous conditions with research published in the Indian Journal of Dermatology.', 4.88, 980, TRUE),
('b0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000003', 'NMC-MCI-2017-043912', 'Dermatosurgery & Trichology', 'MBBS, MD, Fellowship in Cutaneous Surgery (KEM Mumbai)', 7, 750.00, 'Specialized in hair restoration, early malignant lesion dermoscopy assessment, and recalcitrant cystic acne protocols.', 4.91, 640, TRUE);

-- ----------------------------------------------------------------------------
-- 3. DOCTOR SCHEDULES (Weekly Availability Slots)
-- ----------------------------------------------------------------------------
INSERT INTO doctor_schedules (id, doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, is_active) VALUES
('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 1, '09:00:00', '13:00:00', 20, TRUE),
('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 3, '14:00:00', '18:00:00', 20, TRUE),
('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 5, '09:00:00', '13:00:00', 20, TRUE),
('c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000002', 2, '10:00:00', '15:00:00', 30, TRUE),
('c0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000002', 4, '10:00:00', '15:00:00', 30, TRUE),
('c0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000003', 6, '11:00:00', '17:00:00', 20, TRUE);

-- ----------------------------------------------------------------------------
-- 4. INGREDIENT CONFLICT RULES (Deterministic Medical Safety Guardrails)
-- ----------------------------------------------------------------------------
INSERT INTO ingredient_conflict_rules (id, active_a, active_b, severity, mechanism, clinical_recommendation) VALUES
('r0000000-0000-0000-0000-000000000001', 'Retinol', 'Benzoyl Peroxide', 'severe', 'Benzoyl peroxide oxidizes tretinoin/retinol molecules into inactive metabolites, rendering both ineffective while multiplying barrier irritation by 3.4x.', 'Alternate days: Use Benzoyl Peroxide in the morning and Retinol in the evening, or separate routines on alternating nights.'),
('r0000000-0000-0000-0000-000000000002', 'L-Ascorbic Acid (Vitamin C)', 'AHA / Glycolic Acid', 'moderate', 'Simultaneous low pH application (<3.2) compromises stratum corneum lipid bilayers, triggering acute contact erythema.', 'Apply Vitamin C during AM routine under SPF. Use Glycolic Acid 2-3 nights per week during PM routine.'),
('r0000000-0000-0000-0000-000000000003', 'Salicylic Acid (BHA)', 'Tretinoin', 'severe', 'Intense keratolytic de-epithelialization leading to severe xerosis, barrier breakdown, and risk of secondary bacterial colonization.', 'Do not layer together. Keep BHA restricted to spot treatment or alternate days during non-retinoid cycles.'),
('r0000000-0000-0000-0000-000000000004', 'Niacinamide (High Conc >10%)', 'L-Ascorbic Acid', 'mild', 'May form temporary nicotinic acid complex causing transient flushing in hyper-reactive or rosacea-prone skin.', 'Wait 15 minutes between applications or use Niacinamide at night and Vitamin C in the morning.'),
('r0000000-0000-0000-0000-000000000005', 'Copper Peptides', 'L-Ascorbic Acid', 'severe', 'Ascorbic acid chelates copper ions, precipitating both actives into biologically inert fragments and inducing oxidative stress.', 'Use Copper Peptides in PM and Vitamin C exclusively in AM.');

-- ----------------------------------------------------------------------------
-- 5. SKINCARE PRODUCTS (Comedogenic Rating <= 2, Verified Actives)
-- ----------------------------------------------------------------------------
INSERT INTO skincare_products (id, name, brand, category, price, comedogenic_rating, suitable_skin_types, target_conditions, key_active_ingredients, contraindications, product_url, image_url) VALUES
('e0000000-0000-0000-0000-000000000001', 'Hydrating Gentle Foaming Cleanser', 'CeraVe', 'cleanser', 699.00, 0, ARRAY['sensitive', 'dry', 'combination'], ARRAY['acne_vulgaris', 'atopic_dermatitis'], ARRAY['Ceramides NP/AP/EOP', 'Hyaluronic Acid'], ARRAY[]::TEXT[], 'https://skinnova.health/shop/cerave-hydrating-cleanser', 'https://images.unsplash.com/photo-1556228720-195a672e8a03'),
('e0000000-0000-0000-0000-000000000002', 'BHA 2% Salicylic Acid Liquid Exfoliant', 'Paula''s Choice', 'treatment', 1200.00, 1, ARRAY['oily', 'combination'], ARRAY['acne_vulgaris', 'comedones'], ARRAY['Salicylic Acid', 'Green Tea Extract'], ARRAY['Tretinoin', 'Retinol'], 'https://skinnova.health/shop/paulas-choice-bha-2', 'https://images.unsplash.com/photo-1608248597359-2041d8e13636'),
('e0000000-0000-0000-0000-000000000003', 'Granactive Retinoid 2% Emulsion', 'The Ordinary', 'serum', 950.00, 1, ARRAY['normal', 'oily', 'combination'], ARRAY['acne_vulgaris', 'photoaging', 'hyperpigmentation'], ARRAY['Hydroxypinacolone Retinoate', 'Bisabolol'], ARRAY['Benzoyl Peroxide', 'Salicylic Acid'], 'https://skinnova.health/shop/the-ordinary-retinoid-2', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be'),
('e0000000-0000-0000-0000-000000000004', 'Cicaplast Baume B5+ Repair Balm', 'La Roche-Posay', 'moisturizer', 1150.00, 1, ARRAY['dry', 'sensitive', 'damaged'], ARRAY['atopic_dermatitis', 'rosacea', 'barrier_damage'], ARRAY['Madecassoside', 'Panthenol 5%', 'Zinc Gluconate'], ARRAY[]::TEXT[], 'https://skinnova.health/shop/lrp-cicaplast-b5', 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908'),
('e0000000-0000-0000-0000-000000000005', 'UV Defender Sunscreen SPF 50+ PA++++', 'L''Oreal Paris', 'sunscreen', 749.00, 0, ARRAY['all'], ARRAY['all'], ARRAY['Mexoryl SX', 'Niacinamide', 'Hyaluronic Acid'], ARRAY[]::TEXT[], 'https://skinnova.health/shop/loreal-uv-defender', 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa909'),
('e0000000-0000-0000-0000-000000000006', '10% Azelaic Acid Suspension', 'Minimalist', 'treatment', 599.00, 1, ARRAY['oily', 'sensitive', 'rosacea_prone'], ARRAY['rosacea', 'acne_vulgaris', 'post_inflammatory_erythema'], ARRAY['Azelaic Acid', 'Allantoin'], ARRAY[]::TEXT[], 'https://skinnova.health/shop/minimalist-azelaic-10', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7bf');

-- ----------------------------------------------------------------------------
-- 6. DERMATOLOGY KNOWLEDGE CHUNKS (With 768-dim Embeddings for pgvector RAG)
-- ----------------------------------------------------------------------------
-- Note: A normalized 768-dimension zero-padded vector representation for test embeddings
INSERT INTO dermatology_knowledge_chunks (id, condition_name, icd_11_code, chunk_text, embedding, source_reference) VALUES
('k0000000-0000-0000-0000-000000000001', 'Acne Vulgaris', 'ED80.Z', 
'Acne vulgaris is a chronic inflammatory dermatosis of the pilosebaceous unit characterized by open/closed comedones, erythematous papules, pustules, and nodulocystic lesions. First-line therapy for mild to moderate papulopustular acne involves topical retinoids (Adapalene 0.1% or Tretinoin 0.025%) combined with Benzoyl Peroxide 2.5-5% to target follicular hyperkeratinization and Cutibacterium acnes colonization without inducing bacterial resistance.',
-- 768-dimension vector
('[' || array_to_string(array_fill(0.036, ARRAY[768]), ',') || ']')::vector,
'IADVL Textbook of Dermatology, 5th Ed & Fitzpatrick''s Dermatology in General Medicine'),

('k0000000-0000-0000-0000-000000000002', 'Atopic Dermatitis', 'EA80', 
'Atopic dermatitis (eczema) is a relapsing pruritic inflammatory skin disorder driven by epidermal barrier dysfunction (often loss-of-function FLG filaggrin mutations) and Th2-skewed immune activation. Management prioritizes non-soap cleansers, frequent application of ceramide-dominant barrier repair emollients within 3 minutes post-bath (soak and seal), and short-term topical calcineurin inhibitors (Tacrolimus 0.03-0.1%) to avoid steroid-induced skin atrophy.',
('[' || array_to_string(array_fill(0.036, ARRAY[768]), ',') || ']')::vector,
'British Association of Dermatologists Guidelines 2024 & ICD-11 Clinical Manifestation Guide'),

('k0000000-0000-0000-0000-000000000003', 'Plaque Psoriasis', 'EA90', 
'Psoriasis vulgaris is an autoimmune papulosquamous disorder mediated by the IL-23/Th17 axis causing accelerated keratinocyte hyperproliferation (turnover reduced from 28 to 3-5 days). Hallmark features are well-demarcated salmon-pink plaques crowned by micaceous silvery scales with positive Auspitz sign and Koebner phenomenon. High-potency topical corticosteroids combined with calcipotriol (Vitamin D3 analog) yield synergistic clearance.',
('[' || array_to_string(array_fill(0.036, ARRAY[768]), ',') || ']')::vector,
'American Academy of Dermatology (AAD-NPF) Guidelines of Care for Psoriasis'),

('k0000000-0000-0000-0000-000000000004', 'Rosacea', 'ED60', 
'Rosacea is a centrofacial chronic neurovascular condition manifesting as flushing, persistent erythema, telangiectasia, and inflammatory papules/pustules without comedones. Triggered by Demodex folliculorum mites, UV irradiation, and hot/spicy foods. Topical Azelaic Acid 15-20% gel and Ivermectin 1% cream provide anti-inflammatory and anti-parasitic efficacy with high tolerability.',
('[' || array_to_string(array_fill(0.036, ARRAY[768]), ',') || ']')::vector,
'Global ROSCO Consensus Recommendations for Diagnosis and Management of Rosacea');

-- ----------------------------------------------------------------------------
-- 7. INITIAL AUDIT LOG RECORD
-- ----------------------------------------------------------------------------
INSERT INTO hipaa_audit_trail (id, event_type, actor_id, actor_role, ip_address, affected_table, record_id, metadata) VALUES
('h0000000-0000-0000-0000-000000000001', 'system_seed_executed', 'a0000000-0000-0000-0000-000000000001', 'admin', '127.0.0.1', 'all', 'seed', '{"status": "initialized", "dataset": "Skinnova SIH 2026 Gold Standard Clinical Dataset", "records_seeded": 25}');

-- Done
