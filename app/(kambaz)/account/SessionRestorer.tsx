"use client";
import { useEffect } from "react";
import { useAccountStore } from "../store/accountStore";

// Asks the server who is signed in, once per page load, so a refresh keeps
// you logged in. Renders nothing.
export default function SessionRestorer() {
  const restoreSession = useAccountStore((state) => state.restoreSession);
  useEffect(() => {
    restoreSession();
  }, [restoreSession]);
  return null;
}
