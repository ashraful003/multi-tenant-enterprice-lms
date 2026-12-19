export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface StatCardData {
  id: string;
  label: string;
  value: string;
  icon: string;
  iconTone: StatusTone;
  trend?: {
    direction: "up" | "down";
    label: string;
  };
  helperText?: string;
}

export interface LegendDatum {
  id: string;
  label: string;
  value: number;
  percent: number;
  color: string;
}

export interface StatusBadgeInfo {
  label: string;
  tone: StatusTone;
}
