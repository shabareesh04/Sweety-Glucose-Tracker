import pool from '../config/db.js';

// Allowed daily reading time slots (maximum 4 per day)
const ALLOWED_TIME_SLOTS = [
  'Morning fasting',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const MAX_READINGS_PER_DAY = 4;

// Return today's date in local YYYY-MM-DD format (avoids UTC offset bugs)
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Validate that a date string is a real YYYY-MM-DD calendar date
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

// Normalize a time slot string to its canonical allowed label
function normalizeTimeSlot(value) {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().toLowerCase();
  return (
    ALLOWED_TIME_SLOTS.find((slot) => slot.toLowerCase() === cleaned) || null
  );
}

// Validate that glucose value is an integer between 40 and 600 inclusive
function isValidGlucoseValue(value) {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 40 &&
    value <= 600
  );
}

// Parse a route :id param into a positive integer, or null if invalid
function parseReadingId(rawId) {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// Shared SELECT column list (formats DATE as YYYY-MM-DD to avoid timezone shifts)
const READING_COLUMNS = `
  id,
  user_id,
  TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
  time_slot,
  glucose_value,
  created_at
`;

// POST /api/readings - Add a new glucose reading for the logged-in user
export async function createReading(req, res) {
  // Always get user ID from the verified session, never from req.body
  const userId = req.session.userId;
  const { reading_date, time_slot, glucose_value } = req.body ?? {};

  // Validate reading_date
  if (!isValidDateString(reading_date)) {
    return res.status(400).json({
      message: 'Enter a valid reading_date in YYYY-MM-DD format',
    });
  }

  if (reading_date > getTodayDateString()) {
    return res.status(400).json({
      message: 'Future dates are not allowed',
    });
  }

  // Validate time_slot
  const normalizedSlot = normalizeTimeSlot(time_slot);
  if (!normalizedSlot) {
    return res.status(400).json({
      message: `time_slot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  // Validate glucose_value
  if (!isValidGlucoseValue(glucose_value)) {
    return res.status(400).json({
      message: 'glucose_value must be an integer between 40 and 600',
    });
  }

  try {
    // Check for duplicate slot first, then enforce max 4 readings per day
    const existingResult = await pool.query(
      `SELECT time_slot
       FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [userId, reading_date]
    );

    const hasDuplicate = existingResult.rows.some(
      (row) => row.time_slot === normalizedSlot
    );

    if (hasDuplicate) {
      return res.status(409).json({
        message: `A reading for ${reading_date} (${normalizedSlot}) already exists`,
      });
    }

    if (existingResult.rows.length >= MAX_READINGS_PER_DAY) {
      return res.status(400).json({
        message: 'Maximum of 4 readings allowed per day',
      });
    }

    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_COLUMNS}`,
      [userId, reading_date, normalizedSlot, glucose_value]
    );

    return res.status(201).json({
      message: 'Reading added successfully',
      reading: result.rows[0],
    });
  } catch (error) {
    // 23505 = unique_violation (handles race-condition duplicates safely)
    if (error.code === '23505') {
      return res.status(409).json({
        message: `A reading for ${reading_date} (${normalizedSlot}) already exists`,
      });
    }

    // 23514 = check_violation (glucose range constraint fallback)
    if (error.code === '23514') {
      return res.status(400).json({
        message: 'glucose_value must be an integer between 40 and 600',
      });
    }

    console.error('Creating reading failed', error.code);
    return res.status(500).json({
      message: 'Could not save reading',
    });
  }
}

// GET /api/readings - Get the logged-in user's readings (optional ?date=YYYY-MM-DD)
export async function getReadings(req, res) {
  const userId = req.session.userId;
  const { date } = req.query;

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
    let query = `
      SELECT ${READING_COLUMNS}
      FROM readings
      WHERE user_id = $1
    `;
    const params = [userId];

    if (date !== undefined) {
      if (!isValidDateString(date)) {
        return res.status(400).json({
          message: 'Enter a valid date query parameter in YYYY-MM-DD format',
        });
      }
      query += ' AND reading_date = $2';
      params.push(date);
    }

    query += ` ORDER BY reading_date DESC, ${slotOrderCase} ASC`;

    const result = await pool.query(query, params);

    return res.status(200).json({
      readings: result.rows,
    });
  } catch (error) {
    console.error('Fetching readings failed', error.code);
    return res.status(500).json({
      message: 'Could not fetch readings',
    });
  }
}

// PUT /api/readings/:id - Update a reading owned by the logged-in user
export async function updateReading(req, res) {
  const userId = req.session.userId;
  const readingId = parseReadingId(req.params.id);

  if (!readingId) {
    return res.status(400).json({
      message: 'Invalid reading ID',
    });
  }

  const { reading_date, time_slot, glucose_value } = req.body ?? {};
  const hasDate = reading_date !== undefined;
  const hasSlot = time_slot !== undefined;
  const hasGlucose = glucose_value !== undefined;

  if (!hasDate && !hasSlot && !hasGlucose) {
    return res.status(400).json({
      message:
        'Provide at least one field to update: reading_date, time_slot, or glucose_value',
    });
  }

  const updates = [];
  const params = [];

  if (hasDate) {
    if (!isValidDateString(reading_date)) {
      return res.status(400).json({
        message: 'Enter a valid reading_date in YYYY-MM-DD format',
      });
    }
    if (reading_date > getTodayDateString()) {
      return res.status(400).json({
        message: 'Future dates are not allowed',
      });
    }
    params.push(reading_date);
    updates.push(`reading_date = $${params.length}`);
  }

  if (hasSlot) {
    const normalizedSlot = normalizeTimeSlot(time_slot);
    if (!normalizedSlot) {
      return res.status(400).json({
        message: `time_slot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
      });
    }
    params.push(normalizedSlot);
    updates.push(`time_slot = $${params.length}`);
  }

  if (hasGlucose) {
    if (!isValidGlucoseValue(glucose_value)) {
      return res.status(400).json({
        message: 'glucose_value must be an integer between 40 and 600',
      });
    }
    params.push(glucose_value);
    updates.push(`glucose_value = $${params.length}`);
  }

  try {
    // Only update if both id and user_id match (prevents editing other users' data)
    params.push(readingId, userId);
    const idParam = params.length - 1;
    const userParam = params.length;

    const result = await pool.query(
      `UPDATE readings
       SET ${updates.join(', ')}
       WHERE id = $${idParam} AND user_id = $${userParam}
       RETURNING ${READING_COLUMNS}`,
      params
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'Reading not found',
      });
    }

    return res.status(200).json({
      message: 'Reading updated successfully',
      reading: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A reading for this date and time slot already exists',
      });
    }

    if (error.code === '23514') {
      return res.status(400).json({
        message: 'glucose_value must be an integer between 40 and 600',
      });
    }

    console.error('Updating reading failed', error.code);
    return res.status(500).json({
      message: 'Could not update reading',
    });
  }
}

// DELETE /api/readings/:id - Delete a reading owned by the logged-in user
export async function deleteReading(req, res) {
  const userId = req.session.userId;
  const readingId = parseReadingId(req.params.id);

  if (!readingId) {
    return res.status(400).json({
      message: 'Invalid reading ID',
    });
  }

  try {
    // Only delete if both id and user_id match (prevents deleting other users' data)
    const result = await pool.query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING ${READING_COLUMNS}`,
      [readingId, userId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'Reading not found',
      });
    }

    return res.status(200).json({
      message: 'Reading deleted successfully',
      reading: result.rows[0],
    });
  } catch (error) {
    console.error('Deleting reading failed', error.code);
    return res.status(500).json({
      message: 'Could not delete reading',
    });
  }
}
