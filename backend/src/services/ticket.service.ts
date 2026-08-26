import type { TicketPriority, TicketStatus, UserRole } from "../../generated/prisma/client";
import { prisma } from "../db/prisma";
import { forbidden, graphqlError } from "../graphql/errors";
import { calculateSlaDeadlines } from "./sla.service";

export interface Actor { userId: string; role: UserRole; }
export interface CreateTicketInput { title: string; description: string; priority: TicketPriority; }
export interface TicketFilters { status?: TicketStatus; priority?: TicketPriority; assignedToId?: string; createdById?: string; }

const ticketInclude = {
  createdBy: true,
  assignedTo: true,
  comments: { include: { author: true }, orderBy: { createdAt: "asc" as const } },
};

function validateText(value: string, label: string, maxLength: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw graphqlError(`${label} is required`, "VALIDATION_ERROR");
  if (trimmed.length > maxLength) throw graphqlError(`${label} must be at most ${maxLength} characters`, "VALIDATION_ERROR");
  return trimmed;
}

export async function createTicket(actor: Actor, input: CreateTicketInput) {
  const title = validateText(input.title, "Title", 160);
  const description = validateText(input.description, "Description", 10_000);
  const now = new Date();
  const deadlines = await calculateSlaDeadlines(input.priority, now);
  return prisma.ticket.create({
    data: { title, description, priority: input.priority, createdById: actor.userId, slaDeadline: deadlines.firstResponseDeadline, resolutionDeadline: deadlines.resolutionDeadline },
    include: ticketInclude,
  });
}

async function loadTicket(id: string) {
  const ticket = await prisma.ticket.findUnique({ where: { id }, include: ticketInclude });
  if (!ticket) throw graphqlError("Ticket was not found", "NOT_FOUND");
  return ticket;
}

function canAccess(actor: Actor, ticket: { createdById: string; assignedToId: string | null }): boolean {
  if (actor.role === "USER") return ticket.createdById === actor.userId;
  return ticket.assignedToId === null || ticket.assignedToId === actor.userId;
}

export async function getTicket(actor: Actor, id: string) {
  const ticket = await loadTicket(id);
  if (!canAccess(actor, ticket)) throw forbidden();
  return ticket;
}

export async function listTickets(actor: Actor, filters: TicketFilters, first: number, after?: string) {
  if (!Number.isInteger(first) || first < 1 || first > 50) throw graphqlError("first must be between 1 and 50", "VALIDATION_ERROR");
  const where = actor.role === "USER"
    ? { ...filters, createdById: actor.userId }
    : { ...filters, OR: [{ assignedToId: null }, { assignedToId: actor.userId }] };
  const tickets = await prisma.ticket.findMany({
    where,
    include: ticketInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: first + 1,
    ...(after ? { cursor: { id: after }, skip: 1 } : {}),
  });
  const hasNextPage = tickets.length > first;
  const nodes = hasNextPage ? tickets.slice(0, first) : tickets;
  return { nodes, pageInfo: { hasNextPage, endCursor: nodes.at(-1)?.id ?? null } };
}

const transitions: Record<TicketStatus, readonly TicketStatus[]> = {
  OPEN: ["IN_PROGRESS", "CLOSED"],
  IN_PROGRESS: ["RESOLVED", "CLOSED"],
  RESOLVED: ["IN_PROGRESS", "CLOSED"],
  CLOSED: [],
};

export async function changeTicketStatus(actor: Actor, ticketId: string, status: TicketStatus) {
  if (actor.role !== "AGENT") throw forbidden();
  const ticket = await getTicket(actor, ticketId);
  if (!transitions[ticket.status].includes(status)) {
    throw graphqlError(`Cannot change ticket from ${ticket.status} to ${status}`, "VALIDATION_ERROR");
  }
  return prisma.ticket.update({ where: { id: ticketId }, data: { status }, include: ticketInclude });
}

export async function assignTicket(actor: Actor, ticketId: string, agentId: string) {
  if (actor.role !== "AGENT") throw forbidden();
  await getTicket(actor, ticketId);
  const agent = await prisma.user.findUnique({ where: { id: agentId } });
  if (!agent) throw graphqlError("Assigned agent was not found", "NOT_FOUND");
  if (agent.role !== "AGENT") throw graphqlError("Assigned user must be an agent", "VALIDATION_ERROR");
  return prisma.ticket.update({ where: { id: ticketId }, data: { assignedToId: agent.id }, include: ticketInclude });
}

export async function addComment(actor: Actor, ticketId: string, body: string) {
  const ticket = await getTicket(actor, ticketId);
  const content = validateText(body, "Comment", 5_000);
  const now = new Date();
  const [, updated] = await prisma.$transaction([
    prisma.comment.create({ data: { ticketId: ticket.id, authorId: actor.userId, body: content } }),
    ...(actor.role === "AGENT" && !ticket.firstResponseAt
      ? [prisma.ticket.update({ where: { id: ticket.id }, data: { firstResponseAt: now }, include: ticketInclude })]
      : [prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id }, include: ticketInclude })]),
  ]);
  if (!updated) throw graphqlError("Ticket was not found", "NOT_FOUND");
  return updated;
}
