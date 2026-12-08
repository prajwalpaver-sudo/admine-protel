import {
  BarChart3,
  BellRing,
  Building2,
  ClipboardList,
  LayoutDashboard,
  MapPin,
  MessagesSquare,
  ScrollText,
  Sparkles,
  Users,
} from "lucide-react";

export const NAV_GROUPS = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
  {
    label: "Communication",
    items: [
      { label: "Local Alerts", to: "/alerts", icon: BellRing },
      { label: "Notifications", to: "/notifications", icon: MessagesSquare },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Complaints", to: "/complaints", icon: ClipboardList },
      { label: "Wards", to: "/wards", icon: MapPin },
      { label: "Departments", to: "/departments", icon: Building2 },
    ],
  },
  {
    label: "Community",
    items: [
      { label: "Residents", to: "/residents", icon: Users },
      { label: "AI Assistant", to: "/ai-assistant", icon: Sparkles },
    ],
  },
  {
    label: "Insights",
    items: [
      { label: "Analytics", to: "/analytics", icon: BarChart3 },
      { label: "Activity Logs", to: "/activity-logs", icon: ScrollText },
    ],
  },
];

export const STAFF_ROLE_LABELS = {
  super_admin: "Super Admin",
  ward_admin: "Ward Admin",
  department_officer: "Department Officer",
};

export function staffRoleLabel(user) {
  if (!user) return "Administrator";
  return STAFF_ROLE_LABELS[user.staff_role] || (user.role === "admin" ? "Administrator" : "Resident");
}