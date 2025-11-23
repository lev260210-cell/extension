@echo off
chcp 65001 >nul
echo ========================================
echo Создание архива расширения для экспорта
echo ========================================
echo.

cd /d "%~dp0"

echo Создание ZIP архива...
powershell -Command "Compress-Archive -Path 'background.js','content.js','manifest.json','popup.html','popup.js','popup.css','create-icons-auto.html','README.md','INSTALL.md','QUICKSTART.md' -DestinationPath 'traffic-generator-extension.zip' -Force"

if exist "traffic-generator-extension.zip" (
    echo.
    echo ✅ Архив успешно создан!
    echo 📦 Файл: traffic-generator-extension.zip
    echo.
    echo Теперь можно передать этот файл на другой компьютер.
    echo.
    echo Инструкция по установке:
    echo 1. Распакуйте архив
    echo 2. Откройте Chrome → chrome://extensions/
    echo 3. Включите "Режим разработчика"
    echo 4. Нажмите "Загрузить распакованное расширение"
    echo 5. Выберите распакованную папку chrome-extension
    echo.
) else (
    echo.
    echo ❌ Ошибка создания архива
    echo Попробуйте создать архив вручную.
    echo.
)

pause


