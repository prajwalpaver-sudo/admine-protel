import { complaintStatusLabel } from "@/lib/labels";

const DAY = 86400000;

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

const items = (page) => (Array.isArray(page) ? page : page?.items || []);

export function db(context) {
  return context.getBase44().asServiceRole;
}

// The built-in User entity is served by the platform's app-users endpoints,
// which the service-role client cannot read; the signed-in administrator's own
// client can (only administrators may list or update other users).
function users(context) {
  return context.getBase44().entities.User;
}

export function staffScope(user) {
  return {
    id: user.id,
    name: user.full_name || user.email || "Administrator",
    email: user.email,
    role: user.role,
    staffRole: user.staff_role || "super_admin",
    wardIds: Array.isArray(user.ward_ids) ? user.ward_ids : [],
    departmentId: user.department_id || null,
  };
}

export function assertStaff(context) {
  const user = context.user;
  if (!user) throw httpError(401, "Sign in required.");
  if (user.role !== "admin") throw httpError(403, "Your account does not have administrator access to this portal.");
  return staffScope(user);
}

// Every portal server function runs through here: it resolves the caller from
// their token, refuses anyone who is not a municipal administrator, and only
// then hands the request to the portal logic.
export async function withStaff(context, fn, data) {
  const user = await context.getBase44().auth.me().catch(() => null);
  if (!user) throw httpError(401, "Sign in required.");
  if (user.role !== "admin") {
    throw httpError(403, "Your account does not have administrator access to this portal.");
  }
  return fn({ ...context, user }, data ?? {});
}

export const isSuperAdmin = (scope) => scope.staffRole === "super_admin";
export const canManageDirectory = (scope) => isSuperAdmin(scope);
export const canManageResidents = (scope) => isSuperAdmin(scope) || scope.staffRole === "ward_admin";
export const canSendNotifications = (scope) => isSuperAdmin(scope) || scope.staffRole === "ward_admin";

export function complaintScopeFilter(scope) {
  if (scope.staffRole === "ward_admin") {
    if (!scope.wardIds.length) return { ward_id: "no-ward-assigned" };
    return { ward_id: { $in: scope.wardIds } };
  }
  if (scope.staffRole === "department_officer") {
    if (!scope.departmentId) return { department_id: "no-department-assigned" };
    return { department_id: scope.departmentId };
  }
  return {};
}

export function alertScopeFilter(scope) {
  if (scope.staffRole === "ward_admin") {
    if (!scope.wardIds.length) return { ward_ids: "no-ward-assigned" };
    return { ward_ids: { $in: scope.wardIds } };
  }
  return {};
}

function assertComplaintAccess(scope, complaint) {
  if (scope.staffRole === "ward_admin" && !scope.wardIds.includes(complaint.ward_id)) {
    throw httpError(403, "This complaint belongs to a ward outside your assignment.");
  }
  if (scope.staffRole === "department_officer" && complaint.department_id !== scope.departmentId) {
    throw httpError(403, "This complaint is not assigned to your department.");
  }
}

export async function logActivity(client, scope, { action, entity_type, entity_id, description }) {
  try {
    await client.entities.AdminActivityLog.create({
      admin_id: scope.id,
      admin_name: scope.name,
      admin_email: scope.email,
      action,
      entity_type,
      entity_id: entity_id || "",
      description,
    });
  } catch {
    // An audit write must never block the administrator's action.
  }
}

/* ---------------------------------- reference ---------------------------------- */

export async function getReferenceData(context) {
  const scope = assertStaff(context);
  const client = db(context);
  const [wardsPage, deptPage, staffPage] = await Promise.all([
    client.entities.Ward.list({ sort: "ward_number", limit: 200 }),
    client.entities.Department.list({ sort: "name", limit: 100 }),
    users(context).list("full_name", 500),
  ]);
  const wards = items(wardsPage);
  const departments = items(deptPage);
  const staff = items(staffPage)
    .filter((user) => user.role === "admin")
    .map((user) => ({
      id: user.id,
      name: user.full_name || user.email,
      email: user.email,
      staff_role: user.staff_role || "super_admin",
      department_id: user.department_id || null,
      ward_ids: user.ward_ids || [],
    }));
  return { scope, wards, departments, staff };
}

/* ---------------------------------- dashboard ---------------------------------- */

export async function getDashboard(context) {
  const scope = assertStaff(context);
  const client = db(context);
  const cFilter = complaintScopeFilter(scope);
  const aFilter = alertScopeFilter(scope);
  const since = new Date(Date.now() - 6 * DAY);
  since.setHours(0, 0, 0, 0);

  const [usersPage, totalComplaints, wardsPage, alertsPage, logsPage, recentUpdates, deptPage, statusAgg] =
    await Promise.all([
      users(context).list("-created_date", 1000),
      client.entities.Complaint.count(cFilter),
      client.entities.Ward.list({ sort: "ward_number", limit: 100 }),
      client.entities.Alert.list({ ...aFilter, sort: "-created_date", limit: 100 }),
      client.entities.AdminActivityLog.list({ sort: "-created_date", limit: 8 }),
      client.entities.Complaint.list({ ...cFilter, sort: "-created_date", limit: 400 }),
      client.entities.Department.list({ sort: "name", limit: 100 }),
      client.entities.Complaint.aggregate({ query: cFilter, groupBy: "status" }),
    ]);

  const byStatus = Object.fromEntries((statusAgg?.rows || []).map((row) => [row.status, row.count]));

  const complaints = items(recentUpdates);
  const wards = items(wardsPage);
  const alerts = items(alertsPage);

  const categoryMap = {};
  complaints.forEach((complaint) => {
    categoryMap[complaint.category] = (categoryMap[complaint.category] || 0) + 1;
  });

  const wardMap = {};
  complaints.forEach((complaint) => {
    wardMap[complaint.ward_id] = (wardMap[complaint.ward_id] || 0) + 1;
  });

  const trend = Array.from({ length: 7 }).map((_, index) => {
    const day = new Date(since.getTime() + index * DAY);
    const key = day.toISOString().slice(0, 10);
    return {
      day: day.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      received: complaints.filter((c) => (c.created_date || "").slice(0, 10) === key).length,
      resolved: complaints.filter((c) => (c.resolved_at || "").slice(0, 10) === key).length,
    };
  });

  const residents = items(usersPage).filter((user) => user.role === "user");
  const resolvedCount = byStatus.resolved || 0;

  const departmentStats = items(deptPage)
    .map((department) => {
      const deptComplaints = complaints.filter((complaint) => complaint.department_id === department.id);
      return {
        id: department.id,
        name: department.name,
        total: deptComplaints.length,
        resolved: deptComplaints.filter((complaint) => complaint.status === "resolved").length,
        pending: deptComplaints.filter((complaint) => !["resolved", "rejected"].includes(complaint.status)).length,
      };
    })
    .filter((department) => department.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return {
    scope,
    stats: {
      residents: residents.length,
      activeResidents: residents.filter((user) => (user.account_status || "active") === "active").length,
      totalComplaints,
      submitted: byStatus.submitted || 0,
      underReview: byStatus.under_review || 0,
      assigned: byStatus.assigned || 0,
      inProgress: byStatus.in_progress || 0,
      resolved: resolvedCount,
      rejected: byStatus.rejected || 0,
      pending: (byStatus.submitted || 0) + (byStatus.under_review || 0) + (byStatus.assigned || 0),
      activeAlerts: alerts.filter((alert) => alert.status === "published").length,
      wards: wards.length,
      resolutionRate: totalComplaints ? Math.round((resolvedCount / totalComplaints) * 100) : 0,
    },
    trend,
    categories: Object.entries(categoryMap)
      .map(([value, count]) => ({ value, name: value, count }))
      .sort((a, b) => b.count - a.count),
    recentComplaints: complaints.slice(0, 6).map((complaint) => ({
      id: complaint.id,
      complaint_code: complaint.complaint_code || "—",
      resident_name: complaint.resident_name || "Resident",
      category: complaint.category,
      ward_name: complaint.ward_name || "—",
      status: complaint.status,
      submitted_on: complaint.created_date
        ? new Date(complaint.created_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" })
        : "—",
    })),
    recentAlerts: alerts
      .filter((alert) => alert.status === "published")
      .slice(0, 4)
      .map((alert) => ({
        id: alert.id,
        title: alert.title,
        category: alert.category,
        severity: alert.severity,
        ward_names: (alert.ward_names || []).join(", ") || "All wards",
      })),
    departmentStats,
    wardStats: wards
      .map((ward) => ({ id: ward.id, ward_number: ward.ward_number, name: ward.name, complaints: wardMap[ward.id] || 0 }))
      .sort((a, b) => b.complaints - a.complaints)
      .slice(0, 6),
    activity: items(logsPage).map((log) => ({
      id: log.id,
      description: log.description,
      admin_name: log.admin_name,
      time: new Date(log.created_date).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }),
    })),
  };
}

/* ----------------------------------- alerts ----------------------------------- */

export async function listAlerts(context, { search = "", status = "", category = "", wardId = "" } = {}) {
  const scope = assertStaff(context);
  const client = db(context);
  const query = { ...alertScopeFilter(scope) };
  if (status) query.status = status;
  if (category) query.category = category;
  if (wardId) query.ward_ids = { $in: [wardId] };
  if (search.trim()) query.title = { $regex: search.trim(), $options: "i" };
  const page = await client.entities.Alert.list({ ...query, sort: "-created_date", limit: 200 });
  const now = Date.now();
  return items(page).map((alert) => ({
    ...alert,
    ward_names: alert.ward_names || [],
    expired: alert.status === "published" && alert.end_date && new Date(alert.end_date).getTime() < now,
  }));
}

export async function saveAlert(context, payload) {
  const scope = assertStaff(context);
  if (scope.staffRole === "department_officer") {
    throw httpError(403, "Department officers cannot manage city alerts.");
  }
  const client = db(context);
  if (!payload.title?.trim()) throw httpError(400, "Alert title is required.");
  if (!payload.description?.trim()) throw httpError(400, "Alert description is required.");
  if (!payload.category) throw httpError(400, "Select an alert category.");
  const wardIds = payload.ward_ids || [];
  if (!wardIds.length) throw httpError(400, "Select at least one affected ward.");
  if (scope.staffRole === "ward_admin" && wardIds.some((id) => !scope.wardIds.includes(id))) {
    throw httpError(403, "You can only publish alerts for your assigned wards.");
  }
  if (payload.start_date && payload.end_date && new Date(payload.end_date) < new Date(payload.start_date)) {
    throw httpError(400, "The expected end date must be after the start date.");
  }

  const wardsPage = await client.entities.Ward.list({ limit: 200 });
  const wardNames = items(wardsPage)
    .filter((ward) => wardIds.includes(ward.id))
    .map((ward) => `Ward ${ward.ward_number} · ${ward.name}`);

  const record = {
    title: payload.title.trim(),
    description: payload.description.trim(),
    category: payload.category,
    severity: payload.severity || "medium",
    ward_ids: wardIds,
    ward_names: wardNames,
    start_date: payload.start_date || "",
    end_date: payload.end_date || "",
    status: payload.status || "draft",
    image_urls: payload.image_urls || [],
  };
  if (record.status === "published") {
    record.published_at = new Date().toISOString();
    record.published_by_name = scope.name;
  }

  let saved;
  if (payload.id) {
    const existing = await client.entities.Alert.get(payload.id);
    if (!existing) throw httpError(404, "Alert not found.");
    if (scope.staffRole === "ward_admin" && (existing.ward_ids || []).some((id) => !scope.wardIds.includes(id))) {
      throw httpError(403, "This alert belongs to wards outside your assignment.");
    }
    saved = await client.entities.Alert.update(payload.id, record);
    await logActivity(client, scope, {
      action: record.status === "published" ? "alert_published" : "alert_updated",
      entity_type: "Alert",
      entity_id: payload.id,
      description: `${record.status === "published" ? "Published" : "Updated"} alert “${record.title}”`,
    });
  } else {
    saved = await client.entities.Alert.create(record);
    await logActivity(client, scope, {
      action: record.status === "published" ? "alert_published" : "alert_created",
      entity_type: "Alert",
      entity_id: saved.id,
      description: `${record.status === "published" ? "Published" : "Created"} alert “${record.title}”`,
    });
  }
  return saved;
}

export async function deleteAlert(context, { id }) {
  const scope = assertStaff(context);
  if (scope.staffRole === "department_officer") throw httpError(403, "You cannot delete city alerts.");
  const client = db(context);
  const alert = await client.entities.Alert.get(id);
  if (!alert) throw httpError(404, "Alert not found.");
  if (scope.staffRole === "ward_admin" && (alert.ward_ids || []).some((wardId) => !scope.wardIds.includes(wardId))) {
    throw httpError(403, "This alert belongs to wards outside your assignment.");
  }
  await client.entities.Alert.delete(id);
  await logActivity(client, scope, {
    action: "alert_deleted",
    entity_type: "Alert",
    entity_id: id,
    description: `Deleted alert “${alert.title}”`,
  });
  return { ok: true };
}

export async function archiveExpiredAlerts(context) {
  const scope = assertStaff(context);
  const client = db(context);
  const page = await client.entities.Alert.list({ ...alertScopeFilter(scope), status: "published", limit: 200 });
  const now = Date.now();
  const expired = items(page).filter((alert) => alert.end_date && new Date(alert.end_date).getTime() < now);
  if (expired.length) {
    await client.entities.Alert.bulkUpdate(
      expired.map((alert) => ({ id: alert.id, status: "archived" })),
    );
    await logActivity(client, scope, {
      action: "alert_archived",
      entity_type: "Alert",
      description: `Archived ${expired.length} expired alert${expired.length > 1 ? "s" : ""}`,
    });
  }
  return { archived: expired.length };
}

/* --------------------------------- complaints --------------------------------- */

export async function listComplaints(
  context,
  { search = "", status = "", category = "", wardId = "", departmentId = "", priority = "" } = {},
) {
  const scope = assertStaff(context);
  const client = db(context);
  const query = { ...complaintScopeFilter(scope) };
  if (status) query.status = status;
  if (category) query.category = category;
  if (wardId) query.ward_id = wardId;
  if (departmentId) query.department_id = departmentId;
  if (priority) query.priority = priority;
  if (search.trim()) query.complaint_code = { $regex: search.trim(), $options: "i" };

  let page = await client.entities.Complaint.list({ ...query, sort: "-created_date", limit: 200 });
  let rows = items(page);
  const term = search.trim().toLowerCase();
  if (term && !rows.length) {
    page = await client.entities.Complaint.list({ ...complaintScopeFilter(scope), sort: "-created_date", limit: 200 });
    rows = items(page).filter(
      (complaint) =>
        (complaint.resident_name || "").toLowerCase().includes(term) ||
        (complaint.complaint_code || "").toLowerCase().includes(term) ||
        (complaint.location_text || "").toLowerCase().includes(term),
    );
  }
  return rows;
}

export async function getComplaint(context, { id }) {
  const scope = assertStaff(context);
  const client = db(context);
  const complaint = await client.entities.Complaint.get(id);
  if (!complaint) throw httpError(404, "Complaint not found.");
  assertComplaintAccess(scope, complaint);
  const [updatesPage, assignmentsPage] = await Promise.all([
    client.entities.ComplaintUpdate.list({ complaint_id: id, sort: "-created_date", limit: 200 }),
    client.entities.Assignment.list({ complaint_id: id, sort: "-created_date", limit: 50 }),
  ]);
  return {
    complaint,
    updates: items(updatesPage),
    assignments: items(assignmentsPage),
    scope,
  };
}

export async function assignComplaint(context, { id, department_id, officer_id, officer_name, priority, notes }) {
  const scope = assertStaff(context);
  const client = db(context);
  const complaint = await client.entities.Complaint.get(id);
  if (!complaint) throw httpError(404, "Complaint not found.");
  assertComplaintAccess(scope, complaint);
  if (!department_id) throw httpError(400, "Select a department.");

  const department = await client.entities.Department.get(department_id);
  if (!department) throw httpError(404, "Department not found.");
  const now = new Date().toISOString();

  await client.entities.Complaint.update(id, {
    department_id,
    department_name: department.name,
    officer_id: officer_id || "",
    officer_name: officer_name || "",
    priority: priority || complaint.priority || "medium",
    status: complaint.status === "submitted" || complaint.status === "under_review" ? "assigned" : complaint.status,
    last_update_at: now,
  });

  await client.entities.Assignment.updateMany({ complaint_id: id, active: true }, { $set: { active: false } });
  await client.entities.Assignment.create({
    complaint_id: id,
    complaint_code: complaint.complaint_code || "",
    department_id,
    department_name: department.name,
    officer_id: officer_id || "",
    officer_name: officer_name || "",
    assigned_by_name: scope.name,
    assigned_at: now,
    notes: notes || "",
    active: true,
  });
  await client.entities.ComplaintUpdate.create({
    complaint_id: id,
    complaint_code: complaint.complaint_code || "",
    type: "assignment",
    message: `Assigned to ${department.name}${officer_name ? ` — officer ${officer_name}` : ""}${notes ? `. ${notes}` : ""}`,
    old_status: complaint.status,
    new_status: "assigned",
    is_public: false,
    author_id: scope.id,
    author_name: scope.name,
  });
  await logActivity(client, scope, {
    action: "complaint_assigned",
    entity_type: "Complaint",
    entity_id: id,
    description: `Assigned ${complaint.complaint_code || "complaint"} to ${department.name}`,
  });
  return { ok: true };
}

export async function changeComplaintStatus(
  context,
  { id, status, note = "", is_public = true, resolution_notes = "", resolution_photos = [] },
) {
  const scope = assertStaff(context);
  const client = db(context);
  const complaint = await client.entities.Complaint.get(id);
  if (!complaint) throw httpError(404, "Complaint not found.");
  assertComplaintAccess(scope, complaint);
  if (!status) throw httpError(400, "Select a new status.");
  if (status === "resolved" && !resolution_notes.trim()) {
    throw httpError(400, "Describe how the complaint was resolved.");
  }

  const now = new Date().toISOString();
  const message = note.trim() || `Status changed to ${complaintStatusLabel(status)}.`;
  const patch = { status, last_update_at: now };
  if (status === "resolved") {
    patch.resolved_at = now;
    patch.resolution_notes = resolution_notes.trim();
    if (resolution_photos.length) {
      patch.resolution_photo_urls = [...(complaint.resolution_photo_urls || []), ...resolution_photos];
    }
  }
  if (is_public) {
    patch.public_updates = [
      ...(complaint.public_updates || []),
      { message, status, created_at: now, author_name: scope.name },
    ];
  }

  await client.entities.Complaint.update(id, patch);
  await client.entities.ComplaintUpdate.create({
    complaint_id: id,
    complaint_code: complaint.complaint_code || "",
    type: status === "resolved" ? "resolution" : "status_change",
    message,
    old_status: complaint.status,
    new_status: status,
    is_public: !!is_public,
    author_id: scope.id,
    author_name: scope.name,
    photo_urls: resolution_photos,
  });
  await logActivity(client, scope, {
    action: "complaint_status_changed",
    entity_type: "Complaint",
    entity_id: id,
    description: `Changed ${complaint.complaint_code || "complaint"} from ${complaintStatusLabel(complaint.status)} to ${complaintStatusLabel(status)}`,
  });
  return { ok: true };
}

export async function addComplaintRemark(context, { id, message, is_public = false, photo_urls = [] }) {
  const scope = assertStaff(context);
  const client = db(context);
  const complaint = await client.entities.Complaint.get(id);
  if (!complaint) throw httpError(404, "Complaint not found.");
  assertComplaintAccess(scope, complaint);
  if (!message.trim()) throw httpError(400, "Enter a remark before saving.");

  const now = new Date().toISOString();
  await client.entities.ComplaintUpdate.create({
    complaint_id: id,
    complaint_code: complaint.complaint_code || "",
    type: is_public ? "public_update" : "internal_remark",
    message: message.trim(),
    is_public: !!is_public,
    author_id: scope.id,
    author_name: scope.name,
    photo_urls,
  });
  const patch = { last_update_at: now };
  if (is_public) {
    patch.public_updates = [
      ...(complaint.public_updates || []),
      { message: message.trim(), status: complaint.status, created_at: now, author_name: scope.name },
    ];
  }
  await client.entities.Complaint.update(id, patch);
  await logActivity(client, scope, {
    action: "complaint_remark",
    entity_type: "Complaint",
    entity_id: id,
    description: `Added ${is_public ? "a public update" : "an internal remark"} to ${complaint.complaint_code || "a complaint"}`,
  });
  return { ok: true };
}

/* ----------------------------------- wards ----------------------------------- */

export async function listWards(context) {
  const scope = assertStaff(context);
  const client = db(context);
  const [wardsPage, complaintsPage, alertsPage, usersPage] = await Promise.all([
    client.entities.Ward.list({ sort: "ward_number", limit: 200 }),
    client.entities.Complaint.list({ ...complaintScopeFilter(scope), sort: "-created_date", limit: 500 }),
    client.entities.Alert.list({ ...alertScopeFilter(scope), sort: "-created_date", limit: 200 }),
    users(context).list("-created_date", 1000),
  ]);
  const complaints = items(complaintsPage);
  const alerts = items(alertsPage);
  const users = items(usersPage);

  return items(wardsPage).map((ward) => {
    const wardComplaints = complaints.filter((complaint) => complaint.ward_id === ward.id);
    return {
      ...ward,
      complaint_count: wardComplaints.length,
      resolved_count: wardComplaints.filter((complaint) => complaint.status === "resolved").length,
      active_alerts: alerts.filter((alert) => alert.status === "published" && (alert.ward_ids || []).includes(ward.id)).length,
      resident_count: users.filter((user) => user.role === "user" && user.ward_id === ward.id).length,
    };
  });
}

export async function saveWard(context, payload) {
  const scope = assertStaff(context);
  if (!canManageDirectory(scope)) throw httpError(403, "Only super admins can manage wards.");
  const client = db(context);
  if (!payload.name?.trim()) throw httpError(400, "Ward name is required.");
  if (!payload.ward_number) throw httpError(400, "Ward number is required.");

  const record = {
    ward_number: Number(payload.ward_number),
    name: payload.name.trim(),
    zone: payload.zone || "",
    boundary_description: payload.boundary_description || "",
    latitude: payload.latitude ? Number(payload.latitude) : null,
    longitude: payload.longitude ? Number(payload.longitude) : null,
    population: payload.population ? Number(payload.population) : null,
    admin_ids: payload.admin_ids || [],
    status: payload.status || "active",
  };
  const saved = payload.id
    ? await client.entities.Ward.update(payload.id, record)
    : await client.entities.Ward.create(record);
  await logActivity(client, scope, {
    action: "ward_updated",
    entity_type: "Ward",
    entity_id: saved.id,
    description: `${payload.id ? "Updated" : "Created"} Ward ${record.ward_number} · ${record.name}`,
  });
  return saved;
}

export async function deleteWard(context, { id }) {
  const scope = assertStaff(context);
  if (!canManageDirectory(scope)) throw httpError(403, "Only super admins can manage wards.");
  const client = db(context);
  const ward = await client.entities.Ward.get(id);
  if (!ward) throw httpError(404, "Ward not found.");
  await client.entities.Ward.delete(id);
  await logActivity(client, scope, {
    action: "ward_updated",
    entity_type: "Ward",
    entity_id: id,
    description: `Deleted Ward ${ward.ward_number} · ${ward.name}`,
  });
  return { ok: true };
}

/* -------------------------------- departments -------------------------------- */

export async function listDepartments(context) {
  const scope = assertStaff(context);
  const client = db(context);
  const [deptPage, complaintsPage, usersPage] = await Promise.all([
    client.entities.Department.list({ sort: "name", limit: 100 }),
    client.entities.Complaint.list({ ...complaintScopeFilter(scope), sort: "-created_date", limit: 500 }),
    users(context).list("-created_date", 1000),
  ]);
  const complaints = items(complaintsPage);
  const users = items(usersPage);

  return items(deptPage).map((department) => {
    const deptComplaints = complaints.filter((complaint) => complaint.department_id === department.id);
    const resolved = deptComplaints.filter((complaint) => complaint.status === "resolved");
    const avgDays = resolved.length
      ? resolved.reduce((total, complaint) => {
          const start = new Date(complaint.created_date).getTime();
          const end = new Date(complaint.resolved_at || complaint.updated_date).getTime();
          return total + Math.max(0, end - start);
        }, 0) /
        resolved.length /
        DAY
      : null;
    return {
      ...department,
      officers: users.filter((user) => user.role === "admin" && user.department_id === department.id),
      total: deptComplaints.length,
      pending: deptComplaints.filter((complaint) => !["resolved", "rejected"].includes(complaint.status)).length,
      resolved: resolved.length,
      avg_days: avgDays === null ? null : Math.round(avgDays * 10) / 10,
    };
  });
}

export async function saveDepartment(context, payload) {
  const scope = assertStaff(context);
  if (!canManageDirectory(scope)) throw httpError(403, "Only super admins can manage departments.");
  const client = db(context);
  if (!payload.name?.trim()) throw httpError(400, "Department name is required.");
  const record = {
    name: payload.name.trim(),
    code: payload.code || "",
    description: payload.description || "",
    head_name: payload.head_name || "",
    contact_email: payload.contact_email || "",
    contact_phone: payload.contact_phone || "",
    status: payload.status || "active",
  };
  const saved = payload.id
    ? await client.entities.Department.update(payload.id, record)
    : await client.entities.Department.create(record);
  await logActivity(client, scope, {
    action: "department_updated",
    entity_type: "Department",
    entity_id: saved.id,
    description: `${payload.id ? "Updated" : "Created"} department ${record.name}`,
  });
  return saved;
}

export async function updateStaffAccess(context, { user_id, staff_role, department_id, ward_ids }) {
  const scope = assertStaff(context);
  if (!canManageDirectory(scope)) throw httpError(403, "Only super admins can manage staff access.");
  const client = db(context);
  const user = await users(context).get(user_id);
  if (!user) throw httpError(404, "Administrator not found.");
  if (user.role !== "admin") throw httpError(400, "This user is not an administrator.");

  await users(context).update(user_id, {
    staff_role: staff_role || "ward_admin",
    department_id: staff_role === "department_officer" ? department_id || "" : "",
    ward_ids: staff_role === "ward_admin" ? ward_ids || [] : [],
  });
  await logActivity(client, scope, {
    action: "officer_updated",
    entity_type: "User",
    entity_id: user_id,
    description: `Updated portal access for ${user.full_name || user.email}`,
  });
  return { ok: true };
}

/* ---------------------------------- residents --------------------------------- */

export async function listResidents(context, { search = "", wardId = "", status = "" } = {}) {
  const scope = assertStaff(context);
  if (!canManageResidents(scope)) throw httpError(403, "You do not have permission to view resident accounts.");
  const client = db(context);
  const [usersPage, complaintsPage] = await Promise.all([
    users(context).list("-created_date", 1000),
    client.entities.Complaint.list({ sort: "-created_date", limit: 1000 }),
  ]);
  const term = search.trim().toLowerCase();
  const complaints = items(complaintsPage);

  return items(usersPage)
    .filter((user) => user.role === "user")
    .filter((user) => (scope.staffRole === "ward_admin" ? scope.wardIds.includes(user.ward_id) : true))
    .filter((user) => (wardId ? user.ward_id === wardId : true))
    .filter((user) => (status ? (user.account_status || "active") === status : true))
    .filter((user) =>
      term
        ? (user.full_name || "").toLowerCase().includes(term) ||
          (user.email || "").toLowerCase().includes(term) ||
          (user.phone || "").includes(term)
        : true,
    )
    .map((user) => ({
      id: user.id,
      full_name: user.full_name || "Resident",
      email: user.email,
      phone: user.phone || "",
      ward_id: user.ward_id || "",
      account_status: user.account_status || "active",
      created_date: user.created_date,
      complaint_count: complaints.filter((complaint) => complaint.created_by_id === user.id).length,
    }));
}

export async function getResident(context, { id }) {
  const scope = assertStaff(context);
  if (!canManageResidents(scope)) throw httpError(403, "You do not have permission to view resident accounts.");
  const client = db(context);
  const user = await users(context).get(id);
  if (!user) throw httpError(404, "Resident not found.");
  if (scope.staffRole === "ward_admin" && !scope.wardIds.includes(user.ward_id)) {
    throw httpError(403, "This resident belongs to a ward outside your assignment.");
  }
  const complaintsPage = await client.entities.Complaint.list({ created_by_id: id, sort: "-created_date", limit: 100 });
  return {
    resident: {
      id: user.id,
      full_name: user.full_name || "Resident",
      email: user.email,
      phone: user.phone || "",
      ward_id: user.ward_id || "",
      account_status: user.account_status || "active",
      created_date: user.created_date,
    },
    complaints: items(complaintsPage),
  };
}

export async function setResidentStatus(context, { id, account_status }) {
  const scope = assertStaff(context);
  if (!canManageResidents(scope)) throw httpError(403, "You do not have permission to manage resident accounts.");
  const client = db(context);
  const user = await users(context).get(id);
  if (!user) throw httpError(404, "Resident not found.");
  if (scope.staffRole === "ward_admin" && !scope.wardIds.includes(user.ward_id)) {
    throw httpError(403, "This resident belongs to a ward outside your assignment.");
  }
  await users(context).update(id, { account_status });
  await logActivity(client, scope, {
    action: "resident_updated",
    entity_type: "User",
    entity_id: id,
    description: `${account_status === "suspended" ? "Suspended" : "Reactivated"} resident account ${user.full_name || user.email}`,
  });
  return { ok: true };
}

/* -------------------------------- notifications -------------------------------- */

export async function listNotifications(context) {
  const scope = assertStaff(context);
  if (!canSendNotifications(scope)) throw httpError(403, "You do not have permission to view notifications.");
  const client = db(context);
  const page = await client.entities.Notification.list({ sort: "-created_date", limit: 100 });
  return items(page).filter((notification) =>
    scope.staffRole === "ward_admin"
      ? (notification.audience_ward_ids || []).some((id) => scope.wardIds.includes(id))
      : true,
  );
}

async function sendWhatsApp(recipients, message) {
  const { secrets } = await import("base44:runtime");
  const token = secrets.get("WHATSAPP_ACCESS_TOKEN");
  const phoneNumberId = secrets.get("WHATSAPP_PHONE_NUMBER_ID");
  if (!token || !phoneNumberId) return { connected: false, delivered: 0, failed: 0 };

  let delivered = 0;
  let failed = 0;
  for (const recipient of recipients.slice(0, 25)) {
    try {
      const response = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: String(recipient.phone).replace(/\D/g, ""),
          type: "text",
          text: { body: message },
        }),
      });
      if (response.ok) delivered += 1;
      else failed += 1;
    } catch {
      failed += 1;
    }
  }
  return { connected: true, delivered, failed };
}

export async function sendNotification(context, { title, message, channel, ward_ids = [], related_alert_id = "" }) {
  const scope = assertStaff(context);
  if (!canSendNotifications(scope)) throw httpError(403, "You do not have permission to send notifications.");
  if (!title?.trim() || !message?.trim()) throw httpError(400, "Title and message are required.");
  if (!channel) throw httpError(400, "Select a notification channel.");
  const wards = ward_ids.length ? ward_ids : scope.staffRole === "ward_admin" ? scope.wardIds : [];
  if (scope.staffRole === "ward_admin" && wards.some((id) => !scope.wardIds.includes(id))) {
    throw httpError(403, "You can only notify your assigned wards.");
  }

  const client = db(context);
  const [usersPage, wardsPage, prefsPage] = await Promise.all([
    users(context).list("-created_date", 2000),
    client.entities.Ward.list({ limit: 200 }),
    client.entities.UserPreference.list({ limit: 2000 }),
  ]);
  const wardList = items(wardsPage);
  const audienceLabel = wards.length
    ? wardList
        .filter((ward) => wards.includes(ward.id))
        .map((ward) => `Ward ${ward.ward_number}`)
        .join(", ")
    : "All wards";
  const residents = items(usersPage).filter(
    (user) => user.role === "user" && (wards.length ? wards.includes(user.ward_id) : true),
  );

  let status = "sent";
  let delivered = 0;
  let failed = 0;
  let failure_reason = "";

  if (channel === "in_app") {
    delivered = residents.length;
    if (!residents.length) {
      status = "failed";
      failure_reason = "No registered residents match this audience.";
    }
  } else if (channel === "push") {
    status = "not_connected";
    failure_reason =
      "Push delivery needs the resident mobile app published with push credentials. The message is saved but was not delivered.";
  } else {
    const prefs = items(prefsPage);
    const recipients = residents
      .filter((user) => {
        const pref = prefs.find((item) => item.user_id === user.id);
        return (pref?.whatsapp_enabled || false) && (pref?.whatsapp_number || user.phone);
      })
      .map((user) => {
        const pref = prefs.find((item) => item.user_id === user.id);
        return { phone: pref?.whatsapp_number || user.phone };
      });
    if (!recipients.length) {
      status = "failed";
      failure_reason = "No residents in this audience have WhatsApp notifications enabled.";
    } else {
      const result = await sendWhatsApp(recipients, message.trim());
      if (!result.connected) {
        status = "not_connected";
        failure_reason = "WhatsApp Business API credentials are not configured for this app.";
      } else {
        delivered = result.delivered;
        failed = result.failed;
        status = failed && delivered ? "partial" : failed ? "failed" : "sent";
        if (failed) failure_reason = `${failed} message${failed > 1 ? "s" : ""} could not be delivered.`;
      }
    }
  }

  const saved = await client.entities.Notification.create({
    title: title.trim(),
    message: message.trim(),
    channel,
    audience_ward_ids: wards,
    audience_label: audienceLabel,
    related_alert_id: related_alert_id || "",
    status,
    recipient_count: residents.length,
    delivered_count: delivered,
    failed_count: failed,
    failure_reason,
    sent_at: new Date().toISOString(),
    sent_by_name: scope.name,
  });
  await logActivity(client, scope, {
    action: "notification_sent",
    entity_type: "Notification",
    entity_id: saved.id,
    description: `Sent “${title.trim()}” to ${audienceLabel} (${status})`,
  });
  return saved;
}

/* ------------------------------------ AI ------------------------------------ */

export async function getAIOverview(context) {
  const scope = assertStaff(context);
  const client = db(context);
  const [interactionsPage, knowledgePage] = await Promise.all([
    client.entities.AIInteraction.list({ sort: "-created_date", limit: 500 }),
    client.entities.AIKnowledge.list({ sort: "-created_date", limit: 200 }),
  ]);
  const interactions = items(interactionsPage);
  const knowledge = items(knowledgePage);
  const unanswered = interactions.filter((item) => item.answered === false);

  return {
    stats: {
      totalQuestions: interactions.length,
      answered: interactions.filter((item) => item.answered !== false).length,
      unanswered: unanswered.length,
      helpful: interactions.filter((item) => item.feedback === "helpful").length,
      notHelpful: interactions.filter((item) => item.feedback === "not_helpful").length,
      english: interactions.filter((item) => (item.language || "en") === "en").length,
      kannada: interactions.filter((item) => item.language === "kn").length,
      knowledgePublished: knowledge.filter((item) => item.status === "published").length,
      knowledgeDrafts: knowledge.filter((item) => item.status !== "published").length,
    },
    unanswered: unanswered.slice(0, 8).map((item) => ({
      id: item.id,
      question: item.question,
      language: item.language || "en",
      created_date: item.created_date,
    })),
    feedback: interactions
      .filter((item) => item.feedback && item.feedback !== "none")
      .slice(0, 8)
      .map((item) => ({
        id: item.id,
        question: item.question,
        feedback: item.feedback,
        comment: item.feedback_comment || "",
        created_date: item.created_date,
      })),
  };
}

export async function listKnowledge(context) {
  const scope = assertStaff(context);
  const client = db(context);
  const page = await client.entities.AIKnowledge.list({ sort: "-created_date", limit: 200 });
  return { entries: items(page), scope };
}

export async function saveKnowledge(context, payload) {
  const scope = assertStaff(context);
  if (!canManageDirectory(scope)) throw httpError(403, "Only super admins can edit verified information.");
  if (!payload.question?.trim() || !payload.answer?.trim()) {
    throw httpError(400, "Both the question and the verified answer are required.");
  }
  const client = db(context);
  const record = {
    question: payload.question.trim(),
    answer: payload.answer.trim(),
    category: payload.category || "General",
    language: payload.language || "both",
    status: payload.status || "draft",
    tags: payload.tags || [],
    updated_by_name: scope.name,
  };
  const saved = payload.id
    ? await client.entities.AIKnowledge.update(payload.id, record)
    : await client.entities.AIKnowledge.create(record);
  await logActivity(client, scope, {
    action: "ai_knowledge_updated",
    entity_type: "AIKnowledge",
    entity_id: saved.id,
    description: `${payload.id ? "Updated" : "Added"} verified answer “${record.question.slice(0, 60)}”`,
  });
  return saved;
}

export async function deleteKnowledge(context, { id }) {
  const scope = assertStaff(context);
  if (!canManageDirectory(scope)) throw httpError(403, "Only super admins can edit verified information.");
  const client = db(context);
  await client.entities.AIKnowledge.delete(id);
  await logActivity(client, scope, {
    action: "ai_knowledge_updated",
    entity_type: "AIKnowledge",
    entity_id: id,
    description: "Removed a verified answer from the AI assistant",
  });
  return { ok: true };
}

/* --------------------------------- analytics --------------------------------- */

export async function getAnalytics(context, { from, to } = {}) {
  const scope = assertStaff(context);
  const client = db(context);
  const start = from ? new Date(from) : new Date(Date.now() - 29 * DAY);
  const end = to ? new Date(`${to}T23:59:59`) : new Date();
  const cFilter = { ...complaintScopeFilter(scope), created_date: { $gte: start.toISOString(), $lte: end.toISOString() } };

  const [complaintsPage, alertsPage, wardsPage, deptPage] = await Promise.all([
    client.entities.Complaint.list({ ...cFilter, sort: "-created_date", limit: 2000 }),
    client.entities.Alert.list({ ...alertScopeFilter(scope), sort: "-created_date", limit: 300 }),
    client.entities.Ward.list({ sort: "ward_number", limit: 200 }),
    client.entities.Department.list({ sort: "name", limit: 100 }),
  ]);
  const complaints = items(complaintsPage);
  const wards = items(wardsPage);
  const departments = items(deptPage);

  const dayKey = (value) => (value || "").slice(0, 10);
  const dailyMap = {};
  complaints.forEach((complaint) => {
    const key = dayKey(complaint.created_date);
    dailyMap[key] = (dailyMap[key] || 0) + 1;
  });
  const daily = Object.entries(dailyMap)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const weeklyMap = {};
  complaints.forEach((complaint) => {
    const date = new Date(complaint.created_date);
    const monday = new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY);
    const key = monday.toISOString().slice(0, 10);
    weeklyMap[key] = (weeklyMap[key] || 0) + 1;
  });
  const monthlyMap = {};
  complaints.forEach((complaint) => {
    const key = (complaint.created_date || "").slice(0, 7);
    monthlyMap[key] = (monthlyMap[key] || 0) + 1;
  });

  const byCategory = {};
  complaints.forEach((complaint) => {
    byCategory[complaint.category] = (byCategory[complaint.category] || 0) + 1;
  });

  const byWard = wards.map((ward) => {
    const wardComplaints = complaints.filter((complaint) => complaint.ward_id === ward.id);
    const resolved = wardComplaints.filter((complaint) => complaint.status === "resolved").length;
    return {
      id: ward.id,
      label: `Ward ${ward.ward_number} · ${ward.name}`,
      total: wardComplaints.length,
      resolved,
      pending: wardComplaints.length - resolved,
    };
  });

  const byDepartment = departments.map((department) => {
    const deptComplaints = complaints.filter((complaint) => complaint.department_id === department.id);
    const resolved = deptComplaints.filter((complaint) => complaint.status === "resolved");
    const avgDays = resolved.length
      ? resolved.reduce(
          (total, complaint) =>
            total +
            Math.max(
              0,
              new Date(complaint.resolved_at || complaint.updated_date).getTime() -
                new Date(complaint.created_date).getTime(),
            ),
          0,
        ) /
        resolved.length /
        DAY
      : null;
    return {
      id: department.id,
      label: department.name,
      total: deptComplaints.length,
      resolved: resolved.length,
      avg_days: avgDays === null ? null : Math.round(avgDays * 10) / 10,
    };
  });

  const resolvedComplaints = complaints.filter((complaint) => complaint.status === "resolved" && complaint.resolved_at);
  const avgResolutionDays = resolvedComplaints.length
    ? Math.round(
        (resolvedComplaints.reduce(
          (total, complaint) =>
            total + (new Date(complaint.resolved_at).getTime() - new Date(complaint.created_date).getTime()),
          0,
        ) /
          resolvedComplaints.length /
          DAY) *
          10,
      ) / 10
    : null;

  const alerts = items(alertsPage);
  const alertEngagement = alerts.slice(0, 10).map((alert) => ({
    id: alert.id,
    title: alert.title,
    status: alert.status,
    severity: alert.severity,
    views: alert.view_count || 0,
    wards: (alert.ward_names || []).length,
  }));

  return {
    range: { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) },
    totals: {
      complaints: complaints.length,
      resolved: resolvedComplaints.length,
      pending: complaints.filter((complaint) => !["resolved", "rejected"].includes(complaint.status)).length,
      rejected: complaints.filter((complaint) => complaint.status === "rejected").length,
      avgResolutionDays,
      alertViews: alerts.reduce((total, alert) => total + (alert.view_count || 0), 0),
      publishedAlerts: alerts.filter((alert) => alert.status === "published").length,
    },
    daily,
    weekly: Object.entries(weeklyMap)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    monthly: Object.entries(monthlyMap)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    byCategory: Object.entries(byCategory).map(([value, count]) => ({ value, count })),
    byWard,
    byDepartment,
    alertEngagement,
  };
}

/* --------------------------------- activity --------------------------------- */

export async function listActivity(context, { search = "", action = "" } = {}) {
  const scope = assertStaff(context);
  const client = db(context);
  const query = action ? { action } : {};
  if (scope.staffRole !== "super_admin") query.admin_id = scope.id;
  const page = await client.entities.AdminActivityLog.list({ ...query, sort: "-created_date", limit: 300 });
  const term = search.trim().toLowerCase();
  return items(page).filter((log) =>
    term
      ? (log.description || "").toLowerCase().includes(term) || (log.admin_name || "").toLowerCase().includes(term)
      : true,
  );
}

export async function recordLogin(context) {
  const scope = assertStaff(context);
  const client = db(context);
  await logActivity(client, scope, {
    action: "login",
    entity_type: "Session",
    description: `${scope.name} signed in to the admin portal`,
  });
  return { ok: true };
}