# Quick Start Guide - UB DB Visualizer

## Your Electron SQLite Database Manager is Ready! 🎉

### What You Have

✅ **Complete Electron Application** with:
- Modern, responsive UI for database visualization
- Full CRUD operations (Create, Read, Update, Delete)
- Table management (create, drop, modify)
- SQL query execution
- Pagination for large datasets
- Secure IPC communication

✅ **Sample Database** (`sample.db`) with test data:
- Users table with sample user data
- Products table with product catalog
- Orders table with transaction records

### How to Use

1. **Start the Application**:
   ```bash
   npm start
   ```

2. **Open the Sample Database**:
   - Click `File > Open Database` (or Ctrl+O)
   - Select the `sample.db` file in your project folder
   - Explore the tables in the sidebar

3. **Key Features to Try**:
   - Browse table data with pagination
   - Add new rows using the "Add Row" button
   - Edit rows by double-clicking cells
   - Create new tables using "Database > Create Table"
   - Execute custom SQL queries

### Keyboard Shortcuts
- `Ctrl+O`: Open Database
- `Ctrl+W`: Close Database
- `Ctrl+T`: Create New Table
- `F5`: Refresh Current View
- `Ctrl+Q`: Quit Application

### Project Structure
```
UB-DB/
├── src/
│   ├── main/           # Electron main process
│   │   ├── main.js     # Main application logic
│   │   └── preload.js  # Secure IPC bridge
│   └── renderer/       # UI components
│       ├── index.html  # Main HTML
│       ├── styles/     # CSS styles
│       └── scripts/    # JavaScript logic
├── sample.db          # Sample SQLite database
├── package.json       # Dependencies and scripts
└── README.md         # Documentation
```

### What's Built-In

🔹 **Database Operations**: Open/close SQLite files
🔹 **Table Management**: View, create, drop tables
🔹 **Data Editing**: Add, edit, delete rows
🔹 **Query Interface**: Execute custom SQL
🔹 **Modern UI**: Responsive, user-friendly interface
🔹 **Security**: Context isolation, secure IPC

### Next Steps

1. **Test with Your Own Database**: Open any `.db`, `.sqlite`, or `.sqlite3` file
2. **Customize the UI**: Modify the CSS in `src/renderer/styles/`
3. **Add Features**: Extend functionality in the JavaScript files
4. **Build for Distribution**: Use `npm run build` to create installable packages

### Troubleshooting

If you encounter issues:
- Make sure all dependencies are installed: `npm install`
- Check the console for error messages
- Verify your database files are valid SQLite format

### Build for Distribution

```bash
# For Windows
npm run build:win

# For macOS  
npm run build:mac

# For Linux
npm run build:linux
```

**Enjoy your new SQLite database manager!** 🚀
