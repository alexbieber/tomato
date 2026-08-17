import { app, BrowserWindow, ipcMain, session, shell } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function createWindow() {
  const win = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 980,
    minHeight: 680,
    title: 'Tomato',
    backgroundColor: '#F6EFE7',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 14 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: true,
    },
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  session.defaultSession.on('will-download', (_event, item) => {
    win.webContents.send('tomato-download', {
      name: item.getFilename(),
      url: item.getURL(),
      state: 'progress',
    })
    item.on('updated', (_e, state) => {
      if (state === 'interrupted') {
        win.webContents.send('tomato-download', {
          name: item.getFilename(),
          url: item.getURL(),
          state: 'failed',
        })
      }
    })
    item.once('done', (_e, state) => {
      win.webContents.send('tomato-download', {
        name: item.getFilename(),
        url: item.getURL(),
        state: state === 'completed' ? 'done' : 'failed',
        path: item.getSavePath(),
      })
    })
  })

  const devUrl = process.env.VITE_DEV_SERVER_URL
  if (devUrl) {
    void win.loadURL(`${devUrl.replace(/\/$/, '')}/app`)
  } else {
    void win.loadFile(path.join(__dirname, '../dist/index.html'), { hash: '/app' })
  }
}

void app.whenReady().then(() => {
  ipcMain.handle('tomato-open-path', async (_e, filePath: string) => {
    if (filePath) await shell.showItemInFolder(filePath)
  })
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
