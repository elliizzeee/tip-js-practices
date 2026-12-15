import { ApiError } from './errors.js';

const ALLOWED_FILTERS = new Set(['completed', 'priority', 'categoryId', 'q']);
const ALLOWED_PRIORITIES = new Set(['low', 'medium', 'high']);

// raw: строка; результат: безопасное положительное целое либо null.
export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

// URLSearchParams -> { completed: boolean|null, priority: string|null,
// categoryId: number|null, q: string }. Ошибка: ApiError(400, 'INVALID_QUERY', ...).
export function parseFilters(searchParams) {
  // 1. Проверить имена всех параметров.
  for (const name of searchParams.keys()) {
    if (!ALLOWED_FILTERS.has(name)) {
      throw new ApiError(400, 'INVALID_QUERY', `Неизвестный параметр: ${name}.`);
    }
  }

  // 2. Убедиться, что каждое имя встречается не более одного раза.
  for (const name of ALLOWED_FILTERS) {
    if (searchParams.getAll(name).length > 1) {
      throw new ApiError(400, 'INVALID_QUERY', `Параметр повторяется: ${name}.`);
    }
  }

  // 3. Проверить и преобразовать значения.
  let completed = null;
  if (searchParams.has('completed')) {
    const raw = searchParams.get('completed');
    if (raw !== 'true' && raw !== 'false') {
      throw new ApiError(400, 'INVALID_QUERY', 'Некорректный статус.');
    }
    completed = raw === 'true';
  }

  let priority = null;
  if (searchParams.has('priority')) {
    const raw = searchParams.get('priority');
    if (!ALLOWED_PRIORITIES.has(raw)) {
      throw new ApiError(400, 'INVALID_QUERY', 'Некорректный приоритет.');
    }
    priority = raw;
  }

  let categoryId = null;
  if (searchParams.has('categoryId')) {
    const raw = searchParams.get('categoryId');
    categoryId = parsePositiveId(raw);
    if (categoryId === null) {
      throw new ApiError(400, 'INVALID_QUERY', 'Некорректная категория.');
    }
  }

  let q = '';
  if (searchParams.has('q')) {
    q = searchParams.get('q').trim();
    if (q.length > 100) {
      throw new ApiError(400, 'INVALID_QUERY', 'Слишком длинный поиск.');
    }
  }

  // 4. Вернуть новый объект со всеми четырьмя полями.
  return { completed, priority, categoryId, q };
}