import { HTTP_SERVER } from "../../lib/httpServer";
import Connection from "./Connection";
import Todos from "./Todos";
import Users from "./Users";

export default function Lab6() {
  return (
    <div id="wd-lab6">
      <h2>Lab 6: MongoDB</h2>
      {!HTTP_SERVER && (
        <p id="wd-http-server-missing">
          NEXT_PUBLIC_HTTP_SERVER is not set, so the server calls below will not work.
        </p>
      )}
      <Connection />
      <Todos />
      <Users />
    </div>
  );
}
