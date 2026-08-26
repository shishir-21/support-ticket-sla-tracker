import type { TicketPriority, TicketStatus } from "../../../generated/prisma/client";
import { requireAuth, type GraphQLContext } from "../context";
import { addComment, assignTicket, changeTicketStatus, createTicket, getTicket, listTickets } from "../../services/ticket.service";
import { evaluateSlaState } from "../../services/sla.service";

interface TicketIdArgs { id: string; }
interface CreateArgs { input: { title: string; description: string; priority: TicketPriority }; }
interface ChangeStatusArgs { ticketId: string; status: TicketStatus; }
interface AssignArgs { ticketId: string; agentId: string; }
interface AddCommentArgs { ticketId: string; body: string; }
interface TicketsArgs {
  filter?: { status?: TicketStatus; priority?: TicketPriority; assignedToId?: string; createdById?: string };
  first: number;
  after?: string;
}

export const ticketQueryResolvers = {
  ticket: (_parent: unknown, args: TicketIdArgs, context: GraphQLContext) => getTicket(requireAuth(context), args.id),
  tickets: (_parent: unknown, args: TicketsArgs, context: GraphQLContext) => listTickets(requireAuth(context), args.filter ?? {}, args.first, args.after),
};

export const ticketMutationResolvers = {
  createTicket: (_parent: unknown, args: CreateArgs, context: GraphQLContext) => createTicket(requireAuth(context), args.input),
  changeTicketStatus: (_parent: unknown, args: ChangeStatusArgs, context: GraphQLContext) => changeTicketStatus(requireAuth(context), args.ticketId, args.status),
  assignTicket: (_parent: unknown, args: AssignArgs, context: GraphQLContext) => assignTicket(requireAuth(context), args.ticketId, args.agentId),
  addComment: (_parent: unknown, args: AddCommentArgs, context: GraphQLContext) => addComment(requireAuth(context), args.ticketId, args.body),
};

const asIso = (value: Date | null): string | null => value?.toISOString() ?? null;

export const ticketTypeResolvers = {
  createdAt: (ticket: { createdAt: Date }) => ticket.createdAt.toISOString(),
  updatedAt: (ticket: { updatedAt: Date }) => ticket.updatedAt.toISOString(),
  firstResponseAt: (ticket: { firstResponseAt: Date | null }) => asIso(ticket.firstResponseAt),
  slaDeadline: (ticket: { slaDeadline: Date | null }) => asIso(ticket.slaDeadline),
  resolutionDeadline: (ticket: { resolutionDeadline: Date | null }) => asIso(ticket.resolutionDeadline),
  firstResponseSlaState: (ticket: { firstResponseAt: Date | null; slaDeadline: Date | null }) =>
    ticket.firstResponseAt ? null : evaluateSlaState(ticket.slaDeadline, new Date()),
  resolutionSlaState: (ticket: { status: TicketStatus; resolutionDeadline: Date | null }) =>
    ticket.status === "RESOLVED" || ticket.status === "CLOSED" ? null : evaluateSlaState(ticket.resolutionDeadline, new Date()),
};

export const userTypeResolvers = {
  createdAt: (user: { createdAt: Date }) => user.createdAt.toISOString(),
  updatedAt: (user: { updatedAt: Date }) => user.updatedAt.toISOString(),
};

export const commentTypeResolvers = {
  createdAt: (comment: { createdAt: Date }) => comment.createdAt.toISOString(),
};
