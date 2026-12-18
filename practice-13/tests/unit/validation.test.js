import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const categories = new Set([1, 2, 3]);

test('parsePositiveId принимает диапазон integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет неоднозначные и недопустимые значения', () => {
  for (const value of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(value), null, value);
  }
});

test('parseFilters разбирает полный набор фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  ПРОВЕР  ',
  });
  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'ПРОВЕР',
  });
});

test('parseFilters возвращает нейтральные значения без query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестный и повторённый параметр', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const source = { title: '  Новая задача  ', priority: 'medium', categoryId: 2 };
  const result = validateTaskInput(source, { categoryIds: categories });
  assert.deepEqual(result, { title: 'Новая задача', priority: 'medium', categoryId: 2 });
  assert.equal(source.title, '  Новая задача  ');
  assert.notEqual(result, source);
});

test('validateTaskInput сохраняет false при частичном обновлении', () => {
  assert.deepEqual(
    validateTaskInput({ completed: false }, { partial: true, categoryIds: categories }),
    { completed: false },
  );
});

test('validateTaskInput отклоняет не-объект, массив и null', () => {
  for (const value of [null, undefined, 'строка', 42, true, [], [1, 2]]) {
    assert.throws(
      () => validateTaskInput(value, { categoryIds: categories }),
      (error) => error instanceof ApiError && error.code === 'VALIDATION_ERROR',
      JSON.stringify(value),
    );
  }
});

test('validateTaskInput сообщает обязательные и неизвестные поля POST', () => {
  assert.throws(
    () => validateTaskInput({}, { categoryIds: categories }),
    (error) =>
      error instanceof ApiError &&
      error.code === 'VALIDATION_ERROR' &&
      error.details.title &&
      error.details.priority &&
      error.details.categoryId,
  );
  assert.throws(
    () =>
      validateTaskInput(
        { title: 'X', priority: 'low', categoryId: 1, extra: 'no' },
        { categoryIds: categories },
      ),
    (error) =>
      error instanceof ApiError && error.code === 'VALIDATION_ERROR' && error.details.extra,
  );
});

test('validateTaskInput отклоняет пустой PATCH и несуществующую категорию', () => {
  assert.throws(
    () => validateTaskInput({}, { partial: true, categoryIds: categories }),
    (error) => error instanceof ApiError && error.code === 'VALIDATION_ERROR' && error.details.body,
  );
  assert.throws(
    () =>
      validateTaskInput(
        { title: 'X', priority: 'low', categoryId: 999 },
        { categoryIds: categories },
      ),
    (error) =>
      error instanceof ApiError && error.code === 'VALIDATION_ERROR' && error.details.categoryId,
  );
});

test('validateTaskInput проверяет границы title, priority и тип completed', () => {
  const base = { priority: 'low', categoryId: 1 };
  for (const title of ['', '   ', 'x'.repeat(101), 123]) {
    assert.throws(
      () => validateTaskInput({ ...base, title }, { categoryIds: categories }),
      (error) => error instanceof ApiError && error.details.title,
      String(title),
    );
  }
  assert.deepEqual(
    validateTaskInput({ ...base, title: 'x'.repeat(100) }, { categoryIds: categories }),
    { title: 'x'.repeat(100), priority: 'low', categoryId: 1 },
  );
  assert.throws(
    () =>
      validateTaskInput(
        { title: 'X', priority: 'urgent', categoryId: 1 },
        { categoryIds: categories },
      ),
    (error) => error instanceof ApiError && error.details.priority,
  );
  assert.throws(
    () => validateTaskInput({ completed: 'true' }, { partial: true, categoryIds: categories }),
    (error) => error instanceof ApiError && error.details.completed,
  );
});
