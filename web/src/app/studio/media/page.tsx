import { MediaLibrary } from "@/components/studio/screens/MediaLibrary";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function MediaPage() {
  const trainer = requireStudioTrainer("/studio/media");
  return <MediaLibrary media={loadKind(trainer.email, "media")} courses={loadKind(trainer.email, "courses").map((c) => ({ id: c.id, title: c.title }))} />;
}
