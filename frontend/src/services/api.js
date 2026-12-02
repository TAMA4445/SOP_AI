// API service helper untuk SOP-GPT Backend
const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('sop_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('sop_token', token);
  } else {
    localStorage.removeItem('sop_token');
  }
}

export function getStoredUser() {
  const user = localStorage.getItem('sop_user');
  return user ? JSON.parse(user) : null;
}

export function setStoredUser(user) {
  if (user) {
    localStorage.setItem('sop_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('sop_user');
  }
}

async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `HTTP error ${res.status}`);
    }
    return { data, error: null };
  } catch (err) {
    return { data: null, error: err.message || 'Gagal menghubungi server' };
  }
}

export const api = {
  // 0. Health
  async getHealth() {
    return request('/health');
  },

  // 1. Auth
  async login(username, password) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  async getMe() {
    return request('/auth/me');
  },

  // 2. Chat
  async sendMessage(question, sessionId = null) {
    return request('/chat', {
      method: 'POST',
      body: JSON.stringify({ question, session_id: sessionId }),
    });
  },

  async getSessions() {
    return request('/chat/sessions');
  },

  async deleteSession(sessionId) {
    return request(`/chat/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },

  async getHistory(sessionId) {
    return request(`/chat/history?session_id=${encodeURIComponent(sessionId)}`);
  },

  // 3. Feedback
  async sendFeedback(messageId, rating, comment = '') {
    return request('/feedback', {
      method: 'POST',
      body: JSON.stringify({ message_id: messageId, rating, comment }),
    });
  },

  // 4. Dokumen & Stats
  async getDocuments() {
    return request('/documents');
  },

  async uploadDocument(file) {
    const form = new FormData();
    form.append('file', file);
    return request('/documents', {
      method: 'POST',
      body: form,
    });
  },

  async deleteDocument(docId) {
    return request(`/documents/${encodeURIComponent(docId)}`, {
      method: 'DELETE',
    });
  },

  async getStats() {
    return request('/stats');
  },

  // 5. Machine Learning — Analisis Risiko Insiden K3
  async analyzeIncident(description) {
    return request('/incidents/analyze', {
      method: 'POST',
      body: JSON.stringify({ description }),
    });
  },

  async getIncidents() {
    return request('/incidents');
  },

  async getMlInsights() {
    return request('/ml/insights');
  },

  async classifyTopic(text) {
    return request('/ml/classify-topic', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  // 6. Computer Vision — Inspeksi APD K3
  async detectVisionFile(file) {
    const form = new FormData();
    form.append('file', file);
    return request('/vision/detect', {
      method: 'POST',
      body: form,
    });
  },

  async detectVisionBase64(imageDataUrl, save = true) {
    return request('/vision/detect', {
      method: 'POST',
      body: JSON.stringify({ image: imageDataUrl, save }),
    });
  },

  async getVisionHistory() {
    return request('/vision/history');
  },
};
