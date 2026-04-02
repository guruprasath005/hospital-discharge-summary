import axios, { AxiosError } from 'axios';
import toast from 'react-hot-toast';

// API base URL from environment
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for error handling
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data as any;

      // Handle specific error cases
      switch (status) {
        case 400:
          toast.error(data?.detail || 'Invalid request');
          break;
        case 404:
          toast.error(data?.detail || 'Resource not found');
          break;
        case 422:
          toast.error(data?.detail || 'Validation error');
          break;
        case 500:
          toast.error(data?.detail || 'Server error');
          break;
        default:
          toast.error(data?.detail || 'An error occurred');
      }
    } else if (error.request) {
      // Network error
      toast.error('Network error. Please check your connection');
    } else {
      toast.error('An unexpected error occurred');
    }
    return Promise.reject(error);
  }
);

// Types
export interface Document {
  id: number;
  title: string;
  content: string;
  file_path?: string;
  file_type?: string;
  file_size?: number;
  content_preview?: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentListResponse {
  total: number;
  documents: Document[];
}

export interface DocumentStats {
  total_documents: number;
  unique_terms: number;
  avg_document_length: number;
  min_document_length: number;
  max_document_length: number;
  index_size: Record<string, any>;
}

export interface SearchResult {
  document_id: number;
  score: number;
  score_percentage: number;
  query_terms: string[];
  matched_terms: string[];
  snippet?: string;  // HTML snippet with <mark> tags for highlighted query terms
  document?: Document;
}

export interface SearchResponse {
  query: string;
  total_results: number;
  results: SearchResult[];
}

export interface SuggestionResponse {
  original_query: string;
  suggestions: string[];
}

export interface RelatedDocumentsResponse {
  source_document_id: number;
  related_documents: {
    document_id: number;
    similarity_score: number;
  }[];
}

export interface MessageResponse {
  message: string;
  status?: string;
}

export interface HealthResponse {
  status: string;
  version: string;
  database: string;
  index: {
    is_fitted: boolean;
    document_count: number;
    vocabulary_size: number;
    index_size: Record<string, any>;
    top_k: number;
    min_score: number;
  };
  configuration: {
    app_name: string;
    version: string;
    api_prefix: string;
    debug: boolean;
  };
}

// Documents API
export const documentsApi = {
  getAll: async (skip = 0, limit = 100): Promise<DocumentListResponse> => {
    const response = await api.get<DocumentListResponse>(
      `/documents?skip=${skip}&limit=${limit}`
    );
    return response.data;
  },

  getById: async (id: number): Promise<Document> => {
    const response = await api.get<Document>(`/documents/${id}`);
    return response.data;
  },

  create: async (data: FormData): Promise<Document> => {
    const response = await api.post<Document>('/documents/', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    toast.success('Document created successfully');
    return response.data;
  },

  update: async (id: number, data: any): Promise<Document> => {
    const response = await api.put<Document>(`/documents/${id}`, data);
    toast.success('Document updated successfully');
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/documents/${id}`);
    toast.success('Document deleted successfully');
  },

  getStats: async (): Promise<DocumentStats> => {
    const response = await api.get<DocumentStats>('/documents/stats');
    return response.data;
  },

  reindex: async (force = false): Promise<MessageResponse> => {
    const response = await api.post<MessageResponse>('/documents/reindex', { force });
    return response.data;
  },

  batchCreate: async (documents: { title: string; content: string }[]): Promise<DocumentListResponse> => {
    const response = await api.post<DocumentListResponse>('/documents/batch', { documents });
    toast.success(`${documents.length} documents created`);
    return response.data;
  },

  searchByDocumentId: async (id: number): Promise<DocumentListResponse> => {
    const response = await api.get<DocumentListResponse>(`/documents/search/${id}`);
    return response.data;
  },
};

// Search API
export const searchApi = {
  query: async (query: string, topK?: number, operator?: string, generateSnippets = true): Promise<SearchResponse> => {
    const params: Record<string, unknown> = { query, generate_snippets: generateSnippets };
    if (topK) params.top_k = topK;
    if (operator) params.operator = operator;

    const response = await api.post<SearchResponse>('/search/query', params);
    return response.data;
  },

  suggest: async (query: string, numSuggestions = 5): Promise<SuggestionResponse> => {
    const response = await api.get<SuggestionResponse>(
      `/search/suggest?query=${encodeURIComponent(query)}&num_suggestions=${numSuggestions}`
    );
    return response.data;
  },

  getRelated: async (id: number, topK = 5): Promise<RelatedDocumentsResponse> => {
    const response = await api.get<RelatedDocumentsResponse>(
      `/search/related/${id}?top_k=${topK}`
    );
    return response.data;
  },

  batch: async (queries: string[]): Promise<{ total_queries: number; results: SearchResponse[] }> => {
    const response = await api.post<{ total_queries: number; results: SearchResponse[] }>(
      '/search/batch',
      { queries }
    );
    return response.data;
  },

  getHealth: async (): Promise<HealthResponse> => {
    const response = await api.get<HealthResponse>('/search/health');
    return response.data;
  },

  explain: async (id: number, query: string): Promise<any> => {
    const response = await api.get(`/search/explain/${id}?query=${encodeURIComponent(query)}`);
    return response.data;
  },

  getSnippets: async (id: number, query: string): Promise<any> => {
    const response = await api.get(`/search/snippets/${id}?query=${encodeURIComponent(query)}`);
    return response.data;
  },
};

// Root URL (health/config are at /, not /api/v1)
const ROOT_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/api\/v1\/?$/, '');

// Health API
export const healthApi = {
  check: async (): Promise<HealthResponse> => {
    const response = await api.get<HealthResponse>('/health', { baseURL: ROOT_URL });
    return response.data;
  },

  getConfig: async (): Promise<any> => {
    const response = await api.get<any>('/config', { baseURL: ROOT_URL });
    return response.data;
  },
};

// Error handling utilities
export const handleApiError = (error: any, context = 'Operation') => {
  console.error(`${context} error:`, error);
  if (error?.response?.data) {
    const message = error.response.data.detail || error.response.data.message || 'An error occurred';
    toast.error(message);
  } else {
    toast.error('An unexpected error occurred');
  }
};

export default api;
