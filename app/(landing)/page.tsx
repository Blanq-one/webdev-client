import type { Metadata } from "next";
import "../(kambaz)/kambaz.css";

export const metadata: Metadata = {
  title: "Kambaz Pazza",
  description: "Piazza-style Q&A built into each Kambaz course",
};

const FOCUS =
  "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const links = [
  {
    label: "Frontend repo",
    href: "https://github.com/Blanq-one/webdev-client/tree/pazza",
  },
  {
    label: "Backend repo",
    href: "https://github.com/Blanq-one/webdev-server/tree/pazza",
  },
  { label: "Live API", href: "https://kambaz-pazza-api.onrender.com" },
];

export default function LandingPage() {
  return (
    <div id="wd-kambaz" className="min-h-screen bg-white font-sans">
      <main
        id="wd-landing"
        className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-16"
      >
        <header>
          <h1 className="text-4xl font-bold text-red-600 sm:text-5xl">
            Kambaz Pazza
          </h1>
          <p className="mt-3 text-xl text-gray-800">
            Piazza-style Q&amp;A built into each Kambaz course
          </p>
          <p className="mt-1 text-gray-600">CS 5610 Web Development, Fall 2026</p>
        </header>

        <nav
          aria-label="Get started"
          className="mt-8 flex flex-col gap-3 sm:flex-row"
        >
          <a
            href="/account/signin"
            id="wd-landing-signin"
            className={`inline-flex min-h-12 items-center justify-center rounded bg-red-600 px-6 py-3 text-lg font-semibold text-white hover:bg-red-700 ${FOCUS}`}
          >
            Sign in
          </a>
          <a
            href="/dashboard"
            id="wd-landing-dashboard"
            className={`inline-flex min-h-12 items-center justify-center rounded border-2 border-black bg-white px-6 py-3 text-lg font-semibold text-black hover:bg-gray-100 ${FOCUS}`}
          >
            Open Kambaz
          </a>
        </nav>

        <section aria-labelledby="wd-landing-team" className="mt-10">
          <h2 id="wd-landing-team" className="text-2xl font-semibold">
            Team
          </h2>
          <p className="mt-2">Team: Krish Nagaral (solo project)</p>
          <p>Section: CS 5610-02 (CRN 17395)</p>
        </section>

        <section aria-labelledby="wd-landing-links" className="mt-10">
          <h2 id="wd-landing-links" className="text-2xl font-semibold">
            Links
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex min-h-12 flex-wrap items-center gap-x-2 rounded border border-gray-300 px-4 py-2 text-red-600 underline hover:bg-gray-50 ${FOCUS}`}
                >
                  <span className="font-semibold">{l.label}</span>
                  <span className="break-all text-sm text-gray-600">
                    {l.href}
                  </span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-8 text-sm text-gray-600">
          The API runs on a free instance and may take up to a minute to wake
          after idle.
        </p>
      </main>
    </div>
  );
}
