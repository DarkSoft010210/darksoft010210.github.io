# DarkSoft · Примеры работ

**[Открыть витрину](https://darksoft010210.github.io/) · [Для сервисов](https://darksoft010210.github.io/programs.html) · [English gallery](https://darksoft010210.github.io/?lang=en) · [Профиль на GitHub](https://github.com/DarkSoft010210)**

Введите короткое описание задачи, например «телеграм-бот для магазина с оплатой» или «парсинг цен поставщиков». Можно искать и по технологии, например Playwright. Нажмите на изображение, чтобы открыть демо. Под ним есть инструкция с ожидаемым результатом и ссылка на исходники.

[![Каталог света, помощник магазина и бронирование студии](docs/gallery.png)](https://darksoft010210.github.io/)

## Подборки по задачам

| Сценарий | Что проверить |
| --- | --- |
| [Каталог, прайс и CRM](https://darksoft010210.github.io/?pick=lighting,pricebook,intake) | Сравнить две версии прайса, обновить подборку в каталоге и передать заявку в CRM без дублей. |
| [Интеграции с CRM и повторные вебхуки](https://darksoft010210.github.io/?pick=intake,webhooks) | Найти повтор заказа в журнале CRM. В DeliveryDiff проверить, чем повторная доставка с новой суммой отличается от обычной повторной отправки. |
| [Сбор данных и закупка](https://darksoft010210.github.io/?pick=collector,suppliers) | Проследить повтор записи на двух страницах. Загрузить CSV в сравнение предложений и изменить размер партии. |
| [Услуги и калькуляторы](https://darksoft010210.github.io/?pick=booking,shelf) | Перенести время съёмки, затем собрать стеллаж и выгрузить смету. |
| [Из чата в очередь](https://darksoft010210.github.io/?pick=support,inbox) | Выбрать «Проблема с заказом» в чате и скачать карточку JSON. В очереди открыть «Из поддержки», добавить карточку и сменить статус. При повторном импорте он сохранится. |
| [Поддержка в Discord](https://darksoft010210.github.io/?work=discord) | Взять обращение в работу и проверить, какие действия доступны другому модератору. |
| [Заказы и резервные копии](https://darksoft010210.github.io/?pick=coffee,restore) | Повторить один заказ. В отдельном примере выбрать полную копию базы после сбоя и сверить записи с журналом. |

Соберите свою подборку кнопкой «+» на каждом подходящем проекте. Нажмите на счётчик, чтобы посмотреть результат, или скопируйте ссылку. В неё входят язык и идентификаторы выбранных работ. Поисковый запрос остаётся в текущей вкладке.

В разделе «Как проверить» у связанных проектов есть ссылка на второе демо. Выберите скачанный файл на своём устройстве. Страницы не обмениваются данными автоматически.

Примеры выполнены на вымышленных данных. Они не проводят платежи, не записывают вас в реальную студию и не отправляют сообщения. У каждого проекта есть собственная инструкция запуска и описание ограничений.

На [странице для сервисов](https://darksoft010210.github.io/programs.html) собраны три задачи для тестовой интеграции. Можно проверить выгрузку CSV на телефонах, повтор заявки в CRM или загрузку копии базы из S3. Для просмотра не нужен аккаунт. Чтобы предложить сервис, потребуется войти в GitHub. Все обращения публичные.

## English

Choose a demo or open **Walkthrough** to see a task, expected result and limitations. Use **+** on any projects and copy the selection link. The [English sample list](https://darksoft010210.github.io/?lang=en&pick=pricebook,webhooks,support) opens three bilingual tools. Other demos use Russian interfaces with English walkthroughs and repository notes.

For a public technical question, use the [project form](https://github.com/DarkSoft010210/DarkSoft010210/issues/new?template=demo-question.yml). The [developer programs page](https://darksoft010210.github.io/programs-en.html) describes three concrete tests for API sandboxes, object storage and mobile devices. To [suggest an integration](https://github.com/DarkSoft010210/DarkSoft010210/issues/new?template=developer-program.yml), include the project, official terms, supported regions, free quota and expiry. Issues are public. Keep personal details and private codes out of them.

## Local preview

The site is static HTML, CSS and JavaScript. No build, external fonts, analytics service or database is required. Serve the `docs` directory over HTTP.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the local gallery](http://127.0.0.1:8000/). The gallery loads locally. The demo and GitHub links lead to the individual public projects.

## Checks

```sh
node --test tests/catalog.test.mjs
```

The Node.js 22+ tests cover link construction, translated labels, search, filters, selection order, unknown IDs, artwork and the JavaScript-free links.

To check the interactive gallery, install Playwright in a Python environment and use Chromium. An existing Chromium-based browser can be selected with `BROWSER_EXECUTABLE` in place of the browser download.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/check_browser.py
```

The check uses six viewport sizes, opens a shared shortlist, exercises the keyboard, verifies manual copy fallback and checks the links available without JavaScript. Clipboard writes are simulated. No issue is submitted.

## Files

- [Projects and scenario URLs](docs/projects.mjs)
- [Search and share link logic](docs/catalog.mjs)
- [Bilingual interface copy](docs/words.mjs)
- [Original covers](docs/art) and the [Onest font license](docs/fonts/OFL.txt)

<details>
<summary>Технологии по направлениям · Technology stack</summary>

| Направление | Инструменты |
|---|---|
| Серверная часть | Python, C++17/20, FastAPI, Flask, REST APIs, webhooks |
| Боты и мини-приложения | aiogram, pyTelegramBotAPI, Telethon, discord.py, Telegram Mini Apps, HTML, CSS, JavaScript, React |
| Поиск и работа с текстом | OpenAI, Gemini и Claude APIs, RAG, векторные базы данных (vector databases) |
| Парсинг и автоматизация | Playwright, Selenium, BeautifulSoup, Scrapy, httpx, n8n, Make |
| Базы данных | SQLite, PostgreSQL, Redis |
| Таблицы и CRM | Google Sheets, Excel/CSV, Notion, Airtable, AmoCRM, Bitrix24 |
| Платёжные интеграции | YooKassa, СБП (SBP), Crypto payment gateways |
| Развёртывание | Linux, VPS, Docker, Nginx, SSL, cron, Git |

Конкретный набор зависит от задачи, условий сервиса и региона. Для каждого демо в README указано, что можно запустить локально и что потребует отдельного подключения.

</details>
