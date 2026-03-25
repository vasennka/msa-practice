# Инструкции по запуску и тестированию

## Быстрый старт

### Вариант 1: Запуск через Docker Compose (рекомендуется)

```bash
cd C:\msa-practice
docker-compose up --build
```

После запуска система будет доступна на:
- **API Gateway (Composer)**: http://localhost:3000
- **Greeting Service**: http://localhost:3001  
- **User Service**: http://localhost:3002

### Вариант 2: Локальный запуск (для разработки)

Откройте 3 терминала и выполните:

```bash
# Терминал 1 - Greeting Service
cd C:\msa-practice\greeting-service
npm start

# Терминал 2 - User Service  
cd C:\msa-practice\user-service
npm start

# Терминал 3 - Composer Service
cd C:\msa-practice\composer-service
npm start
```

## Тестирование функциональности

### 1. Проверка основного эндпоинта

```bash
curl "http://localhost:3000/hello?userId=1&greetingId=1"
```

Ожидаемый результат:
```json
{
  "message": "Привет, Иван Петров!",
  "user": { "id": 1, "name": "Иван Петров" },
  "greeting": { "id": "1", "text": "Привет" }
}
```

### 2. Проверка других пользователей и приветствий

```bash
curl "http://localhost:3000/hello?userId=2&greetingId=2"
curl "http://localhost:3000/hello?userId=3&greetingId=4"
```

### 3. Проверка Health Checks

```bash
curl http://localhost:3000/health
curl http://localhost:3001/health
curl http://localhost:3002/health
```

### 4. Проверка метрик Prometheus

```bash
curl http://localhost:3000/metrics
curl http://localhost:3001/metrics
curl http://localhost:3002/metrics
```

### 5. Тестирование Circuit Breaker

**Шаг 1**: Убедитесь, что система работает
```bash
curl "http://localhost:3000/hello?userId=1&greetingId=1"
```

**Шаг 2**: Остановите User Service
```bash
# Если через Docker Compose:
docker stop user

# Если локально: нажмите Ctrl+C в терминале user-service
```

**Шаг 3**: Сделайте 3+ запросов к композитору
```bash
curl "http://localhost:3000/hello?userId=1&greetingId=1"
curl "http://localhost:3000/hello?userId=1&greetingId=1"
curl "http://localhost:3000/hello?userId=1&greetingId=1"
curl "http://localhost:3000/hello?userId=1&greetingId=1"
```

После 3-й ошибки Circuit Breaker откроется и вернет fallback:
```json
{
  "message": "Привет, Уважаемый пользователь (кэш)!",
  "user": {
    "name": "Уважаемый пользователь (кэш)",
    "id": "1",
    "_fromCache": true
  },
  "greeting": { "id": "1", "text": "Привет" }
}
```

**Шаг 4**: Запустите User Service снова
```bash
# Если через Docker Compose:
docker start user

# Если локально: npm start в терминале user-service
```

**Шаг 5**: Подождите 10 секунд и сделайте запрос
Circuit Breaker перейдет в состояние HALF_OPEN, попробует снова и восстановит нормальную работу.

## Проверка отдельных сервисов

### Greeting Service (прямой доступ)
```bash
curl http://localhost:3001/greetings/1
curl http://localhost:3001/greetings/2
curl http://localhost:3001/greetings/5
```

### User Service (прямой доступ)
```bash
curl http://localhost:3002/users/1
curl http://localhost:3002/users/2
curl http://localhost:3002/users/3
```

## Остановка системы

### Docker Compose
```bash
docker-compose down
```

### Локальный запуск
Нажмите `Ctrl+C` в каждом терминале

## Материалы для сдачи

В папке `C:\msa-practice` находятся:

1. **Исходный код** - три папки с микросервисами
2. **README.md** - полная документация проекта
3. **REPORT.md** - отчет с ответами на вопросы
4. **docker-compose.yml** - файл для запуска всей системы
5. **.gitignore** - для Git репозитория

## Для создания Git репозитория

```bash
cd C:\msa-practice
git init
git add .
git commit -m "Практическая работа 5: Микросервисная архитектура"
git remote add origin <ваш-репозиторий>
git push -u origin main
```

## Скриншоты для отчета

Сделайте скриншоты:
1. Успешный запрос к `/hello?userId=1&greetingId=1`
2. Health checks всех трех сервисов
3. Метрики с `/metrics` эндпоинта
4. Работа Circuit Breaker (fallback ответ)
5. Восстановление после падения сервиса
