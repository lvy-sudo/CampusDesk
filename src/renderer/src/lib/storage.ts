import { createDefaultData } from '../../../shared/defaultData'
import { isAppData } from '../../../shared/dataValidation'
import type { AppData } from '../../../shared/types'

const LOCAL_STORAGE_KEY = 'campusdesk:data:v1'

function readBrowserData(): AppData | null {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isAppData(parsed) ? parsed : null
  } catch {
    return null
  }
}

export async function loadAppData(): Promise<AppData> {
  if (window.campusDesk) {
    try {
      return await window.campusDesk.loadData()
    } catch (error) {
      console.error('Desktop data could not be loaded, falling back to browser storage.', error)
    }
  }

  const browserData = readBrowserData()
  if (browserData) return browserData

  const defaults = createDefaultData()
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaults))
  return defaults
}

export async function saveAppData(data: AppData): Promise<void> {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data))
  if (window.campusDesk) {
    await window.campusDesk.saveData(data)
  }
}
