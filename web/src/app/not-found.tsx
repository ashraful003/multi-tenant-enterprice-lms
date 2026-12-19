import type { Metadata } from "next";
import { FileQuestion } from "lucide-react";
import { SystemStatusPage } from "@/components/shared/SystemStatusPage";

export const metadata: Metadata = { title: "Proshikhon | Page Not Found" };

export default function NotFound() {
  return (
    <SystemStatusPage
      code="404"
      icon={FileQuestion}
      tone="brand"
      title="Page Not Found"
      message="The page you're looking for doesn't exist, was moved, or the link is incorrect."
      actions={[
        { label: "Go to Dashboard", href: "/", primary: true },
        { label: "Search", href: "/search" },
      ]}
    />
  );
}
