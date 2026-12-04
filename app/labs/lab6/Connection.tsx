"use client";
import { useEffect, useState } from "react";
import { HTTP_SERVER } from "../../lib/httpServer";

type Status = { mongo: boolean; note?: string };

export default function Connection() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${HTTP_SERVER}/lab6/status`)
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json() as Promise<Status>;
      })
      .then(setStatus)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div id="wd-lab6-connection">
      <h3>Connection</h3>
      <p>
        GET <code>{HTTP_SERVER}/lab6/status</code>
      </p>
      {error && <p id="wd-lab6-connection-error">Could not reach the server: {error}</p>}
      {!error && !status && <p>Checking...</p>}
      {status && (
        <>
          <p id="wd-lab6-mongo-status">
            MongoDB: {status.mongo ? "connected" : "not connected"}
            {status.note ? ` (${status.note})` : ""}
          </p>
          <pre id="wd-lab6-status-json">{JSON.stringify(status)}</pre>
        </>
      )}
    </div>
  );
}
