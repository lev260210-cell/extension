# Расширение для Firefox - Генератор трафика браузера

Версия расширения для Mozilla Firefox.

## Установка

### Способ 1: Временная установка (для разработки)

1. Откройте Firefox
2. Введите в адресной строке: `about:debugging`
3. Нажмите "Этот Firefox" (This Firefox)
4. Нажмите "Загрузить временное дополнение..." (Load Temporary Add-on...)
5. Выберите файл `manifest.json` из папки `firefox-extension`

### Способ 2: Упаковка в .xpi файл

1. Создайте ZIP архив папки `firefox-extension`
2. Переименуйте расширение `.zip` в `.xpi`
3. Откройте Firefox
4. Перетащите файл `.xpi` в окно Firefox
5. Подтвердите установку

## Отличия от версии Chrome

- Использует `manifest_version: 2` (Firefox поддерживает v2 и v3)
- Использует `browser_action` вместо `action`
- Использует `browser.tabs.executeScript` вместо `chrome.scripting.executeScript`
- Использует `browser.browserAction` вместо `chrome.action`
- Адаптирован для протоколов Firefox (`about:`, `moz-extension:`)

## Функции

✅ Автоматическая генерация трафика  
✅ Настройка частоты посещений  
✅ Фильтры по категориям сайтов  
✅ Темная тема  
✅ Статистика работы  
✅ Безопасность и валидация  

## Совместимость

- Firefox 60+
- Firefox ESR
- Firefox Developer Edition
- Firefox Nightly

## Безопасность

Расширение использует те же меры безопасности, что и версия для Chrome:
- Валидация URL
- Whitelist сайтов
- Защита от XSS
- Изоляция скриптов


