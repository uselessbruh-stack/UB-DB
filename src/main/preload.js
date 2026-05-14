const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  getTables: () => ipcRenderer.invoke('get-tables'),
  getTableInfo: (tableName) => ipcRenderer.invoke('get-table-info', tableName),
  getTableData: (tableName, limit, offset) => ipcRenderer.invoke('get-table-data', tableName, limit, offset),
  executeQuery: (query) => ipcRenderer.invoke('execute-query', query),
  createTable: (tableSQL) => ipcRenderer.invoke('create-table', tableSQL),
  dropTable: (tableName) => ipcRenderer.invoke('drop-table', tableName),
  insertRow: (tableName, data) => ipcRenderer.invoke('insert-row', tableName, data),
  updateRow: (tableName, data, where) => ipcRenderer.invoke('update-row', tableName, data, where),
  deleteRow: (tableName, where) => ipcRenderer.invoke('delete-row', tableName, where),
  getForeignKeys: (tableName) => ipcRenderer.invoke('get-foreign-keys', tableName),
  getTableRelationships: () => ipcRenderer.invoke('get-table-relationships'),

  // File operations
  openDatabase: () => ipcRenderer.invoke('open-database'),

  // Window controls
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),
  isMaximized: () => ipcRenderer.invoke('is-maximized'),

  // Event listeners
  onDatabaseOpened: (callback) => ipcRenderer.on('database-opened', callback),
  onDatabaseClosed: (callback) => ipcRenderer.on('database-closed', callback),
  onShowCreateTableDialog: (callback) => ipcRenderer.on('show-create-table-dialog', callback),
  onRefreshDatabase: (callback) => ipcRenderer.on('refresh-database', callback),
  onWindowMaximized: (callback) => ipcRenderer.on('window-maximized', callback),
  onWindowUnmaximized: (callback) => ipcRenderer.on('window-unmaximized', callback),

  // Settings operations
  loadSettings: (filename) => ipcRenderer.invoke('load-settings', filename),
  saveSettings: (filename, data) => ipcRenderer.invoke('save-settings', filename, data),
  
  // External links
  openExternal: (url) => ipcRenderer.invoke('open-external', url),

  // Remove listeners
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
});
