import { BookX } from "lucide-react";
import { SystemStatusPage } from "@/components/shared/SystemStatusPage";

export default function CourseNotFound() {
  return (
    <SystemStatusPage
      code="404"
      icon={BookX}
      tone="brand"
      title="Course Not Found"
      message="This course or lesson doesn't exist, or it isn't available to your account."
      actions={[{ label: "Back to Courses", href: "/learn/courses", primary: true }]}
    />
  );
}
