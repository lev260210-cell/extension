// === БЕЗОПАСНОСТЬ: Валидация ===

/**
 * Валидация настроек на стороне клиента
 */
function validateSettings(settings) {
  if (!settings || typeof settings !== 'object') {
    return false;
  }
  
  const minInterval = Number(settings.minInterval);
  const maxInterval = Number(settings.maxInterval);
  
  if (isNaN(minInterval) || isNaN(maxInterval)) {
    return false;
  }
  
  // Уменьшены минимальные значения для большей частоты
  if (minInterval < 2 || minInterval > 3600) {
    return false;
  }
  
  if (maxInterval < 5 || maxInterval > 7200) {
    return false;
  }
  
  if (minInterval >= maxInterval) {
    return false;
  }
  
  return true;
}

/**
 * Санитизация числового значения
 */
function sanitizeNumber(value, min, max, defaultValue) {
  const num = Number(value);
  if (isNaN(num)) {
    return defaultValue;
  }
  return Math.max(min, Math.min(max, num));
}

// Определение активной предустановки по текущим значениям
function detectActivePreset() {
  const min = parseInt(minIntervalSlider.value);
  const max = parseInt(maxIntervalSlider.value);
  
  for (const [key, preset] of Object.entries(presets)) {
    if (min === preset.min && max === preset.max) {
      return key;
    }
  }
  return null;
}

// Элементы интерфейса
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const minIntervalSlider = document.getElementById('minInterval');
const maxIntervalSlider = document.getElementById('maxInterval');
const minIntervalValue = document.getElementById('minIntervalValue');
const maxIntervalValue = document.getElementById('maxIntervalValue');
const intervalRange = document.getElementById('intervalRange');
const frequency = document.getElementById('frequency');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');

let currentStatus = { isRunning: false, settings: null };
let categoriesData = {};
let currentCategories = {};

// Элементы статистики
const visitsTodayEl = document.getElementById('visitsToday');
const totalVisitsEl = document.getElementById('totalVisits');
const sessionDurationEl = document.getElementById('sessionDuration');
const sessionDurationItem = document.getElementById('sessionDurationItem');
const resetStatsBtn = document.getElementById('resetStatsBtn');
const activeCategoriesCount = document.getElementById('activeCategoriesCount');

// Элементы темы и категорий
const themeToggle = document.getElementById('themeToggle');
const categoriesList = document.getElementById('categoriesList');
const selectAllCategories = document.getElementById('selectAllCategories');
const deselectAllCategories = document.getElementById('deselectAllCategories');

// Предустановки частоты
const presetButtons = document.querySelectorAll('.preset-btn');
const presets = {
  max: { min: 2, max: 10, name: 'Максимальная' },      // ~360-1800 посещений/час
  high: { min: 5, max: 30, name: 'Высокая' },         // ~120-720 посещений/час
  medium: { min: 15, max: 60, name: 'Средняя' },      // ~60-240 посещений/час
  low: { min: 60, max: 300, name: 'Низкая' }          // ~12-60 посещений/час
};

// Вкладки
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Переключение вкладок
tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const targetTab = btn.getAttribute('data-tab');
    
    // Убираем активный класс у всех кнопок и контента
    tabButtons.forEach(b => b.classList.remove('active'));
    tabContents.forEach(c => {
      c.classList.remove('active');
      c.style.display = 'none';
    });
    
    // Активируем выбранную вкладку
    btn.classList.add('active');
    const targetContent = document.getElementById(targetTab + 'Tab');
    if (targetContent) {
      targetContent.classList.add('active');
      targetContent.style.display = 'block';
    }
  });
});

// Обновление статистики
function updateStatistics(statistics) {
  if (!statistics) return;
  
  if (visitsTodayEl) visitsTodayEl.textContent = statistics.visitsToday || 0;
  if (totalVisitsEl) totalVisitsEl.textContent = statistics.totalVisits || 0;
  
  if (statistics.sessionDuration && statistics.sessionDuration > 0) {
    if (sessionDurationItem) sessionDurationItem.style.display = 'flex';
    if (sessionDurationEl) {
      const minutes = Math.floor(statistics.sessionDuration / 60);
      const seconds = statistics.sessionDuration % 60;
      sessionDurationEl.textContent = minutes > 0 
        ? `${minutes} мин ${seconds} сек` 
        : `${seconds} сек`;
    }
  } else {
    if (sessionDurationItem) sessionDurationItem.style.display = 'none';
  }
}

// Форматирование времени
function formatDuration(seconds) {
  if (!seconds) return '0 сек';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours} ч ${minutes} мин`;
  } else if (minutes > 0) {
    return `${minutes} мин ${secs} сек`;
  } else {
    return `${secs} сек`;
  }
}

// Кнопка сброса статистики
if (resetStatsBtn) {
  resetStatsBtn.addEventListener('click', () => {
    if (confirm('Вы уверены, что хотите сбросить статистику?')) {
      chrome.runtime.sendMessage({ action: 'resetStatistics' }, (response) => {
        if (response && response.success) {
          updateStatistics(response.statistics);
        }
      });
    }
  });
}

// Загрузка темы
function loadTheme() {
  chrome.storage.local.get(['theme'], (result) => {
    if (result.theme === 'dark') {
      document.body.classList.add('dark-theme');
      if (themeToggle) themeToggle.textContent = '☀️';
    } else {
      document.body.classList.remove('dark-theme');
      if (themeToggle) themeToggle.textContent = '🌙';
    }
  });
}

// Переключение темы
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.contains('dark-theme');
    if (isDark) {
      document.body.classList.remove('dark-theme');
      themeToggle.textContent = '🌙';
      chrome.storage.local.set({ theme: 'light' });
    } else {
      document.body.classList.add('dark-theme');
      themeToggle.textContent = '☀️';
      chrome.storage.local.set({ theme: 'dark' });
    }
  });
}

// Инициализация категорий
function initCategories(categories) {
  if (!categories || Object.keys(categories).length === 0) {
    return;
  }
  
  categoriesData = categories;
  
  // Загружаем сохраненные фильтры
  chrome.storage.local.get(['categoryFilters'], (result) => {
    if (result.categoryFilters) {
      currentCategories = result.categoryFilters;
    } else {
      // По умолчанию все категории включены (пустой объект)
      currentCategories = {};
    }
    
    renderCategories();
    updateActiveCategoriesCount();
  });
}

// Отрисовка категорий
function renderCategories() {
  if (!categoriesList) return;
  
  categoriesList.innerHTML = '';
  
  for (const [key, category] of Object.entries(categoriesData)) {
    const isChecked = currentCategories[key] !== false; // По умолчанию включено
    
    const item = document.createElement('div');
    item.className = `category-item ${isChecked ? 'checked' : ''}`;
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `category-${key}`;
    checkbox.checked = isChecked;
    
    checkbox.addEventListener('change', () => {
      currentCategories[key] = checkbox.checked;
      item.classList.toggle('checked', checkbox.checked);
      saveCategoryFilters();
      updateActiveCategoriesCount();
    });
    
    const label = document.createElement('label');
    label.htmlFor = `category-${key}`;
    label.innerHTML = `
      <span>${category.name}</span>
      <span class="category-count">(${category.sites.length})</span>
    `;
    
    item.appendChild(checkbox);
    item.appendChild(label);
    categoriesList.appendChild(item);
  }
}

// Сохранение фильтров категорий
function saveCategoryFilters() {
  chrome.storage.local.set({ categoryFilters: currentCategories });
}

// Обновление счетчика активных категорий
function updateActiveCategoriesCount() {
  if (!activeCategoriesCount || !categoriesData) return;
  
  const totalCount = Object.keys(categoriesData).length;
  
  // Если объект пустой или все категории включены (не false), значит все активны
  const disabledCount = Object.values(currentCategories).filter(v => v === false).length;
  const activeCount = totalCount - disabledCount;
  
  if (disabledCount === 0 || Object.keys(currentCategories).length === 0) {
    activeCategoriesCount.textContent = 'Все';
  } else {
    activeCategoriesCount.textContent = `${activeCount} из ${totalCount}`;
  }
}

// Кнопки выбора всех/снятия всех категорий
if (selectAllCategories) {
  selectAllCategories.addEventListener('click', () => {
    currentCategories = {};
    renderCategories();
    updateActiveCategoriesCount();
    saveCategoryFilters();
  });
}

if (deselectAllCategories) {
  deselectAllCategories.addEventListener('click', () => {
    for (const key of Object.keys(categoriesData)) {
      currentCategories[key] = false;
    }
    renderCategories();
    updateActiveCategoriesCount();
    saveCategoryFilters();
  });
}

// Загрузка состояния при открытии popup с проверкой безопасности
chrome.runtime.sendMessage({ action: 'getStatus' }, (response) => {
  if (response && typeof response === 'object') {
    // Валидация ответа
    if (response.settings && validateSettings(response.settings)) {
      currentStatus = response;
      updateUI();
      if (response.statistics) {
        updateStatistics(response.statistics);
      }
      if (response.categories) {
        initCategories(response.categories);
      }
      
      // Загружаем фильтры категорий в настройки
      if (response.settings.categories) {
        currentCategories = response.settings.categories;
      }
    } else {
      // Используем значения по умолчанию при невалидных данных
      currentStatus = { isRunning: false, settings: null };
      updateUI();
    }
  }
  
  // Загружаем категории отдельно, если их нет в ответе
  if (!categoriesData || Object.keys(categoriesData).length === 0) {
    chrome.runtime.sendMessage({ action: 'getCategories' }, (response) => {
      if (response && response.categories) {
        initCategories(response.categories);
      }
    });
  }
});

// Загружаем тему при открытии
loadTheme();

// Обновление статистики каждые 2 секунды, если расширение работает
setInterval(() => {
  if (currentStatus.isRunning) {
    chrome.runtime.sendMessage({ action: 'getStatistics' }, (response) => {
      if (response && response.statistics) {
        updateStatistics(response.statistics);
      }
    });
  }
}, 2000);

// Обновление интерфейса
function updateUI() {
  if (currentStatus.isRunning) {
    statusIndicator.className = 'status-indicator active';
    statusText.textContent = 'Работает';
    startBtn.disabled = true;
    stopBtn.disabled = false;
  } else {
    statusIndicator.className = 'status-indicator';
    statusText.textContent = 'Остановлено';
    startBtn.disabled = false;
    stopBtn.disabled = true;
  }

   if (currentStatus.settings) {
     minIntervalSlider.value = currentStatus.settings.minInterval || 5;
     maxIntervalSlider.value = currentStatus.settings.maxInterval || 30;
     updateIntervalDisplay();
   } else {
     // Устанавливаем значения по умолчанию (высокая частота)
     minIntervalSlider.value = 5;
     maxIntervalSlider.value = 30;
     updateIntervalDisplay();
   }
}

 // Обновление отображения интервалов с валидацией
 function updateIntervalDisplay() {
   // БЕЗОПАСНОСТЬ: Санитизация значений (обновлены минимальные значения)
   const min = sanitizeNumber(parseInt(minIntervalSlider.value), 2, 3600, 5);
   const max = sanitizeNumber(parseInt(maxIntervalSlider.value), 5, 7200, 30);
  
  // Обновляем значения слайдеров если они были изменены
  if (parseInt(minIntervalSlider.value) !== min) {
    minIntervalSlider.value = min;
  }
  if (parseInt(maxIntervalSlider.value) !== max) {
    maxIntervalSlider.value = max;
  }
  
   // Проверяем корректность диапазона
   if (min >= max) {
     const correctedMin = Math.max(2, max - 3);
     minIntervalSlider.value = correctedMin;
     minIntervalValue.textContent = correctedMin;
   } else {
     minIntervalValue.textContent = min;
   }
   
   // Обновляем активную предустановку
   const activePreset = detectActivePreset();
   presetButtons.forEach(btn => {
     btn.classList.remove('active');
     if (btn.getAttribute('data-preset') === activePreset) {
       btn.classList.add('active');
     }
   });
  
  maxIntervalValue.textContent = max;
  intervalRange.textContent = `${min}-${max} сек`;
  
  // Вычисляем среднюю частоту посещений в час
  const avgInterval = (min + max) / 2;
  const visitsPerHour = Math.round(3600 / avgInterval);
  frequency.textContent = visitsPerHour;
}

 // Обработчики слайдеров
 minIntervalSlider.addEventListener('input', () => {
   const min = parseInt(minIntervalSlider.value);
   const max = parseInt(maxIntervalSlider.value);
   
   if (min >= max) {
     minIntervalSlider.value = Math.max(2, max - 3);
   }
   
   updateIntervalDisplay();
 });
 
 maxIntervalSlider.addEventListener('input', () => {
   const min = parseInt(minIntervalSlider.value);
   const max = parseInt(maxIntervalSlider.value);
   
   if (max <= min) {
     maxIntervalSlider.value = min + 3;
   }
   
   updateIntervalDisplay();
 });

// Кнопка запуска с валидацией
startBtn.addEventListener('click', () => {
   // БЕЗОПАСНОСТЬ: Валидация и санитизация настроек (обновлены минимальные значения)
   const settings = {
     minInterval: sanitizeNumber(parseInt(minIntervalSlider.value), 2, 3600, 5),
     maxInterval: sanitizeNumber(parseInt(maxIntervalSlider.value), 5, 7200, 30)
   };
   
   // Дополнительная проверка диапазона
   if (settings.minInterval >= settings.maxInterval) {
     settings.minInterval = Math.max(2, settings.maxInterval - 3);
   }
  
  // Добавляем фильтры категорий к настройкам
  settings.categories = currentCategories;
  
  // БЕЗОПАСНОСТЬ: Финальная валидация перед отправкой
  if (!validateSettings(settings)) {
    console.error('Невалидные настройки');
    alert('Пожалуйста, проверьте настройки интервалов');
    return;
  }

  // БЕЗОПАСНОСТЬ: Проверка, что сообщение отправляется в правильном формате
  const message = {
    action: 'start',
    settings: settings
  };
  
  // Проверка формата сообщения
  if (typeof message.action !== 'string' || message.action !== 'start') {
    console.error('Невалидное действие');
    return;
  }

  chrome.runtime.sendMessage(message, (response) => {
    // БЕЗОПАСНОСТЬ: Валидация ответа
    if (response && typeof response === 'object' && response.success === true) {
      currentStatus.isRunning = true;
      currentStatus.settings = settings;
      updateUI();
    } else if (response && response.error) {
      console.error('Ошибка:', response.error);
      alert('Ошибка запуска: ' + response.error);
    }
  });
});

// Кнопка остановки с валидацией
stopBtn.addEventListener('click', () => {
  // БЕЗОПАСНОСТЬ: Проверка формата сообщения
  const message = { action: 'stop' };
  
  if (typeof message.action !== 'string' || message.action !== 'stop') {
    console.error('Невалидное действие');
    return;
  }
  
  chrome.runtime.sendMessage(message, (response) => {
    // БЕЗОПАСНОСТЬ: Валидация ответа
    if (response && typeof response === 'object' && response.success === true) {
      currentStatus.isRunning = false;
      updateUI();
    } else if (response && response.error) {
      console.error('Ошибка:', response.error);
    }
  });
});

// Обработчики предустановок частоты
presetButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const preset = btn.getAttribute('data-preset');
    
    if (presets[preset]) {
      // Убираем активный класс у всех кнопок
      presetButtons.forEach(b => b.classList.remove('active'));
      // Активируем выбранную
      btn.classList.add('active');
      
      // Устанавливаем значения
      minIntervalSlider.value = presets[preset].min;
      maxIntervalSlider.value = presets[preset].max;
      updateIntervalDisplay();
    }
  });
});

// Инициализация
updateIntervalDisplay();

