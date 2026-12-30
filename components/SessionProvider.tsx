"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { backend } from "@/lib/backend";

type Status = "checking" | "guest" | "signedIn";

type Session = {
  status: Status;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

async function readStatus(): Promise<Status> {
  const { data } = await backend().auth.getSession();
  return data?.session?.user ? "signedIn" : "guest";
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");

  const refresh = useCallback(async () => setStatus(await readStatus()), []);

  const signOut = useCallback(async () => {
    const { error } = await backend().auth.signOut();
    if (error) throw new Error(error.message);
    setStatus("guest");
  }, []);

  useEffect(() => {
    let active = true;
    readStatus().then((next) => active && setStatus(next));
    return () => {
      active = false;
    };
  }, []);

  const session = useMemo(() => ({ status, refresh, signOut }), [status, refresh, signOut]);
  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider above it.");
  return session;
}
