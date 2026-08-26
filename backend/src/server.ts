const PORT = 4000;

const server = Bun.serve({
  port: PORT,

  fetch(): Response {
    return new Response("Support Ticket SLA Tracker API");
  },
});

console.log(`Server running at http://localhost:${server.port}`);
