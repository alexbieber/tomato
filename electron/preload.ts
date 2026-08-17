import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('tomato', {
  isDesktop: true,
  platform: process.platform,
  onDownload: (cb: (item: { name: string; url: string; state: string; path?: string }) => void) => {
    ipcRenderer.on('tomato-download', (_e, item) => cb(item))
  },
  showInFolder: (filePath: string) => ipcRenderer.invoke('tomato-open-path', filePath),
})
