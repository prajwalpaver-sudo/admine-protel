export const ALERT_CATEGORIES = [
  { value: "water_supply", label: "Water supply interruption" },
  { value: "electricity", label: "Electricity power cut" },
  { value: "traffic_road", label: "Traffic & road closures" },
  { value: "public_transport", label: "Public transport delays" },
  { value: "garbage_collection", label: "Garbage collection" },
  { value: "weather", label: "Weather warnings" },
  { value: "public_safety", label: "Public safety announcements" },
  { value: "other", label: "Other local announcements" },
];

export const COMPLAINT_CATEGORIES = [
  { value: "water_supply", label: "Water Supply" },
  { value: "electricity", label: "Electricity" },
  { value: "traffic_road", label: "Roads & Traffic" },
  { value: "public_transport", label: "Public Transport" },
  { value: "garbage_collection", label: "Sanitation & Garbage" },
  { value: "drainage", label: "Drainage" },
  { value: "street_lighting", label: "Street Lighting" },
  { value: "public_safety", label: "Public Safety" },
  { value: "other", label: "Other" },
];

export const SEVERITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "emergency", label: "Emergency" },
];

export const COMPLAINT_STATUSES = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under Review" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "rejected", label: "Rejected" },
];

export const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export const CHANNELS = [
  { value: "in_app", label: "Website / App (in-app)" },
  { value: "push", label: "Push notification" },
  { value: "whatsapp", label: "WhatsApp Business" },
];

export const STAFF_ROLES = [
  { value: "super_admin", label: "Super Admin" },
  { value: "ward_admin", label: "Ward Admin" },
  { value: "department_officer", label: "Department Officer" },
];

const label = (list, value) => list.find((item) => item.value === value)?.label || value || "—";

export const alertCategoryLabel = (value) => label(ALERT_CATEGORIES, value);
export const complaintCategoryLabel = (value) => label(COMPLAINT_CATEGORIES, value);
export const severityLabel = (value) => label(SEVERITIES, value);
export const complaintStatusLabel = (value) => label(COMPLAINT_STATUSES, value);
export const priorityLabel = (value) => label(PRIORITIES, value);
export const channelLabel = (value) => label(CHANNELS, value);
export const staffRoleLabelOf = (value) => label(STAFF_ROLES, value);