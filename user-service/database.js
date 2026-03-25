// user-service/database.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'users.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  )`);

  // Заполним тестовыми данными, если таблица пуста
  db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
    if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO users (name) VALUES (?)");
      stmt.run("Иван Петров");
      stmt.run("Мария Смирнова");
      stmt.run("Джон Доу");
      stmt.finalize();
      console.log("Test users inserted");
    }
  });
});

module.exports = db;
