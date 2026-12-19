import type { Role } from "@/lib/session";

export interface ProfileDetail {
  label: string;
  value: string;
}

export interface RoleProfile {
  bio: string;
  dateOfBirth: string;
  gender: string;
  completion: number;
  detailsTitle: string;
  details: ProfileDetail[];
  education: ProfileDetail[];
  skills: { name: string; level: number }[];
  interests: string[];
  socialLinks: ProfileDetail[];
}

export const roleProfiles: Record<Role, RoleProfile> = {
  learner: {
    bio: "CSE undergraduate at IUBAT. Passionate about web development, AI/ML and problem solving. Always eager to learn and grow.",
    dateOfBirth: "2003-03-12",
    gender: "Male",
    completion: 80,
    detailsTitle: "Organization & Department",
    details: [
      { label: "Organization", value: "Acme Corp" },
      { label: "Department", value: "Engineering" },
      { label: "Employee ID", value: "ACM-EMP-2041" },
      { label: "Reporting Manager", value: "Sadia Khan" },
    ],
    education: [
      { label: "B.Sc. in Computer Science & Engineering", value: "IUBAT · 2021 – Present" },
      { label: "Higher Secondary Certificate (Science)", value: "Dhaka College · 2020" },
    ],
    skills: [
      { name: "Python", level: 80 },
      { name: "Machine Learning", level: 55 },
      { name: "React", level: 70 },
      { name: "SQL", level: 60 },
    ],
    interests: ["Machine Learning", "Web Development", "Data Science", "Problem Solving"],
    socialLinks: [
      { label: "LinkedIn", value: "linkedin.com/in/niloy-debnath" },
      { label: "GitHub", value: "github.com/niloy-debnath" },
    ],
  },
  trainer: {
    bio: "Machine learning practitioner and educator with 10+ years of industry and teaching experience.",
    dateOfBirth: "1986-07-21",
    gender: "Male",
    completion: 92,
    detailsTitle: "Trainer Information",
    details: [
      { label: "Department", value: "Data Science Academy" },
      { label: "Specialization", value: "Machine Learning, Deep Learning, AI" },
      { label: "Courses Owned", value: "24 courses" },
      { label: "Active Learners", value: "10K+ learners" },
      { label: "Average Rating", value: "4.9 (2.1K reviews)" },
    ],
    education: [
      { label: "Ph.D. in Computer Science", value: "University of Dhaka · 2016" },
      { label: "M.Sc. in Computer Science", value: "BUET · 2011" },
    ],
    skills: [
      { name: "Machine Learning", level: 95 },
      { name: "Deep Learning", level: 90 },
      { name: "Course Design", level: 85 },
      { name: "Python", level: 92 },
    ],
    interests: ["Instructional Design", "Applied AI", "Mentoring"],
    socialLinks: [{ label: "LinkedIn", value: "linkedin.com/in/ahmad-rahman" }],
  },
  org_admin: {
    bio: "Leads learning & development for Acme Corp — compliance, onboarding and upskilling programs.",
    dateOfBirth: "1984-11-02",
    gender: "Female",
    completion: 75,
    detailsTitle: "Organization & Role",
    details: [
      { label: "Organization", value: "Acme Corp" },
      { label: "Role", value: "Organization Admin (HR-L&D)" },
      { label: "Department", value: "Human Resources" },
      { label: "Employees Managed", value: "860 employees · 12 departments" },
    ],
    education: [{ label: "MBA in Human Resource Management", value: "IBA, University of Dhaka · 2010" }],
    skills: [
      { name: "Learning Strategy", level: 90 },
      { name: "Compliance", level: 80 },
      { name: "Analytics", level: 65 },
    ],
    interests: ["Talent Development", "People Analytics"],
    socialLinks: [{ label: "LinkedIn", value: "linkedin.com/in/acme-hr-ld" }],
  },
  platform_admin: {
    bio: "Operates the Proshikhon platform — tenants, infrastructure, billing and support.",
    dateOfBirth: "1988-01-18",
    gender: "Male",
    completion: 70,
    detailsTitle: "Platform Role",
    details: [
      { label: "Platform Role", value: "Super Admin" },
      { label: "Scope", value: "All tenants (platform level)" },
      { label: "On-call Rotation", value: "Primary · Week 39" },
    ],
    education: [{ label: "B.Sc. in Software Engineering", value: "SUST · 2010" }],
    skills: [
      { name: "Cloud Infrastructure", level: 88 },
      { name: "PostgreSQL", level: 82 },
      { name: "Security", level: 78 },
    ],
    interests: ["Reliability Engineering", "Multi-tenancy"],
    socialLinks: [],
  },
};
