const Database = require('better-sqlite3');
const path = require('path');
require('dotenv').config();

const dbPath = path.join(__dirname, '..', 'data', 'contrack.db');
const fs = require('fs');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Adapter to mimic pg pool query interface
const pool = {
  query: (sql, params = []) => {
    try {
      // Handle $1, $2, etc. parameter style (PostgreSQL) -> convert to ? style (SQLite)
      let convertedSql = sql;
      let convertedParams = params;
      if (sql.includes('$1')) {
        convertedParams = [...params];
        convertedSql = sql.replace(/\$(\d+)/g, (match, num) => {
          return '?';
        });
      }

      // Check if it's a SELECT query
      const trimmed = convertedSql.trim().toUpperCase();
      if (trimmed.startsWith('SELECT') || trimmed.startsWith('WITH')) {
        const rows = db.prepare(convertedSql).all(...convertedParams);
        return { rows, rowCount: rows.length };
      } else {
        const result = db.prepare(convertedSql).run(...convertedParams);
        // Try to return the inserted row if possible
        let rows = [];
        if (result.lastInsertRowid) {
          try {
            // Find the table name from the INSERT statement
            const insertMatch = convertedSql.match(/INTO\s+(\w+)/i);
            if (insertMatch) {
              const tableName = insertMatch[1];
              const inserted = db.prepare(`SELECT * FROM ${tableName} WHERE rowid = ?`).get(result.lastInsertRowid);
              if (inserted) rows = [inserted];
            }
          } catch (e) { /* ignore */ }
        }
        return { rows, rowCount: result.changes, lastInsertRowid: result.lastInsertRowid };
      }
    } catch (err) {
      console.error('DB Query Error:', err.message);
      console.error('SQL:', sql);
      console.error('Params:', params);
      throw err;
    }
  },
  connect: () => ({
    query: (sql, params = []) => pool.query(sql, params),
    release: () => {}
  }),
  end: () => db.close()
};

module.exports = pool;
