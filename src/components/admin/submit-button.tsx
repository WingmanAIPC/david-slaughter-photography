"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children, className = "btn btn-dark", pendingText }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={`${className} disabled:opacity-60`} disabled={pending}>
      {pending ? pendingText ?? "Working…" : children}
    </button>
  );
}
