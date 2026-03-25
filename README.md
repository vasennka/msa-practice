# Микросервисная архитектура - Практическая работа 5

## Описание проекта

Система из трех микросервисов, демонстрирующая ключевые паттерны микросервисной архитектуры:
- **Greeting Service** (порт 3001) - сервис приветствий с in-memory хранилищем
- **User Service** (порт 3002) - сервис пользователей с SQLite базой данных
- **Composer Service** (порт 3000) - API Gateway с Circuit Breaker

## Архитектурные принципы

1. **Database per Service** - каждый сервис имеет свою БД (User Service - SQLite, Greeting Service - in-memory)
2. **API Gateway** - единая точка входа через Composer Service
3. **Circuit Breaker** - защита от каскадных сбоев
4. **Контейнеризация** - все сервисы упакованы в Docker
5. **Наблюдаемость** - метрики Prometheus на эндпоинте /metrics

## Быстрый старт

### Запуск через Docker Compose (рекомендуется)

```bash
docker-compose up --build
```

Система будет доступна на:
- Composer (API Gateway): http://localhost:3000
- Greeting Service: http://localhost:3001
- User Service: http://localhost:3002

### Запуск локально (для разработки)

Запустите каждый сервис в отдельном терминале:

```bash
# Терминал 1 - Greeting Service
cd greeting-service
npm install
npm start

# Терминал 2 - User Service
cd user-service
npm install
npm start

# Терминал 3 - Composer Service
cd composer-service
npm install
npm start
```

## Тестирование

### Основной эндпоинт

```bash
# Получить персонализированное приветствие
curl "http://localhost:3000/hello?userId=1&greetingId=1"
```

Ожидаемый ответ:
```json
{
  "message": "Привет, Иван Петров!",
  "user": { "id": 1, "name": "Иван Петров" },
  "greeting": { "id": "1", "text": "Привет" }
}
```

### Проверка здоровья сервисов

```bash
curl http://localhost:3000/health  # Composer
curl http://localhost:3001/health  # Greeting
curl http://localhost:3002/health  # User
```

### Метрики Prometheus

```bash
curl http://localhost:3000/metrics  # Метрики Composer
curl http://localhost:3001/metrics  # Метрики Greeting
curl http://localhost:3002/metrics  # Метрики User
```

### Тестирование Circuit Breaker

1. Запустите систему
2. Сделайте успешный запрос: `curl "http://localhost:3000/hello?userId=1&greetingId=1"`
3. Остановите User Service: `docker stop user` (или Ctrl+C если локально)
4. Сделайте 3+ запросов к композитору - увидите ошибки
5. После 3-й ошибки Circuit Breaker откроется и начнет возвращать fallback: "Уважаемый пользователь (кэш)"
6. Запустите User Service снова: `docker start user`
7. Через 10 секунд Circuit Breaker попробует снова и восстановит нормальную работу

## Структура проекта

```
msa-practice/
├── greeting-service/
│   ├── app.js
│   ├── package.json
│   └── Dockerfile
├── user-service/
│   ├── app.js
│   ├── database.js
│   ├── package.json
│   └── Dockerfile
├── composer-service/
│   ├── app.js
│   ├── circuitBreaker.js
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml
```

## Ответы на вопросы для самопроверки

### 1. Какой принцип иллюстрирует SQLite база у user-service?
**Database per Service** - каждый микросервис имеет свою собственную базу данных, к которой никто другой не имеет прямого доступа. Это обеспечивает слабую связанность и независимость сервисов.

### 2. Какой паттерн реализован в composer-service?
**API Gateway** - единая точка входа для клиентов, которая скрывает внутреннюю структуру системы и выполняет агрегацию данных из нескольких микросервисов.

### 3. Зачем нужен Circuit Breaker?
Circuit Breaker защищает систему от каскадных сбоев. Без него, если user-service упадет, composer будет постоянно пытаться к нему обращаться, тратя ресурсы и увеличивая время ответа. Circuit Breaker после нескольких неудачных попыток "размыкает цепь" и сразу возвращает fallback-ответ, давая упавшему сервису время восстановиться.

### 4. Почему мы упаковали сервисы в Docker?
Docker решает проблему "у меня работает, а у тебя нет". Контейнеры обеспечивают:
- Воспроизводимость окружения
- Изоляцию зависимостей
- Простоту деплоя
- Портативность между разными средами (dev, staging, production)

### 5. Как изменить архитектуру, если greeting-service нужна БД?
Создать отдельную базу данных для greeting-service (например, PostgreSQL или MongoDB), следуя принципу Database per Service. Каждый сервис должен управлять своими данными независимо.

### 6. Где проявляется "согласованность в конечном счете"?
В текущей реализации этого нет, так как мы используем синхронное взаимодействие (HTTP/REST). Eventual Consistency проявилась бы, если бы мы использовали асинхронный обмен сообщениями (например, через RabbitMQ или Kafka) и паттерн Saga для распределенных транзакций.

## Технологии

- Node.js 18+
- Express.js
- SQLite3
- Axios
- Prom-client (Prometheus metrics)
- Docker & Docker Compose

## Автор

**Суббота Василий Владимирович**  
Группа: ОВБИ-204Б  
Практическая работа по курсу "Микросервисная архитектура"  
Дата выполнения: 25 марта 2026
