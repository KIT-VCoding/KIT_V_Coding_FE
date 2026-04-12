const KEY = 'thoughtmap_access_token'

export function getAccessToken(): string | null {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function setAccessToken(token: string): void {
  sessionStorage.setItem(KEY, token)
}

export function clearAccessToken(): void {
  sessionStorage.removeItem(KEY)
}
