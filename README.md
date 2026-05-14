# UB-DB - SQLite Database Manager

A comprehensive Electron application for visualizing, managing, and editing local SQLite database files with a modern, user-friendly interface.

**Author:** Abhijith Krishna G

## Features

### 🗄️ Database Management
- **Open SQLite Files**: Support for .db, .sqlite, and .sqlite3 files
- **Table Visualization**: Browse all tables in your database
- **Real-time Updates**: Automatic refresh of table data and structure

### 📊 Data Visualization
- **Table Browser**: View table data with pagination
- **Column Information**: See data types, constraints, and statistics
- **Search & Filter**: Find specific records quickly
- **Sorting**: Sort data by any column

### ✏️ Data Editing
- **Add Records**: Insert new rows with form validation
- **Edit Records**: Update existing data in-place
- **Delete Records**: Remove unwanted data safely
- **Bulk Operations**: Handle multiple records efficiently

### 🛠️ Table Management
- **Create Tables**: Visual table designer with column configuration
- **Drop Tables**: Remove tables with confirmation
- **Table Information**: Detailed schema and statistics
- **Export Data**: Export to CSV and JSON formats

### 💻 SQL Query Editor
- **Syntax Highlighting**: Write SQL queries with ease
- **Query History**: Access previous queries
- **Result Display**: View query results in tabular format
- **Export Results**: Save query results to files

### 🎨 Modern Interface
- **Responsive Design**: Works on different screen sizes
- **Dark/Light Theme Support**: Comfortable viewing experience
- **Intuitive Navigation**: Easy-to-use sidebar and toolbar
- **Modal Dialogs**: Clean, focused editing experience

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Setup
1. **Clone or download** the project to your local machine
2. **Navigate** to the project directory
3. **Install dependencies**:
   ```bash
   npm install
   ```

### Development
To run the application in development mode:
```bash
npm start
```

To run with debug information:
```bash
npm run dev
```

### Building
To build the application for distribution:

**Windows:**
```bash
npm run build:win
```

**macOS:**
```bash
npm run build:mac
```

**Linux:**
```bash
npm run build:linux
```

**All platforms:**
```bash
npm run build
```

## Usage

### Getting Started
1. **Launch** the application
2. **Open a database** using File > Open Database or the welcome screen button
3. **Browse tables** in the sidebar
4. **Click on a table** to view its contents

### Working with Data
- **View Data**: Click on any table in the sidebar to see its contents
- **Add Records**: Click "Add Row" button and fill out the form
- **Edit Records**: Click "Edit" button in any table row
- **Delete Records**: Click "Delete" button in any table row
- **Search**: Use the search box to find specific records

### Managing Tables
- **Create Table**: Click "Create Table" button and design your table structure
- **Table Info**: Click "Table Info" to see detailed schema information
- **Drop Table**: Click "Drop Table" to remove a table (with confirmation)

### SQL Queries
- **Open Query Editor**: Click "SQL Query" button in the toolbar
- **Write Queries**: Type SQL commands in the editor
- **Execute**: Press Ctrl+Enter or click "Execute Query"
- **View Results**: Results appear below the query editor
- **Export**: Save query results to CSV or JSON

### Keyboard Shortcuts
- **Ctrl+O**: Open database file
- **Ctrl+W**: Close database
- **Ctrl+T**: Create new table
- **F5**: Refresh database
- **Ctrl+Q**: Quit application
- **Escape**: Close modal dialogs

## File Structure

```
db-visualizer-electron/
├── src/
│   ├── main/
│   │   ├── main.js          # Electron main process
│   │   └── preload.js       # Secure bridge between main and renderer
│   └── renderer/
│       ├── index.html       # Main UI structure
│       ├── css/
│       │   ├── styles.css   # Main styles
│       │   ├── components.css # UI component styles
│       │   └── modal.css    # Modal dialog styles
│       └── js/
│           ├── app.js       # Main application logic
│           ├── database.js  # Database operations
│           ├── table-manager.js # Table management
│           ├── modal-manager.js # Modal dialogs
│           └── query-editor.js  # SQL query editor
├── assets/                  # Application icons and resources
├── package.json            # Project configuration
└── README.md               # This file
```

## Technologies Used

- **Electron**: Cross-platform desktop app framework
- **better-sqlite3**: Fast SQLite database library for Node.js
- **HTML5/CSS3**: Modern web technologies for UI
- **JavaScript (ES6+)**: Application logic and functionality

## Database Support

This application currently supports:
- **SQLite 3**: Primary database format
- **File Extensions**: .db, .sqlite, .sqlite3
- **All SQLite Data Types**: TEXT, INTEGER, REAL, BLOB, NUMERIC
- **Constraints**: PRIMARY KEY, NOT NULL, DEFAULT values
- **Advanced Features**: Indexes, triggers, views (read-only)

## Security Features

- **Context Isolation**: Secure communication between processes
- **No Direct Node.js Access**: Renderer process is sandboxed
- **SQL Injection Protection**: Parameterized queries for safety
- **File System Security**: Controlled file access through main process

## Performance

- **Pagination**: Large tables are loaded in chunks
- **Lazy Loading**: Data is loaded only when needed
- **Efficient Queries**: Optimized SQL for fast performance
- **Memory Management**: Proper cleanup of database connections

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Troubleshooting

### Common Issues

**Database won't open:**
- Ensure the file is a valid SQLite database
- Check file permissions
- Verify the file isn't locked by another application

**Performance issues:**
- Reduce the number of rows displayed per page
- Use search and filters to limit data
- Close unused tables

**Installation problems:**
- Clear npm cache: `npm cache clean --force`
- Delete node_modules and reinstall: `rm -rf node_modules && npm install`
- Check Node.js version compatibility

### Error Messages

**"Failed to open database":**
- File may be corrupted or not a SQLite database
- Try opening with another SQLite tool to verify

**"No database connected":**
- Open a database file first before attempting operations

**"Query execution failed":**
- Check SQL syntax
- Verify table and column names
- Ensure proper permissions

## License

MIT License - see LICENSE file for details.

## Support

For issues, questions, or contributions:
- Check the troubleshooting section above
- Review existing issues before creating new ones
- Provide detailed error messages and steps to reproduce

---

**DB Visualizer** - Making SQLite database management simple and efficient.
