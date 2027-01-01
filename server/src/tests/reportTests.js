import pool from '../config/db.js';
import { calculateReportDateRange } from '../controllers/reportController.js';

const ROOT = 'http://localhost:5000/api';
const ts = Date.now();
const userA = {
  name: 'Report Test A',
  email: `report_test_a_${ts}@example.com`,
  password: 'ReportPassword123!',
};
const userB = {
  name: 'Report Test B',
  email: `report_test_b_${ts}@example.com`,
  password: 'ReportPassword123!',
};

let idA = null;
let idB = null;
let cookieA = '';
let cookieB = '';
let passed = 0;

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`);
  }
  passed++;
  console.log(`PASS: ${message}`);
}

async function reqJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const body = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, body };
}

async function runTests() {
  try {
    // --- 1. Pure date-range logic checks ---
    const dailyRange = calculateReportDateRange('2026-10-15', 'daily');
    assert(
      dailyRange.startDate === '2026-10-15' && dailyRange.endDate === '2026-10-15',
      'Date range: daily 2026-10-15 -> 2026-10-15'
    );

    const mtdRange = calculateReportDateRange('2026-10-15', 'month-to-date');
    assert(
      mtdRange.startDate === '2026-10-01' && mtdRange.endDate === '2026-10-15',
      'Date range: month-to-date 2026-10-15 -> 2026-10-01 to 2026-10-15'
    );

    const monthlyRange = calculateReportDateRange('2026-10-15', 'monthly');
    assert(
      monthlyRange.startDate === '2026-09-01' && monthlyRange.endDate === '2026-09-30',
      'Date range: monthly 2026-10-15 -> 2026-09-01 to 2026-09-30'
    );

    const janTransition = calculateReportDateRange('2027-01-15', 'monthly');
    assert(
      janTransition.startDate === '2026-12-01' && janTransition.endDate === '2026-12-31',
      'Date range: January rolls back to December of previous year'
    );

    const leapFeb = calculateReportDateRange('2024-03-10', 'monthly');
    assert(
      leapFeb.startDate === '2024-02-01' && leapFeb.endDate === '2024-02-29',
      'Date range: Leap year February 2024 ends on 2024-02-29'
    );

    const nonLeapFeb = calculateReportDateRange('2025-03-10', 'monthly');
    assert(
      nonLeapFeb.startDate === '2025-02-01' && nonLeapFeb.endDate === '2025-02-28',
      'Date range: Non-leap February 2025 ends on 2025-02-28'
    );

    // --- 2. Unauthenticated access ---
    const unauth = await reqJson(`${ROOT}/reports?date=2026-10-15&period=daily`);
    assert(unauth.status === 401, 'Unauthenticated GET /api/reports -> 401');

    // --- 3. Register and login two isolated test users ---
    const regA = await reqJson(`${ROOT}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userA),
    });
    idA = regA.body.user.id;
    const loginA = await reqJson(`${ROOT}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: userA.password }),
    });
    cookieA = loginA.headers.get('set-cookie').split(';')[0];

    const regB = await reqJson(`${ROOT}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userB),
    });
    idB = regB.body.user.id;
    const loginB = await reqJson(`${ROOT}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: userB.password }),
    });
    cookieB = loginB.headers.get('set-cookie').split(';')[0];

    const headersA = { 'Content-Type': 'application/json', Cookie: cookieA };
    const headersB = { 'Content-Type': 'application/json', Cookie: cookieB };

    // --- 4. Invalid dates and periods ---
    for (const url of [
      `${ROOT}/reports?date=2026-02-30&period=daily`,
      `${ROOT}/reports?date=15-10-2026&period=daily`,
      `${ROOT}/reports?period=daily`,
      `${ROOT}/reports?date=2026-10-15&period=yearly`,
      `${ROOT}/reports?date=2026-10-15`,
    ]) {
      const r = await reqJson(url, { headers: { Cookie: cookieA } });
      assert(r.status === 400, `Invalid query rejected -> 400 (${url.split('?')[1]})`);
    }

    // --- 5. Empty report ---
    const emptyDaily = await reqJson(`${ROOT}/reports?date=2026-05-10&period=daily`, {
      headers: { Cookie: cookieA },
    });
    assert(
      emptyDaily.status === 200 &&
        emptyDaily.body.total_readings === 0 &&
        emptyDaily.body.highest === null &&
        emptyDaily.body.lowest === null &&
        emptyDaily.body.average === null &&
        emptyDaily.body.readings.length === 0,
      'Empty report returns 0 total, null stats, and empty readings array'
    );

    // --- 6. Seed fictional readings for User A and User B ---
    const seedA = [
      // Daily 2026-10-15: (95 + 140 + 166) / 3 = 133.666... -> 133.7
      { reading_date: '2026-10-15', time_slot: 'Morning fasting', glucose_value: 95 },
      { reading_date: '2026-10-15', time_slot: 'After breakfast', glucose_value: 140 },
      { reading_date: '2026-10-15', time_slot: 'After lunch', glucose_value: 166 },
      // Earlier in Oct (included in MTD 2026-10-01..2026-10-15)
      { reading_date: '2026-10-01', time_slot: 'Morning fasting', glucose_value: 100 },
      // After Oct 15 (excluded from MTD 2026-10-15!)
      { reading_date: '2026-10-20', time_slot: 'Morning fasting', glucose_value: 250 },
      // September 2026 (included in Monthly report for 2026-10-15)
      { reading_date: '2026-09-01', time_slot: 'Morning fasting', glucose_value: 90 },
      { reading_date: '2026-09-30', time_slot: 'After dinner', glucose_value: 150 },
      // December 2026 (for Jan 2027 -> Dec 2026 transition)
      { reading_date: '2026-12-01', time_slot: 'Morning fasting', glucose_value: 102 },
      { reading_date: '2026-12-31', time_slot: 'After dinner', glucose_value: 148 },
      // Leap year February 2024
      { reading_date: '2024-02-29', time_slot: 'Morning fasting', glucose_value: 112 },
    ];

    const createdIdsA = {};
    for (const item of seedA) {
      const r = await reqJson(`${ROOT}/readings`, {
        method: 'POST',
        headers: headersA,
        body: JSON.stringify(item),
      });
      if (r.status !== 201) {
        throw new Error(`Seed A failed for ${item.reading_date} ${item.time_slot}: ${r.status}`);
      }
      createdIdsA[`${item.reading_date}_${item.time_slot}`] = r.body.reading.id;
    }

    // Seed User B reading on same date to verify strict user isolation
    await reqJson(`${ROOT}/readings`, {
      method: 'POST',
      headers: headersB,
      body: JSON.stringify({
        reading_date: '2026-10-15',
        time_slot: 'Morning fasting',
        glucose_value: 500,
      }),
    });

    // --- 7. Daily report & 1-decimal rounding ---
    const daily = await reqJson(`${ROOT}/reports?date=2026-10-15&period=daily`, {
      headers: { Cookie: cookieA },
    });
    assert(
      daily.status === 200 &&
        daily.body.start_date === '2026-10-15' &&
        daily.body.end_date === '2026-10-15' &&
        daily.body.total_readings === 3 &&
        daily.body.highest === 166 &&
        daily.body.lowest === 95 &&
        daily.body.average === 133.7 &&
        daily.body.readings.length === 3 &&
        daily.body.readings[0].time_slot === 'Morning fasting',
      `Daily report 2026-10-15: total=3, min=95, max=166, avg=133.7 (got ${daily.body.average})`
    );

    // --- 8. Month-to-date report (2026-10-01 to 2026-10-15, excludes Oct 20 & Sep) ---
    // Values: 100, 95, 140, 166 => total=4, min=95, max=166, avg=501/4=125.25 -> 125.3
    const mtd = await reqJson(`${ROOT}/reports?date=2026-10-15&period=month-to-date`, {
      headers: { Cookie: cookieA },
    });
    assert(
      mtd.status === 200 &&
        mtd.body.start_date === '2026-10-01' &&
        mtd.body.end_date === '2026-10-15' &&
        mtd.body.total_readings === 4 &&
        mtd.body.highest === 166 &&
        mtd.body.lowest === 95 &&
        mtd.body.average === 125.3,
      `MTD report 2026-10-15: total=4, min=95, max=166, avg=125.3 (got ${mtd.body.average})`
    );

    // --- 9. Monthly report (previous month: Sep 2026) ---
    const monthly = await reqJson(`${ROOT}/reports?date=2026-10-15&period=monthly`, {
      headers: { Cookie: cookieA },
    });
    assert(
      monthly.status === 200 &&
        monthly.body.start_date === '2026-09-01' &&
        monthly.body.end_date === '2026-09-30' &&
        monthly.body.total_readings === 2 &&
        monthly.body.highest === 150 &&
        monthly.body.lowest === 90 &&
        monthly.body.average === 120,
      `Monthly report 2026-10-15 -> Sep 2026: total=2, min=90, max=150, avg=120`
    );

    // --- 10. January -> December year transition ---
    const janMonthly = await reqJson(`${ROOT}/reports?date=2027-01-15&period=monthly`, {
      headers: { Cookie: cookieA },
    });
    assert(
      janMonthly.status === 200 &&
        janMonthly.body.start_date === '2026-12-01' &&
        janMonthly.body.end_date === '2026-12-31' &&
        janMonthly.body.total_readings === 2 &&
        janMonthly.body.average === 125,
      'January monthly report includes Dec 1–31 of previous year'
    );

    // --- 11. Leap year February 2024 ---
    const leapMonthly = await reqJson(`${ROOT}/reports?date=2024-03-10&period=monthly`, {
      headers: { Cookie: cookieA },
    });
    assert(
      leapMonthly.status === 200 &&
        leapMonthly.body.start_date === '2024-02-01' &&
        leapMonthly.body.end_date === '2024-02-29' &&
        leapMonthly.body.total_readings === 1 &&
        leapMonthly.body.readings[0].reading_date === '2024-02-29',
      'Leap year monthly report includes 2024-02-29'
    );

    // --- 12. User data isolation ---
    const userBReport = await reqJson(`${ROOT}/reports?date=2026-10-15&period=daily`, {
      headers: { Cookie: cookieB },
    });
    assert(
      userBReport.status === 200 &&
        userBReport.body.total_readings === 1 &&
        userBReport.body.highest === 500 &&
        userBReport.body.lowest === 500,
      'User B report only includes User B reading (isolated from User A)'
    );

    // --- 13. Updated reading reflected immediately in report ---
    const fastingId = createdIdsA['2026-10-15_Morning fasting'];
    await reqJson(`${ROOT}/readings/${fastingId}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ glucose_value: 110 }),
    });
    const afterUpdate = await reqJson(`${ROOT}/reports?date=2026-10-15&period=daily`, {
      headers: { Cookie: cookieA },
    });
    // (110 + 140 + 166) / 3 = 416 / 3 = 138.666... -> 138.7
    assert(
      afterUpdate.body.lowest === 110 && afterUpdate.body.average === 138.7,
      `Updated reading reflected in daily report (min=110, avg=138.7, got ${afterUpdate.body.average})`
    );

    // --- 14. Deleted reading reflected immediately in report ---
    const lunchId = createdIdsA['2026-10-15_After lunch'];
    await reqJson(`${ROOT}/readings/${lunchId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    const afterDelete = await reqJson(`${ROOT}/reports?date=2026-10-15&period=daily`, {
      headers: { Cookie: cookieA },
    });
    // (110 + 140) / 2 = 125
    assert(
      afterDelete.body.total_readings === 2 &&
        afterDelete.body.highest === 140 &&
        afterDelete.body.lowest === 110 &&
        afterDelete.body.average === 125,
      'Deleted reading reflected in daily report (total=2, min=110, max=140, avg=125)'
    );

    console.log(`\nALL ${passed} REPORT API TESTS PASSED!`);
  } finally {
    // Clean up ONLY temporary test users (cascades readings) and sessions
    for (const uid of [idA, idB]) {
      if (uid) {
        await pool.query(`DELETE FROM "session" WHERE (sess->>'userId')::int = $1`, [uid]);
        await pool.query(`DELETE FROM users WHERE id = $1`, [uid]);
      }
    }
    console.log('Cleaned up temporary report test users, readings, and sessions.');
    await pool.end();
  }
}

runTests().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
