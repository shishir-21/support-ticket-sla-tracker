import { createSchema, createYoga } from "graphql-yoga";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { resolvers } from "./graphql/resolvers";

const PORT = 4000;

const schemaPath = resolve(import.meta.dir, "graphql/schema.graphql");
const typeDefs = await readFile(schemaPath, "utf8");

const yoga = createYoga({
  schema: createSchema({
    typeDefs,
    resolvers,
  }),
});

const server = Bun.serve({
  port: PORT,
  fetch: yoga,
});

console.log(`GraphQL server running at http://localhost:${server.port}/graphql`);
