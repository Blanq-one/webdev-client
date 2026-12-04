"use client";
import { useEffect, useState } from "react";
import { HTTP_SERVER } from "../../lib/httpServer";

type User = { _id: string; username: string; firstName?: string; lastName?: string; role: string };

const ROLES = ["STUDENT", "TA", "FACULTY"];

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (role) params.set("role", role);
    if (name.trim()) params.set("name", name.trim());
    const query = params.toString();
    let current = true;
    // Wait briefly while typing so each keystroke is not its own request.
    const timer = setTimeout(() => {
      fetch(`${HTTP_SERVER}/api/users${query ? `?${query}` : ""}`)
        .then((res) => {
          if (!res.ok) throw new Error(`Request failed (${res.status})`);
          return res.json() as Promise<User[]>;
        })
        .then((data) => {
          if (!current) return;
          setUsers(data);
          setError("");
        })
        .catch((err: Error) => {
          if (current) setError(err.message);
        });
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [role, name]);

  return (
    <div id="wd-lab6-users">
      <h3>Users</h3>
      <select id="wd-lab6-users-role" value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="">All roles</option>
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>{" "}
      <input
        id="wd-lab6-users-name"
        placeholder="Search first or last name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      {error && <p id="wd-lab6-users-error">{error}</p>}
      <p>{users.length} user(s)</p>
      <ul id="wd-lab6-users-list">
        {users.map((u) => (
          <li key={u._id}>
            {[u.firstName, u.lastName].filter(Boolean).join(" ") || u.username} ({u.username}) - {u.role}
          </li>
        ))}
      </ul>
    </div>
  );
}
