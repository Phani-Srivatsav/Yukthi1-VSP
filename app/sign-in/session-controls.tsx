"use client";

import { createAuthClient } from "better-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

const auth = createAuthClient();

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setError("");
    setPending(true);

    try {
      const result = await auth.signIn.email({
        email: String(values.get("email")).trim().toLowerCase(),
        password: String(values.get("password")),
      });
      if (result.error) {
        setError(result.error.status === 429
          ? "Too many attempts. Wait a moment and try again."
          : result.error.status >= 500
            ? "Sign-in is unavailable. Try again shortly."
            : "Check your email and password, then try again.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("YuktiOne could not connect. Try again shortly.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="stack" onSubmit={signIn}>
      <label>Email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
      {error && <p className="message" role="alert">{error}</p>}
      <button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setPending(true);
    setError("");
    try {
      const result = await auth.signOut();
      if (result.error) throw result.error;
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setError("Could not sign out. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="sign-out">
      <button className="secondary" type="button" onClick={signOut} disabled={pending}>Sign out</button>
      {error && <p className="message" role="alert">{error}</p>}
    </div>
  );
}
