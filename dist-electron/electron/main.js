"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
let mainWindow = null;
let isQuitting = false;
// Vérifier si le fichier dist/index.html existe pour déterminer le mode
const distPath = path.join(__dirname, '../..', 'dist', 'index.html');
const isDev = !fs.existsSync(distPath) && !electron_1.app.isPackaged;
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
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
            electron_1.dialog.showMessageBox(mainWindow, {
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
    }
    else {
        // Mode production - charger le fichier index.html buildé
        const indexPath = path.join(__dirname, '../..', 'dist', 'index.html');
        console.log('Loading file from:', indexPath);
        mainWindow.loadFile(indexPath);
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
electron_1.app.whenReady().then(() => {
    createWindow();
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
// Désactiver l'avertissement de sécurité en développement
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';
