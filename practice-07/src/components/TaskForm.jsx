import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

function buildInitialDraft(initialTask, categories) {
  if (initialTask) {
    return {
      title: initialTask.title,
      priority: initialTask.priority,
      categoryId: String(initialTask.categoryId),
    };
  }
  return {
    title: '',
    priority: 'medium',
    categoryId: categories.length > 0 ? String(categories[0].id) : '',
  };
}

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => buildInitialDraft(initialTask, categories));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [messageKind, setMessageKind] = useState('status');

  const isEditing = initialTask !== null;

  const handleChange = (field) => (event) => {
    setDraft(prev => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);

    if (!result.valid) {
      setMessage('');
      return;
    }

    const accepted = onSave(result.value);
    if (accepted === true) {
      if (isEditing) {
        setMessage('Задача сохранена');
        setMessageKind('status');
      } else {
        setDraft(buildInitialDraft(null, categories));
        setErrors({});
        setMessage('Задача создана');
        setMessageKind('status');
      }
    } else {
      setMessage('Не удалось сохранить задачу');
      setMessageKind('alert');
    }
  };

  const handleCancel = () => {
    if (isEditing) {
      onCancel();
    } else {
      setDraft(buildInitialDraft(null, categories));
      setErrors({});
      setMessage('');
    }
  };

  return (
    <section aria-label="Форма задачи">
      <h2>{isEditing ? 'Редактирование задачи' : 'Новая задача'}</h2>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="task-title">Название</label>
        <input
          id="task-title"
          type="text"
          value={draft.title}
          onChange={handleChange('title')}
          aria-invalid={errors.title ? 'true' : 'false'}
          aria-describedby={errors.title ? 'task-title-error' : undefined}
        />
        {errors.title && (
          <p id="task-title-error" className="error" role="alert">
            {errors.title}
          </p>
        )}

        <label htmlFor="task-priority">Приоритет</label>
        <select
          id="task-priority"
          value={draft.priority}
          onChange={handleChange('priority')}
          aria-invalid={errors.priority ? 'true' : 'false'}
          aria-describedby={errors.priority ? 'task-priority-error' : undefined}
        >
          <option value="low">Низкий</option>
          <option value="medium">Средний</option>
          <option value="high">Высокий</option>
        </select>
        {errors.priority && (
          <p id="task-priority-error" className="error" role="alert">
            {errors.priority}
          </p>
        )}

        <label htmlFor="task-category">Категория</label>
        <select
          id="task-category"
          value={draft.categoryId}
          onChange={handleChange('categoryId')}
          aria-invalid={errors.categoryId ? 'true' : 'false'}
          aria-describedby={errors.categoryId ? 'task-category-error' : undefined}
        >
          {categories.map(c => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
        {errors.categoryId && (
          <p id="task-category-error" className="error" role="alert">
            {errors.categoryId}
          </p>
        )}

        <div className="actions">
          <button type="submit">{isEditing ? 'Сохранить' : 'Создать'}</button>
          <button type="button" onClick={handleCancel}>
            {isEditing ? 'Отмена' : 'Очистить'}
          </button>
        </div>

        {message && (
          <p role={messageKind} className={messageKind === 'alert' ? 'error' : undefined}>
            {message}
          </p>
        )}
      </form>
    </section>
  );
}