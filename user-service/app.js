// user-service/app.js
const express = require('express');
const promClient = require('prom-client');
const db = require('./database');
const app = express();
const port = process.env.PORT || 3002;

// Настройка метрик Prometheus
const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

// Создаем кастомные метрики
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register]
});

app.use(express.json());

// Middleware для сбора метрик
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration.labels(req.method, req.route?.path || req.path, res.statusCode).observe(duration);
  });
  next();
});

// Эндпоинт: получить пользователя по ID
app.get('/users/:id', (req, res) => {
  const id = req.params.id;
  console.log(`[User Service] Запрос пользователя ID: ${id}`);

  db.get("SELECT id, name FROM users WHERE id = ?", [id], (err, row) => {
    if (err) {
      console.error(err);
      res.status(500).json({ error: "Ошибка базы данных" });
    } else if (row) {
      res.json({ id: row.id, name: row.name });
    } else {
      res.status(404).json({ error: "Пользователь не найден" });
    }
  });
});

// Эндпоинт для проверки здоровья
app.get('/health', (req, res) => {
  db.get("SELECT 1", (err) => {
    if (err) {
      res.status(500).json({ status: 'ERROR', service: 'user', db: 'disconnected' });
    } else {
      res.json({ status: 'OK', service: 'user', db: 'connected' });
    }
  });
});

// Эндпоинт для метрик
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(port, () => {
  console.log(`User Service listening at http://localhost:${port}`);
});
