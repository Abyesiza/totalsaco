"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { MEMBER_HOME_HREF, SIGN_IN_HREF } from "@/lib/data";
import { useSession } from "@/lib/members/store";
import type { UserRole } from "@/types/members";

interface SessionGateProps {
  role?: UserRole;
  children: ReactNode;
}

/** Client-side route guard for the prototype session; members without the admin role are sent to their portal. */
export function SessionGate({ role = "member", children }: SessionGateProps) {
  const session = useSession();
  const router = useRouter();
  const allowed = session.status === "signed-in" && (role === "member" || session.user.role === "admin");

  useEffect(() => {
    if (session.status === "signed-out") router.replace(SIGN_IN_HREF);
    else if (session.status === "signed-in" && !allowed) router.replace(MEMBER_HOME_HREF);
  }, [session.status, allowed, router]);

  // Children always stay in the render tree (hidden until allowed) so Next.js can prerender and
  // validate every segment for instant navigation.
  return (
    <>
      {!allowed && (
        <div className="grid min-h-dvh place-items-center bg-canvas" aria-busy="true">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-navy-50 border-t-navy-900" />
          <span className="sr-only">Checking your session…</span>
        </div>
      )}
      <div className={allowed ? "contents" : "hidden"} aria-hidden={!allowed || undefined}>
        {children}
      </div>
    </>
  );
}
