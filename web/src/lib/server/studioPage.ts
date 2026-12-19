import "server-only";
import { notFound, redirect } from "next/navigation";
import { currentTrainer, getItem, loadKind } from "./studioRepository";
import type { StudioCourse, StudioKind } from "@/lib/studio/types";

/** Signed-in trainer for a /studio page (the middleware already keeps other roles out). */
export function requireStudioTrainer(path: string) {
  const trainer = currentTrainer();
  if (!trainer) redirect(`/login?next=${encodeURIComponent(path)}`);
  return trainer;
}


export function loadKinds<K extends StudioKind>(path: string, kinds: K[]) {
  const trainer = requireStudioTrainer(path);
  const out = {} as { [P in K]: ReturnType<typeof loadKind<P>> };
  for (const k of kinds) (out as Record<string, unknown>)[k] = loadKind(trainer.email, k);
  return { trainer, ...out };
}

export function courseOr404(email: string, id: string): StudioCourse {
  const c = getItem(email, "courses", id);
  if (!c) notFound();
  return c;
}
