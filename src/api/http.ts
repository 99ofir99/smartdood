import axios, { type InternalAxiosRequestConfig } from 'axios'
import { apiConfig, basicAuthHeader } from './config.ts'

export type AuthGetters = {
  getAppToken: () => string | null
  getJwt: () => string | null
}

let authGetters: AuthGetters = {
  getAppToken: () => null,
  getJwt: () => null,
}

export function setAuthGetters(getters: AuthGetters): void {
  authGetters = getters
}

function requestUrl(config: InternalAxiosRequestConfig): string {
  const base = config.baseURL ?? ''
  const path = config.url ?? ''
  try {
    return new URL(path, base.endsWith('/') ? base : `${base}/`).toString()
  } catch {
    return `${base}${path}`
  }
}

function isAppTokenOnlyPath(url: string): boolean {
  return url.includes('api/v1/customers') || url.includes('api/v1/users/login/code')
}

function isAppsTokenPath(url: string): boolean {
  return url.includes('apps/token')
}

export const http = axios.create({
  baseURL: apiConfig.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

http.interceptors.request.use((config) => {
  const headers = axios.AxiosHeaders.from(config.headers)
  headers.set('Content-Type', 'application/json')
  headers.set('Accept', 'application/json')
  headers.delete('Authorization')
  headers.delete('X-APP-TOKEN')

  const url = requestUrl(config)

  if (isAppsTokenPath(url)) {
    headers.set(
      'Authorization',
      basicAuthHeader(apiConfig.appBasicUser, apiConfig.appBasicPass),
    )
  } else if (isAppTokenOnlyPath(url)) {
    const appToken = authGetters.getAppToken()
    if (appToken) {
      headers.set('X-APP-TOKEN', `Bearer ${appToken}`)
    }
  } else {
    const jwt = authGetters.getJwt()
    const appToken = authGetters.getAppToken()
    if (jwt) {
      headers.set('Authorization', `Bearer ${jwt}`)
    }
    if (appToken) {
      headers.set('X-APP-TOKEN', `Bearer ${appToken}`)
    }
  }

  config.headers = headers
  return config
})