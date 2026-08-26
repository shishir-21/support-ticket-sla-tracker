import { verifyAccessToken, type AuthTokenPayload } from "../auth/token";
import { forbidden, unauthenticated } from "./errors";

export interface GraphQLContext {
  auth: AuthTokenPayload | null;
}

function extractBearerToken(authorization: string | null): string | null {
  if (!authorization) return null;

  const [scheme, token, extra] = authorization.trim().split(/\s+/);
  return scheme === "Bearer" && token && !extra ? token : null;
}

export async function createContext(request: Request): Promise<GraphQLContext> {
  const token = extractBearerToken(request.headers.get("authorization"));
  if (!token) return { auth: null };

  try {
    return { auth: await verifyAccessToken(token) };
  } catch {
    return { auth: null };
  }
}

export function requireAuth(context: GraphQLContext): AuthTokenPayload {
  if (!context.auth) throw unauthenticated();
  return context.auth;
}

export function requireRole(
  context: GraphQLContext,
  role: AuthTokenPayload["role"],
): AuthTokenPayload {
  const auth = requireAuth(context);
  if (auth.role !== role) throw forbidden();
  return auth;
}
