"use client";

import { useEffect, useState } from "react";
import {
  ACCOUNT_STORAGE_KEY,
  AVATAR_CHANGE_EVENT,
  AVATAR_STORAGE_KEY,
  currentAccountEmail,
  isAccountKey,
  readStoredAvatar,
  type AvatarChangeDetail,
} from "@/lib/session";
import { cn } from "@/lib/utils";

const palette = [
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-violet-100 text-violet-700",
  "bg-cyan-100 text-cyan-700",
];

function hashToIndex(input: string) {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash + input.charCodeAt(i)) % palette.length;
  }
  return hash;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
}

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeStyles = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-11 w-11 text-base",
};

const knownPhotos: Record<string, string> = {
  "niloy debnath": "/images/niloy-avatar.png",
  "platform admin": "/images/niloy-avatar.png",
  "ashraful alam": "/images/niloy-avatar.png",
  "hr-l&d manager": "/images/niloy-avatar.png",
  "dr. ahmad rahman": "/images/niloy-avatar.png",
};

/** Is this the person signed in on this browser? Only they get the locally cached photo. */
function isSignedInPerson(normalizedName: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { name?: string };
    return !!parsed?.name && parsed.name.trim().toLowerCase() === normalizedName;
  } catch {
    return false;
  }
}

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  /** the signed-in account's cached photo (undefined = nothing cached) */
  const [storedAvatar, setStoredAvatar] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setStoredAvatar(readStoredAvatar());

    const onStorage = (event: StorageEvent) => {
      if (isAccountKey(event.key, AVATAR_STORAGE_KEY) || event.key === ACCOUNT_STORAGE_KEY) {
        setStoredAvatar(readStoredAvatar());
      }
    };
    const onAvatarChange = (event: Event) => {
      const detail = (event as CustomEvent<AvatarChangeDetail>).detail;
      if (detail && detail.email === currentAccountEmail()) setStoredAvatar(detail.avatarUrl);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(AVATAR_CHANGE_EVENT, onAvatarChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(AVATAR_CHANGE_EVENT, onAvatarChange);
    };
  }, []);

  const normalizedName = name.trim().toLowerCase();
  const customSrc = src && src !== "/images/niloy-avatar.png" ? src : undefined;
  // the cached photo belongs to the signed-in account only; everyone else keeps their own picture
  const mine = src !== null && isSignedInPerson(normalizedName) && storedAvatar !== undefined;
  const photo =
    src === null
      ? undefined
      : mine
        ? storedAvatar ?? undefined
        : customSrc ?? src ?? knownPhotos[normalizedName];

  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt={name}
        className={cn(
          "inline-block flex-none rounded-full object-cover",
          sizeStyles[size],
          className,
        )}
      />
    );
  }
  const isPlatformAdmin = normalizedName === "platform admin";

  return (
    <span
      className={cn(
        "inline-flex flex-none items-center justify-center rounded-full font-bold uppercase",
        sizeStyles[size],
        isPlatformAdmin ? "bg-[#1a5cff] text-white" : palette[hashToIndex(name)],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
