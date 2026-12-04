"use client";
import { useCallback, useEffect, useState } from "react";
import { HTTP_SERVER } from "../../lib/httpServer";

type Todo = { _id: string; title: string; description?: string; completed: boolean };

const base = `${HTTP_SERVER}/lab6/todos`;
const json = { "Content-Type": "application/json" };

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message ?? `Request failed (${res.status})`);
  return data as T;
}

export default function Todos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setTodos(await call<Todo[]>(base));
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    // Initial load; state is only set once the request resolves.
    call<Todo[]>(base)
      .then(setTodos)
      .catch((err: Error) => setError(err.message));
  }, []);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const create = () =>
    run(async () => {
      await call(base, { method: "POST", headers: json, body: JSON.stringify({ title, description }) });
      setTitle("");
      setDescription("");
    });

  const toggle = (todo: Todo) => {
    // Flip it right away; run() reloads from the server afterwards (and corrects it on failure).
    setTodos((list) => list.map((t) => (t._id === todo._id ? { ...t, completed: !t.completed } : t)));
    return run(() =>
      call(`${base}/${todo._id}`, {
        method: "PUT",
        headers: json,
        body: JSON.stringify({ completed: !todo.completed }),
      })
    );
  };

  const remove = (todo: Todo) => run(() => call(`${base}/${todo._id}`, { method: "DELETE" }));

  return (
    <div id="wd-lab6-todos">
      <h3>Todos</h3>
      {error && <p id="wd-lab6-todos-error">{error}</p>}
      <input
        id="wd-lab6-todo-title"
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />{" "}
      <input
        id="wd-lab6-todo-description"
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />{" "}
      <button id="wd-lab6-todo-create" onClick={create} disabled={!title.trim()}>
        Create
      </button>
      <ul id="wd-lab6-todo-list">
        {todos.map((todo) => (
          <li key={todo._id}>
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => toggle(todo)}
              aria-label={`Mark ${todo.title} completed`}
            />{" "}
            <span style={todo.completed ? { textDecoration: "line-through" } : undefined}>
              {todo.title}
            </span>
            {todo.description ? ` - ${todo.description}` : ""}{" "}
            <button onClick={() => remove(todo)}>Delete</button>
          </li>
        ))}
        {todos.length === 0 && !error && <li>No todos yet.</li>}
      </ul>
    </div>
  );
}
