import { createServerFn } from "@tanstack/react-start";
import * as portal from "@/lib/portal.server";

const pass = (data) => data ?? {};

export const getReferenceDataFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.getReferenceData, data));

export const getDashboardFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.getDashboard, data));

export const listAlertsFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.listAlerts, data));

export const listComplaintsFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.listComplaints, data));

export const getComplaintFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.getComplaint, data));

export const listWardsFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.listWards, data));

export const listDepartmentsFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.listDepartments, data));

export const listResidentsFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.listResidents, data));

export const getResidentFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.getResident, data));

export const listNotificationsFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.listNotifications, data));

export const getAIOverviewFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.getAIOverview, data));

export const listKnowledgeFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.listKnowledge, data));

export const getAnalyticsFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.getAnalytics, data));

export const listActivityFn = createServerFn({ method: "GET" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.listActivity, data));

export const saveAlertFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.saveAlert, data));

export const deleteAlertFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.deleteAlert, data));

export const archiveExpiredAlertsFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.archiveExpiredAlerts, data));

export const assignComplaintFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.assignComplaint, data));

export const changeComplaintStatusFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.changeComplaintStatus, data));

export const addComplaintRemarkFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.addComplaintRemark, data));

export const saveWardFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.saveWard, data));

export const deleteWardFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.deleteWard, data));

export const saveDepartmentFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.saveDepartment, data));

export const updateStaffAccessFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.updateStaffAccess, data));

export const setResidentStatusFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.setResidentStatus, data));

export const sendNotificationFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.sendNotification, data));

export const saveKnowledgeFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.saveKnowledge, data));

export const deleteKnowledgeFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.deleteKnowledge, data));

export const recordLoginFn = createServerFn({ method: "POST" })
  .validator(pass)
  .handler(({ context, data }) => portal.withStaff(context, portal.recordLogin, data));