import "server-only";
import { redirect } from "next/navigation";
import { currentLearner, getSnapshot } from "./learnerRepository";
import { syncShared } from "./sharedAccount";

/** Signed-in learner + their saved progress for a /learn page (the middleware already keeps other roles out). */
export async function loadLearner(path: string) {
  const learner = currentLearner();
  if (!learner) redirect(`/login?next=${encodeURIComponent(path)}`);
  await syncShared(learner.email); // what was done in the phone app
  return { learner, snap: getSnapshot(learner.email) };
}
