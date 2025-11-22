const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('fs').promises;
const fsSync = require('fs');
const db = require('./database'); 

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) {
  app.quit();
}

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, 'assets', 'icon.png'), // We'll add this later
    title: 'The RAM GHASSAN - مسجّل المرضى',
  });

  // and load the index.html of the app.
  if (MAIN_WINDOW_WEBPACK_ENTRY) {
    mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);
  } else {
    mainWindow.loadFile(path.join(__dirname, 'index.html'));
  }

  // Open the DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }
};

// IPC Handlers

ipcMain.handle('db-get-patients', () => {
  return db.getAll('patients');
});

ipcMain.handle('db-get-payments', () => {
  return db.getAll('payments');
});

// 2. Safe Save Patient
ipcMain.handle('db-save-patient', async (event, patientData) => {
  try {
    const success = db.upsertPatient(patientData);
    if (!success) throw new Error("Write failed");
    return { success: true };
  } catch (error) {
    console.error('Save Patient Error:', error);
    return { success: false, error: error.message };
  }
});

// 3. Safe Add Payment
ipcMain.handle('db-add-payment', async (event, paymentData) => {
  try {
    const success = db.addPayment(paymentData);
    if (!success) throw new Error("Write failed");
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
ipcMain.handle('db-get-followup', async (event, patientId) => {
  return db.getPatientFollowup(patientId);
});

ipcMain.handle('db-save-followup', async (event, patientId, sessions) => {
  try {
    const success = db.savePatientFollowup(patientId, sessions);
    if (!success) throw new Error("Write failed");
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
ipcMain.handle('read-csv', async (event, filePath) => {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return data;
  } catch (error) {
    console.error('Error reading CSV:', error);
    return null;
  }
});

ipcMain.handle('write-csv', async (event, filePath, data) => {
  try {
    // Create directory if it doesn't exist
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
    
    // Write to temp file first, then rename for atomic operation
    const tempPath = filePath + '.tmp';
    await fs.writeFile(tempPath, data, 'utf8');
    await fs.rename(tempPath, filePath);
    return true;
  } catch (error) {
    console.error('Error writing CSV:', error);
    return false;
  }
});

ipcMain.handle('select-file', async () => {
  try {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'All Files', extensions: ['*'] },
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp'] },
        { name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'txt'] },
      ],
    });
    
    if (!result.canceled && result.filePaths.length > 0) {
      return result.filePaths[0];
    }
    return null;
  } catch (error) {
    console.error('Error selecting file:', error);
    return null;
  }
});

ipcMain.handle('save-file', async (event, sourcePath, destPath) => {
  try {
    // Create directory if it doesn't exist
    const dir = path.dirname(destPath);
    await fs.mkdir(dir, { recursive: true });
    
    // Copy file
    await fs.copyFile(sourcePath, destPath);
    return true;
  } catch (error) {
    console.error('Error saving file:', error);
    return false;
  }
});

ipcMain.handle('open-file', async (event, filePath) => {
  try {
    await shell.openPath(filePath);
    return true;
  } catch (error) {
    console.error('Error opening file:', error);
    return false;
  }
});

ipcMain.handle('delete-file', async (event, filePath) => {
  try {
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
});

ipcMain.handle('create-directory', async (event, dirPath) => {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    return true;
  } catch (error) {
    console.error('Error creating directory:', error);
    return false;
  }
});

ipcMain.handle('list-files', async (event, dirPath) => {
  try {
    const files = await fs.readdir(dirPath);
    const fileDetails = [];
    
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stats = await fs.stat(filePath);
      fileDetails.push({
        name: file,
        path: filePath,
        isDirectory: stats.isDirectory(),
        size: stats.size,
        modified: stats.mtime,
      });
    }
    
    return fileDetails;
  } catch (error) {
    console.error('Error listing files:', error);
    return [];
  }
});

ipcMain.handle('get-app-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('show-message-box', async (event, options) => {
  try {
    const result = await dialog.showMessageBox(options);
    return result;
  } catch (error) {
    console.error('Error showing message box:', error);
    return null;
  }
});

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  createWindow();

  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
