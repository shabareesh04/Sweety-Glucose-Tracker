-- Sweety – Blood Glucose Tracker
-- Fictional demo account (demo@sweety.local / SweetyDemo2027!) and sample readings
-- Idempotent: safe to run once on fresh databases without duplicating records.

INSERT INTO users (name, email, password)
VALUES (
  'Demo Patient',
  'demo@sweety.local',
  '$2b$12$wWEC1.xtRagts11ViWFzlONUi6RkRDQyslJB4dlOBq/L2ALl24YEK'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
SELECT u.id, v.reading_date::date, v.time_slot, v.glucose_value
FROM users u
CROSS JOIN (
  VALUES
    ('2026-12-01', 'Morning fasting', 92),
    ('2026-12-01', 'After breakfast', 134),
    ('2026-12-01', 'After lunch', 148),
    ('2026-12-01', 'After dinner', 126),
    ('2026-12-04', 'Morning fasting', 96),
    ('2026-12-04', 'After breakfast', 142),
    ('2026-12-04', 'After dinner', 132),
    ('2026-12-07', 'Morning fasting', 89),
    ('2026-12-07', 'After lunch', 154),
    ('2026-12-07', 'After dinner', 129),
    ('2026-12-10', 'Morning fasting', 95),
    ('2026-12-10', 'After breakfast', 138),
    ('2026-12-10', 'After lunch', 161),
    ('2026-12-10', 'After dinner', 135),
    ('2026-12-13', 'Morning fasting', 101),
    ('2026-12-13', 'After breakfast', 149),
    ('2026-12-13', 'After lunch', 158),
    ('2026-12-16', 'Morning fasting', 94),
    ('2026-12-16', 'After breakfast', 131),
    ('2026-12-16', 'After lunch', 145),
    ('2026-12-16', 'After dinner', 122),
    ('2026-12-19', 'Morning fasting', 98),
    ('2026-12-19', 'After dinner', 136),
    ('2026-12-22', 'Morning fasting', 91),
    ('2026-12-22', 'After breakfast', 129),
    ('2026-12-22', 'After lunch', 150),
    ('2026-12-22', 'After dinner', 128),
    ('2026-12-25', 'Morning fasting', 103),
    ('2026-12-25', 'After breakfast', 147),
    ('2026-12-25', 'After lunch', 164),
    ('2026-12-25', 'After dinner', 140),
    ('2026-12-28', 'Morning fasting', 93),
    ('2026-12-28', 'After breakfast', 136),
    ('2026-12-28', 'After lunch', 152),
    ('2026-12-28', 'After dinner', 130),
    ('2026-12-31', 'Morning fasting', 97),
    ('2026-12-31', 'After lunch', 149),
    ('2026-12-31', 'After dinner', 131),
    ('2027-01-01', 'Morning fasting', 94),
    ('2027-01-01', 'After breakfast', 135),
    ('2027-01-01', 'After lunch', 156),
    ('2027-01-01', 'After dinner', 128)
) AS v(reading_date, time_slot, glucose_value)
WHERE u.email = 'demo@sweety.local'
ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING;
