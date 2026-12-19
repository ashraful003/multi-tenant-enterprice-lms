"use client";

import { useSession } from "@/components/providers/SessionProvider";

/** The signed-in user's name, read from the profile stored in localStorage. */
export function SessionName({ first }: { first?: boolean }) {
  const { user } = useSession();
  return <>{first ? user.name.trim().split(/\s+/)[0] : user.name}</>;
}
