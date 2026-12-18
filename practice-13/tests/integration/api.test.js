import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withApi(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

function json(value, method = 'POST') {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  };
}

test('health подтверждает БД и не раскрывает Express', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const { response, body } = await request(origin, '/api/health');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { data: { status: 'ok', database: 'connected' } });
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });
});

test('GET списка применяет четыре фильтра', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const answer = await request(
      origin,
      '/api/tasks?completed=false&priority=high&categoryId=2&q=%D0%BC%D0%BE%D0%B4%D0%B5%D0%BB%D1%8C',
    );
    assert.equal(answer.response.status, 200);
    assert.deepEqual(
      answer.body.data.map((task) => task.id),
      [4],
    );
    assert.equal(answer.body.meta.total, 1);
  });
});

test('GET по id различает неверный, отсутствующий и существующий id', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    assert.equal((await request(origin, '/api/tasks/0')).response.status, 400);
    assert.equal((await request(origin, '/api/tasks/999')).response.status, 404);
    const found = await request(origin, '/api/tasks/4');
    assert.equal(found.response.status, 200);
    assert.equal(found.body.data.title, 'Подготовить модель задач');
  });
});

test('POST → PATCH → DELETE сохраняет контракт', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const created = await request(
      origin,
      '/api/tasks',
      json({ title: '  Проверить тесты  ', priority: 'high', categoryId: 2 }),
    );
    assert.equal(created.response.status, 201);
    assert.equal(created.body.data.title, 'Проверить тесты');
    assert.equal(created.response.headers.get('location'), `/api/tasks/${created.body.data.id}`);

    const updated = await request(
      origin,
      `/api/tasks/${created.body.data.id}`,
      json({ completed: true }, 'PATCH'),
    );
    assert.equal(updated.response.status, 200);
    assert.equal(updated.body.data.completed, true);
    assert.equal(updated.body.data.title, 'Проверить тесты');

    const deleted = await request(origin, `/api/tasks/${created.body.data.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleted.response.status, 204);
    assert.equal(deleted.body, null);
  });
});

test('debug reset доступен только при явном включении', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    assert.equal(
      (await request(origin, '/api/debug/reset', { method: 'POST' })).response.status,
      404,
    );
  });
  await withApi({ store: createFakeStore(), enableDebugReset: true }, async (origin) => {
    const answer = await request(origin, '/api/debug/reset', { method: 'POST' });
    assert.equal(answer.response.status, 200);
    assert.deepEqual(answer.body, { data: { reset: true, total: 3 } });
  });
});

test('POST отклоняет неверный media type, пустой и сломанный JSON', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const wrongType = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ title: 'X', priority: 'low', categoryId: 1 }),
    });
    assert.equal(wrongType.response.status, 415);
    assert.equal(wrongType.body.error.code, 'UNSUPPORTED_MEDIA_TYPE');

    const empty = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '',
    });
    assert.equal(empty.response.status, 400);
    assert.equal(empty.body.error.code, 'INVALID_JSON');

    const broken = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title": ',
    });
    assert.equal(broken.response.status, 400);
    assert.equal(broken.body.error.code, 'INVALID_JSON');
  });
});

test('валидация отклоняет неизвестное поле и несуществующую категорию без изменения данных', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const before = await request(origin, '/api/tasks');
    assert.equal(before.body.meta.total, 3);

    const unknown = await request(
      origin,
      '/api/tasks',
      json({ title: 'X', priority: 'low', categoryId: 1, extra: true }),
    );
    assert.equal(unknown.response.status, 400);
    assert.equal(unknown.body.error.code, 'VALIDATION_ERROR');
    assert.ok(unknown.body.error.details.extra);

    const badCategory = await request(
      origin,
      '/api/tasks',
      json({ title: 'X', priority: 'low', categoryId: 999 }),
    );
    assert.equal(badCategory.response.status, 400);
    assert.equal(badCategory.body.error.code, 'VALIDATION_ERROR');
    assert.ok(badCategory.body.error.details.categoryId);

    const after = await request(origin, '/api/tasks');
    assert.equal(after.body.meta.total, 3);
  });
});

test('405 содержит Allow, а OPTIONS возвращает CORS-заголовки', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const notAllowed = await request(origin, '/api/tasks', { method: 'PUT' });
    assert.equal(notAllowed.response.status, 405);
    assert.equal(notAllowed.body.error.code, 'METHOD_NOT_ALLOWED');
    assert.match(notAllowed.response.headers.get('allow') ?? '', /GET/);
    assert.match(notAllowed.response.headers.get('allow') ?? '', /POST/);

    const options = await request(origin, '/api/tasks', { method: 'OPTIONS' });
    assert.equal(options.response.status, 204);
    assert.equal(options.response.headers.get('access-control-allow-origin'), '*');
    assert.match(options.response.headers.get('access-control-allow-methods') ?? '', /PATCH/);
  });
});

test('SQLSTATE внешнего ключа и соединения переводятся в безопасные ошибки API', async () => {
  const store = createFakeStore();
  let mode = 'fk';
  store.createTask = async () => {
    const error = new Error('insert failed');
    error.code = mode === 'fk' ? '23503' : '08006';
    throw error;
  };
  await withApi({ store }, async (origin) => {
    const payload = { title: 'X', priority: 'low', categoryId: 1 };

    const fk = await request(origin, '/api/tasks', json(payload));
    assert.equal(fk.response.status, 400);
    assert.equal(fk.body.error.code, 'VALIDATION_ERROR');
    assert.ok(fk.body.error.details.categoryId);

    mode = 'connection';
    const connection = await request(origin, '/api/tasks', json(payload));
    assert.equal(connection.response.status, 503);
    assert.equal(connection.body.error.code, 'DATABASE_UNAVAILABLE');
    assert.doesNotMatch(connection.body.error.message, /08006/);
  });
});

test('гонка удаления между requireTask и PATCH возвращает 404', async () => {
  const store = createFakeStore();
  const originalGetTask = store.getTask.bind(store);
  let calls = 0;

  store.getTask = async (id) => {
    calls += 1;
    const task = await originalGetTask(id);
    if (calls === 1) {
      await store.deleteTask(id);
    }
    return task;
  };

  await withApi({ store }, async (origin) => {
    const response = await request(origin, '/api/tasks/4', json({ completed: true }, 'PATCH'));
    assert.equal(response.response.status, 404);
    assert.equal(response.body.error.code, 'TASK_NOT_FOUND');
  });
});
