const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // CSV operations
  readCSV: (filePath) => ipcRenderer.invoke('read-csv', filePath),
  writeCSV: (filePath, data) => ipcRenderer.invoke('write-csv', filePath, data),
  
  // File operations
  selectFile: () => ipcRenderer.invoke('select-file'),
  saveFile: (sourcePath, destPath) => ipcRenderer.invoke('save-file', sourcePath, destPath),
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),
  deleteFile: (filePath) => ipcRenderer.invoke('delete-file', filePath),
  
  // Directory operations
  createDirectory: (dirPath) => ipcRenderer.invoke('create-directory', dirPath),
  listFiles: (dirPath) => ipcRenderer.invoke('list-files', dirPath),
  
  // App operations
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  showMessageBox: (options) => ipcRenderer.invoke('show-message-box', options),
});
