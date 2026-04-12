export type ThemeMode = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'thought-trace-theme'

function readStored(): ThemeMode | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch {
    /* ignore */
  }
  return null
}

function prefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function effectiveDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true
  if (mode === 'light') return false
  return prefersDark()
}

let systemListener: ((e: MediaQueryListEvent) => void) | null = null

function detachSystemListener(): void {
  if (!systemListener) return
  window.matchMedia('(prefers-color-scheme: dark)').removeEventListener('change', systemListener)
  systemListener = null
}

/** `html` 에 `dark` 클래스를 맞춥니다. `system`이면 OS 변경을 구독합니다. */
export function applyTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    /* ignore */
  }

  detachSystemListener()
  document.documentElement.classList.toggle('dark', effectiveDark(mode))

  if (mode === 'system') {
    systemListener = () => {
      document.documentElement.classList.toggle('dark', prefersDark())
    }
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', systemListener)
  }
}

export function getStoredTheme(): ThemeMode {
  return readStored() ?? 'system'
}

export function initTheme(): void {
  applyTheme(getStoredTheme())
}
