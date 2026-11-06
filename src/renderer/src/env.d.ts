import type { CampusDeskApi } from '../../shared/types'

declare global {
  interface Window {
    campusDesk?: CampusDeskApi
  }
}

export {}
