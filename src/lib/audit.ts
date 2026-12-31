import { prisma } from "./prisma";

export async function writeAuditLog(params: {
  actorId?: string | null;
  actorRole?: string;
  action: string;
  resource: string;
  resourceId?: string | null;
  ipAddress?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorRole: params.actorRole ?? "SYSTEM",
        action: params.action,
        resource: params.resource,
        resourceId: params.resourceId ?? null,
        ipAddress: params.ipAddress ?? null,
        detailsJson: JSON.stringify(params.details ?? {}),
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}

export async function writeAdminAction(params: {
  actorId: string;
  actionType: string;
  targetType: string;
  targetId: string;
  reason: string;
  before?: unknown;
  after?: unknown;
}) {
  await prisma.adminAction.create({
    data: {
      actorId: params.actorId,
      actionType: params.actionType,
      targetType: params.targetType,
      targetId: params.targetId,
      reason: params.reason,
      beforeJson: params.before !== undefined ? JSON.stringify(params.before) : null,
      afterJson: params.after !== undefined ? JSON.stringify(params.after) : null,
    },
  });
}

export async function notifyUser(params: {
  userId: string;
  title: string;
  message: string;
  type?: "INFO" | "SUCCESS" | "WARNING" | "ALERT";
  link?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        message: params.message,
        type: params.type ?? "INFO",
        link: params.link ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}
