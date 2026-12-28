import type { IApiSuccessResponse } from './http-response.interface'

export interface IHttpRequestConfig {
  params?: Record<string, unknown>
  headers?: Record<string, string>
  signal?: AbortSignal
  onUploadProgress?: (event: { loaded: number; total?: number }) => void
  /** Suppress automatic success/error toasts for this request */
  silent?: boolean
  /** Suppress only the automatic success toast; errors still surface */
  silentSuccess?: boolean
  /**
   * A 401 is the answer itself, not an expired session: no renewal is tried. For requests that
   * check credentials (signing in), where a 401 means "wrong email or password".
   */
  skipAuthRetry?: boolean
  /** Milliseconds before the request gives up; unset keeps the area default. */
  timeout?: number
  /** Request body for methods that otherwise take no data argument, e.g. DELETE */
  data?: unknown
}

export interface IHttpHandler {
  get<T>(url: string, config?: IHttpRequestConfig): Promise<IApiSuccessResponse<T>>
  post<T>(url: string, data?: unknown, config?: IHttpRequestConfig): Promise<IApiSuccessResponse<T>>
  put<T>(url: string, data?: unknown, config?: IHttpRequestConfig): Promise<IApiSuccessResponse<T>>
  patch<T>(
    url: string,
    data?: unknown,
    config?: IHttpRequestConfig,
  ): Promise<IApiSuccessResponse<T>>
  delete<T>(url: string, config?: IHttpRequestConfig): Promise<IApiSuccessResponse<T>>
}
