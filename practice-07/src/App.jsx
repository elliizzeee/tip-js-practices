import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import {
  selectTasks,
  getTaskStats,
  addTask,
  updateTask,
  toggleTask,
  removeTask,
} from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);

  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask =
    editingId === null ? null : tasks.find(t => t.id === editingId) ?? null;

  const handleToggle = (id) => {
    setTasks(prev => toggleTask(prev, id));
  };

  const handleEdit = (id) => {
    setEditingId(id);
  };

  const handleDelete = (id) => {
    const ok = window.confirm('Удалить задачу?');
    if (!ok) return;
    setTasks(prev => removeTask(prev, id));
    if (editingId === id) {
      setEditingId(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleSave = (value) => {
    if (editingId !== null) {
      const exists = tasks.some(t => t.id === editingId);
      if (!exists) {
        return false;
      }
      setTasks(prev => updateTask(prev, editingId, value));
      setEditingId(null);
      return true;
    }

    // создание: следующий id = максимум полного массива + 1
    setTasks(prev => {
      const maxId = prev.reduce((max, t) => (t.id > max ? t.id : max), 0);
      const nextId = maxId + 1;
      return addTask(prev, value, nextId);
    });
    return true;
  };

  return (
    <main>
      <h1>Задачи на React</h1>
      <p>ПР7: данные в памяти. Обновление страницы восстанавливает исходный набор.</p>
      <TaskStats stats={stats} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm
        key={editingId ?? 'new'}
        categories={categories}
        initialTask={editingTask}
        onSave={handleSave}
        onCancel={handleCancelEdit}
      />
      <TaskList
        tasks={visibleTasks}
        categories={categories}
        onToggle={handleToggle}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </main>
  );
}