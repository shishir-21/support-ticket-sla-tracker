export interface User { id: string; name: string; email: string; role: "USER" | "AGENT"; }
export interface Ticket { id: string; title: string; description: string; priority: string; status: string; createdAt: string; slaDeadline: string | null; resolutionDeadline: string | null; firstResponseAt: string | null; firstResponseSlaState: string | null; resolutionSlaState: string | null; createdBy: User; assignedTo: User | null; comments: { id: string; body: string; createdAt: string; author: User }[]; }
const endpoint = import.meta.env.VITE_GRAPHQL_URL ?? "http://localhost:4000/graphql";
export async function gql<T>(query: string, variables?: Record<string, unknown>, token?: string): Promise<T> {
  const response = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ query, variables }) });
  if (!response.ok) throw new Error("Network request failed");
  const result: { data?: T; errors?: { message: string }[] } = await response.json();
  if (result.errors?.[0]) throw new Error(result.errors[0].message);
  if (!result.data) throw new Error("The server returned no data");
  return result.data;
}
