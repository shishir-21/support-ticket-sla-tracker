import { queryResolvers } from "./query";
import { authResolvers } from "./auth";

export const resolvers = {
  Query: queryResolvers,
  Mutation: authResolvers,
};
