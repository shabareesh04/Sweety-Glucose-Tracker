import { getLocalTodayString, isValidDateString } from './dateUtils.js';

// The four daily glucose reading slots stored in PostgreSQL
export const TIME_SLOTS = [
  'Morning fasting',
  'After breakfast',
  'After lunch',
  'After dinner',
];

// Friendly display label matching the UI design (keeps DB value canonical)
export function formatSlotLabel(slot) {
  if (slot === 'Morning fasting') return 'Morning (fasting)';
  return slot || '';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns UTF-8 byte length (matches Node's Buffer.byteLength for bcrypt's 72-byte limit)
function getUtf8ByteLength(text) {
  return new TextEncoder().encode(text).length;
}

// Validate registration form fields to match backend rules
export function validateRegistration({ name, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Name must be 100 characters or fewer.';
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (trimmedEmail.length > 255 || !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (!password.trim() || password.length < 12) {
    errors.password = 'Password must be at least 12 characters.';
  } else if (getUtf8ByteLength(password) > 72) {
    errors.password = 'Password must be at most 72 bytes.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

// Validate login form fields
export function validateLogin({ email, password }) {
  const errors = {};
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (trimmedEmail.length > 255 || !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return errors;
}

// Validate reading modal form fields
export function validateReading({ reading_date, time_slot, glucose_value }) {
  const errors = {};

  if (!isValidDateString(reading_date)) {
    errors.reading_date = 'Please choose a valid date.';
  } else if (reading_date > getLocalTodayString()) {
    errors.reading_date = 'Future dates are not allowed.';
  }

  if (!TIME_SLOTS.includes(time_slot)) {
    errors.time_slot = 'Please select one of the four daily time slots.';
  }

  const rawValue = String(glucose_value ?? '').trim();
  if (!rawValue) {
    errors.glucose_value = 'Glucose value is required.';
  } else if (!/^\d+$/.test(rawValue)) {
    errors.glucose_value = 'Enter a whole number between 40 and 600.';
  } else {
    const numericValue = Number(rawValue);
    if (numericValue < 40 || numericValue > 600) {
      errors.glucose_value = 'Glucose value must be between 40 and 600 mg/dL.';
    }
  }

  return errors;
}
