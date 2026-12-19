import type { StatusTone } from "@/lib/types";

/** One "label: value" row of an organization's details. */
export interface OrganizationInfoField {
  label: string;
  value: string;
  href?: string;
  dotTone?: StatusTone;
}
