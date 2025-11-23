// Простой Node.js скрипт для создания базовых иконок
// Запуск: node create-icons-simple.js
// Требует: npm install canvas (или используйте create-icons.html в браузере)

const fs = require('fs');
const path = require('path');

// Создаем папку icons если её нет
const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir);
}

// Простые SVG иконки (можно конвертировать в PNG онлайн)
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <rect width="128" height="128" fill="#4CAF50" rx="20"/>
  <path d="M40 40 L88 64 L40 88 Z" fill="white"/>
</svg>`;

// Сохраняем SVG как временное решение
// Пользователь может конвертировать SVG в PNG онлайн или использовать create-icons.html
fs.writeFileSync(path.join(iconsDir, 'icon.svg'), svgIcon);

console.log('✅ Создана папка icons/');
console.log('📝 Сохранен icon.svg');
console.log('');
console.log('Для создания PNG иконок:');
console.log('1. Откройте create-icons.html в браузере');
console.log('2. Или конвертируйте icon.svg в PNG онлайн');
console.log('3. Или используйте любой графический редактор');


