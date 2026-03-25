// composer-service/app.js
const express = require('express');
const axios = require('axios');
const promClient = require('prom-client');
const CircuitBreaker = require('./circuitBreaker'); // Подключаем наш CB
const app = express();
const port = process.env.PORT || 3000; // Это будет наш "шлюз"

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

// Адреса внутренних сервисов (в реальности берутся из Service Discovery, но мы пока захардкодим)
const GREETING_SERVICE_URL = process.env.GREETING_SERVICE_URL || 'http://localhost:3001';
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3002';

// Middleware для сбора метрик
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration.labels(req.method, req.route?.path || req.path, res.statusCode).observe(duration);
  });
  next();
});

// Оборачиваем вызов к user-service в Circuit Breaker
const userServiceCall = async (userId) => {
  const response = await axios.get(`${USER_SERVICE_URL}/users/${userId}`);
  return response.data;
};

const userServiceBreaker = new CircuitBreaker(userServiceCall, {
  failureThreshold: 3,
  timeout: 10000, // 10 секунд
  fallbackFunc: (userId) => ({
    name: "Уважаемый пользователь (кэш)",
    id: userId,
    _fromCache: true
  })
});

// Эндпоинт, который вернет персонализированное приветствие
// Пример: GET /hello?userId=1&greetingId=1
app.get('/hello', async (req, res) => {
  const userId = req.query.userId;
  const greetingId = req.query.greetingId || 1; // По умолчанию 1

  if (!userId) {
    return res.status(400).json({ error: "Не указан userId" });
  }

  console.log(`[Composer] Запрос для userId=${userId}, greetingId=${greetingId}`);

  try {
    // 1. Вызываем user-service через Circuit Breaker
    const userData = await userServiceBreaker.call(userId);

    // 2. Идем в Greeting Service (без CB для простоты)
    const greetingResponse = await axios.get(`${GREETING_SERVICE_URL}/greetings/${greetingId}`);
    const greetingText = greetingResponse.data.text;

    // 3. Склеиваем и отдаем
    res.json({
      message: `${greetingText}, ${userData.name}!`,
      user: userData,
      greeting: greetingResponse.data
    });

  } catch (error) {
    console.error('[Composer] Ошибка при вызове сервисов:', error.message);

    // Проверяем, не является ли ошибка результатом падения user-service
    if (error.response) {
      res.status(error.response.status).json({ error: error.response.data });
    } else {
      res.status(503).json({ error: "Внутренний сервис недоступен" });
    }
  }
});

// Health check для композитора
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'composer' });
});

// Эндпоинт для метрик
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(port, () => {
  console.log(`Composer Service (API Gateway) listening at http://localhost:${port}`);
});
