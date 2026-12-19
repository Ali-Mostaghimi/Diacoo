import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'

/** An Axios error like the ones the API client throws for an HTTP status. */
export function httpError(status: number, data: unknown = {}) {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
  return new AxiosError('failed', String(status), config, null, { data, status, statusText: '', headers: {}, config })
}
