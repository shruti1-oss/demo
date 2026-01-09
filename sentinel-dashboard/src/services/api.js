const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const apiClient = {
  // Auth endpoints
  register: async (email, password, role, name) => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role, name }),
    });
    return response.json();
  },

  login: async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return response.json();
  },

  logout: async (token) => {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getMe: async (token) => {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  // Test endpoints
  createTest: async (token, data) => {
    const response = await fetch(`${API_BASE_URL}/tests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  getTests: async (token) => {
    const response = await fetch(`${API_BASE_URL}/tests`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getTest: async (token, testId) => {
    const response = await fetch(`${API_BASE_URL}/tests/${testId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  startTest: async (token, testId) => {
    const response = await fetch(`${API_BASE_URL}/tests/${testId}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  endTest: async (token, testId) => {
    const response = await fetch(`${API_BASE_URL}/tests/${testId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getTestStats: async (token, testId) => {
    const response = await fetch(`${API_BASE_URL}/tests/${testId}/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  // Session endpoints
  joinTest: async (token, testId) => {
    const response = await fetch(`${API_BASE_URL}/tests/${testId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  startSession: async (token, sessionId) => {
    const response = await fetch(`${API_BASE_URL}/tests/session/${sessionId}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  endSession: async (token, sessionId) => {
    const response = await fetch(`${API_BASE_URL}/tests/session/${sessionId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  // Logs endpoints
  submitLog: async (token, data) => {
    const response = await fetch(`${API_BASE_URL}/logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  getSessionLogs: async (token, sessionId) => {
    const response = await fetch(`${API_BASE_URL}/logs/session/${sessionId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getTestLogs: async (token, testId) => {
    const response = await fetch(`${API_BASE_URL}/logs/test/${testId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  // Reports endpoints
  generateReport: async (token, sessionId) => {
    const response = await fetch(`${API_BASE_URL}/reports/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ sessionId }),
    });
    return response.json();
  },

  getReport: async (token, sessionId) => {
    const response = await fetch(`${API_BASE_URL}/reports/session/${sessionId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getTestReports: async (token, testId) => {
    const response = await fetch(`${API_BASE_URL}/reports/test/${testId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getReportStats: async (token, testId) => {
    const response = await fetch(`${API_BASE_URL}/reports/stats/${testId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },
};
