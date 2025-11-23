// Список проверенных и нейтральных сайтов, организованных по категориям
const WEBSITES_BY_CATEGORY = {
  search: {
    name: 'Поисковые системы',
    sites: [
      "https://www.google.com",
      "https://yandex.ru",
      "https://www.bing.com",
      "https://duckduckgo.com",
      "https://www.yahoo.com",
    ]
  },
  news: {
    name: 'Новости',
    sites: [
      "https://www.bbc.com",
      "https://www.reuters.com",
      "https://ria.ru",
      "https://tass.ru",
      "https://lenta.ru",
      "https://www.rbc.ru",
      "https://www.gazeta.ru",
    ]
  },
  tech: {
    name: 'Технологии',
    sites: [
      "https://www.github.com",
      "https://stackoverflow.com",
      "https://news.ycombinator.com",
      "https://habr.com",
      "https://www.techcrunch.com",
      "https://arstechnica.com",
      "https://www.w3schools.com",
      "https://developer.mozilla.org",
      "https://www.codecademy.com",
    ]
  },
  video: {
    name: 'Видео и развлечения',
    sites: [
      "https://www.youtube.com",
      "https://rutube.ru",
      "https://www.vimeo.com",
      "https://www.imdb.com",
      "https://www.kinopoisk.ru",
    ]
  },
  social: {
    name: 'Социальные сети',
    sites: [
      "https://vk.com",
      "https://ok.ru",
      "https://www.linkedin.com",
      "https://www.pinterest.com",
    ]
  },
  shopping: {
    name: 'Электронная коммерция',
    sites: [
      "https://www.amazon.com",
      "https://www.ebay.com",
      "https://www.aliexpress.com",
      "https://www.wildberries.ru",
      "https://www.ozon.ru",
      "https://market.yandex.ru",
    ]
  },
  education: {
    name: 'Образование',
    sites: [
      "https://www.wikipedia.org",
      "https://ru.wikipedia.org",
      "https://www.khanacademy.org",
      "https://www.coursera.org",
      "https://www.edx.org",
      "https://stepik.org",
      "https://geekbrains.ru",
    ]
  },
  travel: {
    name: 'Путешествия',
    sites: [
      "https://www.booking.com",
      "https://www.tripadvisor.com",
      "https://www.expedia.com",
      "https://www.aviasales.ru",
    ]
  },
  sports: {
    name: 'Спорт',
    sites: [
      "https://www.sports.ru",
      "https://www.championat.com",
    ]
  },
  music: {
    name: 'Музыка',
    sites: [
      "https://music.yandex.ru",
      "https://soundcloud.com",
      "https://www.last.fm",
    ]
  },
  blogs: {
    name: 'Блоги и форумы',
    sites: [
      "https://www.medium.com",
      "https://www.wordpress.com",
      "https://www.livejournal.com",
      "https://pikabu.ru",
    ]
  },
  other: {
    name: 'Разное',
    sites: [
      "https://www.quora.com",
      "https://www.imgur.com",
      "https://www.flickr.com",
    ]
  }
};

// Получить все сайты (для обратной совместимости)
function getAllWebsites() {
  return Object.values(WEBSITES_BY_CATEGORY).flatMap(category => category.sites);
}

// Получить сайты по активным категориям
function getWebsitesByCategories(enabledCategories) {
  if (!enabledCategories || Object.keys(enabledCategories).length === 0) {
    // Если фильтры не настроены, возвращаем все сайты
    return getAllWebsites();
  }
  
  const websites = [];
  for (const [category, enabled] of Object.entries(enabledCategories)) {
    if (enabled && WEBSITES_BY_CATEGORY[category]) {
      websites.push(...WEBSITES_BY_CATEGORY[category].sites);
    }
  }
  
  // Если ни одна категория не выбрана, возвращаем все сайты
  return websites.length > 0 ? websites : getAllWebsites();
}

// Состояние расширения
let isRunning = false;
let intervalId = null;
let currentSettings = {
  minInterval: 5,       // секунды (уменьшено для большей частоты)
  maxInterval: 30,       // секунды (уменьшено для большей частоты)
  enabled: false,
  categories: {}  // Фильтры по категориям (пустой объект = все категории)
};

// Статистика работы
let statistics = {
  totalVisits: 0,
  sessionStartTime: null,
  lastVisitTime: null,
  visitsToday: 0,
  lastResetDate: new Date().toDateString()
};

// Хеш списка сайтов для проверки целостности (опционально)
const WEBSITES_HASH = 'verified_list_v1';

// === БЕЗОПАСНОСТЬ: Валидация и проверки ===

/**
 * Проверка, что URL находится в whitelist
 */
function isValidWebsite(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }
  
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    
    // Проверяем, что URL начинается с https://
    if (!url.startsWith('https://')) {
      return false;
    }
    
    // Проверяем наличие в whitelist (все категории)
    const allWebsites = getAllWebsites();
    return allWebsites.some(site => {
      try {
        const siteUrl = new URL(site);
        return siteUrl.hostname.toLowerCase() === hostname;
      } catch (e) {
        return false;
      }
    });
  } catch (e) {
    return false;
  }
}

/**
 * Валидация настроек
 */
function validateSettings(settings) {
  if (!settings || typeof settings !== 'object') {
    return false;
  }
  
  const minInterval = Number(settings.minInterval);
  const maxInterval = Number(settings.maxInterval);
  
  // Проверяем диапазоны
  if (isNaN(minInterval) || isNaN(maxInterval)) {
    return false;
  }
  
  // Обновлены минимальные значения для поддержки высокой частоты
  if (minInterval < 2 || minInterval > 3600) {
    return false;
  }
  
  if (maxInterval < 5 || maxInterval > 7200) {
    return false;
  }
  
  if (minInterval >= maxInterval) {
    return false;
  }
  
  // Валидация категорий (если указаны)
  if (settings.categories && typeof settings.categories === 'object') {
    // Проверяем, что все ключи категорий валидны
    for (const categoryKey of Object.keys(settings.categories)) {
      if (!WEBSITES_BY_CATEGORY[categoryKey]) {
        console.warn('Неизвестная категория:', categoryKey);
        // Не блокируем, просто игнорируем неизвестные категории
      }
    }
  }
  
  return true;
}

/**
 * Проверка источника сообщения (только от расширения)
 */
function isValidSender(sender) {
  if (!sender) {
    return false;
  }
  
  // Проверяем, что сообщение пришло от нашего расширения
  if (sender.id !== chrome.runtime.id) {
    return false;
  }
  
  // Проверяем, что это popup, background или наш content script
  if (sender.url) {
    const extensionUrl = chrome.runtime.getURL('');
    // Сообщения должны приходить от нашего расширения
    if (!sender.url.startsWith(extensionUrl) && 
        !sender.url.startsWith('chrome-extension://' + chrome.runtime.id)) {
      return false;
    }
  }
  
  // Разрешаем сообщения от нашего расширения
  return true;
}

/**
 * Санитизация строки (защита от XSS)
 */
function sanitizeString(str) {
  if (typeof str !== 'string') {
    return '';
  }
  
  return str
    .replace(/[<>]/g, '') // Удаляем потенциально опасные символы
    .substring(0, 1000); // Ограничиваем длину
}

// Загрузка настроек при запуске с валидацией
chrome.storage.local.get(['settings', 'categoryFilters'], (result) => {
  if (result.settings && validateSettings(result.settings)) {
    currentSettings = { ...currentSettings, ...result.settings };
    // Ограничиваем значения (обновлены минимальные для высокой частоты)
    currentSettings.minInterval = Math.max(2, Math.min(3600, currentSettings.minInterval));
    currentSettings.maxInterval = Math.max(5, Math.min(7200, currentSettings.maxInterval));
    
    // Загружаем фильтры категорий, если они есть
    if (result.categoryFilters) {
      currentSettings.categories = result.categoryFilters;
    }
  }
});

// Слушатель сообщений от popup с проверкой безопасности
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Проверка источника
  if (!isValidSender(sender)) {
    console.warn('Блокировано сообщение от неавторизованного источника');
    sendResponse({ success: false, error: 'Unauthorized' });
    return false;
  }
  
  // Валидация запроса
  if (!request || typeof request !== 'object') {
    sendResponse({ success: false, error: 'Invalid request' });
    return false;
  }
  
  try {
    if (request.action === 'start') {
      // Валидация настроек перед запуском
      if (!validateSettings(request.settings)) {
        sendResponse({ success: false, error: 'Invalid settings' });
        return false;
      }
      startTrafficGeneration(request.settings);
      sendResponse({ success: true });
    } else if (request.action === 'stop') {
      stopTrafficGeneration();
      sendResponse({ success: true });
  } else if (request.action === 'getStatus') {
    // Обновляем статистику перед отправкой
    updateStatistics();
    sendResponse({ 
      isRunning, 
      settings: currentSettings,
      statistics: statistics,
      categories: WEBSITES_BY_CATEGORY
    });
  } else if (request.action === 'getCategories') {
    sendResponse({ categories: WEBSITES_BY_CATEGORY });
  } else if (request.action === 'getStatistics') {
    updateStatistics();
    sendResponse({ statistics: statistics });
  } else if (request.action === 'resetStatistics') {
    resetStatistics();
    sendResponse({ success: true, statistics: statistics });
  } else {
      sendResponse({ success: false, error: 'Unknown action' });
    }
  } catch (error) {
    console.error('Ошибка обработки сообщения:', error);
    sendResponse({ success: false, error: 'Processing error' });
  }
  
  return true;
});

// Обновление статистики
function updateStatistics() {
  const today = new Date().toDateString();
  
  // Сбрасываем счетчик посещений за день, если дата изменилась
  if (statistics.lastResetDate !== today) {
    statistics.visitsToday = 0;
    statistics.lastResetDate = today;
  }
  
  // Вычисляем время работы сессии
  if (statistics.sessionStartTime && isRunning) {
    statistics.sessionDuration = Math.floor((Date.now() - statistics.sessionStartTime) / 1000);
  } else {
    statistics.sessionDuration = 0;
  }
  
  // Сохраняем статистику
  chrome.storage.local.set({ statistics: statistics });
}

// Сброс статистики
function resetStatistics() {
  statistics = {
    totalVisits: 0,
    sessionStartTime: isRunning ? Date.now() : null,
    lastVisitTime: null,
    visitsToday: 0,
    lastResetDate: new Date().toDateString(),
    sessionDuration: 0
  };
  chrome.storage.local.set({ statistics: statistics });
}

// Загрузка статистики при запуске
chrome.storage.local.get(['statistics'], (result) => {
  if (result.statistics) {
    statistics = { ...statistics, ...result.statistics };
    // Проверяем, нужно ли сбросить счетчик за день
    const today = new Date().toDateString();
    if (statistics.lastResetDate !== today) {
      statistics.visitsToday = 0;
      statistics.lastResetDate = today;
    }
  }
});

// Запуск генерации трафика
function startTrafficGeneration(settings) {
  if (isRunning) {
    return;
  }

  isRunning = true;
  currentSettings = { ...currentSettings, ...settings };
  currentSettings.enabled = true;
  
  // Сохраняем фильтры категорий отдельно для удобства
  if (settings.categories) {
    chrome.storage.local.set({ categoryFilters: settings.categories });
  }
  
  // Инициализируем статистику сессии
  if (!statistics.sessionStartTime) {
    statistics.sessionStartTime = Date.now();
  }
  
  // Сохраняем настройки и статистику
  chrome.storage.local.set({ settings: currentSettings });
  updateStatistics();
  
  // Обновляем badge
  chrome.action.setBadgeText({ text: 'ON' });
  chrome.action.setBadgeBackgroundColor({ color: '#4CAF50' });
  
  // Запускаем первый визит сразу
  visitRandomWebsite();
  
  // Планируем следующие визиты
  scheduleNextVisit();
}

// Остановка генерации трафика
function stopTrafficGeneration() {
  if (!isRunning) {
    return;
  }

  isRunning = false;
  currentSettings.enabled = false;
  
  if (intervalId) {
    clearTimeout(intervalId);
    intervalId = null;
  }
  
  // Обновляем статистику
  updateStatistics();
  statistics.sessionStartTime = null;
  
  // Обновляем badge
  chrome.action.setBadgeText({ text: '' });
  
  // Сохраняем настройки и статистику
  chrome.storage.local.set({ settings: currentSettings });
  chrome.storage.local.set({ statistics: statistics });
}

// Планирование следующего визита
function scheduleNextVisit() {
  if (!isRunning) {
    return;
  }

  const delay = getRandomDelay(
    currentSettings.minInterval * 1000,
    currentSettings.maxInterval * 1000
  );

  intervalId = setTimeout(() => {
    if (isRunning) {
      visitRandomWebsite();
      scheduleNextVisit();
    }
  }, delay);
}

// Посещение случайного сайта с проверкой безопасности
function visitRandomWebsite() {
  // Получаем список сайтов с учетом фильтров категорий
  const availableWebsites = getWebsitesByCategories(currentSettings.categories);
  
  if (availableWebsites.length === 0) {
    console.error('Нет доступных сайтов для посещения');
    return;
  }
  
  // Выбираем случайный сайт из доступных
  const randomIndex = Math.floor(Math.random() * availableWebsites.length);
  const randomSite = availableWebsites[randomIndex];
  
  // БЕЗОПАСНОСТЬ: Проверяем URL перед использованием
  if (!isValidWebsite(randomSite)) {
    console.error('Попытка открыть невалидный URL:', randomSite);
    return;
  }
  
  // БЕЗОПАСНОСТЬ: Дополнительная проверка формата URL
  try {
    const url = new URL(randomSite);
    if (url.protocol !== 'https:') {
      console.error('Только HTTPS разрешен:', randomSite);
      return;
    }
  } catch (e) {
    console.error('Некорректный URL:', randomSite);
    return;
  }
  
  chrome.tabs.create({
    url: randomSite,
    active: false  // Открываем в фоне
  }, (tab) => {
    if (chrome.runtime.lastError) {
      console.error('Ошибка создания вкладки:', chrome.runtime.lastError);
      return;
    }
    
    // После загрузки страницы выполняем действия
    chrome.tabs.onUpdated.addListener(function listener(tabId, info) {
      if (tabId === tab.id && info.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(listener);
        
        // Проверяем, что вкладка все еще существует
        chrome.tabs.get(tabId, (tabInfo) => {
          if (chrome.runtime.lastError || !tabInfo) {
            return;
          }
          
          // БЕЗОПАСНОСТЬ: Проверяем финальный URL вкладки
          if (tabInfo.url && isValidWebsite(tabInfo.url)) {
            // Обновляем статистику
            statistics.totalVisits++;
            statistics.visitsToday++;
            statistics.lastVisitTime = Date.now();
            updateStatistics();
            
            // Обновляем badge с количеством посещений
            chrome.action.setBadgeText({ 
              text: statistics.visitsToday > 0 ? statistics.visitsToday.toString() : 'ON' 
            });
            
            // Имитируем человеческое поведение на странице
            simulateHumanBehavior(tab.id);
            
            // Закрываем вкладку через случайное время (имитация чтения)
            const readingTime = getRandomDelay(5000, 30000);
            setTimeout(() => {
              chrome.tabs.get(tabId, () => {
                if (!chrome.runtime.lastError) {
                  chrome.tabs.remove(tabId);
                }
              });
            }, readingTime);
          } else {
            // Если URL изменился на небезопасный, закрываем вкладку
            chrome.tabs.remove(tabId);
          }
        });
      }
    });
  });
}

// Имитация человеческого поведения на странице с защитой
function simulateHumanBehavior(tabId) {
  // БЕЗОПАСНОСТЬ: Проверка tabId
  if (!tabId || typeof tabId !== 'number' || tabId < 0) {
    console.error('Невалидный tabId:', tabId);
    return;
  }
  
  // БЕЗОПАСНОСТЬ: Проверяем существование вкладки перед выполнением скрипта
  chrome.tabs.get(tabId, (tab) => {
    if (chrome.runtime.lastError || !tab) {
      console.error('Вкладка не найдена:', tabId);
      return;
    }
    
    // БЕЗОПАСНОСТЬ: Проверяем URL вкладки
    if (!tab.url || !isValidWebsite(tab.url)) {
      console.error('Небезопасный URL вкладки:', tab.url);
      return;
    }
    
    // БЕЗОПАСНОСТЬ: Проверяем, что это не системная страница
    if (tab.url.startsWith('chrome://') || 
        tab.url.startsWith('chrome-extension://') ||
        tab.url.startsWith('edge://') ||
        tab.url.startsWith('about:')) {
      console.error('Попытка выполнить скрипт на системной странице');
      return;
    }
    
    chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: () => {
        // БЕЗОПАСНОСТЬ: Изолированная функция с ограничениями
        'use strict';
        
        // Ограничиваем время выполнения
        const MAX_EXECUTION_TIME = 30000; // 30 секунд
        const startTime = Date.now();
        
        // Функция проверки времени выполнения
        function checkTime() {
          if (Date.now() - startTime > MAX_EXECUTION_TIME) {
            return false;
          }
          return true;
        }
        
        // Прокрутка страницы с ограничениями
        const scrollSteps = Math.min(Math.floor(Math.random() * 5) + 3, 7);
        let currentScroll = 0;
        let scrollCount = 0;
        const MAX_SCROLLS = 10;
        
        const scrollInterval = setInterval(() => {
          if (!checkTime() || scrollCount >= MAX_SCROLLS) {
            clearInterval(scrollInterval);
            return;
          }
          
          scrollCount++;
          const scrollAmount = Math.min(Math.floor(Math.random() * 600) + 200, 1000);
          currentScroll += scrollAmount;
          
          try {
            window.scrollBy({
              top: scrollAmount,
              behavior: 'smooth'
            });
          } catch (e) {
            clearInterval(scrollInterval);
            return;
          }
          
          if (currentScroll >= document.body.scrollHeight * 0.8) {
            clearInterval(scrollInterval);
            
            // Иногда прокручиваем вверх
            if (Math.random() < 0.3 && checkTime()) {
              setTimeout(() => {
                if (checkTime()) {
                  try {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } catch (e) {
                    // Игнорируем ошибки
                  }
                }
              }, 1000);
            }
          }
        }, 800 + Math.random() * 1200);
        
        // Останавливаем прокрутку через случайное время
        setTimeout(() => {
          clearInterval(scrollInterval);
        }, Math.min(10000 + Math.random() * 20000, MAX_EXECUTION_TIME));
        
        // Иногда кликаем по случайной ссылке (с защитой)
        if (Math.random() < 0.4 && checkTime()) {
          setTimeout(() => {
            if (!checkTime()) return;
            
            try {
              const links = document.querySelectorAll('a[href]');
              if (links.length > 0 && links.length < 10000) { // Защита от перегрузки
                const randomLink = links[Math.floor(Math.random() * links.length)];
                const href = randomLink.getAttribute('href');
                
                // БЕЗОПАСНОСТЬ: Строгая проверка ссылки
                if (href && 
                    typeof href === 'string' &&
                    href.length < 2048 && // Ограничение длины
                    !href.startsWith('#') && 
                    !href.startsWith('javascript:') &&
                    !href.startsWith('data:') &&
                    !href.startsWith('vbscript:') &&
                    !href.includes('<script') &&
                    !href.includes('onerror') &&
                    !href.includes('onclick')) {
                  
                  // Прокручиваем к ссылке
                  try {
                    randomLink.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  } catch (e) {
                    return;
                  }
                  
                  // Кликаем через небольшую задержку
                  setTimeout(() => {
                    if (checkTime()) {
                      try {
                        randomLink.click();
                      } catch (e) {
                        // Игнорируем ошибки клика
                      }
                    }
                  }, 500 + Math.random() * 1000);
                }
              }
            } catch (e) {
              // Игнорируем ошибки
            }
          }, 3000 + Math.random() * 5000);
        }
      }
    }).catch(error => {
      console.error('Ошибка выполнения скрипта:', error);
    });
  });
}

// Получение случайной задержки
function getRandomDelay(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Проверка состояния при запуске расширения
chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.get(['settings'], (result) => {
    if (result.settings && result.settings.enabled) {
      startTrafficGeneration(result.settings);
    }
  });
});

// Восстановление состояния при перезагрузке расширения
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['settings'], (result) => {
    if (result.settings && result.settings.enabled) {
      startTrafficGeneration(result.settings);
    }
  });
});

