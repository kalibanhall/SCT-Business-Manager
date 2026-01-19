import { app, BrowserWindow, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

let mainWindow: BrowserWindow | null = null;
let isQuitting = false;

// Vérifier si le fichier dist/index.html existe pour déterminer le mode
const distPath = path.join(__dirname, '../..', 'dist', 'index.html');
const isDev = !fs.existsSync(distPath) && !app.isPackaged;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    backgroundColor: '#667eea',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      devTools: true,
      // Désactiver le throttling en arrière-plan pour éviter le gel
      backgroundThrottling: false,
    },
  });

  // Afficher la fenêtre quand elle est prête (évite le flash blanc)
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Empêcher le gel en forçant le rafraîchissement lors du focus
  mainWindow.on('focus', () => {
    if (mainWindow) {
      mainWindow.webContents.invalidate();
    }
  });

  // Confirmation avant fermeture
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      dialog.showMessageBox(mainWindow!, {
        type: 'question',
        buttons: ['Annuler', 'Quitter'],
        defaultId: 0,
        cancelId: 0,
        title: 'Confirmation',
        message: 'Êtes-vous sûr de vouloir quitter SCT Business Manager ?',
        detail: 'Toutes les données non sauvegardées seront perdues.',
      }).then((result) => {
        if (result.response === 1) {
          isQuitting = true;
          mainWindow?.close();
        }
      });
    }
  });

  if (isDev) {
    // Mode développement - charger depuis le serveur Vite
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    // Mode production - charger le fichier index.html buildé
    const indexPath = path.join(__dirname, '../..', 'dist', 'index.html');
    console.log('Loading file from:', indexPath);
    mainWindow.loadFile(indexPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Désactiver l'avertissement de sécurité en développement
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';
