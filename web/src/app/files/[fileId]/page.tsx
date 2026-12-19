import { notFound } from "next/navigation";
import { MediaViewer } from "@/components/learn/MediaViewer";
import { getMediaFile } from "@/lib/data/mediaFiles";

export default function FileViewerPage({ params }: { params: { fileId: string } }) {
  const file = getMediaFile(params.fileId);
  if (!file) notFound();
  return <MediaViewer file={file} />;
}
