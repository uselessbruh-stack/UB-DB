// UB-DB Reset Script
// This script will reset the application to default settings

const fs = require('fs');
const path = require('path');

console.log('🔄 UB-DB Reset Script');
console.log('Resetting application to default settings...');

// Files to remove if they exist
const filesToRemove = [
    'ub-db-settings.json',
    'ub-db-history.json',
    path.join(__dirname, 'ub-db-settings.json'),
    path.join(__dirname, 'ub-db-history.json'),
    path.join(__dirname, 'src', 'ub-db-settings.json'),
    path.join(__dirname, 'src', 'ub-db-history.json')
];

let removedFiles = 0;

filesToRemove.forEach(file => {
    try {
        if (fs.existsSync(file)) {
            fs.unlinkSync(file);
            console.log(`✅ Removed: ${file}`);
            removedFiles++;
        }
    } catch (error) {
        console.log(`⚠️  Could not remove ${file}: ${error.message}`);
    }
});

if (removedFiles === 0) {
    console.log('ℹ️  No settings files found to remove');
} else {
    console.log(`✅ Removed ${removedFiles} settings file(s)`);
}

console.log('');
console.log('🎯 Reset complete!');
console.log('Your UB-DB app will now start with default settings.');
console.log('Run "npm start" to launch the application.');
console.log('');
console.log('If you still see a blank screen, try:');
console.log('1. Close the app completely');
console.log('2. Run this script again: node reset-app.js');
console.log('3. Restart the app: npm start');
