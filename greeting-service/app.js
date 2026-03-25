// greeting-service/app.js
const express = require('express');
const promClient = require('prom-client');
const app = express();
const port = process.env.PORT || 3001; // Порт будет задаваться через переменные окружения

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

// Простое in-memory хранилище
const greetings = {
  1: "Привет",
  2: "Здравствуйте",
  3: "Добрый день",
  4: "Hello",
  5: "Hi"
};

// Эндпоинт: получить приветствие по ID
app.get('/greetings/:id', (req, res) => {
  const id = req.params.id;
  console.log(`[Greeting Service] Запрос приветствия для ID: ${id}`);

  // Имитация задержки (чтобы увидеть эффект Circuit Breaker позже)
  // const delay = Math.random() * 1000;
  // setTimeout(() => {
  if (greetings[id]) {
    res.json({ id: id, text: greetings[id] });
  } else {
    res.status(404).json({ error: "Приветствие не найдено" });
  }
  // }, delay);
});

// Эндпоинт для проверки здоровья (health check)
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'greeting' });
});

// Эндпоинт для метрик
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(port, () => {
  console.log(`Greeting Service listening at http://localhost:${port}`);
});
