// Адаптация API для Firefox (используем browser.* или chrome.*)
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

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
    return getAllWebsites();
  }
  
  const websites = [];
  for (const [category, enabled] of Object.entries(enabledCategories)) {
    if (enabled && WEBSITES_BY_CATEGORY[category]) {
      websites.push(...WEBSITES_BY_CATEGORY[category].sites);
    }
  }
  
  return websites.length > 0 ? websites : getAllWebsites();
}

// Состояние расширения
let isRunning = false;
let intervalId = null;
let currentSettings = {
  minInterval: 5,
  maxInterval: 30,
  enabled: false,
  categories: {}
};

// Статистика работы
let statistics = {
  totalVisits: 0,
  sessionStartTime: null,
  lastVisitTime: null,
  visitsToday: 0,
  lastResetDate: new Date().toDateString()
};

// === БЕЗОПАСНОСТЬ: Валидация и проверки ===

function isValidWebsite(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }
  
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    
    if (!url.startsWith('https://')) {
      return false;
    }
    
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

function validateSettings(settings) {
  if (!settings || typeof settings !== 'object') {
    return false;
  }
  
  const minInterval = Number(settings.minInterval);
  const maxInterval = Number(settings.maxInterval);
  
  if (isNaN(minInterval) || isNaN(maxInterval)) {
    return false;
  }
  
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

function isValidSender(sender) {
  if (!sender) {
    return false;
  }
  
  if (sender.id !== browserAPI.runtime.id) {
    return false;
  }
  
  return true;
}

// Загрузка настроек при запуске
browserAPI.storage.local.get(['settings', 'categoryFilters'], (result) => {
  if (result.settings && validateSettings(result.settings)) {
    currentSettings = { ...currentSettings, ...result.settings };
    currentSettings.minInterval = Math.max(2, Math.min(3600, currentSettings.minInterval));
    currentSettings.maxInterval = Math.max(5, Math.min(7200, currentSettings.maxInterval));
    
    if (result.categoryFilters) {
      currentSettings.categories = result.categoryFilters;
    }
  }
});

// Слушатель сообщений
browserAPI.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!isValidSender(sender)) {
    sendResponse({ success: false, error: 'Unauthorized' });
    return false;
  }
  
  if (!request || typeof request !== 'object') {
    sendResponse({ success: false, error: 'Invalid request' });
    return false;
  }
  
  try {
    if (request.action === 'start') {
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
  
  if (statistics.lastResetDate !== today) {
    statistics.visitsToday = 0;
    statistics.lastResetDate = today;
  }
  
  if (statistics.sessionStartTime && isRunning) {
    statistics.sessionDuration = Math.floor((Date.now() - statistics.sessionStartTime) / 1000);
  } else {
    statistics.sessionDuration = 0;
  }
  
  browserAPI.storage.local.set({ statistics: statistics });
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
  browserAPI.storage.local.set({ statistics: statistics });
}

// Загрузка статистики при запуске
browserAPI.storage.local.get(['statistics'], (result) => {
  if (result.statistics) {
    statistics = { ...statistics, ...result.statistics };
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
  
  if (settings.categories) {
    browserAPI.storage.local.set({ categoryFilters: settings.categories });
  }
  
  if (!statistics.sessionStartTime) {
    statistics.sessionStartTime = Date.now();
  }
  
  browserAPI.storage.local.set({ settings: currentSettings });
  updateStatistics();
  
  // Обновляем badge (Firefox использует browserAction)
  browserAPI.browserAction.setBadgeText({ text: 'ON' });
  browserAPI.browserAction.setBadgeBackgroundColor({ color: '#4CAF50' });
  
  visitRandomWebsite();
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
  
  updateStatistics();
  statistics.sessionStartTime = null;
  
  browserAPI.browserAction.setBadgeText({ text: '' });
  
  browserAPI.storage.local.set({ settings: currentSettings });
  browserAPI.storage.local.set({ statistics: statistics });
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

// Посещение случайного сайта
function visitRandomWebsite() {
  const availableWebsites = getWebsitesByCategories(currentSettings.categories);
  
  if (availableWebsites.length === 0) {
    console.error('Нет доступных сайтов для посещения');
    return;
  }
  
  const randomIndex = Math.floor(Math.random() * availableWebsites.length);
  const randomSite = availableWebsites[randomIndex];
  
  if (!isValidWebsite(randomSite)) {
    console.error('Попытка открыть невалидный URL:', randomSite);
    return;
  }
  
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
  
  browserAPI.tabs.create({
    url: randomSite,
    active: false
  }, (tab) => {
    if (browserAPI.runtime.lastError) {
      console.error('Ошибка создания вкладки:', browserAPI.runtime.lastError);
      return;
    }
    
    browserAPI.tabs.onUpdated.addListener(function listener(tabId, info) {
      if (tabId === tab.id && info.status === 'complete') {
        browserAPI.tabs.onUpdated.removeListener(listener);
        
        browserAPI.tabs.get(tabId, (tabInfo) => {
          if (browserAPI.runtime.lastError || !tabInfo) {
            return;
          }
          
          if (tabInfo.url && isValidWebsite(tabInfo.url)) {
            statistics.totalVisits++;
            statistics.visitsToday++;
            statistics.lastVisitTime = Date.now();
            updateStatistics();
            
            browserAPI.browserAction.setBadgeText({ 
              text: statistics.visitsToday > 0 ? statistics.visitsToday.toString() : 'ON' 
            });
            
            simulateHumanBehavior(tab.id);
            
            const readingTime = getRandomDelay(5000, 30000);
            setTimeout(() => {
              browserAPI.tabs.get(tabId, () => {
                if (!browserAPI.runtime.lastError) {
                  browserAPI.tabs.remove(tabId);
                }
              });
            }, readingTime);
          } else {
            browserAPI.tabs.remove(tabId);
          }
        });
      }
    });
  });
}

// Имитация человеческого поведения (Firefox использует tabs.executeScript)
function simulateHumanBehavior(tabId) {
  if (!tabId || typeof tabId !== 'number' || tabId < 0) {
    console.error('Невалидный tabId:', tabId);
    return;
  }
  
  browserAPI.tabs.get(tabId, (tab) => {
    if (browserAPI.runtime.lastError || !tab) {
      console.error('Вкладка не найдена:', tabId);
      return;
    }
    
    if (!tab.url || !isValidWebsite(tab.url)) {
      console.error('Небезопасный URL вкладки:', tab.url);
      return;
    }
    
    if (tab.url.startsWith('about:') || 
        tab.url.startsWith('moz-extension://') ||
        tab.url.startsWith('chrome://')) {
      console.error('Попытка выполнить скрипт на системной странице');
      return;
    }
    
    // Firefox использует tabs.executeScript вместо scripting.executeScript
    browserAPI.tabs.executeScript(tabId, {
      code: `
        (function() {
          'use strict';
          
          const MAX_EXECUTION_TIME = 30000;
          const startTime = Date.now();
          
          function checkTime() {
            return (Date.now() - startTime) < MAX_EXECUTION_TIME;
          }
          
          let scrollCount = 0;
          const MAX_SCROLLS = 10;
          
          const scrollInterval = setInterval(() => {
            if (!checkTime() || scrollCount >= MAX_SCROLLS) {
              clearInterval(scrollInterval);
              return;
            }
            
            scrollCount++;
            const scrollAmount = Math.min(Math.floor(Math.random() * 600) + 200, 1000);
            
            try {
              window.scrollBy({
                top: scrollAmount,
                behavior: 'smooth'
              });
            } catch (e) {
              clearInterval(scrollInterval);
              return;
            }
          }, 800 + Math.random() * 1200);
          
          setTimeout(() => {
            clearInterval(scrollInterval);
          }, Math.min(10000 + Math.random() * 20000, MAX_EXECUTION_TIME));
          
          if (Math.random() < 0.4 && checkTime()) {
            setTimeout(() => {
              if (!checkTime()) return;
              
              try {
                const links = document.querySelectorAll('a[href]');
                if (links.length > 0 && links.length < 10000) {
                  const randomLink = links[Math.floor(Math.random() * links.length)];
                  const href = randomLink.getAttribute('href');
                  
                  if (href && 
                      typeof href === 'string' &&
                      href.length < 2048 &&
                      !href.startsWith('#') && 
                      !href.startsWith('javascript:') &&
                      !href.startsWith('data:') &&
                      !href.startsWith('vbscript:')) {
                    
                    try {
                      randomLink.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    } catch (e) {
                      return;
                    }
                    
                    setTimeout(() => {
                      if (checkTime()) {
                        try {
                          randomLink.click();
                        } catch (e) {}
                      }
                    }, 500 + Math.random() * 1000);
                  }
                }
              } catch (e) {}
            }, 3000 + Math.random() * 5000);
          }
        })();
      `
    }).catch(error => {
      console.error('Ошибка выполнения скрипта:', error);
    });
  });
}

// Получение случайной задержки
function getRandomDelay(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Проверка состояния при запуске
browserAPI.runtime.onStartup.addListener(() => {
  browserAPI.storage.local.get(['settings'], (result) => {
    if (result.settings && result.settings.enabled) {
      startTrafficGeneration(result.settings);
    }
  });
});

// Восстановление состояния при перезагрузке
browserAPI.runtime.onInstalled.addListener(() => {
  browserAPI.storage.local.get(['settings'], (result) => {
    if (result.settings && result.settings.enabled) {
      startTrafficGeneration(result.settings);
    }
  });
});


