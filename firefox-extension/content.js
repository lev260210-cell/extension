// Content script для Firefox
(function() {
  'use strict';

  try {
    // Проверяем, что мы не на системной странице (Firefox использует about: и moz-extension:)
    if (window.location.protocol === 'chrome:' ||
        window.location.protocol === 'chrome-extension:' ||
        window.location.protocol === 'moz-extension:' ||
        window.location.protocol === 'about:') {
      return;
    }
    
    const currentUrl = window.location.href;
    if (!currentUrl || currentUrl.length > 2048) {
      return;
    }
    
    const MAX_EXECUTION_TIME = 10000;
    const startTime = Date.now();
    
    function checkTime() {
      return (Date.now() - startTime) < MAX_EXECUTION_TIME;
    }
    
    let mouseMovements = 0;
    const MAX_MOVEMENTS = 3;
    
    function simulateMouseMovement() {
      if (!checkTime() || mouseMovements >= MAX_MOVEMENTS) {
        return;
      }
      
      try {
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
        return;
      }
    }

    if (checkTime() && document.readyState === 'complete') {
      setTimeout(() => {
        if (checkTime() && Math.random() < 0.5) {
          simulateMouseMovement();
        }
      }, 1000 + Math.random() * 2000);
    }
    
  } catch (e) {
    return;
  }

})();


