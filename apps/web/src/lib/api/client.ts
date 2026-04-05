import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

export interface ApiError {
  message: string
  statusCode: number
  error?: string
}

class ApiClient {
  private client: AxiosInstance
  private accessToken: string | null = null

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true,
    })

    this.setupInterceptors()
  }

  private setupInterceptors() {
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError<ApiError>) => {
        if (error.response?.status === 401) {
          this.clearToken()
          if (typeof window !== 'undefined') {
            window.location.href = '/auth/login'
          }
        }
        return Promise.reject(this.normalizeError(error))
      }
    )
  }

  private normalizeError(error: AxiosError<ApiError>): ApiError {
    if (error.response?.data) {
      return {
        message: error.response.data.message || 'An error occurred',
        statusCode: error.response.status,
        error: error.response.data.error,
      }
    }
    return {
      message: error.message || 'Network error',
      statusCode: 0,
      error: 'NETWORK_ERROR',
    }
  }

  setToken(token: string) {
    this.accessToken = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('authToken', token)
    }
  }

  clearToken() {
    this.accessToken = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken')
    }
  }

  loadToken() {
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('authToken')
    }
  }

  getToken(): string | null {
    return this.accessToken
  }

  private unwrapResponse<T>(responseData: any): T {
    // Backend wraps responses in {success, data} format
    if (responseData && typeof responseData === 'object' && 'success' in responseData && 'data' in responseData) {
      return responseData.data as T
    }
    return responseData as T
  }

  async get<T>(url: string, params?: Record<string, any>, headers?: Record<string, string>): Promise<T> {
    const response = await this.client.get<T>(url, { params, headers })
    return this.unwrapResponse<T>(response.data)
  }

  async post<T>(url: string, data?: any, headers?: Record<string, string>): Promise<T> {
    const response = await this.client.post<T>(url, data, { headers })
    return this.unwrapResponse<T>(response.data)
  }

  async put<T>(url: string, data?: any, headers?: Record<string, string>): Promise<T> {
    const response = await this.client.put<T>(url, data, { headers })
    return this.unwrapResponse<T>(response.data)
  }

  async patch<T>(url: string, data?: any, headers?: Record<string, string>): Promise<T> {
    const response = await this.client.patch<T>(url, data, { headers })
    return this.unwrapResponse<T>(response.data)
  }

  async delete<T>(url: string, headers?: Record<string, string>): Promise<T> {
    const response = await this.client.delete<T>(url, { headers })
    return this.unwrapResponse<T>(response.data)
  }
}

export const apiClient = new ApiClient()
export default apiClient
