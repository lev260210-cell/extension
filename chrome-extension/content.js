// Content script для дополнительных действий на странице
// БЕЗОПАСНОСТЬ: Изолированный контекст с защитой

(function() {
  'use strict';

  // БЕЗОПАСНОСТЬ: Проверка, что скрипт выполняется в безопасном контексте
  try {
    // Проверяем, что мы не на системной странице
    if (window.location.protocol === 'chrome:' ||
        window.location.protocol === 'chrome-extension:' ||
        window.location.protocol === 'edge:' ||
        window.location.protocol === 'about:') {
      return; // Выходим на системных страницах
    }
    
    // БЕЗОПАСНОСТЬ: Проверка URL
    const currentUrl = window.location.href;
    if (!currentUrl || currentUrl.length > 2048) {
      return; // Слишком длинный или пустой URL
    }
    
    // БЕЗОПАСНОСТЬ: Ограничение времени выполнения
    const MAX_EXECUTION_TIME = 10000; // 10 секунд
    const startTime = Date.now();
    
    function checkTime() {
      return (Date.now() - startTime) < MAX_EXECUTION_TIME;
    }
    
    // БЕЗОПАСНОСТЬ: Ограничение количества действий
    let mouseMovements = 0;
    const MAX_MOVEMENTS = 3;
    
    function simulateMouseMovement() {
      // Проверки безопасности
      if (!checkTime() || mouseMovements >= MAX_MOVEMENTS) {
        return;
      }
      
      try {
        // БЕЗОПАСНОСТЬ: Валидация размеров окна
        const width = Math.min(window.innerWidth || 0, 10000);
        const height = Math.min(window.innerHeight || 0, 10000);
        
        if (width <= 0 || height <= 0) {
          return;
        }
        
        const event = new MouseEvent('mousemove', {
          view: window,
          bubbles: true,
          cancelable: true,
          clientX: Math.random() * width,
          clientY: Math.random() * height
        });

        document.dispatchEvent(event);
        mouseMovements++;

        if (mouseMovements < MAX_MOVEMENTS && checkTime()) {
          setTimeout(() => {
            if (checkTime()) {
              simulateMouseMovement();
            }
          }, 2000 + Math.random() * 3000);
        }
      } catch (e) {
        // БЕЗОПАСНОСТЬ: Игнорируем ошибки, не логируем чувствительные данные
        return;
      }
    }

    // БЕЗОПАСНОСТЬ: Запускаем движения мыши только если контекст безопасен
    if (checkTime() && document.readyState === 'complete') {
      setTimeout(() => {
        if (checkTime() && Math.random() < 0.5) {
          simulateMouseMovement();
        }
      }, 1000 + Math.random() * 2000);
    }
    
  } catch (e) {
    // БЕЗОПАСНОСТЬ: Молча игнорируем ошибки, не раскрываем информацию
    return;
  }

})();

