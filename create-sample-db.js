const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

async function createSampleDatabase() {
  // Initialize SQL.js
  const SQL = await initSqlJs();
  
  // Create a new database
  const db = new SQL.Database();
  
  // Read the SQL script
  const sqlScript = fs.readFileSync(path.join(__dirname, 'sample-database.sql'), 'utf8');
  
  // Execute the SQL script
  db.exec(sqlScript);
  
  // Export the database to a file
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(path.join(__dirname, 'sample.db'), buffer);
  
  console.log('Sample database created successfully: sample.db');
  
  // Close the database
  db.close();
}

createSampleDatabase().catch(console.error);
