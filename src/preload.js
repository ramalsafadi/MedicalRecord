const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // --- NEW DB API ---
  getPatients: () => ipcRenderer.invoke('db-get-patients'),
  getPayments: () => ipcRenderer.invoke('db-get-payments'),
  savePatient: (data) => ipcRenderer.invoke('db-save-patient', data),
  addPayment: (data) => ipcRenderer.invoke('db-add-payment', data),
  
  // File operations (Keep existing)
  selectFile: () => ipcRenderer.invoke('select-file'),
  saveFile: (sourcePath, destPath) => ipcRenderer.invoke('save-file', sourcePath, destPath),
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),
  deleteFile: (filePath) => ipcRenderer.invoke('delete-file', filePath),
  
  // Directory operations (Keep existing)
  createDirectory: (dirPath) => ipcRenderer.invoke('create-directory', dirPath),
  listFiles: (dirPath) => ipcRenderer.invoke('list-files', dirPath),
  
  // App operations
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  showMessageBox: (options) => ipcRenderer.invoke('show-message-box', options),

  getFollowup: (id) => ipcRenderer.invoke('db-get-followup', id),
  saveFollowup: (id, sessions) => ipcRenderer.invoke('db-save-followup', id, sessions),
});