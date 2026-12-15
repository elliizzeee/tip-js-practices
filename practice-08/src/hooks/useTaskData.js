// src/hooks/useTaskData.js
import { useEffect, useRef, useState } from 'react';

const EMPTY_SNAPSHOT = { tasks: [], categories: [], meta: { total: 0 } };

// Отмена/тайм-аут приходят из api-client как ApiError с kind 'aborted'/'timeout'.
function isAbort(err) {
  return err?.kind === 'aborted' || err?.kind === 'timeout';
}

export function useTaskData({ api, filters }) {
  const { q, completed, priority, categoryId } = filters;

  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);

  // Признак монтирования. Восстанавливается в setup — важно для StrictMode.
  const mountedRef = useRef(false);
  // Контроллер текущей мутации. Ставится до первого await — это немедленная
  // блокировка повторного вызова (state pending для этого не годится).
  const mutationRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // Размонтирование отменяет и текущую мутацию; чтение отменит свой cleanup.
      if (mutationRef.current) {
        mutationRef.current.abort();
        mutationRef.current = null;
      }
    };
  }, []);

  // Загрузка списка. Зависимости — примитивы фильтров + revision + стабильная ссылка api.
  // snapshot/tasks сюда не входят: они результат загрузки, а не её вход.
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    setStatus('loading');
    setError(null);

    async function load() {
      try {
        const next = await api.loadInitialData(
          { q, completed, priority, categoryId },
          { signal: controller.signal },
        );
        if (!active) return;
        setSnapshot(next);
        setStatus('ready');
      } catch (err) {
        // Отмена (cleanup или StrictMode) и запоздавший ответ не меняют состояние.
        if (!active || controller.signal.aborted || isAbort(err)) return;
        setError(err);
        setStatus('error');
      }
    }

    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [api, q, completed, priority, categoryId, revision]);

  function refresh() {
    setRevision(r => r + 1);
  }

  async function mutate(operation) {
    // Блокировка: идёт мутация или компонент размонтирован.
    if (mutationRef.current || !mountedRef.current) return false;

    const controller = new AbortController();
    mutationRef.current = controller;

    setPending(true);
    setMutationError(null);

    try {
      await operation(controller.signal);
      // После await проверяем, что операция всё ещё актуальна.
      if (controller.signal.aborted || !mountedRef.current) return false;
      setRevision(r => r + 1); // новый GET с актуальными фильтрами
      return true;
    } catch (err) {
      if (controller.signal.aborted || !mountedRef.current) return false;
      setMutationError(err);
      return false;
    } finally {
      // Освобождаем только свой контроллер: завершение старого вызова
      // не должно затирать ссылку новой мутации.
      if (mutationRef.current === controller) {
        mutationRef.current = null;
      }
      if (mountedRef.current) setPending(false);
    }
  }

  function saveTask(id, value) {
    return mutate(signal => (id === null
      ? api.createTask(value, { signal })
      : api.updateTask(id, value, { signal })));
  }

  function toggleTask(task) {
    return mutate(signal => api.setTaskCompleted(task.id, !task.completed, { signal }));
  }

  function deleteTask(id) {
    return mutate(signal => api.deleteTask(id, { signal }));
  }

  function resetData() {
    return mutate(signal => api.resetDemoData({ signal }));
  }

  return {
    snapshot, status, error, mutationError, pending,
    refresh, saveTask, toggleTask, deleteTask, resetData,
  };
}