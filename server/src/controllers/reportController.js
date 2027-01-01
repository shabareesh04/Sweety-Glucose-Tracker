import pool from '../config/db.js';

const ALLOWED_PERIODS = ['daily', 'month-to-date', 'monthly'];

// Pad a number to 2 digits (e.g., 9 -> "09")
function pad(value) {
  return String(value).padStart(2, '0');
}

// Validate strict YYYY-MM-DD real calendar date
function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

// Calculate exact [startDate, endDate] strings for the requested period
// Uses pure calendar math (no timezone shift issues)
export function calculateReportDateRange(dateString, period) {
  const [year, month] = dateString.split('-').map(Number);

  if (period === 'daily') {
    return { startDate: dateString, endDate: dateString };
  }

  if (period === 'month-to-date') {
    return {
      startDate: `${year}-${pad(month)}-01`,
      endDate: dateString,
    };
  }

  // Monthly = full previous calendar month
  // January (month === 1) rolls back to December of the previous year
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  // Day 0 of (prevMonth) in JS Date.UTC gives the last day of prevMonth
  // (automatically handles 28, 29 in leap years, 30, and 31 days)
  const lastDayOfPrevMonth = new Date(
    Date.UTC(prevYear, prevMonth, 0)
  ).getUTCDate();

  return {
    startDate: `${prevYear}-${pad(prevMonth)}-01`,
    endDate: `${prevYear}-${pad(prevMonth)}-${pad(lastDayOfPrevMonth)}`,
  };
}

// GET /api/reports?date=YYYY-MM-DD&period=daily|month-to-date|monthly
export async function getReport(req, res) {
  const userId = req.session.userId;
  const { date, period } = req.query;

  if (!isValidDateString(date)) {
    return res.status(400).json({
      message: 'Provide a valid date query parameter in YYYY-MM-DD format',
    });
  }

  if (typeof period !== 'string' || !ALLOWED_PERIODS.includes(period)) {
    return res.status(400).json({
      message: `period must be one of: ${ALLOWED_PERIODS.join(', ')}`,
    });
  }

  const { startDate, endDate } = calculateReportDateRange(date, period);

  const slotOrderCase = `
    CASE time_slot
      WHEN 'Morning fasting' THEN 1
      WHEN 'After breakfast' THEN 2
      WHEN 'After lunch' THEN 3
      WHEN 'After dinner' THEN 4
      ELSE 5
    END
  `;

  try {
    // 1. Aggregate summary calculated across ALL individual readings in PostgreSQL
    const summaryResult = await pool.query(
      `SELECT
         COUNT(*)::int AS total_readings,
         MAX(glucose_value)::int AS highest,
         MIN(glucose_value)::int AS lowest,
         ROUND(AVG(glucose_value)::numeric, 1)::float AS average
       FROM readings
       WHERE user_id = $1
         AND reading_date >= $2
         AND reading_date <= $3`,
      [userId, startDate, endDate]
    );

    const summary = summaryResult.rows[0];

    // 2. Fetch individual readings in chronological and meal-slot order
    const readingsResult = await pool.query(
      `SELECT
         id,
         user_id,
         TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
         time_slot,
         glucose_value,
         created_at
       FROM readings
       WHERE user_id = $1
         AND reading_date >= $2
         AND reading_date <= $3
       ORDER BY reading_date ASC, ${slotOrderCase} ASC`,
      [userId, startDate, endDate]
    );

    return res.status(200).json({
      period,
      selected_date: date,
      start_date: startDate,
      end_date: endDate,
      total_readings: summary.total_readings,
      highest: summary.highest,
      lowest: summary.lowest,
      average: summary.average,
      readings: readingsResult.rows,
    });
  } catch (error) {
    console.error('Generating report failed', error.code);
    return res.status(500).json({
      message: 'Could not generate report',
    });
  }
}
