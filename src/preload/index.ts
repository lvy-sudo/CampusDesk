import { contextBridge, ipcRenderer } from 'electron'
import type { CampusDeskApi, Note } from '../shared/types'

const api: CampusDeskApi = {
  appVersion: process.env.CAMPUS_DESK_VERSION ?? 'dev',
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data) => ipcRenderer.invoke('data:save', data),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window:toggle-maximize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  onMaximizedChange: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, maximized: boolean): void => {
      callback(maximized)
    }
    ipcRenderer.on('window:maximized', listener)
    return () => ipcRenderer.removeListener('window:maximized', listener)
  },
  openMainPage: (page) => ipcRenderer.invoke('open-main-page', page),
  saveQuickNote: (content) => ipcRenderer.invoke('save-quick-note', content),
  toggleWidget: () => ipcRenderer.invoke('toggle-widget'),
  onNotesUpdated: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, notes: Note[]): void => {
      callback(notes)
    }
    ipcRenderer.on('data:notes-updated', listener)
    return () => ipcRenderer.removeListener('data:notes-updated', listener)
  },
  onWidgetExpandedChange: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, expanded: boolean): void => {
      callback(expanded)
    }
    ipcRenderer.on('widget:expanded-changed', listener)
    return () => ipcRenderer.removeListener('widget:expanded-changed', listener)
  }
}

contextBridge.exposeInMainWorld('campusDesk', api)
