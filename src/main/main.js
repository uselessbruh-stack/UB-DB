const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const initSqlJs = require('sql.js');

let mainWindow;
let currentDb = null;
let SQL = null;

// Initialize SQL.js
async function initializeSQL() {
  if (!SQL) {
    try {
      SQL = await initSqlJs();
      console.log('SQL.js initialized successfully');
    } catch (error) {
      console.error('Failed to initialize SQL.js:', error);
      throw error;
    }
  }
  return SQL;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    frame: false, // Remove default title bar
    titleBarStyle: 'hidden',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, '../../assets/icon.png'),
    show: false
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (currentDb) {
      currentDb.close();
      currentDb = null;
    }
  });

  // Window state events
  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('window-maximized');
  });

  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('window-unmaximized');
  });

  // Create application menu
  createMenu();
}

function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Database',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            console.log('Open Database menu clicked');
            openDatabase();
          }
        },
        {
          label: 'Close Database',
          accelerator: 'CmdOrCtrl+W',
          click: () => {
            closeDatabase();
          }
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Database',
      submenu: [
        {
          label: 'Create Table',
          accelerator: 'CmdOrCtrl+T',
          click: () => {
            mainWindow.webContents.send('show-create-table-dialog');
          }
        },
        {
          label: 'Refresh',
          accelerator: 'F5',
          click: () => {
            mainWindow.webContents.send('refresh-database');
          }
        }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About DB Visualizer',
              message: 'DB Visualizer v1.0.0',
              detail: 'A comprehensive SQLite database viewer and editor built with Electron.'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

async function openDatabase() {
  console.log('Opening database dialog...');
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: 'Database Files', extensions: ['db', 'sqlite', 'sqlite3'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    console.log('Dialog result:', result);

    if (!result.canceled && result.filePaths.length > 0) {
      const dbPath = result.filePaths[0];
      console.log('Selected file:', dbPath);
      try {
        if (currentDb) {
          currentDb.close();
        }
        
        // Initialize SQL.js if not already done
        await initializeSQL();
        
        // Read the database file
        const filebuffer = fsSync.readFileSync(dbPath);
        currentDb = new SQL.Database(filebuffer);
        
        mainWindow.webContents.send('database-opened', {
          path: dbPath,
          name: path.basename(dbPath)
        });
        
        console.log('Database opened successfully:', path.basename(dbPath));
      } catch (error) {
        console.error('Error opening database:', error);
        dialog.showErrorBox('Error', `Failed to open database: ${error.message}`);
      }
    }
  } catch (error) {
    console.error('Error showing open dialog:', error);
    dialog.showErrorBox('Error', `Failed to show open dialog: ${error.message}`);
  }
}

function closeDatabase() {
  if (currentDb) {
    currentDb.close();
    currentDb = null;
    mainWindow.webContents.send('database-closed');
  }
}

// IPC handlers
ipcMain.handle('open-database', async () => {
  console.log('IPC: open-database called');
  return await openDatabase();
});

// Window controls
ipcMain.handle('minimize-window', () => {
  mainWindow.minimize();
});

ipcMain.handle('maximize-window', () => {
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.handle('close-window', () => {
  mainWindow.close();
});

ipcMain.handle('is-maximized', () => {
  return mainWindow.isMaximized();
});

// Database relationship queries
ipcMain.handle('get-foreign-keys', async (event, tableName) => {
  if (!currentDb) return [];
  
  try {
    const stmt = currentDb.prepare(`PRAGMA foreign_key_list("${tableName}")`);
    const result = [];
    while (stmt.step()) {
      const row = stmt.getAsObject();
      result.push(row);
    }
    stmt.free();
    return result;
  } catch (error) {
    throw new Error(`Failed to get foreign keys: ${error.message}`);
  }
});

ipcMain.handle('get-table-relationships', async () => {
  if (!currentDb) return [];
  
  try {
    const tablesStmt = currentDb.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `);
    const tables = [];
    while (tablesStmt.step()) {
      const row = tablesStmt.getAsObject();
      tables.push(row.name);
    }
    tablesStmt.free();
    
    const relationships = [];
    for (const table of tables) {
      const fkStmt = currentDb.prepare(`PRAGMA foreign_key_list("${table}")`);
      while (fkStmt.step()) {
        const fk = fkStmt.getAsObject();
        relationships.push({
          fromTable: table,
          fromColumn: fk.from,
          toTable: fk.table,
          toColumn: fk.to
        });
      }
      fkStmt.free();
    }
    
    return relationships;
  } catch (error) {
    throw new Error(`Failed to get table relationships: ${error.message}`);
  }
});

ipcMain.handle('get-tables', async () => {
  if (!currentDb) return [];
  
  try {
    const stmt = currentDb.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `);
    const result = [];
    while (stmt.step()) {
      const row = stmt.getAsObject();
      result.push(row);
    }
    stmt.free();
    return result;
  } catch (error) {
    throw new Error(`Failed to get tables: ${error.message}`);
  }
});

ipcMain.handle('get-table-info', async (event, tableName) => {
  if (!currentDb) return null;
  
  try {
    const stmt = currentDb.prepare(`PRAGMA table_info("${tableName}")`);
    const result = [];
    while (stmt.step()) {
      const row = stmt.getAsObject();
      result.push(row);
    }
    stmt.free();
    return result;
  } catch (error) {
    throw new Error(`Failed to get table info: ${error.message}`);
  }
});

ipcMain.handle('get-table-data', async (event, tableName, limit = 100, offset = 0) => {
  if (!currentDb) return [];
  
  try {
    // Get data
    const dataStmt = currentDb.prepare(`SELECT * FROM "${tableName}" LIMIT ? OFFSET ?`);
    dataStmt.bind([limit, offset]);
    const data = [];
    while (dataStmt.step()) {
      const row = dataStmt.getAsObject();
      data.push(row);
    }
    dataStmt.free();
    
    // Get count
    const countStmt = currentDb.prepare(`SELECT COUNT(*) as count FROM "${tableName}"`);
    countStmt.step();
    const countResult = countStmt.getAsObject();
    countStmt.free();
    
    return {
      data,
      totalCount: countResult.count
    };
  } catch (error) {
    throw new Error(`Failed to get table data: ${error.message}`);
  }
});

ipcMain.handle('execute-query', async (event, query) => {
  if (!currentDb) return null;
  
  try {
    const stmt = currentDb.prepare(query);
    const result = [];
    while (stmt.step()) {
      const row = stmt.getAsObject();
      result.push(row);
    }
    stmt.free();
    return result;
  } catch (error) {
    throw new Error(`Query execution failed: ${error.message}`);
  }
});

ipcMain.handle('create-table', async (event, tableSQL) => {
  if (!currentDb) return false;
  
  try {
    currentDb.exec(tableSQL);
    return true;
  } catch (error) {
    throw new Error(`Failed to create table: ${error.message}`);
  }
});

ipcMain.handle('drop-table', async (event, tableName) => {
  if (!currentDb) return false;
  
  try {
    currentDb.exec(`DROP TABLE IF EXISTS "${tableName}"`);
    return true;
  } catch (error) {
    throw new Error(`Failed to drop table: ${error.message}`);
  }
});

ipcMain.handle('insert-row', async (event, tableName, data) => {
  if (!currentDb) return false;
  
  try {
    const columns = Object.keys(data);
    const placeholders = columns.map(() => '?').join(', ');
    const values = Object.values(data);
    
    const query = `INSERT INTO "${tableName}" (${columns.map(col => `"${col}"`).join(', ')}) VALUES (${placeholders})`;
    const stmt = currentDb.prepare(query);
    stmt.run(values);
    stmt.free();
    return true;
  } catch (error) {
    throw new Error(`Failed to insert row: ${error.message}`);
  }
});

ipcMain.handle('update-row', async (event, tableName, data, whereClause, whereValues) => {
  if (!currentDb) return false;
  
  try {
    const setClause = Object.keys(data).map(key => `"${key}" = ?`).join(', ');
    const values = [...Object.values(data), ...whereValues];
    
    const query = `UPDATE "${tableName}" SET ${setClause} WHERE ${whereClause}`;
    const stmt = currentDb.prepare(query);
    stmt.run(values);
    stmt.free();
    return true;
  } catch (error) {
    throw new Error(`Failed to update row: ${error.message}`);
  }
});

ipcMain.handle('delete-row', async (event, tableName, whereClause, whereValues) => {
  if (!currentDb) return false;
  
  try {
    const query = `DELETE FROM "${tableName}" WHERE ${whereClause}`;
    const stmt = currentDb.prepare(query);
    stmt.run(whereValues);
    stmt.free();
    return true;
  } catch (error) {
    throw new Error(`Failed to delete row: ${error.message}`);
  }
});

// Settings file operations
ipcMain.handle('load-settings', async (event, filename) => {
  try {
    const userDataPath = app.getPath('userData');
    const settingsPath = path.join(userDataPath, filename);
    
    if (await fs.access(settingsPath).then(() => true).catch(() => false)) {
      const data = await fs.readFile(settingsPath, 'utf8');
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error('Error loading settings:', error);
    return null;
  }
});

ipcMain.handle('save-settings', async (event, filename, data) => {
  try {
    const userDataPath = app.getPath('userData');
    const settingsPath = path.join(userDataPath, filename);
    
    // Ensure directory exists
    await fs.mkdir(path.dirname(settingsPath), { recursive: true });
    
    await fs.writeFile(settingsPath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error saving settings:', error);
    return false;
  }
});

ipcMain.handle('open-external', async (event, url) => {
  await shell.openExternal(url);
});

// App event handlers
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  if (currentDb) {
    currentDb.close();
  }
});

app.on('before-quit', () => {
  if (currentDb) {
    currentDb.close();
  }
});
