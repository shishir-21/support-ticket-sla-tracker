import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { hashPassword } from "../auth/password";
import { prisma } from "../db/prisma";
import { addComment, assignTicket, changeTicketStatus, createTicket, getTicket, listTickets } from "./ticket.service";

const suffix = crypto.randomUUID();
let userId = "";
let agentId = "";
let ticketId = "";

beforeAll(async () => {
  const passwordHash = await hashPassword("IntegrationPassword123!");
  const [user, agent] = await Promise.all([
    prisma.user.create({ data: { name: "Integration User", email: `user-${suffix}@example.test`, passwordHash } }),
    prisma.user.create({ data: { name: "Integration Agent", email: `agent-${suffix}@example.test`, passwordHash, role: "AGENT" } }),
  ]);
  userId = user.id;
  agentId = agent.id;
});

afterAll(async () => {
  if (ticketId) await prisma.ticket.deleteMany({ where: { id: ticketId } });
  await prisma.user.deleteMany({ where: { id: { in: [userId, agentId] } } });
  await prisma.$disconnect();
});

describe("ticket service with PostgreSQL", () => {
  test("creates, assigns, transitions, comments, filters, and paginates", async () => {
    const created = await createTicket({ userId, role: "USER" }, { title: "Cannot sign in", description: "The application rejects valid credentials.", priority: "HIGH" });
    ticketId = created.id;
    expect(created.slaDeadline).not.toBeNull();
    expect(created.resolutionDeadline).not.toBeNull();

    await expect(changeTicketStatus({ userId, role: "USER" }, ticketId, "IN_PROGRESS")).rejects.toThrow("not allowed");
    const assigned = await assignTicket({ userId: agentId, role: "AGENT" }, ticketId, agentId);
    expect(assigned.assignedToId).toBe(agentId);
    const progressing = await changeTicketStatus({ userId: agentId, role: "AGENT" }, ticketId, "IN_PROGRESS");
    expect(progressing.status).toBe("IN_PROGRESS");
    const responded = await addComment({ userId: agentId, role: "AGENT" }, ticketId, "I am investigating this now.");
    expect(responded.firstResponseAt).not.toBeNull();
    const loaded = await getTicket({ userId, role: "USER" }, ticketId);
    expect(loaded.comments).toHaveLength(1);
    const page = await listTickets({ userId, role: "USER" }, { priority: "HIGH" }, 1);
    expect(page.nodes.map((ticket) => ticket.id)).toContain(ticketId);
  });
});
