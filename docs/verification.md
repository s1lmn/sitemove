# Проверки SiteMove

| Стенд | Команда / доказательство | Область |
|---|---|---|
| Проверка артефактов | `npm test` | Хеши, нарушение целостности, неверное окружение, безопасные границы архива и различия инвентаря |
| Браузер | `npm run test:e2e` | Desktop + мобильная эмуляция Chromium; сценарии переноса, повреждённой копии и автоотката, экспорт, навигация, axe |
| WordPress, Docker | [WordPress migration](https://github.com/s1lmn/sitemove/actions/workflows/wordpress.yml) | Два независимых окружения, MariaDB, Nginx/TLS, восстановление, откат, сохранность после перезапуска |

Локальный прогон 17 декабря 2026 года: 8/8 тестов Python и 8/8 браузерных сценариев на двух профилях Chromium. Мобильный профиль эмулируется и не заменяет тест на физическом устройстве. Статус Docker-переноса берите из отдельного журнала GitHub Actions.
В репозитории есть снимки публичного демо, а не скриншоты эксплуатации у заказчика. Измерений ускорения, показателей коммерческого проекта и данных реальных сайтов нет.

## Технические источники

- [Справочник WP-CLI search-replace](https://developer.wordpress.org/cli/commands/search-replace/): сериализация, dry run и исключение GUID.
- [Руководство WordPress по миграции](https://developer.wordpress.org/advanced-administration/upgrade/migrating/): различия URL сайта и GUID.
- [Docker Compose: порядок запуска](https://docs.docker.com/compose/how-tos/startup-order/): readiness зависимых сервисов.
- [Официальный образ WordPress](https://hub.docker.com/_/wordpress): Apache, CLI и конфигурация WordPress через окружение.
