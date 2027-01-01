import bcrypt from 'bcryptjs';
import pool from '../config/db.js';

// Fictional demo account for evaluators and local exploration
const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.local',
  password: 'SweetyDemo2027!',
};

function pad(value) {
  return String(value).padStart(2, '0');
}

function formatLocalDate(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

// Build realistic fictional readings for the previous full month and current month up to today
// Never inserts future dates.
function buildSampleReadings() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-12
  const currentDay = now.getDate();

  const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
  const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
  const daysInPrevMonth = new Date(
    Date.UTC(prevYear, prevMonth, 0)
  ).getUTCDate();

  // Reusable fictional reading templates covering all 4 meal slots
  // A few slots are intentionally omitted on selected days to show real chart gaps
  const prevMonthPlan = [
    { day: 1, slots: { 'Morning fasting': 92, 'After breakfast': 134, 'After lunch': 148, 'After dinner': 126 } },
    { day: 4, slots: { 'Morning fasting': 96, 'After breakfast': 142, 'After dinner': 132 } },
    { day: 7, slots: { 'Morning fasting': 89, 'After lunch': 154, 'After dinner': 129 } },
    { day: 10, slots: { 'Morning fasting': 95, 'After breakfast': 138, 'After lunch': 161, 'After dinner': 135 } },
    { day: 13, slots: { 'Morning fasting': 101, 'After breakfast': 149, 'After lunch': 158 } },
    { day: 16, slots: { 'Morning fasting': 94, 'After breakfast': 131, 'After lunch': 145, 'After dinner': 122 } },
    { day: 19, slots: { 'Morning fasting': 98, 'After dinner': 136 } },
    { day: 22, slots: { 'Morning fasting': 91, 'After breakfast': 129, 'After lunch': 150, 'After dinner': 128 } },
    { day: 25, slots: { 'Morning fasting': 103, 'After breakfast': 147, 'After lunch': 164, 'After dinner': 140 } },
    { day: 28, slots: { 'Morning fasting': 93, 'After breakfast': 136, 'After lunch': 152, 'After dinner': 130 } },
    { day: daysInPrevMonth, slots: { 'Morning fasting': 97, 'After lunch': 149, 'After dinner': 131 } },
  ];

  const readings = [];

  for (const entry of prevMonthPlan) {
    if (entry.day <= daysInPrevMonth) {
      const dateStr = formatLocalDate(prevYear, prevMonth, entry.day);
      for (const [time_slot, glucose_value] of Object.entries(entry.slots)) {
        readings.push({ reading_date: dateStr, time_slot, glucose_value });
      }
    }
  }

  // Current month: generate entries up to today only (never future dates)
  const currentMonthValues = [
    { 'Morning fasting': 94, 'After breakfast': 135, 'After lunch': 156, 'After dinner': 128 },
    { 'Morning fasting': 99, 'After breakfast': 141, 'After lunch': 162 },
    { 'Morning fasting': 92, 'After breakfast': 130, 'After dinner': 124 },
    { 'Morning fasting': 97, 'After lunch': 151, 'After dinner': 133 },
  ];

  const dayOffsets = new Set([1, currentDay]);
  for (let d = 1; d <= currentDay; d += 3) {
    dayOffsets.add(d);
  }

  const sortedDays = Array.from(dayOffsets)
    .filter((d) => d >= 1 && d <= currentDay)
    .sort((a, b) => a - b);

  sortedDays.forEach((day, index) => {
    const dateStr = formatLocalDate(currentYear, currentMonth, day);
    const template = currentMonthValues[index % currentMonthValues.length];
    for (const [time_slot, glucose_value] of Object.entries(template)) {
      readings.push({ reading_date: dateStr, time_slot, glucose_value });
    }
  });

  return readings;
}

async function seedDatabase() {
  if (!process.env.DB_PASSWORD) {
    console.error(
      'PostgreSQL password is not set. Copy server/.env.example to server/.env and set DB_PASSWORD.'
    );
    process.exitCode = 1;
    await pool.end();
    return;
  }

  try {
    // 1. Insert fictional demo user safely (never overwrites existing users)
    const passwordHash = await bcrypt.hash(DEMO_USER.password, 12);

    const insertUserResult = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );

    let demoUserId;
    let userCreated = false;

    if (insertUserResult.rows.length > 0) {
      demoUserId = insertUserResult.rows[0].id;
      userCreated = true;
    } else {
      const existingUser = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [DEMO_USER.email]
      );
      demoUserId = existingUser.rows[0].id;
    }

    // 2. Insert sample readings safely (ON CONFLICT prevents duplicates)
    const sampleReadings = buildSampleReadings();
    let insertedCount = 0;
    let skippedCount = 0;

    for (const reading of sampleReadings) {
      const result = await pool.query(
        `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
        [
          demoUserId,
          reading.reading_date,
          reading.time_slot,
          reading.glucose_value,
        ]
      );

      if (result.rowCount > 0) {
        insertedCount++;
      } else {
        skippedCount++;
      }
    }

    console.log('Seed completed safely!');
    console.log(
      `Demo account : ${DEMO_USER.email} (${userCreated ? 'created' : 'already existed'})`
    );
    console.log(`Demo password: ${DEMO_USER.password}`);
    console.log(`Inserted     : ${insertedCount} new reading(s)`);
    console.log(`Skipped      : ${skippedCount} existing reading(s)`);
  } catch (error) {
    console.error('Database seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedDatabase();
