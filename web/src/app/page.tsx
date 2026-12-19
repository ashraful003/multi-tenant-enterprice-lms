import { redirect } from "next/navigation";
import { roleHome } from "@/lib/session";
import { getSession } from "@/lib/server/authSession";

export default function RootPage() {
  const session = getSession();
  redirect(session ? roleHome[session.role] : "/login");
}
