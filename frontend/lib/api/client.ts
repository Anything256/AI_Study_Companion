// lib/api/client.ts
import axios from 'axios';
import { auth } from '@/lib/auth/firebase';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Request interceptor - attach auth token
apiClient.interceptors.request.use(async (config) => {
  try {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('Could not get auth token:', err);
  }
  return config;
});

// Response interceptor - handle errors
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
      window.location.href = '/auth/login';
    }
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────────
// API FUNCTIONS
// ─────────────────────────────────────────────────────────────────

// Documents
export const documentsApi = {
  list: (params?: any) => apiClient.get('/documents', { params }).then(r => r.data),
  get: (id: string) => apiClient.get(`/documents/${id}`).then(r => r.data),
  upload: (formData: FormData) => apiClient.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data),
  delete: (id: string) => apiClient.delete(`/documents/${id}`).then(r => r.data),
};

// Chat
export const chatApi = {
  getSessions: () => apiClient.get('/chat/sessions').then(r => r.data),
  createSession: (data: any) => apiClient.post('/chat/sessions', data).then(r => r.data),
  getMessages: (sessionId: string) => apiClient.get(`/chat/sessions/${sessionId}/messages`).then(r => r.data),
  deleteSession: (sessionId: string) => apiClient.delete(`/chat/sessions/${sessionId}`).then(r => r.data),
  solveDoubt: (data: any) => apiClient.post('/chat/doubt', data).then(r => r.data),
  
  // Streaming
  sendMessageStream: async (sessionId: string, content: string, explainMode: string, onChunk: (chunk: string) => void, onDone: () => void) => {
    const user = auth.currentUser;
    const token = user ? await user.getIdToken() : '';
    
    const response = await fetch(`${API_URL}/chat/sessions/${sessionId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ content, explainMode }),
    });

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) return;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n\n').filter(Boolean);
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.delta) onChunk(data.delta);
            if (data.done) onDone();
          } catch {}
        }
      }
    }
  }
};

// Summaries
export const summariesApi = {
  create: (documentId: string) => apiClient.post('/summaries', { documentId }).then(r => r.data),
  get: (documentId: string) => apiClient.get(`/summaries/${documentId}`).then(r => r.data),
};

// Flashcards
export const flashcardsApi = {
  getSets: () => apiClient.get('/flashcards').then(r => r.data),
  getSet: (id: string) => apiClient.get(`/flashcards/${id}`).then(r => r.data),
  generate: (data: any) => apiClient.post('/flashcards/generate', data).then(r => r.data),
  getCards: (setId: string, mode?: string) => apiClient.get(`/flashcards/${setId}/cards`, { params: { mode } }).then(r => r.data),
  review: (setId: string, cardId: string, quality: number) => 
    apiClient.post(`/flashcards/${setId}/cards/${cardId}/review`, { quality }).then(r => r.data),
  createManual: (setId: string, data: any) => apiClient.post(`/flashcards/${setId}/cards`, data).then(r => r.data),
};

// Quizzes
export const quizzesApi = {
  list: () => apiClient.get('/quizzes').then(r => r.data),
  get: (id: string) => apiClient.get(`/quizzes/${id}`).then(r => r.data),
  generate: (data: any) => apiClient.post('/quizzes/generate', data).then(r => r.data),
  submit: (quizId: string, data: any) => apiClient.post(`/quizzes/${quizId}/submit`, data).then(r => r.data),
};

// Study Planner
export const plannerApi = {
  getPlans: () => apiClient.get('/planner').then(r => r.data),
  getPlan: (id: string) => apiClient.get(`/planner/${id}`).then(r => r.data),
  generate: (data: any) => apiClient.post('/planner/generate', data).then(r => r.data),
  completeSession: (sessionId: string) => apiClient.patch(`/planner/sessions/${sessionId}/complete`).then(r => r.data),
};

// Search
export const searchApi = {
  semantic: (query: string, documentIds?: string[]) => 
    apiClient.post('/search/semantic', { query, documentIds }).then(r => r.data),
};

// User
export const userApi = {
  getProfile: () => apiClient.get('/users/me').then(r => r.data),
  updateProfile: (data: any) => apiClient.patch('/users/me', data).then(r => r.data),
  getStats: () => apiClient.get('/users/me/stats').then(r => r.data),
};
