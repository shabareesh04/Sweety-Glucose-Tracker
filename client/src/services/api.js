// Base URL for the Express backend API
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Custom error class so components can read HTTP status codes (e.g., 401, 409)
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Reusable fetch helper that always sends session cookies (credentials: 'include')
async function request(endpoint, options = {}) {
  const config = {
    method: options.method || 'GET',
    credentials: 'include', // Sends and receives HttpOnly session cookies
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  };

  if (options.body !== undefined) {
    config.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please make sure the backend is running on port 5000.',
      0
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      data.message || 'Something went wrong. Please try again.',
      response.status
    );
  }

  return data;
}

// Authentication API helpers
export const authApi = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
};

// Blood glucose readings API helpers
export const readingsApi = {
  getAll: () => request('/readings'),
  getByDate: (date) =>
    request(`/readings?date=${encodeURIComponent(date)}`),
  create: (payload) =>
    request('/readings', { method: 'POST', body: payload }),
  update: (id, payload) =>
    request(`/readings/${id}`, { method: 'PUT', body: payload }),
  remove: (id) =>
    request(`/readings/${id}`, { method: 'DELETE' }),
};

// Reports API helper
export const reportsApi = {
  getReport: (date, period) =>
    request(
      `/reports?date=${encodeURIComponent(date)}&period=${encodeURIComponent(period)}`
    ),
};
