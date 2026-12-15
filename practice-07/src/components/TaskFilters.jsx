const EMPTY_FILTERS = { q: '', completed: '', priority: '', categoryId: '' };

export default function TaskFilters({ filters, categories, onChange }) {
  const update = (patch) => onChange({ ...filters, ...patch });

  return (
    <section aria-label="Фильтры">
      <h2>Фильтры</h2>

      <label htmlFor="filter-q">Поиск по названию</label>
      <input
        id="filter-q"
        type="search"
        value={filters.q}
        onChange={e => update({ q: e.target.value })}
      />

      <label htmlFor="filter-completed">Статус</label>
      <select
        id="filter-completed"
        value={filters.completed}
        onChange={e => update({ completed: e.target.value })}
      >
        <option value="">Все</option>
        <option value="false">В работе</option>
        <option value="true">Выполненные</option>
      </select>

      <label htmlFor="filter-priority">Приоритет</label>
      <select
        id="filter-priority"
        value={filters.priority}
        onChange={e => update({ priority: e.target.value })}
      >
        <option value="">Все</option>
        <option value="low">Низкий</option>
        <option value="medium">Средний</option>
        <option value="high">Высокий</option>
      </select>

      <label htmlFor="filter-category">Категория</label>
      <select
        id="filter-category"
        value={filters.categoryId}
        onChange={e => update({ categoryId: e.target.value })}
      >
        <option value="">Все</option>
        {categories.map(c => (
          <option key={c.id} value={String(c.id)}>
            {c.name}
          </option>
        ))}
      </select>

      <div>
        <button type="button" onClick={() => onChange({ ...EMPTY_FILTERS })}>
          Сбросить фильтры
        </button>
      </div>
    </section>
  );
}