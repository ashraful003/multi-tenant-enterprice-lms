import fs from "fs";
import path from "path";
import { PlatformAdminDashboard } from "@/components/platform-admin/PlatformAdminDashboard";

function ensurePlatformHeroBg() {
  try {
    const dest = path.join(process.cwd(), "public", "images", "platform-hero-bg.jpg");
    if (!fs.existsSync(dest)) {
      const src =
        "C:/Users/User/.gemini/antigravity/brain/0f042232-de3d-4eea-978e-2556a1db4ea5/platform_admin_hero_bg_1790588117010.jpg";
      if (fs.existsSync(src)) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
      }
    }
  } catch {
    // Ignore file copy errors in restricted environments
  }
}

export default function PlatformAdminPage() {
  ensurePlatformHeroBg();
  return <PlatformAdminDashboard />;
}
