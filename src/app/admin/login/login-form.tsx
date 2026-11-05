"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null as { error?: string; email?: string } | null);
  return (
    <form action={action} className="mt-8 space-y-4">
      <div>
        <label htmlFor="email" className="mb-1.5 block text-[12px] font-medium text-mute-2">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoFocus
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={state?.email}
          key={state?.email}
          className="field"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-[12px] font-medium text-mute-2">
          Password
        </label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="field" />
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="btn btn-dark w-full !py-3">
        {pending ? "Signing in…" : "Sign in →"}
      </button>
    </form>
  );
}
