# Звідки взято

Текст тут власний, написаний під цей проєкт. Ідеї та метод — з відкритих
репозиторіїв, переглянутих 1 січня 2027. Їхніх скриптів у проєкті немає.

| Репозиторій | Ліцензія | Коміт | Що взято |
| ----------- | -------- | ----- | -------- |
| [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) | MIT, © Cloudflare, Inc. | `ff8913c` | метод «межа довіри → доказ → найменше виправлення», виснаження ресурсів, життєвий цикл даних, ланцюг постачання |
| [SnailSploit/Claude-Red](https://github.com/SnailSploit/Claude-Red) | MIT, © SnailSploit / Kai Aizen | `6196ba7` | чужі записи (IDOR), гонки запитів, бізнес-логіка, XSS, перевірка мобільного застосунку |
| [elementalsouls/Claude-BugHunter](https://github.com/elementalsouls/Claude-BugHunter) | MIT (код), CC BY 4.0 (тексти), © Sachin Sharma | `371f5fe` | сесії після зміни пароля, скидання пароля, ін'єкції в MongoDB, `trust proxy` в Express, витік вихідного коду, GitHub Actions, дозволи APK |

Не взято: злам чужих систем, обхід захисту й виявлення, хмарні та корпоративні
мережі, GraphQL, OAuth, JWT, AI-чати — у проєкті цього немає.
