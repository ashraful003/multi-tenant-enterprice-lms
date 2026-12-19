import { NextResponse } from "next/server";
import { getTenantBranding } from "@/lib/server/platformOrgRepository";
import { buildEnterpriseCertificatePdf } from "@/lib/server/certificatePdfBuilder";
import { requireSession } from "@/lib/server/currentUser";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    const { searchParams } = new URL(request.url);
    const orgId = searchParams.get("orgId") || "1";
    const recipient = searchParams.get("recipient") || "Md. Ashraful Alam";
    const course = searchParams.get("course") || "Enterprise Cloud Architecture";
    const id = searchParams.get("id") || "PRK-2024-8842";
    const date = searchParams.get("date") || "March 15, 2024";

    const branding = getTenantBranding(orgId);

    const pdfBuffer = buildEnterpriseCertificatePdf({
      orgName: branding.orgName || "Acme Corp",
      tagline: branding.tagline || "LEARN - GROW - SUCCEED - TOGETHER",
      recipientName: recipient,
      courseTitle: course,
      credentialId: id,
      issueDate: date,
      signatureName: branding.signatureName || "Ashraful Alam",
      signatureTitle: branding.signatureTitle || "Authorized Signature",
      footerText: branding.certificateFooterText || `Powered by ${branding.orgName || "Acme Corp"}`,
    });

    const filename = `Certificate-${id}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(pdfBuffer.length),
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to generate certificate PDF:", error);
    return NextResponse.json({ error: "Failed to generate certificate PDF" }, { status: 500 });
  }
}
