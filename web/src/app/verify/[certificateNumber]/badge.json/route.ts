import { NextResponse } from "next/server";
import { lmsUrl } from "@/lib/server/lms";

export const dynamic = "force-dynamic";

/** The signed Open Badges 3.0 credential for a certificate, as a file anyone may keep. */
export async function GET(_request: Request, { params }: { params: { certificateNumber: string } }) {
  const number = decodeURIComponent(params.certificateNumber);
  const res = await fetch(lmsUrl(`public/certificates/${encodeURIComponent(number)}`), { cache: "no-store" }).catch(() => null);
  if (!res) return NextResponse.json({ message: "The verification service is unavailable." }, { status: 503 });
  if (res.status === 404) return NextResponse.json({ message: "Certificate not found." }, { status: 404 });
  if (!res.ok) return NextResponse.json({ message: "The verification service is unavailable." }, { status: 502 });
  const { data } = (await res.json()) as { data: { openBadge: unknown; certificateNumber: string } };
  return new NextResponse(JSON.stringify(data.openBadge, null, 2), {
    headers: {
      "content-type": "application/ld+json; charset=utf-8",
      "content-disposition": `attachment; filename="${data.certificateNumber}.openbadge.json"`,
    },
  });
}
