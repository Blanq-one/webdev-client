"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAccountStore } from "../../store/accountStore";

const inputClass = "mb-2 w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm";
const primaryBtn = "mb-2 block w-full rounded bg-blue-600 px-3 py-2 text-center text-sm font-medium text-white no-underline disabled:opacity-60";

export default function SignupForm({ next }: { next: string | null }) {
  const router = useRouter();
  const signup = useAccountStore((state) => state.signup);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [verifyPassword, setVerifyPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Username and password are required");
      return;
    }
    if (password !== verifyPassword) {
      setError("Passwords don't match");
      return;
    }
    setSubmitting(true);
    try {
      // Shows the server's message inline, e.g. "Username already taken".
      await signup({ username: username.trim(), password });
      router.replace(next ?? "/account/profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed");
      setSubmitting(false);
    }
  };

  return (
    <form id="wd-signup-screen" className="max-w-sm" onSubmit={onSubmit}>
      <h3 className="mb-3 text-2xl font-semibold">Sign up</h3>
      <input
        placeholder="username"
        autoComplete="username"
        className={"wd-username " + inputClass}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <input
        placeholder="password"
        type="password"
        autoComplete="new-password"
        className={"wd-password " + inputClass}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <input
        placeholder="verify password"
        type="password"
        autoComplete="new-password"
        className={"wd-password-verify " + inputClass}
        value={verifyPassword}
        onChange={(e) => setVerifyPassword(e.target.value)}
      />
      {error && (
        <p role="alert" className="mb-2 text-sm text-red-600">
          {error}
        </p>
      )}
      <button type="submit" className={primaryBtn} disabled={submitting}>
        {submitting ? "Signing up…" : "Sign up"}
      </button>
      <Link href={next ? `/account/signin?next=${encodeURIComponent(next)}` : "/account/signin"}>
        Sign in
      </Link>
    </form>
  );
}
