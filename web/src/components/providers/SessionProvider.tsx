"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  ACCOUNT_STORAGE_KEY,
  AVATAR_CHANGE_EVENT,
  AVATAR_STORAGE_KEY,
  PROFILE_STORAGE_KEY,
  clearLegacyProfileCache,
  demoUsers,
  isAccountKey,
  readRoleCookie,
  readStoredAvatar,
  readStoredProfile,
  writeStoredAvatar,
  writeStoredProfile,
  type AvatarChangeDetail,
  type Role,
  type SessionUser,
} from "@/lib/session";
import type { UserProfile } from "@/lib/profile";
import { fetchSessionUser, signOutOnServer } from "@/lib/accounts";
import { clearAccountInformation, purgeLegacyStorage } from "@/lib/clientStorage";
import { clearCollectionMemory } from "@/lib/platformCache";
import { getStoredNotifications } from "@/lib/notificationsStorage";

interface SessionContextValue {
  role: Role;
  user: SessionUser;
  isSignedIn: boolean;
  signIn: (role: Role, account?: SessionUser) => void;
  signOut: () => void;
  updateUser: (patch: Partial<SessionUser>) => void;
  /** Full profile of the signed-in user, read from localStorage (null until it has been stored once). */
  profile: UserProfile | null;
  /** True once the profile has been refreshed from the server (or the refresh failed). */
  profileChecked: boolean;
  profileError: boolean;
  /** Store a saved profile in localStorage and update every place that shows it. */
  saveProfile: (profile: UserProfile) => void;
  refreshProfile: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

const fallbackRole: Role = "learner";
const sameEmail = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

function readAccount(): SessionUser | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

function writeAccount(account: SessionUser | null) {
  try {
    if (account) localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account));
    else localStorage.removeItem(ACCOUNT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function storedFor(role: Role | null): SessionUser | null {
  const stored = readAccount();
  if (!stored) return null;
  if (role) return stored.role === role ? stored : null;
  return stored.email === demoUsers[fallbackRole].email ? stored : null;
}

function mergeProfile(base: SessionUser, profile: UserProfile): SessionUser {
  return {
    ...base,
    name: profile.fullName,
    phone: profile.phone,
    location: profile.location,
    avatarUrl: profile.avatarUrl,
    memberSince: profile.memberSince || base.memberSince,
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [signedInRole, setSignedInRole] = useState<Role | null>(null);
  const [account, setAccount] = useState<SessionUser | null>(null);
  /** the signed-in account's cached photo (undefined = nothing cached for this account) */
  const [storedAvatar, setStoredAvatar] = useState<string | null | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    // the old caches were shared by every account on this browser (and one held other accounts' details)
    clearLegacyProfileCache();
    purgeLegacyStorage();

    const role = readRoleCookie();
    const initialAccount = storedFor(role);
    const email = (initialAccount ?? demoUsers[role ?? fallbackRole]).email;
    setSignedInRole(role);
    setStoredAvatar(readStoredAvatar(email));
    setAccount(initialAccount);
    setProfile(readStoredProfile(email));
    setLoaded(true);
    if (role && email) {
      getStoredNotifications(email);
    }

    // The server session is the truth: drop local account data that no longer matches it.
    void fetchSessionUser().then((server) => {
      const local = readAccount();
      if (!server) {
        if (local || readRoleCookie()) {
          clearAccountInformation(local?.email);
          setSignedInRole(null);
          setAccount(null);
          setStoredAvatar(undefined);
          setProfile(null);
        }
        return;
      }
      if (!local || !sameEmail(local.email, server.user.email)) {
        if (local) clearAccountInformation(local.email);
        writeAccount(server.user);
        setAccount(server.user);
        setSignedInRole(server.user.role);
        setStoredAvatar(readStoredAvatar(server.user.email));
        setProfile(readStoredProfile(server.user.email));
      }
      getStoredNotifications(server.user.email);
    });

    const currentEmail = () => (storedFor(readRoleCookie()) ?? demoUsers[readRoleCookie() ?? fallbackRole]).email;
    const onStorage = (event: StorageEvent) => {
      if (event.key === ACCOUNT_STORAGE_KEY || isAccountKey(event.key, AVATAR_STORAGE_KEY)) {
        setStoredAvatar(readStoredAvatar(currentEmail()));
        setAccount(storedFor(readRoleCookie()));
      }
      if (isAccountKey(event.key, PROFILE_STORAGE_KEY)) setProfile(readStoredProfile(currentEmail()));
    };
    const onAvatarChange = (event: Event) => {
      const detail = (event as CustomEvent<AvatarChangeDetail>).detail;
      // only the signed-in account's photo is relevant here
      if (detail && sameEmail(detail.email, currentEmail())) setStoredAvatar(detail.avatarUrl);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(AVATAR_CHANGE_EVENT, onAvatarChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(AVATAR_CHANGE_EVENT, onAvatarChange);
    };
  }, []);

  const role = signedInRole ?? fallbackRole;
  const baseUser = account ?? demoUsers[role];
  const user: SessionUser = {
    ...baseUser,
    avatarUrl: storedAvatar === undefined ? baseUser.avatarUrl : storedAvatar,
  };

  useEffect(() => {
    if (!loaded || !signedInRole) return;
    let cancelled = false;
    const base = baseUser;
    (async () => {
      const query = `?email=${encodeURIComponent(base.email)}`;
      let res = await fetch(`/api/account/profile${query}`, { cache: "no-store" });
      if (res.status === 404 && signedInRole) {
        await fetch("/api/account/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(base),
        });
        res = await fetch(`/api/account/profile${query}`, { cache: "no-store" });
      }
      if (!res.ok) throw new Error("profile load failed");
      if (cancelled) return;
      const fetched = (await res.json()) as UserProfile;
      if (cancelled) return;
      // never adopt another account's profile (the API falls back to the cookie's account)
      if (!sameEmail(fetched.email, base.email)) throw new Error("profile belongs to another account");

      // the server keeps the profile; localStorage is what every screen reads it from
      writeStoredProfile(fetched);
      setProfile(fetched);
      setProfileError(false);
      setProfileChecked(true);
      writeStoredAvatar(fetched.avatarUrl, base.email);
      setStoredAvatar(fetched.avatarUrl);
      const next = mergeProfile(base, fetched);
      setAccount(next);
      if (signedInRole) writeAccount(next);
    })().catch(() => {
      if (cancelled) return;
      setProfileError(true);
      setProfileChecked(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, signedInRole, baseUser.email, refreshTick]);

  /** Call after the server has signed the account in (it sets the session cookie). */
  const signIn = useCallback((nextRole: Role, signedInAccount?: SessionUser) => {
    const next: SessionUser = signedInAccount ?? demoUsers[nextRole];
    const previous = readAccount();
    if (previous && !sameEmail(previous.email, next.email)) clearAccountInformation(previous.email);
    writeAccount(next);
    setSignedInRole(nextRole);
    // this account's own cached photo/profile only — nothing carries over from the previous account
    setStoredAvatar(readStoredAvatar(next.email));
    setAccount(next);
    setProfile(readStoredProfile(next.email));
    setProfileChecked(false);
  }, []);

  const signOut = useCallback(() => {
    const email = readAccount()?.email;
    void signOutOnServer();
    clearAccountInformation(email);
    clearCollectionMemory();
    setSignedInRole(null);
    setAccount(null);
    setStoredAvatar(undefined);
    setProfile(null);
  }, []);

  const updateUser = useCallback(
    (patch: Partial<SessionUser>) => {
      setAccount((prev) => {
        const next = { ...(prev ?? demoUsers[role]), ...patch };
        writeAccount(next);
        if ("avatarUrl" in patch) {
          writeStoredAvatar(patch.avatarUrl ?? null, next.email);
          setStoredAvatar(patch.avatarUrl ?? null);
        }
        return next;
      });
    },
    [role],
  );

  const saveProfile = useCallback(
    (next: UserProfile) => {
      writeStoredProfile(next);
      setProfile(next);
      updateUser({
        name: next.fullName,
        phone: next.phone,
        location: next.location,
        avatarUrl: next.avatarUrl,
        ...(next.memberSince ? { memberSince: next.memberSince } : {}),
      });
    },
    [updateUser],
  );

  const refreshProfile = useCallback(() => {
    setProfileError(false);
    setRefreshTick((t) => t + 1);
  }, []);

  const currentProfile = profile && sameEmail(profile.email, user.email) ? profile : null;

  return (
    <SessionContext.Provider
      value={{
        role,
        user,
        isSignedIn: signedInRole !== null,
        signIn,
        signOut,
        updateUser,
        profile: currentProfile,
        profileChecked,
        profileError,
        saveProfile,
        refreshProfile,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside <SessionProvider>");
  return context;
}
