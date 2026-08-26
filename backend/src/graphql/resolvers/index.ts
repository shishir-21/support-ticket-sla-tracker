import { queryResolvers } from "./query";
import { authResolvers } from "./auth";
import { commentTypeResolvers, ticketMutationResolvers, ticketQueryResolvers, ticketTypeResolvers, userTypeResolvers } from "./ticket";

export const resolvers = {
  Query: { ...queryResolvers, ...ticketQueryResolvers },
  Mutation: { ...authResolvers, ...ticketMutationResolvers },
  Ticket: ticketTypeResolvers,
  User: userTypeResolvers,
  Comment: commentTypeResolvers,
};
