"use client";

import { useState, useMemo } from "react";
import {
  FileText,
  CheckCircle2,
  TrendingUp,
  Award,
  Heart,
  Download,
  Calendar,
  Plus,
  ChevronDown,
  X,
  AlertCircle,
  Lightbulb,
  AlertTriangle,
  Target,
  ChevronRight,
  Settings,
  BarChart2,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHero } from "@/components/layout/PageHero";
import { cn } from "@/lib/utils";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  MONTH_LABELS,
  BASE_GROWTH_VALUES,
  BASE_ENGAGEMENT_VALUES,
  BASE_CERTIFICATE_VALUES,
  type MasterOrgItem,
  type ScheduledReportItem,
  type ActivityReportItem,
} from "@/lib/data/platform/reports";

export function PlatformGlobalReportsScreen() {
  // State for user-added reports & counters
  const [MASTER_ORGS, , masterOrgsStatus] = usePlatformCollection<MasterOrgItem>("reports.orgs");
  const [MASTER_SCHEDULED_REPORTS, , masterScheduledStatus] = usePlatformCollection<ScheduledReportItem>("reports.scheduled");
  const [MASTER_ACTIVITY_REPORTS, , masterActivityStatus] = usePlatformCollection<ActivityReportItem>("reports.activity");
  const [userScheduled, setUserScheduled, userScheduledStatus] = usePlatformCollection<ScheduledReportItem>("reports.userScheduled");
  const [userActivity, setUserActivity, userActivityStatus] = usePlatformCollection<ActivityReportItem>("reports.userActivity");
  const dataStatus = combineStatus(masterOrgsStatus, masterScheduledStatus, masterActivityStatus, userScheduledStatus, userActivityStatus);
  const [reportCountDelta, setReportCountDelta] = useState(0);

  // Filters
  const [dateRange, setDateRange] = useState("Oct 1, 2024 – Oct 31, 2024");
  const [orgGroup, setOrgGroup] = useState("All Organizations");
  const [industryFilter, setIndustryFilter] = useState("All Industries");
  const [reportTypeFilter, setReportTypeFilter] = useState("All Report Types");

  const isFiltered =
    dateRange !== "Oct 1, 2024 – Oct 31, 2024" ||
    orgGroup !== "All Organizations" ||
    industryFilter !== "All Industries" ||
    reportTypeFilter !== "All Report Types";

  // Modals state
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [createCustomModalOpen, setCreateCustomModalOpen] = useState(false);
  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [engagementModalOpen, setEngagementModalOpen] = useState(false);
  const [completionModalOpen, setCompletionModalOpen] = useState(false);
  const [certificatesModalOpen, setCertificatesModalOpen] = useState(false);
  const [industriesModalOpen, setIndustriesModalOpen] = useState(false);
  const [insightsModalOpen, setInsightsModalOpen] = useState(false);
  const [topOrgsModalOpen, setTopOrgsModalOpen] = useState(false);
  const [scheduledAllModalOpen, setScheduledAllModalOpen] = useState(false);
  const [activityAllModalOpen, setActivityAllModalOpen] = useState(false);

  // Toast State
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3800);
  };

  const handleResetFilters = () => {
    setDateRange("Oct 1, 2024 – Oct 31, 2024");
    setOrgGroup("All Organizations");
    setIndustryFilter("All Industries");
    setReportTypeFilter("All Report Types");
    showToast("All filters have been reset to default", "info");
  };

  // 1. Date Multiplier
  const dateScale = useMemo(() => {
    if (dateRange === "Last 7 Days") return { factor: 0.24, label: "Last 7 days", growthLabel: "New learners this week", certLabel: "Last 7 days" };
    if (dateRange === "Last 30 Days") return { factor: 1.04, label: "Last 30 days", growthLabel: "New learners last 30d", certLabel: "Last 30 days" };
    if (dateRange === "Last 90 Days") return { factor: 2.85, label: "Last 90 days", growthLabel: "New learners last 90d", certLabel: "Last 90 days" };
    if (dateRange === "Year to Date" || dateRange === "Year to Date (2024)") return { factor: 8.2, label: "Year to date (10 mos)", growthLabel: "New learners YTD", certLabel: "Year to date" };
    if (dateRange === "All Time") return { factor: 11.5, label: "All time", growthLabel: "Cumulative new learners", certLabel: "All time" };
    return { factor: 1.0, label: "All time", growthLabel: "New learners this month", certLabel: "All time" };
  }, [dateRange]);

  // 2. Filtered Organizations (Reactive to orgGroup, industryFilter, dateRange, and reportTypeFilter)
  const filteredOrgs = useMemo(() => {
    let list = MASTER_ORGS;

    if (orgGroup !== "All Organizations") {
      list = list.filter((o) => o.tier === orgGroup);
    }

    if (industryFilter !== "All Industries") {
      list = list.filter((o) => o.industry === industryFilter);
    }

    // Default order when unconstrained
    if (orgGroup === "All Organizations" && industryFilter === "All Industries") {
      const defaultOrder = ["Acme Corp", "GlobalTech", "NextStep Ltd.", "BrightLearn", "CareWell Health"];
      const top5 = defaultOrder.map((name) => list.find((o) => o.name === name)!).filter(Boolean);
      const rest = list.filter((o) => !defaultOrder.includes(o.name)).sort((a, b) => b.completionRate - a.completionRate);
      list = [...top5, ...rest];
    } else {
      list = [...list].sort((a, b) => b.completionRate - a.completionRate);
    }

    return list.map((org, index) => {
      // Scale learners and certificates based on the date range
      const scaledLearners = Math.round(org.activeLearners * dateScale.factor);
      const scaledCerts = Math.round(org.certificates * dateScale.factor);

      // Temporally adjust completion rate based on date range
      let compRate = org.completionRate;
      if (dateRange === "Last 7 Days") {
        compRate = Math.min(99, Math.round(org.completionRate * 1.04));
      } else if (dateRange === "Last 90 Days") {
        compRate = Math.max(20, Math.round(org.completionRate * 0.96));
      } else if (dateRange === "Year to Date (2024)") {
        compRate = Math.min(99, Math.round(org.completionRate * 1.01));
      }

      // Slightly shift completion rate if report type specifies Certifications or Learner Growth
      if (reportTypeFilter === "Certifications") {
        compRate = Math.min(99, Math.round(compRate * 0.95 + 4));
      } else if (reportTypeFilter === "Learner Growth") {
        compRate = Math.min(99, Math.round(compRate * 1.02));
      }

      return {
        ...org,
        rank: index + 1,
        activeLearners: scaledLearners,
        certificates: scaledCerts,
        completionRate: compRate,
      };
    });
  }, [MASTER_ORGS, orgGroup, industryFilter, dateScale, reportTypeFilter, dateRange]);

  // 3. Computed Platform Metrics (Top 6 Cards & Totals)
  const computedStats = useMemo(() => {
    const isDefault =
      dateRange === "Oct 1, 2024 – Oct 31, 2024" &&
      orgGroup === "All Organizations" &&
      industryFilter === "All Industries" &&
      reportTypeFilter === "All Report Types";

    // Baseline Exact Mock Numbers
    if (isDefault) {
      return {
        totalReports: (1842 + reportCountDelta).toLocaleString(),
        reportsTrend: "+18%",
        reportsSubtitle: "All time",
        activeOrgs: 326,
        totalOrgs: 412,
        activeTrend: "+12%",
        avgCompletion: "68%",
        completionTrend: "+6%",
        learnerGrowth: "12,480",
        growthTrend: "+22%",
        growthSubtitle: "New learners this month",
        certificates: "54,230",
        certTrend: "+28%",
        certSubtitle: "All time",
        engagementScore: "8.6 / 10",
        engagementTrend: "+0.4",
        growthTotal: "12,480",
        growthBadge: "+22% this month",
        engagementDau: "16,420",
        certMonthTotal: "5,420",
        scaleRatio: 1.0,
      };
    }

    // Dynamic Multipliers
    let tierFactor = 1.0;
    let baseActive = 326;
    let baseTotal = 412;
    let baseCompletion = 68;
    let baseEngagement = 8.6;

    if (orgGroup === "Enterprise Tier") {
      tierFactor = 0.48;
      baseActive = 124;
      baseTotal = 138;
      baseCompletion = 84;
      baseEngagement += 0.6; // 8.6 -> 9.2
    } else if (orgGroup === "Business Tier") {
      tierFactor = 0.36;
      baseActive = 138;
      baseTotal = 172;
      baseCompletion = 69;
      baseEngagement -= 0.3; // 8.6 -> 8.3
    } else if (orgGroup === "Starter Tier") {
      tierFactor = 0.16;
      baseActive = 64;
      baseTotal = 102;
      baseCompletion = 49;
      baseEngagement -= 1.8; // 8.6 -> 6.8
    }

    let indFactor = 1.0;
    if (industryFilter === "Healthcare") {
      indFactor = 0.28;
      baseActive = Math.max(1, Math.round(baseActive * 0.26));
      baseTotal = Math.max(1, Math.round(baseTotal * 0.24));
      baseCompletion = Math.round(baseCompletion * 0.95 + 6);
      baseEngagement = Math.min(9.9, Math.max(5.0, baseEngagement - 0.2));
    } else if (industryFilter === "Technology") {
      indFactor = 0.22;
      baseActive = Math.max(1, Math.round(baseActive * 0.25));
      baseTotal = Math.max(1, Math.round(baseTotal * 0.23));
      baseCompletion = Math.round(baseCompletion * 0.98 + 10);
      baseEngagement = Math.min(9.9, Math.max(5.0, baseEngagement + 0.3));
    } else if (industryFilter === "Education") {
      indFactor = 0.18;
      baseActive = Math.max(1, Math.round(baseActive * 0.18));
      baseTotal = Math.max(1, Math.round(baseTotal * 0.18));
      baseCompletion = Math.round(baseCompletion * 0.88);
      baseEngagement = Math.min(9.9, Math.max(5.0, baseEngagement - 0.9));
    } else if (industryFilter === "Manufacturing") {
      indFactor = 0.12;
      baseActive = Math.max(1, Math.round(baseActive * 0.14));
      baseTotal = Math.max(1, Math.round(baseTotal * 0.14));
      baseCompletion = Math.round(baseCompletion * 0.9);
      baseEngagement = Math.min(9.9, Math.max(5.0, baseEngagement - 0.8));
    } else if (industryFilter === "Finance") {
      indFactor = 0.08;
      baseActive = Math.max(1, Math.round(baseActive * 0.1));
      baseTotal = Math.max(1, Math.round(baseTotal * 0.11));
      baseCompletion = Math.round(baseCompletion * 0.96 + 7);
      baseEngagement = Math.min(9.9, Math.max(5.0, baseEngagement - 0.3));
    } else if (industryFilter === "Retail") {
      indFactor = 0.07;
      baseActive = Math.max(1, Math.round(baseActive * 0.07));
      baseTotal = Math.max(1, Math.round(baseTotal * 0.1));
      baseCompletion = Math.round(baseCompletion * 0.78);
      baseEngagement = Math.min(9.9, Math.max(5.0, baseEngagement - 1.2));
    }

    // Date range adjustments
    if (dateRange === "Last 7 Days") {
      baseActive = Math.max(1, Math.round(baseActive * 0.9));
      baseCompletion = Math.min(98, baseCompletion + 3);
      baseEngagement = Math.min(9.9, baseEngagement + 0.1);
    } else if (dateRange === "Last 90 Days") {
      baseActive = Math.min(baseTotal, Math.round(baseActive * 1.08));
      baseCompletion = Math.max(40, baseCompletion - 2);
    } else if (dateRange === "Year to Date (2024)") {
      baseActive = Math.min(baseTotal, Math.round(baseActive * 1.12));
      baseCompletion = Math.min(98, baseCompletion + 1);
    } else if (dateRange === "All Time") {
      baseActive = baseTotal;
    }

    let reportTypeFactor = 1.0;
    if (reportTypeFilter === "Executive Summary") {
      reportTypeFactor = 0.21;
    } else if (reportTypeFilter === "Course Completion") {
      reportTypeFactor = 0.38;
      baseCompletion = Math.min(96, baseCompletion + 3);
      baseEngagement = Math.min(9.9, baseEngagement + 0.2);
    } else if (reportTypeFilter === "Learner Growth") {
      reportTypeFactor = 0.23;
      baseEngagement = Math.min(9.9, baseEngagement + 0.1);
    } else if (reportTypeFilter === "Certifications") {
      reportTypeFactor = 0.18;
      baseCompletion = Math.min(96, baseCompletion + 2);
    }

    const combinedMultiplier = dateScale.factor * tierFactor * indFactor;
    const finalReports = Math.max(12, Math.round(1842 * combinedMultiplier * reportTypeFactor)) + reportCountDelta;
    const finalGrowth = Math.max(50, Math.round(12480 * combinedMultiplier));
    const finalCerts = Math.max(120, Math.round(54230 * combinedMultiplier));
    const finalEngagementDau = Math.max(150, Math.round(16420 * combinedMultiplier));
    const finalCertMonth = Math.max(30, Math.round(5420 * combinedMultiplier));

    const scaleRatio = Math.max(0.08, finalGrowth / 12480);

    return {
      totalReports: finalReports.toLocaleString(),
      reportsTrend: "+18%",
      reportsSubtitle: dateScale.label,
      activeOrgs: Math.max(1, baseActive),
      totalOrgs: Math.max(1, baseTotal),
      activeTrend: "+12%",
      avgCompletion: `${baseCompletion}%`,
      completionTrend: "+6%",
      learnerGrowth: finalGrowth.toLocaleString(),
      growthTrend: "+22%",
      growthSubtitle: dateScale.growthLabel,
      certificates: finalCerts.toLocaleString(),
      certTrend: "+28%",
      certSubtitle: dateScale.certLabel,
      engagementScore: `${baseEngagement.toFixed(1)} / 10`,
      engagementTrend: "+0.4",
      growthTotal: finalGrowth.toLocaleString(),
      growthBadge: "+22% this month",
      engagementDau: finalEngagementDau.toLocaleString(),
      certMonthTotal: finalCertMonth.toLocaleString(),
      scaleRatio,
    };
  }, [dateRange, orgGroup, industryFilter, reportTypeFilter, reportCountDelta, dateScale]);

  // 4. Computed Chart Arrays (Platform Growth & Certificates)
  const computedGrowthBars = useMemo(() => {
    return BASE_GROWTH_VALUES.map((val) => Math.max(40, Math.round(val * computedStats.scaleRatio)));
  }, [computedStats.scaleRatio]);

  const growthMaxTick = useMemo(() => {
    const maxVal = Math.max(...computedGrowthBars);
    if (maxVal <= 2500) return 3000;
    if (maxVal <= 7500) return 8000;
    if (maxVal <= 20000) return 20000;
    if (maxVal <= 60000) return 60000;
    return 150000;
  }, [computedGrowthBars]);

  const computedEngagementPoints = useMemo(() => {
    return BASE_ENGAGEMENT_VALUES.map((val) => Math.max(50, Math.round(val * computedStats.scaleRatio)));
  }, [computedStats.scaleRatio]);

  const engagementMaxTick = useMemo(() => {
    const maxVal = Math.max(...computedEngagementPoints);
    if (maxVal <= 2500) return 3000;
    if (maxVal <= 7500) return 8000;
    if (maxVal <= 20000) return 20000;
    if (maxVal <= 60000) return 60000;
    return 150000;
  }, [computedEngagementPoints]);

  const engagementSvgData = useMemo(() => {
    const points = computedEngagementPoints.map((val, idx) => {
      const x = Math.round((idx / 9) * 300);
      const ratio = Math.min(0.95, val / engagementMaxTick);
      const y = Math.round(100 - ratio * 100);
      return [x, y] as [number, number];
    });

    const linePath = points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x},${y}`).join(" ");
    const areaPath = `${linePath} L 300,100 L 0,100 Z`;

    return { points, linePath, areaPath };
  }, [computedEngagementPoints, engagementMaxTick]);

  const computedCertBars = useMemo(() => {
    return BASE_CERTIFICATE_VALUES.map((val) => Math.max(20, Math.round(val * computedStats.scaleRatio)));
  }, [computedStats.scaleRatio]);

  const certMaxTick = useMemo(() => {
    const maxVal = Math.max(...computedCertBars);
    if (maxVal <= 2000) return 2500;
    if (maxVal <= 5000) return 6000;
    if (maxVal <= 12000) return 12000;
    if (maxVal <= 35000) return 40000;
    return 100000;
  }, [computedCertBars]);

  // 5. Computed Donut Data for Industry Adoption
  const computedDonut = useMemo(() => {
    const totalCount = Math.round(42680 * computedStats.scaleRatio);

    if (industryFilter === "Healthcare") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "Clinical Protocols", percent: "45%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "107.4 238.7", offset: "0" },
          { name: "Patient Safety", percent: "30%", color: "bg-[#0ea5e9]", strokeColor: "#0ea5e9", dash: "71.6 238.7", offset: "-107.4" },
          { name: "HIPAA Compliance", percent: "15%", color: "bg-[#10b981]", strokeColor: "#10b981", dash: "35.8 238.7", offset: "-179.0" },
          { name: "Diagnostics AI", percent: "10%", color: "bg-[#a855f7]", strokeColor: "#a855f7", dash: "23.9 238.7", offset: "-214.8" },
        ],
      };
    }
    if (industryFilter === "Technology") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "Cloud Infrastructure", percent: "42%", color: "bg-[#ef4444]", strokeColor: "#ef4444", dash: "100.2 238.7", offset: "0" },
          { name: "Cybersecurity Ops", percent: "33%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "78.8 238.7", offset: "-100.2" },
          { name: "Full-Stack Dev", percent: "15%", color: "bg-[#f59e0b]", strokeColor: "#f59e0b", dash: "35.8 238.7", offset: "-179.0" },
          { name: "Data & AI", percent: "10%", color: "bg-[#10b981]", strokeColor: "#10b981", dash: "23.9 238.7", offset: "-214.8" },
        ],
      };
    }
    if (industryFilter === "Education") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "Instructional Design", percent: "44%", color: "bg-[#f97316]", strokeColor: "#f97316", dash: "105.0 238.7", offset: "0" },
          { name: "LMS Administration", percent: "32%", color: "bg-[#3b82f6]", strokeColor: "#3b82f6", dash: "76.4 238.7", offset: "-105.0" },
          { name: "Student Assessment", percent: "14%", color: "bg-[#10b981]", strokeColor: "#10b981", dash: "33.4 238.7", offset: "-181.4" },
          { name: "EdTech Tools", percent: "10%", color: "bg-[#eab308]", strokeColor: "#eab308", dash: "23.9 238.7", offset: "-214.8" },
        ],
      };
    }
    if (industryFilter === "Manufacturing") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "OSHA Safety", percent: "50%", color: "bg-[#eab308]", strokeColor: "#eab308", dash: "119.3 238.7", offset: "0" },
          { name: "Lean Six Sigma", percent: "28%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "66.8 238.7", offset: "-119.3" },
          { name: "Equipment Protocols", percent: "14%", color: "bg-[#ef4444]", strokeColor: "#ef4444", dash: "33.4 238.7", offset: "-186.1" },
          { name: "Quality Control", percent: "8%", color: "bg-[#10b981]", strokeColor: "#10b981", dash: "19.1 238.7", offset: "-219.5" },
        ],
      };
    }
    if (industryFilter === "Finance") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "AML & Compliance", percent: "52%", color: "bg-[#22c55e]", strokeColor: "#22c55e", dash: "124.1 238.7", offset: "0" },
          { name: "Risk Management", percent: "28%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "66.8 238.7", offset: "-124.1" },
          { name: "FinTech Systems", percent: "12%", color: "bg-[#f59e0b]", strokeColor: "#f59e0b", dash: "28.6 238.7", offset: "-190.9" },
          { name: "Client Auditing", percent: "8%", color: "bg-[#a855f7]", strokeColor: "#a855f7", dash: "19.1 238.7", offset: "-219.5" },
        ],
      };
    }
    if (industryFilter === "Retail") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "Customer Experience", percent: "48%", color: "bg-[#a855f7]", strokeColor: "#a855f7", dash: "114.6 238.7", offset: "0" },
          { name: "Store Operations", percent: "30%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "71.6 238.7", offset: "-114.6" },
          { name: "Inventory Systems", percent: "14%", color: "bg-[#eab308]", strokeColor: "#eab308", dash: "33.4 238.7", offset: "-186.2" },
          { name: "Loss Prevention", percent: "8%", color: "bg-[#ef4444]", strokeColor: "#ef4444", dash: "19.1 238.7", offset: "-219.6" },
        ],
      };
    }

    // Organization Tier-specific distribution when All Industries selected
    if (orgGroup === "Enterprise Tier") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "Technology", percent: "35%", color: "bg-[#ef4444]", strokeColor: "#ef4444", dash: "83.5 238.7", offset: "0" },
          { name: "Finance", percent: "25%", color: "bg-[#22c55e]", strokeColor: "#22c55e", dash: "59.7 238.7", offset: "-83.5" },
          { name: "Healthcare", percent: "20%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "47.7 238.7", offset: "-143.2" },
          { name: "Manufacturing", percent: "12%", color: "bg-[#eab308]", strokeColor: "#eab308", dash: "28.6 238.7", offset: "-190.9" },
          { name: "Education", percent: "5%", color: "bg-[#f97316]", strokeColor: "#f97316", dash: "12.0 238.7", offset: "-219.5" },
          { name: "Other", percent: "3%", color: "bg-[#94a3b8]", strokeColor: "#94a3b8", dash: "7.2 238.7", offset: "-231.5" },
        ],
      };
    }
    if (orgGroup === "Business Tier") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "Healthcare", percent: "26%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "62.1 238.7", offset: "0" },
          { name: "Education", percent: "24%", color: "bg-[#f97316]", strokeColor: "#f97316", dash: "57.3 238.7", offset: "-62.1" },
          { name: "Technology", percent: "22%", color: "bg-[#ef4444]", strokeColor: "#ef4444", dash: "52.5 238.7", offset: "-119.4" },
          { name: "Finance", percent: "14%", color: "bg-[#22c55e]", strokeColor: "#22c55e", dash: "33.4 238.7", offset: "-171.9" },
          { name: "Manufacturing", percent: "10%", color: "bg-[#eab308]", strokeColor: "#eab308", dash: "23.9 238.7", offset: "-205.3" },
          { name: "Other", percent: "4%", color: "bg-[#94a3b8]", strokeColor: "#94a3b8", dash: "9.5 238.7", offset: "-229.2" },
        ],
      };
    }
    if (orgGroup === "Starter Tier") {
      return {
        totalLearners: totalCount.toLocaleString(),
        slices: [
          { name: "Retail", percent: "32%", color: "bg-[#a855f7]", strokeColor: "#a855f7", dash: "76.4 238.7", offset: "0" },
          { name: "Education", percent: "26%", color: "bg-[#f97316]", strokeColor: "#f97316", dash: "62.1 238.7", offset: "-76.4" },
          { name: "Technology", percent: "18%", color: "bg-[#ef4444]", strokeColor: "#ef4444", dash: "43.0 238.7", offset: "-138.5" },
          { name: "Healthcare", percent: "12%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "28.6 238.7", offset: "-181.5" },
          { name: "Manufacturing", percent: "8%", color: "bg-[#eab308]", strokeColor: "#eab308", dash: "19.1 238.7", offset: "-210.1" },
          { name: "Other", percent: "4%", color: "bg-[#94a3b8]", strokeColor: "#94a3b8", dash: "9.5 238.7", offset: "-229.2" },
        ],
      };
    }

    // Default Baseline: All Industries (exact Screen 10 reference)
    return {
      totalLearners: (totalCount || 42680).toLocaleString(),
      slices: [
        { name: "Healthcare", percent: "28%", color: "bg-[#2563eb]", strokeColor: "#2563eb", dash: "66.8 238.7", offset: "0" },
        { name: "Technology", percent: "22%", color: "bg-[#ef4444]", strokeColor: "#ef4444", dash: "52.5 238.7", offset: "-66.8" },
        { name: "Education", percent: "18%", color: "bg-[#f97316]", strokeColor: "#f97316", dash: "43.0 238.7", offset: "-119.3" },
        { name: "Manufacturing", percent: "12%", color: "bg-[#eab308]", strokeColor: "#eab308", dash: "28.6 238.7", offset: "-162.3" },
        { name: "Finance", percent: "8%", color: "bg-[#22c55e]", strokeColor: "#22c55e", dash: "19.1 238.7", offset: "-190.9" },
        { name: "Retail", percent: "7%", color: "bg-[#a855f7]", strokeColor: "#a855f7", dash: "16.7 238.7", offset: "-210.0" },
        { name: "Other", percent: "5%", color: "bg-[#94a3b8]", strokeColor: "#94a3b8", dash: "12.0 238.7", offset: "-226.7" },
      ],
    };
  }, [industryFilter, orgGroup, computedStats.scaleRatio]);

  // 6. Dynamic Key Insights
  const computedInsights = useMemo(() => {
    if (
      orgGroup === "All Organizations" &&
      industryFilter === "All Industries" &&
      dateRange === "Oct 1, 2024 – Oct 31, 2024" &&
      reportTypeFilter === "All Report Types"
    ) {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Highest Growth Organization",
          desc: "NextStep Ltd. grew by 42% in active learners.",
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Completion Rate Improvement",
          desc: "Overall completion rate increased by 6% this month.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Underperforming Areas",
          desc: "Retail industry shows 23% lower engagement.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Consider targeted learning campaigns for Retail and Manufacturing organizations.",
        },
      ];
    }

    if (industryFilter === "Healthcare") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Healthcare Adoption Leader",
          desc: "BioHealth Systems increased learner enrollment by 34%.",
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Clinical Accreditation Pace",
          desc: "Healthcare organizations achieved 72% compliance ahead of target.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Shift Synchronization",
          desc: "CareWell Health shows 19% drop-off during rotating night shifts.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Enable mobile offline micro-modules for clinical floor staff.",
        },
      ];
    }

    if (industryFilter === "Technology") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Highest Tech Completion",
          desc: "Acme Corp holds 92% completion across advanced cloud security curricula.",
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Rapid Track Completion",
          desc: "Technology learners finish certifications 3.4 days faster than average.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Starter Tier Tech Bottlenecks",
          desc: "Nexus Dynamics active participation lags at 49% completion.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Introduce hands-on sandbox labs for technical certification paths.",
        },
      ];
    }

    if (industryFilter === "Education") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "EduSphere Growth Momentum",
          desc: "EduSphere Academy added 380 active educators this cycle.",
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Pedagogy Upskilling",
          desc: "STEM pedagogy curricula show highest recurring satisfaction (4.8/5).",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Low Starter Retention",
          desc: "PrimeEdu Institute records 42% completion on semester modules.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Provide blended asynchronous lecture summaries with self-assessments.",
        },
      ];
    }

    if (industryFilter === "Retail") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Frontline Onboarding",
          desc: "RetailSync Mart successfully onboarded 2,240 store associates.",
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Mobile App Engagement",
          desc: "Associates accessing via mobile app had 31% higher completion.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "High Shift Drop-offs",
          desc: "Retail industry shows 23% lower engagement on long desktop courses.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Convert desktop courses into 5-minute bite-sized retail microlearning.",
        },
      ];
    }

    if (orgGroup === "Enterprise Tier") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Enterprise Benchmark Leader",
          desc: "Acme Corp and BioHealth lead with >89% average completion.",
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "High Engagement Index",
          desc: "Enterprise tenants maintain an exceptional 9.2 / 10 engagement score.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Executive Participation",
          desc: "Senior management modules show lower completion than technical tracks.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Schedule dedicated executive briefing webinars with automated calendar sync.",
        },
      ];
    }

    if (orgGroup === "Starter Tier") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Rapid Tenant Onboarding",
          desc: "RetailSync Mart and CapitalFirst onboarded 4,390 new learners.",
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Course Catalog Breadth",
          desc: "Starter tenants consume 3.2x more diverse catalog categories.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Lower Overall Completion",
          desc: "Starter organizations average 49% completion, 19% below platform benchmark.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Deploy guided onboarding nudges and milestone celebration emails.",
        },
      ];
    }

    if (dateRange === "Last 7 Days") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Weekly Sprint Velocity",
          desc: "Active daily engagement surged by 34% over the last 7 days across core cohorts.",
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Rapid Completion Turnaround",
          desc: "Bite-sized microlearning modules achieved 88% completion within 48 hours.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Weekend Participation Dip",
          desc: "Sunday active sessions dropped 42% in corporate enterprise cohorts.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Schedule automated Monday morning re-engagement digests for team leads.",
        },
      ];
    }

    if (dateRange === "Last 90 Days") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Quarterly Learning Velocity",
          desc: `Quarterly completion reached ${computedStats.avgCompletion} with over ${computedStats.certificates} certificates awarded.`,
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Enterprise Retention Peak",
          desc: "Enterprise tenants maintained 84% quarterly course retention across departments.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Starter Cohort Stagnation",
          desc: "Starter tier tenants show a 28% drop in active progress after week 6.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Deploy quarterly check-ins and executive benchmark reports for department heads.",
        },
      ];
    }

    if (reportTypeFilter === "Course Completion") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Top Completion Performer",
          desc: `${filteredOrgs[0]?.name || "Acme Corp"} maintains highest course completion at ${filteredOrgs[0]?.completionRate || 92}%.`,
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Assessment Pass Ratio",
          desc: "First-attempt assessment pass rate reached 82% platform-wide.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Unfinished Elective Modules",
          desc: "Elective modules have 31% lower completion compared to compliance courses.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Add automated reminder nudges at 75% module completion mark.",
        },
      ];
    }

    if (reportTypeFilter === "Certifications") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Certification Issuance High",
          desc: `${computedStats.certificates} verifiable certificates awarded in the active period.`,
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Accredited Career Tracks",
          desc: "Healthcare and Cybersecurity credentials represent 64% of claimed certificates.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Pending Final Exams",
          desc: "1,240 learners have completed 100% coursework but haven't taken the capstone test.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Send automated capstone exam invitations with scheduling calendar links.",
        },
      ];
    }

    if (reportTypeFilter === "Learner Growth") {
      return [
        {
          icon: TrendingUp,
          iconBg: "bg-emerald-50 text-emerald-600",
          title: "Active Cohort Expansion",
          desc: `${computedStats.learnerGrowth} new active learners enrolled during this reporting window.`,
        },
        {
          icon: Lightbulb,
          iconBg: "bg-blue-50 text-blue-600",
          title: "Mobile Enrollment Spike",
          desc: "Self-service mobile onboarding increased by 41% across distributed workforces.",
        },
        {
          icon: AlertTriangle,
          iconBg: "bg-amber-50 text-amber-600",
          title: "Starter Onboarding Lag",
          desc: "New starter organizations take an average of 14 days to activate first learners.",
        },
        {
          icon: Target,
          iconBg: "bg-purple-50 text-purple-600",
          title: "Recommended Action",
          desc: "Introduce one-click employee roster CSV import wizard on tenant signup.",
        },
      ];
    }

    return [
      {
        icon: TrendingUp,
        iconBg: "bg-emerald-50 text-emerald-600",
        title: "Filtered Cohort Growth",
        desc: `${filteredOrgs[0]?.name || "Leading Org"} leads the filtered segment with ${filteredOrgs[0]?.completionRate || 80}% completion.`,
      },
      {
        icon: Lightbulb,
        iconBg: "bg-blue-50 text-blue-600",
        title: "Segment Completion Rate",
        desc: `Average completion for selected filters stands at ${computedStats.avgCompletion}.`,
      },
      {
        icon: AlertTriangle,
        iconBg: "bg-amber-50 text-amber-600",
        title: "Variance Across Orgs",
        desc: `Completion varies from ${filteredOrgs[filteredOrgs.length - 1]?.completionRate || 40}% to ${filteredOrgs[0]?.completionRate || 90}%.`,
      },
      {
        icon: Target,
        iconBg: "bg-purple-50 text-purple-600",
        title: "Recommended Action",
        desc: "Export segment report and coordinate with tenant administrators.",
      },
    ];
  }, [orgGroup, industryFilter, dateRange, reportTypeFilter, filteredOrgs, computedStats]);

  // 7. Filtered Scheduled & Activity Reports (Fully reactive to all 4 filters)
  const allScheduledReports = useMemo(() => {
    return [...userScheduled, ...MASTER_SCHEDULED_REPORTS];
  }, [userScheduled, MASTER_SCHEDULED_REPORTS]);

  const filteredScheduledReports = useMemo(() => {
    // Default baseline returns exact Screen 10 top 6 items
    if (
      reportTypeFilter === "All Report Types" &&
      industryFilter === "All Industries" &&
      orgGroup === "All Organizations" &&
      userScheduled.length === 0
    ) {
      return MASTER_SCHEDULED_REPORTS.slice(0, 6);
    }

    let list = [...allScheduledReports];

    if (reportTypeFilter !== "All Report Types") {
      list = list.filter((r) => r.reportType === reportTypeFilter);
    }

    // Sort by relevance to selected industry and tier so specific matches are prominently visible
    list.sort((a, b) => {
      const aIndMatch = a.industry === industryFilter && industryFilter !== "All Industries" ? 10 : a.industry === "All Industries" ? 1 : 0;
      const bIndMatch = b.industry === industryFilter && industryFilter !== "All Industries" ? 10 : b.industry === "All Industries" ? 1 : 0;
      const aTierMatch = a.tier === orgGroup && orgGroup !== "All Organizations" ? 10 : a.tier === "All Organizations" ? 1 : 0;
      const bTierMatch = b.tier === orgGroup && orgGroup !== "All Organizations" ? 10 : b.tier === "All Organizations" ? 1 : 0;
      return (bIndMatch + bTierMatch) - (aIndMatch + aTierMatch);
    });

    if (industryFilter !== "All Industries") {
      const specificOrGeneric = list.filter((r) => r.industry === industryFilter || r.industry === "All Industries");
      if (specificOrGeneric.length > 0) list = specificOrGeneric;
    }

    if (orgGroup !== "All Organizations") {
      const specificOrGeneric = list.filter((r) => r.tier === orgGroup || r.tier === "All Organizations");
      if (specificOrGeneric.length > 0) list = specificOrGeneric;
    }

    return list.slice(0, 6);
  }, [allScheduledReports, reportTypeFilter, industryFilter, orgGroup, userScheduled.length, MASTER_SCHEDULED_REPORTS]);

  const allActivityReports = useMemo(() => {
    return [...userActivity, ...MASTER_ACTIVITY_REPORTS];
  }, [userActivity, MASTER_ACTIVITY_REPORTS]);

  const filteredActivityReports = useMemo(() => {
    // Default baseline returns exact Screen 10 top 5 items
    if (
      reportTypeFilter === "All Report Types" &&
      industryFilter === "All Industries" &&
      orgGroup === "All Organizations" &&
      dateRange === "Oct 1, 2024 – Oct 31, 2024" &&
      userActivity.length === 0
    ) {
      return MASTER_ACTIVITY_REPORTS.slice(0, 5);
    }

    let list = [...allActivityReports];

    if (reportTypeFilter !== "All Report Types") {
      list = list.filter((r) => r.reportType === reportTypeFilter);
    }

    // Sort so items matching the active industry or tier appear at the very top of the table
    list.sort((a, b) => {
      const aIndMatch = a.industry === industryFilter && industryFilter !== "All Industries" ? 10 : a.industry === "All Industries" ? 1 : 0;
      const bIndMatch = b.industry === industryFilter && industryFilter !== "All Industries" ? 10 : b.industry === "All Industries" ? 1 : 0;
      const aTierMatch = a.tier === orgGroup && orgGroup !== "All Organizations" ? 10 : a.tier === "All Organizations" ? 1 : 0;
      const bTierMatch = b.tier === orgGroup && orgGroup !== "All Organizations" ? 10 : b.tier === "All Organizations" ? 1 : 0;
      return (bIndMatch + bTierMatch) - (aIndMatch + aTierMatch);
    });

    if (industryFilter !== "All Industries") {
      const specificOrGeneric = list.filter((r) => r.industry === industryFilter || r.industry === "All Industries");
      if (specificOrGeneric.length > 0) list = specificOrGeneric;
    }

    if (orgGroup !== "All Organizations") {
      const specificOrGeneric = list.filter((r) => r.tier === orgGroup || r.tier === "All Organizations");
      if (specificOrGeneric.length > 0) list = specificOrGeneric;
    }

    // Adapt dateTime according to dateRange
    return list.slice(0, 5).map((item, idx) => {
      let customDate = item.dateTime;
      if (dateRange === "Last 7 Days") {
        const offsets = ["Today, 11:24 AM", "Today, 09:18 AM", "Yesterday, 04:32 PM", "2 days ago, 10:14 AM", "3 days ago, 02:41 PM"];
        customDate = offsets[idx % offsets.length];
      } else if (dateRange === "Last 90 Days") {
        const offsets = ["Oct 31, 2024 11:24 AM", "Oct 18, 2024 09:18 AM", "Sep 24, 2024 04:32 PM", "Sep 05, 2024 10:14 AM", "Aug 22, 2024 02:41 PM"];
        customDate = offsets[idx % offsets.length];
      } else if (dateRange === "Year to Date (2024)") {
        const offsets = ["Oct 31, 2024 11:24 AM", "Sep 15, 2024 09:18 AM", "Jul 28, 2024 04:32 PM", "May 12, 2024 10:14 AM", "Feb 19, 2024 02:41 PM"];
        customDate = offsets[idx % offsets.length];
      } else if (dateRange === "All Time") {
        const offsets = ["Oct 31, 2024 11:24 AM", "Aug 14, 2024 09:18 AM", "Nov 19, 2023 04:32 PM", "May 04, 2023 10:14 AM", "Jan 12, 2023 02:41 PM"];
        customDate = offsets[idx % offsets.length];
      }
      return {
        ...item,
        dateTime: customDate,
      };
    });
  }, [allActivityReports, reportTypeFilter, industryFilter, orgGroup, dateRange, userActivity.length, MASTER_ACTIVITY_REPORTS]);

  // 8. Interactive Export CSV Handler
  const handleExportCSV = () => {
    const headers = ["Section", "Metric / Entity", "Value", "Trend / Status", "Notes / Detail"];
    const rows = [
      ["Active Filter", "Date Range", dateRange, "", ""],
      ["Active Filter", "Organization Group", orgGroup, "", ""],
      ["Active Filter", "Industry", industryFilter, "", ""],
      ["Active Filter", "Report Type", reportTypeFilter, "", ""],
      ["", "", "", "", ""],
      ["Platform Metric", "Total Reports Generated", computedStats.totalReports, computedStats.reportsTrend, computedStats.reportsSubtitle],
      ["Platform Metric", "Active Organizations Reporting", `${computedStats.activeOrgs} of ${computedStats.totalOrgs}`, computedStats.activeTrend, "Total Orgs"],
      ["Platform Metric", "Avg. Course Completion Rate", computedStats.avgCompletion, computedStats.completionTrend, "Platform wide"],
      ["Platform Metric", "Monthly Learner Growth", computedStats.learnerGrowth, computedStats.growthTrend, computedStats.growthSubtitle],
      ["Platform Metric", "Certificates Issued", computedStats.certificates, computedStats.certTrend, computedStats.certSubtitle],
      ["Platform Metric", "Engagement Score", computedStats.engagementScore, computedStats.engagementTrend, "Platform average"],
      ["", "", "", "", ""],
      ...filteredOrgs.map((o) => [
        "Top Performing Org",
        `#${o.rank} ${o.name}`,
        `Completion: ${o.completionRate}%, Learners: ${o.activeLearners}`,
        o.trend,
        `Tier: ${o.tier}, Industry: ${o.industry}, Engagement: ${o.engagement}, Certs: ${o.certificates}`,
      ]),
      ["", "", "", "", ""],
      ...filteredScheduledReports.map((s) => [
        "Scheduled Report",
        s.name,
        `${s.frequency} (${s.recipients})`,
        s.status,
        `Next Run: ${s.nextRun}, Type: ${s.reportType}`,
      ]),
      ["", "", "", "", ""],
      ...filteredActivityReports.map((a) => [
        "Recent Activity",
        a.reportName,
        a.dateTime,
        a.status,
        `Type: ${a.type}, Category: ${a.reportType}`,
      ]),
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.map((val) => `"${val}"`).join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `platform_global_reports_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("Global reports summary successfully exported as CSV!", "success");
  };

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 10"
        searchPlaceholder="Search organizations, users, courses, or anything..."
        navVariant="platform"
        showHeaderTitle={false}
        sidebarFooter={["Empowering People Building Brighter Tomorrows", "Learn · Grow · Perform"]}
        user={{ name: "Platform Admin", org: "Super Administrator" }}
        showFooter={false}
      >
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell
      screenLabel="Screen 10"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      showHeaderTitle={false}
      sidebarFooter={["Empowering People Building Brighter Tomorrows", "Learn · Grow · Perform"]}
      user={{ name: "Platform Admin", org: "Super Administrator" }}
      showFooter={false}
    >
      {/* Interactive Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          {toast.type === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-none" />}
          {toast.type === "warning" && <AlertCircle className="h-5 w-5 text-amber-500 flex-none" />}
          {toast.type === "info" && <CheckCircle2 className="h-5 w-5 text-blue-600 flex-none" />}
          <span className="text-xs font-semibold text-slate-800">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Hero Banner matching Screen 10 */}
      <PageHero
        breadcrumb="Platform Admin — Screen 10"
        heading="Global Reports"
        description="Track platform-wide learning, adoption, and performance across all organizations."
        sideTone="light"
        sideLines={["Data-driven learning.", "Stronger organizations", "A smarter tomorrow."]}
        sideLinesAccentFrom={99}
        sideDescription="Turning learning data into measurable impact across every organization."
      />

      {/* Top 6 Stat Metric Cards (Reactive to Filters) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {/* Card 1: Total Reports Generated */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm min-w-0">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FileText className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-medium text-slate-500 leading-tight">Total Reports Generated</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg font-bold tracking-tight text-slate-900">{computedStats.totalReports}</span>
              <span className="text-[11px] font-semibold text-emerald-600 whitespace-nowrap">↑ {computedStats.reportsTrend}</span>
            </div>
            <p className="text-[9.5px] text-slate-400 truncate">{computedStats.reportsSubtitle}</p>
          </div>
        </div>

        {/* Card 2: Active Organizations Reporting */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm min-w-0">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Settings className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-medium text-slate-500 leading-tight">Active Organizations Reporting</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg font-bold tracking-tight text-slate-900">{computedStats.activeOrgs}</span>
              <span className="text-[11px] font-semibold text-emerald-600 whitespace-nowrap">↑ {computedStats.activeTrend}</span>
            </div>
            <p className="text-[9.5px] text-slate-400">of {computedStats.totalOrgs} total orgs</p>
          </div>
        </div>

        {/* Card 3: Avg. Course Completion Rate */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm min-w-0">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-medium text-slate-500 leading-tight">Avg. Course Completion Rate</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg font-bold tracking-tight text-slate-900">{computedStats.avgCompletion}</span>
              <span className="text-[11px] font-semibold text-emerald-600 whitespace-nowrap">↑ {computedStats.completionTrend}</span>
            </div>
            <p className="text-[9.5px] text-slate-400">Platform wide</p>
          </div>
        </div>

        {/* Card 4: Monthly Learner Growth */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm min-w-0">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <BarChart2 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-medium text-slate-500 leading-tight">Monthly Learner Growth</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg font-bold tracking-tight text-slate-900">{computedStats.learnerGrowth}</span>
              <span className="text-[11px] font-semibold text-emerald-600 whitespace-nowrap">↑ {computedStats.growthTrend}</span>
            </div>
            <p className="text-[9.5px] text-slate-400 truncate">{computedStats.growthSubtitle}</p>
          </div>
        </div>

        {/* Card 5: Certificates Issued */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm min-w-0">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Award className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-medium text-slate-500 leading-tight">Certificates Issued</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg font-bold tracking-tight text-slate-900">{computedStats.certificates}</span>
              <span className="text-[11px] font-semibold text-emerald-600 whitespace-nowrap">↑ {computedStats.certTrend}</span>
            </div>
            <p className="text-[9.5px] text-slate-400 truncate">{computedStats.certSubtitle}</p>
          </div>
        </div>

        {/* Card 6: Engagement Score */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm min-w-0">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-rose-50 text-rose-500">
            <Heart className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-medium text-slate-500 leading-tight">Engagement Score</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg font-bold tracking-tight text-slate-900">{computedStats.engagementScore}</span>
              <span className="text-[11px] font-semibold text-emerald-600 whitespace-nowrap">↑ {computedStats.engagementTrend}</span>
            </div>
            <p className="text-[9.5px] text-slate-400">Platform average</p>
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar (Single Bar Card matching Screen 10) */}
      <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3.5 shadow-xs overflow-x-auto">
        <div className="flex items-end justify-between gap-3 min-w-[1040px] xl:min-w-0">
          {/* Left 4 Filters */}
          <div className="flex items-end gap-3 flex-none">
            {/* Date Range Picker */}
            <div>
              <span className="block text-xs font-bold text-[#2b3674] mb-1">Date Range</span>
              <div className="relative">
                <select
                  value={dateRange}
                  onChange={(e) => {
                    setDateRange(e.target.value);
                    showToast(`Date range filtered: ${e.target.value}`, "info");
                  }}
                  aria-label="Filter by date range"
                  className="h-9 w-[220px] appearance-none rounded-lg border border-slate-200 bg-white pl-8 pr-6 text-xs font-medium text-slate-800 shadow-2xs focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff] cursor-pointer"
                >
                  <option value="Oct 1, 2024 – Oct 31, 2024">Oct 1, 2024 – Oct 31, 2024</option>
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                  <option value="Last 90 Days">Last 90 Days</option>
                  <option value="Year to Date">Year to Date</option>
                  <option value="All Time">All Time</option>
                </select>
                <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1a5cff]" />
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1a5cff]" />
              </div>
            </div>

            {/* Organization Group */}
            <div>
              <span className="block text-xs font-bold text-[#2b3674] mb-1">Organization Group</span>
              <div className="relative">
                <select
                  value={orgGroup}
                  onChange={(e) => {
                    setOrgGroup(e.target.value);
                    showToast(`Organization filtered: ${e.target.value}`, "info");
                  }}
                  aria-label="Filter by organization group"
                  className="h-9 w-[150px] appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-6 text-xs font-medium text-slate-800 shadow-2xs focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff] cursor-pointer"
                >
                  <option value="All Organizations">All Organizations</option>
                  <option value="Enterprise Tier">Enterprise Tier</option>
                  <option value="Business Tier">Business Tier</option>
                  <option value="Starter Tier">Starter Tier</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1a5cff]" />
              </div>
            </div>

            {/* Industry */}
            <div>
              <span className="block text-xs font-bold text-[#2b3674] mb-1">Industry</span>
              <div className="relative">
                <select
                  value={industryFilter}
                  onChange={(e) => {
                    setIndustryFilter(e.target.value);
                    showToast(`Industry filtered: ${e.target.value}`, "info");
                  }}
                  aria-label="Filter by industry"
                  className="h-9 w-[135px] appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-6 text-xs font-medium text-slate-800 shadow-2xs focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff] cursor-pointer"
                >
                  <option value="All Industries">All Industries</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Technology">Technology</option>
                  <option value="Education">Education</option>
                  <option value="Manufacturing">Manufacturing</option>
                  <option value="Finance">Finance</option>
                  <option value="Retail">Retail</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1a5cff]" />
              </div>
            </div>

            {/* Report Type */}
            <div>
              <span className="block text-xs font-bold text-[#2b3674] mb-1">Report Type</span>
              <div className="relative">
                <select
                  value={reportTypeFilter}
                  onChange={(e) => {
                    setReportTypeFilter(e.target.value);
                    showToast(`Report type filtered: ${e.target.value}`, "info");
                  }}
                  aria-label="Filter by report type"
                  className="h-9 w-[145px] appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-6 text-xs font-medium text-slate-800 shadow-2xs focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff] cursor-pointer"
                >
                  <option value="All Report Types">All Report Types</option>
                  <option value="Executive Summary">Executive Summary</option>
                  <option value="Course Completion">Course Completion</option>
                  <option value="Learner Growth">Learner Growth</option>
                  <option value="Certifications">Certifications</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1a5cff]" />
              </div>
            </div>

            {/* Reset Filters button if any filter is active */}
            {isFiltered && (
              <button
                type="button"
                onClick={handleResetFilters}
                aria-label="Reset all filters"
                title="Reset all filters to default"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3 w-3 text-slate-500" />
                Reset
              </button>
            )}
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2.5 flex-none">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#1a5cff] shadow-2xs hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#1a5cff]" />
              Export
            </button>
            <button
              type="button"
              onClick={() => setScheduleModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#1a5cff] shadow-2xs hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 text-[#1a5cff]" />
              Schedule Report
            </button>
            <button
              type="button"
              onClick={() => setCreateCustomModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Custom Report
            </button>
          </div>
        </div>
      </div>

      {/* Row 1: 3 Column Charts (Platform Growth, Engagement Trend, Course Completion) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Col 1: Platform Growth (Dynamic Bars & Total) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Platform Growth</h3>
              <p className="text-xs text-slate-500">New learners across all organizations</p>
            </div>
            <div className="text-right flex-none">
              <button
                type="button"
                onClick={() => setGrowthModalOpen(true)}
                className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                View Details →
              </button>
              <div className="mt-1 text-right">
                <div className="text-lg font-bold tracking-tight text-slate-900 leading-none">{computedStats.growthTotal}</div>
                <div className="text-[11px] font-semibold text-emerald-600 mt-0.5">{computedStats.growthBadge}</div>
              </div>
            </div>
          </div>

          {/* SVG Bar Chart with Y-axis & 10 months */}
          <div className="mt-4 relative h-36 w-full">
            {/* Grid & Ticks */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400">
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{growthMaxTick >= 1000 ? `${growthMaxTick / 1000}K` : growthMaxTick}</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((growthMaxTick * 0.75) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((growthMaxTick * 0.5) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((growthMaxTick * 0.25) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-slate-200 pb-0.5">
                <span className="w-6 text-right">0</span>
                <div className="flex-1" />
              </div>
            </div>

            {/* Bars */}
            <div className="absolute inset-x-0 bottom-0 top-0 ml-8 flex items-end justify-between gap-1.5 pr-1">
              {computedGrowthBars.map((val, idx) => {
                const heightPercent = Math.min(100, Math.round((val / growthMaxTick) * 100));
                return (
                  <div key={idx} className="group relative flex-1 flex flex-col items-center justify-end h-full">
                    <div className="pointer-events-none absolute -top-7 z-20 hidden rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow group-hover:block whitespace-nowrap">
                      {MONTH_LABELS[idx]}: {val.toLocaleString()}
                    </div>
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className="w-full rounded-t-[3px] bg-[#3b82f6] hover:bg-blue-700 transition-all duration-300"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* X-axis labels */}
          <div className="mt-2 ml-8 flex justify-between pr-1 text-[10px] text-slate-400">
            {MONTH_LABELS.map((m) => (
              <span key={m} className="flex-1 text-center truncate">{m}</span>
            ))}
          </div>
        </div>

        {/* Col 2: Learner Engagement Trend (Dynamic SVG Smooth Line & Area) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Learner Engagement Trend</h3>
              <p className="text-xs text-slate-500">Average daily active learners</p>
            </div>
            <div className="text-right flex-none">
              <button
                type="button"
                onClick={() => setEngagementModalOpen(true)}
                className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                View Details →
              </button>
              <div className="mt-1 text-right">
                <div className="text-lg font-bold tracking-tight text-slate-900 leading-none">{computedStats.engagementDau}</div>
                <div className="text-[11px] font-semibold text-emerald-600 mt-0.5">+18% vs last month</div>
              </div>
            </div>
          </div>

          {/* SVG Smooth Line Chart with Gradient Fill */}
          <div className="mt-4 relative h-36 w-full">
            {/* Grid & Ticks */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400">
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{engagementMaxTick >= 1000 ? `${engagementMaxTick / 1000}K` : engagementMaxTick}</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((engagementMaxTick * 0.75) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((engagementMaxTick * 0.5) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((engagementMaxTick * 0.25) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-slate-200 pb-0.5">
                <span className="w-6 text-right">0</span>
                <div className="flex-1" />
              </div>
            </div>

            {/* SVG Line & Area */}
            <div className="absolute inset-x-0 bottom-0 top-0 ml-8 pr-1">
              <svg className="h-full w-full overflow-visible" viewBox="0 0 300 100" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="engagementGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Area path */}
                <path
                  d={engagementSvgData.areaPath}
                  fill="url(#engagementGradient)"
                  className="transition-all duration-300"
                />
                {/* Stroke line */}
                <path
                  d={engagementSvgData.linePath}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2.5"
                  className="transition-all duration-300"
                />
                {/* Dots at each point */}
                {engagementSvgData.points.map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="3.5"
                    fill="#2563eb"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className="cursor-pointer hover:r-5 transition-all"
                  >
                    <title>{`${MONTH_LABELS[i]}: ${computedEngagementPoints[i].toLocaleString()}`}</title>
                  </circle>
                ))}
              </svg>
            </div>
          </div>

          {/* X-axis labels */}
          <div className="mt-2 ml-8 flex justify-between pr-1 text-[10px] text-slate-400">
            {MONTH_LABELS.map((m) => (
              <span key={m} className="flex-1 text-center truncate">{m}</span>
            ))}
          </div>
        </div>

        {/* Col 3: Course Completion by Organization (Dynamic Top Progress Bars) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Course Completion by Organization</h3>
              <p className="text-xs text-slate-500">Completion rate (Top organizations)</p>
            </div>
            <button
              type="button"
              onClick={() => setCompletionModalOpen(true)}
              className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View Details →
            </button>
          </div>

          <div className="mt-5 space-y-3.5">
            {filteredOrgs.slice(0, 5).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="w-28 flex-none font-medium text-slate-700 truncate">{item.name}</span>
                <div className="relative h-2.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    style={{ width: `${item.completionRate}%` }}
                    className="h-full rounded-full bg-[#1a5cff] transition-all duration-500"
                  />
                </div>
                <span className="w-9 text-right font-bold text-slate-900">{item.completionRate}%</span>
              </div>
            ))}
            {filteredOrgs.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-6">No organizations match the current filters.</p>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: 3 Column Charts (Certificates, Top Industries Donut, Key Insights) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Col 1: Certificates Issued by Month (Dynamic Emerald Bars & Total) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Certificates Issued by Month</h3>
              <p className="text-xs text-slate-500">Total certificates issued platform-wide</p>
            </div>
            <div className="text-right flex-none">
              <button
                type="button"
                onClick={() => setCertificatesModalOpen(true)}
                className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                View Details →
              </button>
              <div className="mt-1 text-right">
                <div className="text-lg font-bold tracking-tight text-slate-900 leading-none">{computedStats.certMonthTotal}</div>
                <div className="text-[11px] font-semibold text-emerald-600 mt-0.5">{computedStats.certTrend} this month</div>
              </div>
            </div>
          </div>

          {/* SVG Bar Chart with Y-axis & 10 months */}
          <div className="mt-4 relative h-36 w-full">
            {/* Grid & Ticks */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400">
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{certMaxTick >= 1000 ? `${certMaxTick / 1000}K` : certMaxTick}</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((certMaxTick * 0.75) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((certMaxTick * 0.5) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-6 text-right">{Math.round((certMaxTick * 0.25) / 1000)}K</span>
                <div className="flex-1" />
              </div>
              <div className="flex items-center gap-2 border-b border-slate-200 pb-0.5">
                <span className="w-6 text-right">0</span>
                <div className="flex-1" />
              </div>
            </div>

            {/* Emerald Bars */}
            <div className="absolute inset-x-0 bottom-0 top-0 ml-8 flex items-end justify-between gap-1.5 pr-1">
              {computedCertBars.map((val, idx) => {
                const heightPercent = Math.min(100, Math.round((val / certMaxTick) * 100));
                return (
                  <div key={idx} className="group relative flex-1 flex flex-col items-center justify-end h-full">
                    <div className="pointer-events-none absolute -top-7 z-20 hidden rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow group-hover:block whitespace-nowrap">
                      {MONTH_LABELS[idx]}: {val.toLocaleString()}
                    </div>
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className="w-full rounded-t-[3px] bg-[#10b981] hover:bg-emerald-700 transition-all duration-300"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* X-axis labels */}
          <div className="mt-2 ml-8 flex justify-between pr-1 text-[10px] text-slate-400">
            {MONTH_LABELS.map((m) => (
              <span key={m} className="flex-1 text-center truncate">{m}</span>
            ))}
          </div>
        </div>

        {/* Col 2: Top Industries by Adoption (Dynamic Donut & Legend) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Top Industries by Adoption</h3>
              <p className="text-xs text-slate-500">Active learners by industry</p>
            </div>
            <button
              type="button"
              onClick={() => setIndustriesModalOpen(true)}
              className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View Details →
            </button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-center gap-5">
            {/* Donut Chart SVG */}
            <div className="relative flex h-36 w-36 flex-none items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" fill="transparent" stroke="#f1f5f9" strokeWidth="14" />
                {computedDonut.slices.map((slice, i) => (
                  <circle
                    key={i}
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke={slice.strokeColor}
                    strokeWidth="14"
                    strokeDasharray={slice.dash}
                    strokeDashoffset={slice.offset}
                    className="transition-all duration-500"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-bold tracking-tight text-slate-900 leading-none">{computedDonut.totalLearners}</span>
                <span className="text-[10px] text-slate-400 font-medium mt-0.5">Total Learners</span>
              </div>
            </div>

            {/* Legend list matching Screen 10 */}
            <div className="flex flex-1 flex-col gap-1.5 w-full text-xs">
              {computedDonut.slices.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("h-2 w-2 rounded-full", item.color)} />
                    <span className="text-slate-700">{item.name}</span>
                  </div>
                  <span className="font-semibold text-slate-900">{item.percent}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Col 3: Key Insights & Recommendations (Dynamic Content) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Key Insights & Recommendations</h3>
            <button
              type="button"
              onClick={() => setInsightsModalOpen(true)}
              className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {computedInsights.map((insight, idx) => {
              const IconComp = insight.icon;
              return (
                <div
                  key={idx}
                  onClick={() => setInsightsModalOpen(true)}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-[#fbfcfe] hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg", insight.iconBg)}>
                      <IconComp className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{insight.title}</p>
                      <p className="truncate text-[11px] text-slate-500">{insight.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 flex-none" />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3: 3 Column Tables (Top Performing Orgs, Scheduled Reports, Recent Activity) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.98fr)_minmax(0,1.04fr)_minmax(0,0.98fr)]">
        {/* Table 1: Top Performing Organizations (Dynamic Rows) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Top Performing Organizations</h3>
              <p className="text-[11px] text-slate-500">Based on completion rate and engagement</p>
            </div>
            <button
              type="button"
              onClick={() => setTopOrgsModalOpen(true)}
              className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-t border-slate-100 bg-[#fbfcfe] text-[7.5px] font-semibold text-slate-400 tracking-tight">
                  <th className="py-1.5 pl-0.5 pr-0.5 text-center">#</th>
                  <th className="py-1.5 px-0.5">Organization</th>
                  <th className="py-1.5 px-0.5 text-right leading-none">Active<br />Learners</th>
                  <th className="py-1.5 px-0.5 text-center leading-none">Completion<br />Rate</th>
                  <th className="py-1.5 px-0.5 text-center">Engagement</th>
                  <th className="py-1.5 px-0.5 text-right">Certificates</th>
                  <th className="py-1.5 pr-0.5 px-0.5 text-right">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredOrgs.slice(0, 5).map((org) => (
                  <tr key={org.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2 pl-0.5 pr-0.5 font-semibold text-slate-400 text-[8.5px] text-center">{org.rank}</td>
                    <td className="py-2 px-0.5">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className={cn("flex h-3.5 w-3.5 flex-none items-center justify-center rounded-full text-[7.5px] font-bold", org.avatarBg)}>
                          {org.code}
                        </span>
                        <span className="font-semibold text-slate-900 text-[9.5px] whitespace-nowrap">{org.name}</span>
                      </div>
                    </td>
                    <td className="py-2 px-0.5 text-right text-slate-600 text-[9px]">{org.activeLearners.toLocaleString()}</td>
                    <td className="py-2 px-0.5 text-center">
                      <span className={cn(
                        "font-semibold text-[9px]",
                        org.completionRate >= 75 ? "text-emerald-600" : org.completionRate >= 60 ? "text-amber-600" : "text-rose-600"
                      )}>
                        {org.completionRate}%
                      </span>
                    </td>
                    <td className="py-2 px-0.5 text-center text-slate-600 text-[9px]">{org.engagement}</td>
                    <td className="py-2 px-0.5 text-right text-slate-600 text-[9px]">{org.certificates.toLocaleString()}</td>
                    <td className="py-2 pr-0.5 px-0.5 text-right font-semibold text-emerald-600 text-[9px] whitespace-nowrap">
                      ↑ {org.trend}
                    </td>
                  </tr>
                ))}
                {filteredOrgs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-xs text-slate-400">
                      No organizations found for the selected tier and industry.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: Scheduled Reports (Filterable by Report Type, Industry & Tier) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Scheduled Reports</h3>
              <p className="text-[11px] text-slate-500">Automated reports and deliveries</p>
            </div>
            <button
              type="button"
              onClick={() => setScheduledAllModalOpen(true)}
              className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-t border-slate-100 bg-[#fbfcfe] text-[9px] font-semibold text-slate-400">
                  <th className="py-1.5 pl-1.5 px-0.5">Report Name</th>
                  <th className="py-1.5 px-0.5">Frequency</th>
                  <th className="py-1.5 px-0.5">Recipients</th>
                  <th className="py-1.5 px-0.5">Next Run</th>
                  <th className="py-1.5 pr-1.5 px-0.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredScheduledReports.map((sch) => (
                  <tr key={sch.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2 pl-1.5 px-0.5 font-semibold text-slate-900 text-[10.5px] truncate max-w-[95px]">
                      {sch.name}
                    </td>
                    <td className="py-2 px-0.5 text-slate-500 text-[10px] whitespace-nowrap">{sch.frequency}</td>
                    <td className="py-2 px-0.5 text-slate-500 text-[10px] whitespace-nowrap">{sch.recipients}</td>
                    <td className="py-2 px-0.5 text-slate-500 text-[10px] whitespace-nowrap">{sch.nextRun}</td>
                    <td className="py-2 pr-1.5 px-0.5 whitespace-nowrap">
                      {sch.status === "Active" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] border border-[#d1fae5] px-1.5 py-0.5 text-[9px] font-medium text-[#047857]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] border border-[#dbeafe] px-1.5 py-0.5 text-[9px] font-medium text-[#1d4ed8]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#3b82f6]" />
                          Scheduled
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 3: Recent Report Activity (Filterable by Report Type, Industry & Tier) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Report Activity</h3>
              <p className="text-[11px] text-slate-500">Live generated report status</p>
            </div>
            <button
              type="button"
              onClick={() => setActivityAllModalOpen(true)}
              className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-t border-slate-100 bg-[#fbfcfe] text-[9px] font-semibold text-slate-400">
                  <th className="py-1.5 pl-1.5 px-0.5">Date & Time</th>
                  <th className="py-1.5 px-0.5">Report Name</th>
                  <th className="py-1.5 px-0.5">Type</th>
                  <th className="py-1.5 pr-1.5 px-0.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredActivityReports.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2 pl-1.5 px-0.5 text-slate-500 text-[9.5px] whitespace-nowrap">{act.dateTime}</td>
                    <td className="py-2 px-0.5 font-semibold text-slate-900 text-[10.5px] truncate max-w-[95px]">{act.reportName}</td>
                    <td className="py-2 px-0.5 text-slate-500 text-[10px] whitespace-nowrap">{act.type}</td>
                    <td className="py-2 pr-1.5 px-0.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] border border-[#d1fae5] px-1.5 py-0.5 text-[9px] font-medium text-[#047857]">
                        Completed
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: Schedule Report (Working Form) */}
      {/* ========================================================================= */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Schedule Automated Report</h3>
                <p className="text-xs text-slate-500">Configure automated delivery of recurring insights.</p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const name = (formData.get("name") as string) || "Custom Scheduled Report";
                const frequency = (formData.get("frequency") as ScheduledReportItem["frequency"]) || "Monthly";
                const recipients = (formData.get("recipients") as string) || "8 recipients";
                const type = (formData.get("type") as ScheduledReportItem["reportType"]) || "Executive Summary";

                const newReport: ScheduledReportItem = {
                  id: `sch-${Date.now()}`,
                  name,
                  reportType: type,
                  industry: industryFilter as ScheduledReportItem["industry"],
                  tier: orgGroup as ScheduledReportItem["tier"],
                  frequency,
                  recipients,
                  nextRun: "Nov 5, 2024",
                  status: "Active",
                };

                setUserScheduled((prev) => [newReport, ...prev]);
                setScheduleModalOpen(false);
                showToast(`Report '${name}' successfully scheduled!`, "success");
              }}
              className="mt-4 space-y-4 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700">Report Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Weekly Executive Engagement Summary"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Report Category *</label>
                  <select
                    name="type"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="Executive Summary">Executive Summary</option>
                    <option value="Course Completion">Course Completion</option>
                    <option value="Learner Growth">Learner Growth</option>
                    <option value="Certifications">Certifications</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Frequency *</label>
                  <select
                    name="frequency"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">Distribution Recipients (Emails or Count) *</label>
                <input
                  type="text"
                  name="recipients"
                  defaultValue="8 recipients"
                  required
                  placeholder="e.g. executive@acme.com, hr@globaltech.com"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 shadow-sm cursor-pointer"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: Create Custom Report (Working Form) */}
      {/* ========================================================================= */}
      {createCustomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Custom Report</h3>
                <p className="text-xs text-slate-500">Generate on-demand cross-organization analytics.</p>
              </div>
              <button
                type="button"
                onClick={() => setCreateCustomModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const name = (formData.get("name") as string) || "Custom Report";
                const metric = (formData.get("metric") as string) || "Course Completion";

                let reportType: ActivityReportItem["reportType"] = "Course Completion";
                if (metric === "LearnerGrowth") reportType = "Learner Growth";
                else if (metric === "Certificates") reportType = "Certifications";
                else if (metric === "Executive") reportType = "Executive Summary";

                const newActivity: ActivityReportItem = {
                  id: `act-${Date.now()}`,
                  dateTime: "Just now",
                  reportName: name,
                  reportType,
                  industry: industryFilter as ActivityReportItem["industry"],
                  tier: orgGroup as ActivityReportItem["tier"],
                  type: "Generated",
                  status: "Completed",
                };

                setUserActivity((prev) => [newActivity, ...prev]);
                setReportCountDelta((d) => d + 1);
                setCreateCustomModalOpen(false);
                showToast(`Custom report '${name}' generated successfully!`, "success");
              }}
              className="mt-4 space-y-4 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700">Report Title *</label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Q3 Healthcare Compliance Analysis"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Target Organization Scope</label>
                  <select
                    name="scope"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="All">All Organizations ({filteredOrgs.length})</option>
                    <option value="Enterprise">Enterprise Tenants</option>
                    <option value="Acme">Acme Corp Only</option>
                    <option value="GlobalTech">GlobalTech Only</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Primary Metric</label>
                  <select
                    name="metric"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="Completion">Course Completion Rate</option>
                    <option value="LearnerGrowth">Learner Acquisition</option>
                    <option value="Certificates">Certification Distribution</option>
                    <option value="Executive">Executive Summary</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Include Sections</label>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded border-slate-300 text-blue-600" />
                    <span>Executive Summary</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded border-slate-300 text-blue-600" />
                    <span>Industry Comparison</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded border-slate-300 text-blue-600" />
                    <span>Drop-off Points</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded border-slate-300 text-blue-600" />
                    <span>Accreditation Logs</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateCustomModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 shadow-sm cursor-pointer"
                >
                  Generate Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: Detailed Chart & Insights Modals */}
      {/* ========================================================================= */}
      {growthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Platform Growth Breakdown</h3>
              <button onClick={() => setGrowthModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <p className="text-slate-600">Monthly new learner onboarding across filtered organizations.</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-blue-50 text-blue-900">
                  <p className="text-[10px] text-blue-600 uppercase font-bold">Filtered Peak</p>
                  <p className="text-xl font-bold">{computedStats.growthTotal} learners</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-900">
                  <p className="text-[10px] text-emerald-600 uppercase font-bold">Growth Rate</p>
                  <p className="text-xl font-bold">{computedStats.growthBadge}</p>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setGrowthModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-1.5 text-xs text-white cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {engagementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Learner Engagement Trend Details</h3>
              <button onClick={() => setEngagementModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-slate-600">
              <p>Daily active learner participation stands at <strong>{computedStats.engagementDau}</strong> active learners.</p>
              <div className="rounded-xl border border-slate-100 p-3 bg-slate-50">
                <p className="font-semibold text-slate-800">Key Drivers:</p>
                <ul className="list-disc pl-4 mt-1 space-y-1">
                  <li>Mandatory compliance certification window.</li>
                  <li>Mobile offline learning enabled for field staff.</li>
                  <li>Gamification points and milestone badge rollout.</li>
                </ul>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setEngagementModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-1.5 text-xs text-white cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {completionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Course Completion League Table</h3>
              <button onClick={() => setCompletionModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 max-h-72 overflow-y-auto space-y-2.5 text-xs">
              {filteredOrgs.map((org) => (
                <div key={org.id} className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-400 w-4">#{org.rank}</span>
                    <span className="font-medium text-slate-800">{org.name}</span>
                    <span className="text-[10px] text-slate-400">({org.industry})</span>
                  </div>
                  <span className="font-bold text-blue-600">{org.completionRate}% completion</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setCompletionModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-1.5 text-xs text-white cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {certificatesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Certificates Issuance Report</h3>
              <button onClick={() => setCertificatesModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-slate-600">
              <p>{computedStats.certificates} cumulative certificates issued across active curriculum tracks.</p>
              <button
                type="button"
                onClick={() => {
                  const auditContent =
                    "data:text/csv;charset=utf-8," +
                    [
                      "Certificate ID,Recipient,Organization,Course Track,Issue Date,Verification Status",
                      "CERT-89412,James Miller,Acme Corp,Advanced Cloud Security,2024-10-30,Verified",
                      "CERT-89413,Sarah Connor,GlobalTech,Financial Risk Governance,2024-10-29,Verified",
                      "CERT-89414,David Kim,NextStep Ltd.,OSHA Safety Fundamentals,2024-10-29,Verified",
                      "CERT-89415,Elena Rostova,BioHealth Systems,HIPAA Clinical Security,2024-10-28,Verified",
                    ].join("\n");
                  const encoded = encodeURI(auditContent);
                  const a = document.createElement("a");
                  a.href = encoded;
                  a.download = `certificates_audit_log_${new Date().toISOString().split("T")[0]}.csv`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  showToast("Certificate issuance audit log downloaded.", "success");
                  setCertificatesModalOpen(false);
                }}
                className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-medium text-white hover:bg-emerald-700 cursor-pointer"
              >
                Download Verification Audit Log
              </button>
            </div>
          </div>
        </div>
      )}

      {industriesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Industry Adoption Breakdown</h3>
              <button onClick={() => setIndustriesModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <p className="text-slate-600">Distribution across active industry sectors ({computedDonut.totalLearners} total learners).</p>
              <div className="space-y-1.5 mt-2">
                {computedDonut.slices.map((s) => (
                  <div key={s.name} className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                    <div className="flex items-center gap-2">
                      <span className={cn("h-2.5 w-2.5 rounded-full", s.color)} />
                      <span className="font-medium text-slate-700">{s.name}</span>
                    </div>
                    <span className="font-bold text-slate-900">{s.percent}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setIndustriesModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-1.5 text-xs text-white cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {insightsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">AI Learning Insights & Recommendations</h3>
              <button onClick={() => setInsightsModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              {computedInsights.map((insight, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-bold text-slate-900">{insight.title}</p>
                  <p className="text-slate-600 mt-1">{insight.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setInsightsModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-1.5 text-xs text-white cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {topOrgsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Top Performing Organizations — Full League</h3>
              <button onClick={() => setTopOrgsModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 font-semibold text-slate-400">
                    <th className="py-2">Rank</th>
                    <th className="py-2">Org</th>
                    <th className="py-2">Tier</th>
                    <th className="py-2">Industry</th>
                    <th className="py-2">Learners</th>
                    <th className="py-2">Completion</th>
                    <th className="py-2">Engagement</th>
                    <th className="py-2">Certificates</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrgs.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2 font-bold">{o.rank}</td>
                      <td className="py-2 font-medium text-slate-900">{o.name}</td>
                      <td className="py-2 text-slate-500 text-[10px]">{o.tier}</td>
                      <td className="py-2 text-slate-500 text-[10px]">{o.industry}</td>
                      <td className="py-2">{o.activeLearners.toLocaleString()}</td>
                      <td className="py-2 font-bold text-emerald-600">{o.completionRate}%</td>
                      <td className="py-2">{o.engagement}</td>
                      <td className="py-2">{o.certificates.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setTopOrgsModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-1.5 text-xs text-white cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {scheduledAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">All Scheduled Automated Reports</h3>
              <button onClick={() => setScheduledAllModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto space-y-2">
              {allScheduledReports.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{s.name}</p>
                    <p className="text-[11px] text-slate-500">{s.frequency} · {s.recipients} · Next: {s.nextRun}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-semibold",
                      s.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    )}>
                      {s.status}
                    </span>
                    <button
                      onClick={() => {
                        const newStatus = s.status === "Active" ? "Paused" : "Active";
                        setUserScheduled((prev) => {
                          const existing = prev.find((r) => r.id === s.id);
                          if (existing) {
                            return prev.map((r) => (r.id === s.id ? { ...r, status: newStatus } : r));
                          }
                          return [{ ...s, status: newStatus }, ...prev];
                        });
                        showToast(`Status updated for ${s.name}`, "info");
                      }}
                      className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                    >
                      {s.status === "Active" ? "Pause" : "Resume"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setScheduledAllModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-1.5 text-xs text-white cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {activityAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Report Generation History Log</h3>
              <button onClick={() => setActivityAllModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto space-y-2">
              {allActivityReports.map((act) => (
                <div key={act.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{act.reportName}</p>
                    <p className="text-[11px] text-slate-500">{act.dateTime} · Type: {act.type} · Category: {act.reportType}</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {act.status}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setActivityAllModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-1.5 text-xs text-white cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
