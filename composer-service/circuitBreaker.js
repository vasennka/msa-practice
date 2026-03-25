// composer-service/circuitBreaker.js
class CircuitBreaker {
  constructor(requestFunc, options = {}) {
    this.requestFunc = requestFunc;
    this.failureThreshold = options.failureThreshold || 3; // Порог ошибок
    this.timeout = options.timeout || 5000; // Время в Open состоянии (мс)
    this.fallbackFunc = options.fallbackFunc || (() => ({ error: "Сервис временно недоступен" }));

    this.failures = 0;
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
    this.nextAttempt = Date.now();
  }

  async call(...args) {
    console.log(`[CB] State: ${this.state}, Failures: ${this.failures}`);

    if (this.state === 'OPEN') {
      if (Date.now() > this.nextAttempt) {
        console.log('[CB] Half-open: пробуем снова...');
        this.state = 'HALF_OPEN';
      } else {
        console.log('[CB] Open: используем fallback');
        return this.fallbackFunc(...args);
      }
    }

    try {
      const result = await this.requestFunc(...args);
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure();
      throw err; // Пробрасываем ошибку дальше
    }
  }

  onSuccess() {
    this.failures = 0;
    if (this.state === 'HALF_OPEN') {
      console.log('[CB] Half-open success -> CLOSED');
      this.state = 'CLOSED';
    } else {
      this.state = 'CLOSED';
    }
  }

  onFailure() {
    this.failures++;
    console.log(`[CB] Failure count: ${this.failures}`);

    if (this.failures >= this.failureThreshold) {
      console.log('[CB] Threshold reached, opening circuit');
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.timeout;
    } else if (this.state === 'HALF_OPEN') {
      // Если в Half-open упал, сразу в Open
      console.log('[CB] Half-open failure -> OPEN');
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.timeout;
    }
  }
}

module.exports = CircuitBreaker;
