# Практическая работа № 9 — отчёт

**Тема:** Создание собственного HTTP API

- ФИО: Елизавета Алексеевна Егорова 
- Группа: ЭФБО-05-25
- Вариант: 1
- Node.js / npm: v24.x / [версия npm]
- Коммит сдаваемой версии: [хэш]

## Цель и результат

**Цель:** разобраться, как сервер принимает HTTP-запрос, выбирает обработчик, проверяет параметры, получает данные и формирует ответ.

**Результат:** собственный Express-сервер с операциями чтения задач и категорий, фильтрацией и единым форматом ошибок. Реализованы `GET /api/health`, `GET /api/categories`, `GET /api/tasks` (с фильтрами `completed`, `priority`, `categoryId`, `q`), `GET /api/tasks/:id`, HEAD, OPTIONS, 400/404/405 и CORS-заголовки. Данные хранятся в памяти, исходный набор не изменяется при чтении.

## Установка и запуск

Команды выполняются из папки `practice-09`:

```bash
npm ci
npm start



> tip-practice-09@1.0.0 check:unit
> node --test checks/unit.test.js

✔ id принимает 1 (1.55ms)
✔ id принимает 4 (0.2086ms)
✔ id принимает 9007199254740991 (0.1027ms)
✔ id отклоняет "" (0.1253ms)
✔ id отклоняет "0" (0.125ms)
✔ id отклоняет "-1" (0.0934ms)
✔ id отклоняет "01" (0.1595ms)
✔ id отклоняет "1.5" (0.2451ms)
✔ id отклоняет "1e2" (1.3737ms)
✔ id отклоняет "4abc" (0.3563ms)
✔ id отклоняет " 4 " (0.1703ms)
✔ id отклоняет "9007199254740992" (0.1533ms)
✔ Пустой запрос возвращает все значения по умолчанию (1.4582ms)
✔ Нормализация false, категории и пробелов поиска (0.2592ms)
✔ true преобразуется в boolean (0.2204ms)
✔ INVALID_QUERY: unknown=1 (0.6271ms)
✔ INVALID_QUERY: q=a&q=b (0.1147ms)
✔ INVALID_QUERY: completed=false&completed=true (0.0953ms)
✔ INVALID_QUERY: priority=low&priority=high (0.0586ms)
✔ INVALID_QUERY: categoryId=1&categoryId=2 (0.0544ms)
✔ INVALID_QUERY: completed= (0.0785ms)
✔ INVALID_QUERY: completed=0 (0.0749ms)
✔ INVALID_QUERY: completed=False (0.0628ms)
✔ INVALID_QUERY: priority= (0.0757ms)
✔ INVALID_QUERY: priority=HIGH (0.0646ms)
✔ INVALID_QUERY: categoryId=0 (0.0583ms)
✔ INVALID_QUERY: categoryId=01 (0.0499ms)
✔ INVALID_QUERY: categoryId=2abc (0.0482ms)
✔ INVALID_QUERY: categoryId=9007199254740992 (0.0594ms)
✔ INVALID_QUERY: q=яяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяя (0.0723ms)
✔ Граница q: 100 после trim и пустая строка разрешены (0.1257ms)
✔ Неизвестная положительная категория допустима как фильтр (0.0586ms)
✔ Фильтры отсутствуют: все задачи без мутации исходных данных (0.2176ms)
✔ AND: false, high, категория 2 (0.1926ms)
✔ Поиск без учёта регистра и без изменения порядка (0.2876ms)
✔ Пустая выборка — массив, не ошибка (0.084ms)
✔ Поиск по id, отсутствующая задача и разреженные id (0.1189ms)
✔ Логика работает с другим массивом, без жёстко заданных id (0.1403ms)
ℹ tests 38
ℹ suites 0
ℹ pass 38
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 148.9127
PS C:\Users\Пользователь\Desktop\tip-js-practices\practice-09> npm run check:api

> tip-practice-09@1.0.0 check:api
> node --test checks/api.test.js

✔ Health: 200 и согласованный JSON (86.2273ms)
✔ Категории: исходные данные и total (11.8288ms)
✔ Задачи: исходный массив, total и нормализованные filters (5.2405ms)
✔ Выборка completed=false (3.3561ms)
✔ Выборка completed=true (3.1901ms)
✔ Выборка priority=high (2.9487ms)
✔ Выборка priority=medium (4.1997ms)
✔ Выборка priority=low (4.3454ms)
✔ Выборка categoryId=1 (3.8377ms)
✔ Выборка categoryId=2 (5.0685ms)
✔ Выборка q=%20%20%D0%9F%D0%A0%D0%9E%D0%92%D0%95%D0%A0%20%20 (2.5611ms)
✔ Выборка completed=false&priority=high&categoryId=2 (3.3804ms)
✔ Выборка categoryId=999 (2.3613ms)
✔ Выборка q=not-found-xyz (3.1638ms)
✔ Выборка q= (2.3649ms)
✔ GET одной задачи: id не равен индексу (3.2783ms)
✔ Некорректный id 0 (4.9919ms)
✔ Некорректный id 01 (2.5267ms)
✔ Некорректный id -1 (2.6013ms)
✔ Некорректный id 4abc (2.6584ms)
✔ Некорректный id 1.5 (2.7244ms)
✔ Некорректный id 1e2 (3.701ms)
✔ Некорректный id 9007199254740992 (3.1769ms)
✔ Некорректный id %ZZ (3.9946ms)
✔ Отсутствующий id: 404 TASK_NOT_FOUND с details.id (6.8146ms)
✔ HTTP INVALID_QUERY completed=0 (3.5265ms)
✔ HTTP INVALID_QUERY completed= (2.606ms)
✔ HTTP INVALID_QUERY priority=HIGH (3.4158ms)
✔ HTTP INVALID_QUERY categoryId=01 (2.6754ms)
✔ HTTP INVALID_QUERY categoryId=2abc (2.4552ms)
✔ HTTP INVALID_QUERY q=a&q=b (2.6292ms)
✔ HTTP INVALID_QUERY priority=low&priority=high (2.9083ms)
✔ HTTP INVALID_QUERY categoryId=1&categoryId=2 (2.5132ms)
✔ HTTP INVALID_QUERY completed=false&completed=true (2.1534ms)
✔ HTTP INVALID_QUERY sort=id (2.403ms)
✔ HTTP INVALID_QUERY q=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (3.2202ms)
✔ HEAD /api/health: статус и заголовки без тела (7.9039ms)
✔ HEAD /api/categories: статус и заголовки без тела (4.3428ms)
✔ HEAD /api/tasks: статус и заголовки без тела (5.9964ms)
✔ HEAD /api/tasks/4: статус и заголовки без тела (6.2164ms)
✔ HEAD отсутствующей задачи: 404 без тела (4.7887ms)
✔ OPTIONS: 204 без тела и CORS чтения (6.2358ms)
✔ POST /api/tasks: 405 и Allow (7.5804ms)
✔ PATCH /api/tasks/4: 405 и Allow (4.6298ms)
✔ DELETE /api/tasks/4: 405 и Allow (4.8394ms)
✔ PUT /api/categories: 405 и Allow (5.3549ms)
✔ POST /api/health: 405 и Allow (5.3059ms)
✔ Неизвестный путь /missing (4.9387ms)
✔ Неизвестный путь /api/missing (4.6941ms)
✔ Неизвестный путь /api/tasks/4/extra (3.9645ms)
✔ Фильтрация и запрещённое удаление не изменяют исходный набор (11.045ms)
✔ Неожиданное исключение: 500 без утечки служебного текста (7.881ms)
ℹ tests 52
ℹ suites 0
ℹ pass 52
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 721.7559
PS C:\Users\Пользователь\Desktop\tip-js-practices\practice-09> npm test

> tip-practice-09@1.0.0 test
> node --test checks/*.test.js

✔ Health: 200 и согласованный JSON (80.0205ms)
✔ Категории: исходные данные и total (12.7089ms)
✔ Задачи: исходный массив, total и нормализованные filters (7.4135ms)
✔ Выборка completed=false (4.6693ms)
✔ Выборка completed=true (4.2555ms)
✔ Выборка priority=high (4.1741ms)
✔ Выборка priority=medium (4.5886ms)
✔ Выборка priority=low (2.8943ms)
✔ Выборка categoryId=1 (3.5632ms)
✔ Выборка categoryId=2 (4.4729ms)
✔ Выборка q=%20%20%D0%9F%D0%A0%D0%9E%D0%92%D0%95%D0%A0%20%20 (2.8698ms)
✔ Выборка completed=false&priority=high&categoryId=2 (3.4288ms)
✔ Выборка categoryId=999 (2.2948ms)
✔ Выборка q=not-found-xyz (1.9723ms)
✔ Выборка q= (1.65ms)
✔ GET одной задачи: id не равен индексу (2.7423ms)
✔ Некорректный id 0 (4.5507ms)
✔ Некорректный id 01 (3.4568ms)
✔ Некорректный id -1 (3.3705ms)
✔ Некорректный id 4abc (4.0437ms)
✔ Некорректный id 1.5 (3.3929ms)
✔ Некорректный id 1e2 (2.896ms)
✔ Некорректный id 9007199254740992 (2.2532ms)
✔ Некорректный id %ZZ (3.6203ms)
✔ Отсутствующий id: 404 TASK_NOT_FOUND с details.id (6.6305ms)
✔ HTTP INVALID_QUERY completed=0 (3.446ms)
✔ HTTP INVALID_QUERY completed= (1.9471ms)
✔ HTTP INVALID_QUERY priority=HIGH (1.6782ms)
✔ HTTP INVALID_QUERY categoryId=01 (1.4735ms)
✔ HTTP INVALID_QUERY categoryId=2abc (1.831ms)
✔ HTTP INVALID_QUERY q=a&q=b (2.3688ms)
✔ HTTP INVALID_QUERY priority=low&priority=high (1.6065ms)
✔ HTTP INVALID_QUERY categoryId=1&categoryId=2 (1.4667ms)
✔ HTTP INVALID_QUERY completed=false&completed=true (1.9693ms)
✔ HTTP INVALID_QUERY sort=id (2.3846ms)
✔ HTTP INVALID_QUERY q=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (1.7036ms)
✔ HEAD /api/health: статус и заголовки без тела (5.7337ms)
✔ HEAD /api/categories: статус и заголовки без тела (3.284ms)
✔ HEAD /api/tasks: статус и заголовки без тела (5.144ms)
✔ HEAD /api/tasks/4: статус и заголовки без тела (4.117ms)
✔ HEAD отсутствующей задачи: 404 без тела (3.6499ms)
✔ OPTIONS: 204 без тела и CORS чтения (4.2886ms)
✔ POST /api/tasks: 405 и Allow (6.4043ms)
✔ PATCH /api/tasks/4: 405 и Allow (4.3789ms)
✔ DELETE /api/tasks/4: 405 и Allow (3.8637ms)
✔ PUT /api/categories: 405 и Allow (4.748ms)
✔ POST /api/health: 405 и Allow (4.9985ms)
✔ Неизвестный путь /missing (4.0333ms)
✔ Неизвестный путь /api/missing (5.047ms)
✔ Неизвестный путь /api/tasks/4/extra (4.6165ms)
✔ Фильтрация и запрещённое удаление не изменяют исходный набор (10.5793ms)
✔ Неожиданное исключение: 500 без утечки служебного текста (8.5446ms)
✔ id принимает 1 (1.5886ms)
✔ id принимает 4 (0.2726ms)
✔ id принимает 9007199254740991 (0.2493ms)
✔ id отклоняет "" (0.2847ms)
✔ id отклоняет "0" (0.1481ms)
✔ id отклоняет "-1" (0.1451ms)
✔ id отклоняет "01" (0.0931ms)
✔ id отклоняет "1.5" (0.0788ms)
✔ id отклоняет "1e2" (1.3254ms)
✔ id отклоняет "4abc" (0.401ms)
✔ id отклоняет " 4 " (0.3004ms)
✔ id отклоняет "9007199254740992" (0.1313ms)
✔ Пустой запрос возвращает все значения по умолчанию (1.2747ms)
✔ Нормализация false, категории и пробелов поиска (0.3197ms)
✔ true преобразуется в boolean (0.206ms)
✔ INVALID_QUERY: unknown=1 (0.769ms)
✔ INVALID_QUERY: q=a&q=b (0.3159ms)
✔ INVALID_QUERY: completed=false&completed=true (0.1476ms)
✔ INVALID_QUERY: priority=low&priority=high (0.2558ms)
✔ INVALID_QUERY: categoryId=1&categoryId=2 (0.1911ms)
✔ INVALID_QUERY: completed= (0.1572ms)
✔ INVALID_QUERY: completed=0 (0.1275ms)
✔ INVALID_QUERY: completed=False (0.125ms)
✔ INVALID_QUERY: priority= (0.1202ms)
✔ INVALID_QUERY: priority=HIGH (0.126ms)
✔ INVALID_QUERY: categoryId=0 (0.1031ms)
✔ INVALID_QUERY: categoryId=01 (0.1222ms)
✔ INVALID_QUERY: categoryId=2abc (0.0683ms)
✔ INVALID_QUERY: categoryId=9007199254740992 (0.0762ms)
✔ INVALID_QUERY: q=яяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяяя (0.0871ms)
✔ Граница q: 100 после trim и пустая строка разрешены (0.2307ms)
✔ Неизвестная положительная категория допустима как фильтр (0.0737ms)
✔ Фильтры отсутствуют: все задачи без мутации исходных данных (0.3418ms)
✔ AND: false, high, категория 2 (0.4138ms)
✔ Поиск без учёта регистра и без изменения порядка (0.5519ms)
✔ Пустая выборка — массив, не ошибка (0.1082ms)
✔ Поиск по id, отсутствующая задача и разреженные id (0.1253ms)
✔ Логика работает с другим массивом, без жёстко заданных id (0.1309ms)
ℹ tests 90
ℹ suites 0
ℹ pass 90
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 860.9521