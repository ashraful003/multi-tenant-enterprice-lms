"use client";

import { useEffect } from "react";

/**
 * Automatically cleanses the client browser's localStorage and sessionStorage
 * of any legacy dummy courses, mock notifications, or obsolete test fixtures.
 */
export function LocalStoragePurge() {
  useEffect(() => {
    try {
      const dummyKeys = [
        "proshikhon_notifications_data",
        "proshikhon_archived_notifications",
        "proshikhon_email_notifications",
        "learner_dynamic_courses",
        "proshikhon:favorite-files",
        "proshikhon.platformSettings.v1",
        "proshikhon_known_accounts",
        "proshikhon_accounts",
        "proshikhon_admin_orgs",
        "proshikhon_new_org_draft",
        "proshikhon_demo_seeded",
      ];
      dummyKeys.forEach((k) => localStorage.removeItem(k));

      // Remove any cached collections or keys containing old mock ids
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (
          k &&
          (k.startsWith("proshikhon_collection:") ||
            k.startsWith("proshikhon-notes:") ||
            k.startsWith("studio-preview-") ||
            k.includes("crs-") ||
            k.startsWith("dummy_"))
        ) {
          localStorage.removeItem(k);
        }
      }

      // Also clean sessionStorage of dummy items
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && (k.includes("crs-") || k.startsWith("studio-preview-"))) {
          sessionStorage.removeItem(k);
        }
      }
    } catch (e) {
      console.warn("Storage purge warning:", e);
    }
  }, []);

  return null;
}
