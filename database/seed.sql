USE medicare;

-- 1. Seed 13 Users (1 Admin, 6 Doctors, 5 Patients, 1 Pharmacist)
INSERT INTO users (id, name, email, password_hash, phone, role) VALUES
(1, 'System Admin', 'admin@medicare.in', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '9876543210', 'ADMIN'),
(2, 'Dr. Ananya Rao', 'dr.rao@medicare.in', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '9876543211', 'DOCTOR'),
(3, 'Dr. Vikram Khan', 'dr.khan@medicare.in', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '9876543212', 'DOCTOR'),
(4, 'Dr. Meera Iyer', 'dr.iyer@medicare.in', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '9876543213', 'DOCTOR'),
(5, 'Dr. Arjun Nair', 'dr.nair@medicare.in', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '9876543214', 'DOCTOR'),
(6, 'Dr. Kavya Shah', 'dr.shah@medicare.in', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '9876543215', 'DOCTOR'),
(7, 'Dr. Rohit Das', 'dr.das@medicare.in', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '9876543216', 'DOCTOR'),
(8, 'Priya Patel', 'priya@medicare.in', '$2b$10$TKh8H1.PfQx37YgCzwiKb.KjNyWgaHb9cbcoQgdIVFlYg7B77UdFm', '9876543217', 'PATIENT'),
(9, 'Aarav Sharma', 'aarav@medicare.in', '$2b$10$TKh8H1.PfQx37YgCzwiKb.KjNyWgaHb9cbcoQgdIVFlYg7B77UdFm', '9876543218', 'PATIENT'),
(10, 'Rohan Mehta', 'rohan@medicare.in', '$2b$10$TKh8H1.PfQx37YgCzwiKb.KjNyWgaHb9cbcoQgdIVFlYg7B77UdFm', '9876543219', 'PATIENT'),
(11, 'Sneha Reddy', 'sneha@medicare.in', '$2b$10$TKh8H1.PfQx37YgCzwiKb.KjNyWgaHb9cbcoQgdIVFlYg7B77UdFm', '9876543220', 'PATIENT'),
(12, 'Kabir Verma', 'kabir@medicare.in', '$2b$10$TKh8H1.PfQx37YgCzwiKb.KjNyWgaHb9cbcoQgdIVFlYg7B77UdFm', '9876543221', 'PATIENT'),
(13, 'Ramesh Gupta', 'pharma@medicare.in', '$2b$10$5N3.2m3G1aH4e7v9X1qW2eR3t4Y5u6I7o8P9a0S1d2F3g4H5j6K7l', '9876543222', 'PHARMACIST');

-- 2. Seed 6 Doctors
INSERT INTO doctors (id, user_id, specialization, qualifications, experience_years, consultation_fee, rating, bio, timings) VALUES
(1, 2, 'Cardiology', 'MBBS, MD (Cardiology)', 14, 800.00, 4.9, 'Senior interventional cardiologist specializing in preventive heart care.', '{"days":["Mon","Tue","Wed","Thu","Fri"],"slots":["10:00:00","10:30:00","11:00:00","11:30:00","14:00:00","14:30:00"]}'),
(2, 3, 'Dermatology', 'MBBS, DDVL', 9, 600.00, 4.7, 'Specialist in clinical dermatology and cosmetic skin treatments.', '{"days":["Mon","Wed","Fri","Sat"],"slots":["10:00:00","11:00:00","12:00:00","15:00:00"]}'),
(3, 4, 'Pediatrics', 'MBBS, MD (Pediatrics)', 12, 700.00, 4.8, 'Dedicated pediatrician focused on child nutrition and immunization.', '{"days":["Tue","Wed","Thu","Fri","Sat"],"slots":["09:00:00","09:30:00","10:00:00","11:00:00"]}'),
(4, 5, 'Orthopedics', 'MBBS, MS (Ortho)', 11, 900.00, 4.6, 'Expert in joint replacement, sports injuries, and spine care.', '{"days":["Mon","Tue","Thu","Fri"],"slots":["10:30:00","11:30:00","14:00:00","16:00:00"]}'),
(5, 6, 'General Physician', 'MBBS, MD (Internal Medicine)', 7, 500.00, 4.8, 'Primary care specialist for fever, infections, diabetes, and hypertension.', '{"days":["Mon","Tue","Wed","Thu","Fri","Sat"],"slots":["09:00:00","10:00:00","11:00:00","14:00:00","15:00:00","16:00:00"]}'),
(6, 7, 'Neurology', 'MBBS, DM (Neurology)', 15, 1000.00, 4.9, 'Consultant neurologist treating migraines, epilepsy, and stroke recovery.', '{"days":["Mon","Wed","Fri"],"slots":["12:00:00","12:30:00","15:00:00","15:30:00"]}');

-- 3. Seed 5 Patients
INSERT INTO patients (id, user_id, age, gender, blood_group, address, allergies, emergency_contact) VALUES
(1, 8, 28, 'Female', 'O+', 'South Extension, New Delhi', 'Penicillin', '9811111111'),
(2, 9, 34, 'Male', 'B+', 'Lajpat Nagar, New Delhi', 'None', '9822222222'),
(3, 10, 45, 'Male', 'A+', 'Sector 15, Faridabad', 'Sulfa drugs', '9833333333'),
(4, 11, 29, 'Female', 'AB+', 'Saket, New Delhi', 'Dust', '9844444444'),
(5, 12, 52, 'Male', 'O-', 'Greater Kailash, New Delhi', 'None', '9855555555');

-- 4. Seed 15 Medicines (includes Low Stock < 10 and Out of Stock = 0)
INSERT INTO medicines (id, name, category, description, price, stock, expiry_date) VALUES
(1, 'Paracetamol 650mg', 'Analgesic', 'Fever and mild pain relief', 32.00, 120, '2027-10-15'),
(2, 'Cetirizine 10mg', 'Antihistamine', 'Allergy and cold symptom relief', 18.00, 8, '2027-06-20'), -- Low stock (<10)
(3, 'Azithromycin 250mg', 'Antibiotic', 'Bacterial infection treatment', 145.00, 0, '2027-08-01'), -- Out of stock (0)
(4, 'Vitamin C 500mg', 'Supplement', 'Immunity booster chewable tablets', 45.00, 95, '2028-01-10'),
(5, 'Omeprazole 20mg', 'Antacid', 'Acidity and heartburn relief', 60.00, 75, '2027-11-30'),
(6, 'Amoxicillin 500mg', 'Antibiotic', 'Broad-spectrum antibiotic', 110.00, 50, '2027-09-12'),
(7, 'Atorvastatin 10mg', 'Cardiology', 'Cholesterol management', 180.00, 60, '2028-03-15'),
(8, 'Metformin 500mg', 'Diabetes', 'Blood sugar control', 55.00, 140, '2028-02-28'),
(9, 'Ibuprofen 400mg', 'Anti-inflammatory', 'Pain and inflammation relief', 40.00, 85, '2027-07-19'),
(10, 'Pantoprazole 40mg', 'Antacid', 'Gastric reflux relief', 95.00, 65, '2027-12-05'),
(11, 'Losartan 50mg', 'Cardiology', 'Blood pressure management', 130.00, 45, '2028-04-10'),
(12, 'Montelukast 10mg', 'Respiratory', 'Asthma and allergic rhinitis', 150.00, 30, '2027-08-25'),
(13, 'Calcium + D3', 'Supplement', 'Bone health supplement', 120.00, 70, '2028-05-01'),
(14, 'Cough Syrup 100ml', 'Respiratory', 'Dry and wet cough relief', 85.00, 6, '2027-04-30'), -- Low stock (<10)
(15, 'ORS Sachet', 'Hydration', 'Electrolyte replenishment powder', 22.00, 200, '2028-06-15');

-- 5. Seed 10 Appointments (Mixed statuses across past and current dates)
INSERT INTO appointments (id, patient_id, doctor_id, appointment_date, slot_time, reason, status) VALUES
(1, 1, 1, '2026-11-28', '10:00:00', 'Routine heart checkup', 'COMPLETED'),
(2, 1, 5, '2026-11-15', '11:00:00', 'High fever and cold', 'COMPLETED'),
(3, 2, 1, '2026-12-02', '10:30:00', 'Chest tightness review', 'COMPLETED'),
(4, 3, 4, '2026-12-04', '11:30:00', 'Knee pain after running', 'COMPLETED'),
(5, 4, 2, '2026-12-05', '10:00:00', 'Skin rash on arm', 'CANCELLED'),
(6, 1, 1, '2026-12-07', '10:00:00', 'Follow-up ECG review', 'CONFIRMED'),
(7, 2, 5, '2026-12-07', '11:00:00', 'Seasonal flu symptoms', 'CONFIRMED'),
(8, 3, 1, '2026-12-07', '11:30:00', 'Blood pressure monitoring', 'CONFIRMED'),
(9, 4, 3, '2026-12-08', '09:30:00', 'Pediatric consultation', 'CONFIRMED'),
(10, 5, 6, '2026-12-09', '12:00:00', 'Recurring migraine headaches', 'CONFIRMED');

-- 6. Seed 3 Prescriptions & Items (Linked to Completed appointments)
INSERT INTO prescriptions (id, appointment_id, doctor_id, patient_id, notes) VALUES
(1, 1, 1, 1, 'Maintain low-sodium diet. Walk 30 mins daily. Review in 1 month.'),
(2, 2, 5, 1, 'Drink warm water. Complete full course of medicines.'),
(3, 3, 1, 2, 'Avoid heavy exertion for 1 week. Monitor BP morning and evening.');

INSERT INTO prescription_items (prescription_id, medicine_id, dose, frequency, duration, quantity) VALUES
(1, 7, '1 tab', 'Once at night', '30 days', 30),
(1, 4, '1 tab', 'Once daily', '15 days', 15),
(2, 1, '1 tab', 'Twice daily after food', '3 days', 6),
(2, 2, '1 tab', 'Once at night', '5 days', 5),
(3, 11, '1 tab', 'Once in morning', '15 days', 15),
(3, 10, '1 tab', 'Before breakfast', '10 days', 10);

-- 7. Seed 6 Lab Tests & 2 Sample Bookings
INSERT INTO lab_tests (id, name, description, price, turnaround_hours) VALUES
(1, 'Complete Blood Count (CBC)', 'Evaluates overall health and detects infections or anemia', 350.00, 12),
(2, 'Lipid Profile', 'Measures cholesterol and triglycerides for heart risk', 750.00, 24),
(3, 'HbA1c (Glycated Hemoglobin)', '3-month average blood sugar level check', 550.00, 12),
(4, 'Liver Function Test (LFT)', 'Checks liver enzymes, proteins, and bilirubin', 800.00, 24),
(5, 'Thyroid Profile (T3, T4, TSH)', 'Screens for thyroid hormone imbalances', 650.00, 24),
(6, 'Vitamin D (25-OH)', 'Measures Vitamin D deficiency levels', 1100.00, 36);

INSERT INTO lab_bookings (patient_id, lab_test_id, booking_date, status, report_url) VALUES
(1, 2, '2026-11-29', 'REPORT_READY', '/reports/sample_lipid_report.pdf'),
(2, 1, '2026-12-07', 'SAMPLE_COLLECTED', NULL);