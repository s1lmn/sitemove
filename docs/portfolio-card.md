# SiteMove — проверяемый перенос WordPress

**Категория:** серверное обслуживание, WordPress, резервное копирование.

**Короткое описание:** когда сайт переезжает, нельзя судить об успехе только по главной странице. SiteMove показывает, как создать проверяемую копию, перенести сайт в независимое окружение и вернуть предыдущее при отказе контрольных проверок.

**Что увидит заказчик:** два WordPress-окружения, перенос SQL и медиа, настройку тестовых HTTPS-адресов, проверку страниц и вложений, сценарий автоматического отката и понятный журнал приёмки.

**Формат:** самостоятельный демонстрационный проект на синтетических данных; не клиентский внедрённый проект.

**Стек:** Docker Compose, WordPress, WP-CLI, MariaDB, Nginx, Bash, Python, Chromium/Playwright.

**Ссылки:** [демо](https://s1lmn.github.io/sitemove/) · [репозиторий](https://github.com/s1lmn/sitemove) · [пример отчёта](https://s1lmn.github.io/sitemove/reports/client-example.html) · [интеграционный прогон](https://github.com/s1lmn/sitemove/actions/workflows/wordpress.yml).

**Изображения:** `docs/screenshots/migration-confirmed.png` (рабочий стол), `docs/screenshots/mobile-rollback.png` (мобильный сценарий). Обе иллюстрации показывают браузерный синтетический стенд.
