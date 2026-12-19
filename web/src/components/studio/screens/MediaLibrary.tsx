"use client";

import { useEffect, useState, type DragEvent } from "react";
import { useSearchParams } from "next/navigation";
import { CloudUpload, Download, FileArchive, FileAudio, FileImage, FileText, FileVideo, HardDrive, Loader2, Pencil, Trash2, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { bytes, fmtDate, studioFileHref } from "@/lib/studio/format";
import type { MediaItem, StudioCourse } from "@/lib/studio/types";
import { ActionMenu, BTN, BTN_LIGHT, Badge, ConfirmModal, Field, INPUT, MUTED, Modal, NAVY, Pagination, SCARD, SearchBox, Select, StatCard, Studio, StudioHero, inputCls, pickFile, useStudio } from "../kit";

const kindIcon: Record<MediaItem["kind"], JSX.Element> = {
  Video: <FileVideo className="h-5 w-5 text-[#1a5cff]" />,
  Audio: <FileAudio className="h-5 w-5 text-[#0891b2]" />,
  PDF: <FileText className="h-5 w-5 text-[#dc2626]" />,
  Image: <FileImage className="h-5 w-5 text-[#16a34a]" />,
  Archive: <FileArchive className="h-5 w-5 text-[#ea580c]" />,
  Document: <FileText className="h-5 w-5 text-[#4b5a7a]" />,
};

const href = (m: MediaItem, courseTitle: string) => (m.fileId ? studioFileHref(m.fileId) : `/api/trainer/files/generated?name=${encodeURIComponent(m.name)}&title=${encodeURIComponent(courseTitle || "Proshikhon")}`);

export function MediaLibrary({ media, courses }: { media: MediaItem[]; courses: Pick<StudioCourse, "id" | "title">[] }) {
  const params = useSearchParams();
  const { run, upload, busy, toast } = useStudio();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("All Types");
  const [course, setCourse] = useState("all");
  const [status, setStatus] = useState(params.get("status") ?? "All Statuses");
  const [page, setPage] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [uploadCourse, setUploadCourse] = useState("");
  const [edit, setEdit] = useState<MediaItem | null>(null);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [confirm, setConfirm] = useState<MediaItem | null>(null);
  const courseTitle = (id?: string) => courses.find((c) => c.id === id)?.title ?? "";

  useEffect(() => {
    if (params.get("upload") === "1") void choose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addFiles(files: File[]) {
    let n = 0;
    for (const file of files) {
      if (file.size > 10 * 1024 * 1024 * 1024) {
        toast(`${file.name} is larger than 10 GB.`, "error");
        continue;
      }
      const saved = await upload(file);
      if (saved && (await run("media.add", { name: saved.name, size: saved.size, fileId: saved.id, courseId: uploadCourse || undefined }, { quiet: false }))) n++;
    }
    if (n) toast(`${n} file${n === 1 ? "" : "s"} uploaded to your media library.`);
  }
  async function choose() {
    const file = await pickFile("*/*");
    if (file) await addFiles([file]);
  }

  const rows = media
    .filter((m) => (kind === "All Types" || m.kind === kind) && (course === "all" || m.courseId === course) && (status === "All Statuses" || m.status === status) && (!q.trim() || m.name.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  useEffect(() => setPage(1), [q, kind, course, status]);
  const total = media.reduce((s, m) => s + m.sizeBytes, 0);

  return (
    <Studio>
      <StudioHero title="Media Library" subtitle="Upload, organize and reuse videos, audio, documents and images across your courses." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<HardDrive />} label="Total Files" value={media.length} note={`${bytes(total)} used`} onClick={() => { setKind("All Types"); setStatus("All Statuses"); }} />
        <StatCard icon={<FileVideo />} label="Videos" value={media.filter((m) => m.kind === "Video").length} onClick={() => setKind("Video")} active={kind === "Video"} />
        <StatCard icon={<FileText />} label="Documents & PDFs" value={media.filter((m) => m.kind === "PDF" || m.kind === "Document").length} onClick={() => setKind("PDF")} active={kind === "PDF"} />
        <StatCard icon={<Loader2 />} label="Processing" value={media.filter((m) => m.status === "Processing").length} onClick={() => setStatus("Processing")} active={status === "Processing"} />
      </div>

      <section
        onDragOver={(e: DragEvent) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e: DragEvent) => {
          e.preventDefault();
          setDragging(false);
          void addFiles(Array.from(e.dataTransfer.files ?? []));
        }}
        className={cn(SCARD, "flex flex-wrap items-center gap-4 border-2 border-dashed p-5", dragging ? "border-[#1a5cff] bg-[#eef3ff]" : "border-[#bcd0f7]")}
      >
        {busy === "upload" ? <Loader2 className="h-10 w-10 animate-spin text-[#1a5cff]" /> : <CloudUpload className="h-10 w-10 text-[#1a5cff]" />}
        <div className="flex-1">
          <p className={cn("font-semibold", NAVY)}>Drag &amp; drop files here to upload</p>
          <p className={cn("text-sm", MUTED)}>Videos, audio, PDFs, images and archives — up to 10 GB each.</p>
        </div>
        <select value={uploadCourse} onChange={(e) => setUploadCourse(e.target.value)} aria-label="Attach uploads to course" className={inputCls("h-10 w-60")}>
          <option value="">No course (library only)</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <button type="button" onClick={choose} disabled={busy !== null} className={cn(BTN, "h-10")}>
          <CloudUpload className="h-4 w-4" /> Upload Files
        </button>
      </section>

      <section className={cn(SCARD, "p-4")}>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-[1.5fr_1fr_1.3fr_1fr]">
          <SearchBox value={q} onChange={setQ} placeholder="Search files by name..." />
          <Select value={kind} onChange={setKind} options={["All Types", "Video", "Audio", "PDF", "Image", "Archive", "Document"]} label="Type" />
          <Select value={course} onChange={setCourse} options={[{ value: "all", label: "All Courses" }, ...courses.map((c) => ({ value: c.id, label: c.title }))]} label="Course" />
          <Select value={status} onChange={setStatus} options={["All Statuses", "Ready", "Processing"]} label="Status" />
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
                <th className="px-3 py-2">File</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Size</th>
                <th className="px-2 py-2">Course</th>
                <th className="px-2 py-2">Uploaded</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice((page - 1) * 12, page * 12).map((m) => (
                <tr key={m.id} className="border-b border-[#eef2f8] text-[#0d1b52]">
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-2">
                      {kindIcon[m.kind]} <span className="max-w-[280px] truncate font-medium">{m.name}</span>
                    </span>
                  </td>
                  <td className="px-2 py-2">{m.kind}</td>
                  <td className="px-2 py-2">{bytes(m.sizeBytes)}</td>
                  <td className="max-w-[200px] truncate px-2 py-2">{courseTitle(m.courseId) || <span className={MUTED}>—</span>}</td>
                  <td className="px-2 py-2">{fmtDate(m.uploadedAt)}</td>
                  <td className="px-2 py-2">
                    <Badge>{m.status}</Badge>
                  </td>
                  <td className="px-2 py-2">
                    <span className="flex items-center justify-center gap-1">
                      <button type="button" aria-label={`Preview ${m.name}`} onClick={() => setPreview(m)} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                        <Eye className="h-4 w-4" />
                      </button>
                      <a href={href(m, courseTitle(m.courseId))} download aria-label={`Download ${m.name}`} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                        <Download className="h-4 w-4" />
                      </a>
                      <ActionMenu
                        items={[
                          { label: "Rename / Move", icon: <Pencil className="h-4 w-4" />, onClick: () => setEdit(m) },
                          { label: "Delete", icon: <Trash2 className="h-4 w-4" />, danger: true, onClick: () => setConfirm(m) },
                        ]}
                      />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className={cn("py-8 text-center text-sm", MUTED)}>No files match your filters.</p>}
        </div>
        <div className="mt-3 flex items-center justify-between text-[13px] text-[#0d1b52]">
          <span>
            Showing {rows.length ? (page - 1) * 12 + 1 : 0}–{Math.min(page * 12, rows.length)} of {rows.length} files
          </span>
          <Pagination page={page} pages={Math.max(1, Math.ceil(rows.length / 12))} onPage={setPage} />
        </div>
      </section>

      {edit && <EditMedia item={edit} courses={courses} onClose={() => setEdit(null)} />}
      {confirm && <ConfirmModal title="Delete file?" body={`"${confirm.name}" will be removed from your media library. Lessons that already use it keep their copy.`} confirm="Delete" danger onConfirm={() => run("media.update", { mediaId: confirm.id, delete: true }, { success: "File deleted." })} onClose={() => setConfirm(null)} />}
      {preview && (
        <Modal title={preview.name} onClose={() => setPreview(null)} wide>
          {preview.fileId && preview.kind === "Image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={studioFileHref(preview.fileId, true)} alt={preview.name} className="max-h-[60vh] w-full rounded-lg object-contain" />
          ) : preview.fileId && preview.kind === "Video" ? (
            <video src={studioFileHref(preview.fileId, true)} controls className="w-full rounded-lg bg-black" />
          ) : preview.fileId && preview.kind === "Audio" ? (
            <audio src={studioFileHref(preview.fileId, true)} controls className="w-full" />
          ) : preview.fileId && preview.kind === "PDF" ? (
            <iframe src={studioFileHref(preview.fileId, true)} title={preview.name} className="h-[60vh] w-full rounded-lg border border-[#e3e9f5]" />
          ) : (
            <div className="flex flex-col items-center rounded-lg bg-[#f5f8fd] p-8 text-center">
              {kindIcon[preview.kind]}
              <p className={cn("mt-2 text-sm", MUTED)}>
                {preview.kind} • {bytes(preview.sizeBytes)} • {preview.status === "Processing" ? "still processing" : "ready"}
              </p>
            </div>
          )}
          <div className="mt-4 flex justify-end">
            <a href={href(preview, courseTitle(preview.courseId))} download className={cn(BTN_LIGHT, "h-10")}>
              <Download className="h-4 w-4" /> Download
            </a>
          </div>
        </Modal>
      )}
    </Studio>
  );
}

function EditMedia({ item, courses, onClose }: { item: MediaItem; courses: Pick<StudioCourse, "id" | "title">[]; onClose: () => void }) {
  const { run, busy } = useStudio();
  const [name, setName] = useState(item.name);
  const [courseId, setCourseId] = useState(item.courseId ?? "");
  return (
    <Modal title="Rename / Move file" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run("media.update", { mediaId: item.id, name, courseId }, { success: "File updated." })) onClose();
        }}
      >
        <Field label="File name" required>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} required className={INPUT} />
        </Field>
        <Field label="Course">
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={INPUT}>
            <option value="">No course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}
