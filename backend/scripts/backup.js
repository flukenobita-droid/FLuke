const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'contrack.db');
const backupDir = path.join(__dirname, 'backups');

// Ensure backup directory exists
if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

function backup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(backupDir, `contrack-backup-${timestamp}.db`);

  try {
    // Copy the database file
    fs.copyFileSync(dbPath, backupFile);

    // Get file size
    const stats = fs.statSync(backupFile);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    console.log(`✅ Backup created: ${backupFile} (${sizeMB} MB)`);

    // Clean up old backups (keep last 30)
    const files = fs.readdirSync(backupDir)
      .filter(f => f.startsWith('contrack-backup-'))
      .sort()
      .reverse();

    if (files.length > 30) {
      files.slice(30).forEach(f => {
        fs.unlinkSync(path.join(backupDir, f));
        console.log(`🗑️  Removed old backup: ${f}`);
      });
    }

    return backupFile;
  } catch (err) {
    console.error('❌ Backup failed:', err.message);
    return null;
  }
}

// Run backup if called directly
if (require.main === module) {
  backup();
}

module.exports = backup;
