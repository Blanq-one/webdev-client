"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAccountStore } from "../../store/accountStore";

const inputClass = "mb-2 w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm";
const primaryBtn = "mb-2 block w-full rounded bg-blue-600 px-3 py-2 text-center text-sm font-medium text-white no-underline disabled:opacity-60";

export default function SigninForm({ next }: { next: string | null }) {
  const router = useRouter();
  const signin = useAccountStore((state) => state.signin);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signin(username.trim(), password);
      router.replace(next ?? "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
      setSubmitting(false);
    }
  };

  return (
    <form id="wd-signin-screen" className="max-w-sm" onSubmit={onSubmit}>
      <h3 className="mb-3 text-2xl font-semibold">Sign in</h3>
      {next && <p className="mb-2 text-sm text-neutral-600">Sign in to continue.</p>}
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
        autoComplete="current-password"
        className={"wd-password " + inputClass}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <input id="wd-ai-signin-note" placeholder="sample note" className={inputClass} />
      {error && (
        <p role="alert" className="mb-2 text-sm text-red-600">
          {error}
        </p>
      )}
      <button type="submit" id="wd-signin-btn" className={primaryBtn} disabled={submitting}>
        {submitting ? "Signing in…" : "Sign in"}
      </button>
      <Link
        href={next ? `/account/signup?next=${encodeURIComponent(next)}` : "/account/signup"}
        id="wd-signup-link"
      >
        Sign up
      </Link>
    </form>
  );
}
