ELITE FORCE ROULETTE — объединённая сборка

Что объединено:
- Сохранён красно-чёрный дизайн новой рулетки и оператор.
- Сохранены каталог, обмен монет, задания, ежедневный подарок, профиль и инвентарь.
- Игровой баланс, прокрутки, призы и инвентарь теперь хранятся на сервере в DATA_DIR, а не только в localStorage браузера.
- Проверка подписки на Telegram-канал выполняется сервером через Telegram Bot API.
- Поддерживаются 2 бесплатные прокрутки в сутки, лимит 10 прокруток и стоимость последующих прокруток 100 монет.

Запуск локально:
1. Node.js 18+.
2. npm install
3. Создать .env или задать переменные окружения:
   BOT_TOKEN=токен_бота
   CHANNEL_ID=@chronopubgmobile
   CHANNEL_URL=https://t.me/chronopubgmobile
   ADMIN_TELEGRAM_ID=ваш_telegram_id
   DATA_DIR=./data
4. npm start

Render:
- Build Command: npm install
- Start Command: npm start
- Добавить BOT_TOKEN (или TELEGRAM_BOT_TOKEN), CHANNEL_ID, CHANNEL_URL, ADMIN_TELEGRAM_ID, DATA_DIR=/var/data.
- Подключить Persistent Disk с Mount Path /var/data.
- Бот должен быть администратором канала, иначе Telegram не позволит проверять подписку.
- Открывать приложение через Telegram Mini App. Обычный браузер без Telegram initData не авторизуется.

Важно:
- Не публикуйте BOT_TOKEN.
- Данные пользователей сохраняются в JSON-файлах DATA_DIR.
- Настройки интерфейсной админ-панели в этой версии остаются локальными; для полноценного серверного управления настройками/призами потребуется отдельная защищённая админ-часть.
