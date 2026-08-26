import type { TicketPriority } from "../../generated/prisma/client";
import { prisma } from "../db/prisma";
import { addBusinessMinutes } from "./business-hours";

export interface SlaDeadlines {
  firstResponseDeadline: Date;
  resolutionDeadline: Date;
}

const DEFAULT_POLICIES: Record<TicketPriority, { firstResponseMinutes: number; resolutionMinutes: number }> = {
  LOW: { firstResponseMinutes: 480, resolutionMinutes: 2_400 },
  MEDIUM: { firstResponseMinutes: 240, resolutionMinutes: 1_440 },
  HIGH: { firstResponseMinutes: 120, resolutionMinutes: 960 },
  URGENT: { firstResponseMinutes: 60, resolutionMinutes: 480 },
};

export async function calculateSlaDeadlines(priority: TicketPriority, start: Date): Promise<SlaDeadlines> {
  const defaults = DEFAULT_POLICIES[priority];
  const policy = await prisma.slaPolicy.upsert({
    where: { priority },
    update: {},
    create: { priority, ...defaults },
  });
  return {
    firstResponseDeadline: addBusinessMinutes(start, policy.firstResponseMinutes),
    resolutionDeadline: addBusinessMinutes(start, policy.resolutionMinutes),
  };
}

export type SlaState = "ON_TRACK" | "AT_RISK" | "BREACHED";

export function evaluateSlaState(deadline: Date | null, now: Date): SlaState | null {
  if (!deadline) return null;
  const remaining = deadline.getTime() - now.getTime();
  if (remaining <= 0) return "BREACHED";
  const atRiskWindowMs = 60 * 60 * 1000;
  return remaining <= atRiskWindowMs ? "AT_RISK" : "ON_TRACK";
}
