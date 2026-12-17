"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { ADMIN_HOME_HREF, MEMBER_HOME_HREF } from "@/lib/data";
import { signIn } from "@/lib/members/store";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    const user = await signIn(String(data.get("email") ?? ""), String(data.get("password") ?? ""));
    setPending(false);
    if (!user) {
      setError("Email or password is incorrect.");
      return;
    }
    router.replace(user.role === "admin" ? ADMIN_HOME_HREF : MEMBER_HOME_HREF);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <TextField label="Email" name="email" type="email" autoComplete="username" required />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
      {error && (
        <p role="alert" className="rounded-md bg-gold-100 px-3 py-2 text-sm text-navy-900">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full py-2.5" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
