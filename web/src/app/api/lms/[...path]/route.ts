import { NextResponse } from "next/server";
import { lmsToken, lmsUrl, LmsUnavailable } from "@/lib/server/lms";

export const dynamic = "force-dynamic";

/** API areas the browser may reach through this site. Sign-in and internal routes are not among them. */
const ALLOWED = ["learner", "trainer", "job-roles", "role-assignments", "provisioning"];

async function proxy(request: Request, { params }: { params: { path: string[] } }) {
  const segments = params.path;
  if (!ALLOWED.includes(segments[0]) || segments.some((s) => s === "." || s === "..")) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  try {
    const token = await lmsToken();
    if (!token) return NextResponse.json({ message: "Please sign in." }, { status: 401 });

    const headers: Record<string, string> = { authorization: `Bearer ${token}` };
    const type = request.headers.get("content-type");
    if (type) headers["content-type"] = type;
    const agent = request.headers.get("user-agent");
    if (agent) headers["user-agent"] = agent;

    const hasBody = !["GET", "HEAD"].includes(request.method);
    const url = lmsUrl(segments.map(encodeURIComponent).join("/")) + new URL(request.url).search;
    const res = await fetch(url, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
    });
    return new NextResponse(res.body, {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") || "application/json",
        ...(res.headers.get("content-disposition") ? { "content-disposition": res.headers.get("content-disposition")! } : {}),
      },
    });
  } catch (error) {
    const message = error instanceof LmsUnavailable ? error.message : "The training service is unavailable right now.";
    return NextResponse.json({ message }, { status: 503 });
  }
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
