import { createSchema, createYoga } from "graphql-yoga";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { resolvers } from "./graphql/resolvers";
import { createContext } from "./graphql/context";
import { checkDatabaseConnection } from "./db/health";
import { prisma } from "./db/prisma";

const PORT = 4000;

const schemaPath = resolve(import.meta.dir, "graphql/schema.graphql");
const typeDefs = await readFile(schemaPath, "utf8");

const yoga = createYoga({
  schema: createSchema({
    typeDefs,
    resolvers,
  }),
  context: ({ request }) => createContext(request),
});

const server = Bun.serve({
  port: PORT,
  fetch: yoga,
});

try {
  await checkDatabaseConnection();
  console.log("Database connection successful");
  console.log(`GraphQL server running at http://localhost:${server.port}/graphql`);
} catch (error: unknown) {
  console.error("Database connection failed:", error);
  server.stop();
  await prisma.$disconnect();
  process.exit(1);
}
