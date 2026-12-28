const { app, BrowserWindow, session, desktopCapturer, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

const ffmpegPath = require('ffmpeg-static').replace('app.asar', 'app.asar.unpacked');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#091018',
    title: 'Tactix3D Studio - 3D Tactical Football Board',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  // Grant microphone & screen capture permissions seamlessly for offline recording
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowed = ['media', 'audioCapture', 'videoCapture', 'display-capture', 'fullscreen'];
    callback(allowed.includes(permission));
  });

  // Allow getDisplayMedia to pick the current app window automatically
  session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ['window', 'screen'] });
      const target = sources.find((s) => s.name.includes('Tactix3D')) || sources[0];
      if (target) {
        callback({ video: target, audio: 'loopback' });
      } else {
        callback({});
      }
    } catch (err) {
      callback({});
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'app', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('get-app-version', () => app.getVersion());

ipcMain.handle('save-as-mp4', async (event, buffer, suggestedName) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'حفظ فيديو التحليل بصيغة MP4',
    defaultPath: path.join(app.getPath('videos'), suggestedName || 'tactix3d-analysis.mp4'),
    filters: [{ name: 'MP4 Video', extensions: ['mp4'] }]
  });
  if (canceled || !filePath) return { ok: false, canceled: true };

  const tmpIn = path.join(os.tmpdir(), `tactix_${Date.now()}.webm`);
  fs.writeFileSync(tmpIn, Buffer.from(buffer));

  return new Promise((resolve) => {
    const args = [
      '-y',
      '-i', tmpIn,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-movflags', '+faststart',
      filePath
    ];
    execFile(ffmpegPath, args, (error) => {
      try { fs.unlinkSync(tmpIn); } catch (_) {}
      if (error) return resolve({ ok: false, error: error.message });
      resolve({ ok: true, filePath });
    });
  });
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
