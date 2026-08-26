import { SignJWT, jwtVerify } from "jose";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not configured");
}

const secret = new TextEncoder().encode(JWT_SECRET);

export interface AuthTokenPayload {
  userId: string;
  role: "USER" | "AGENT";
}

export async function createAccessToken(
  payload: AuthTokenPayload,
): Promise<string> {
  return new SignJWT({
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
}

export async function verifyAccessToken(
  token: string,
): Promise<AuthTokenPayload> {
  const { payload } = await jwtVerify(token, secret);

  const userId = payload.sub;
  const role = payload.role;

  if (
    typeof userId !== "string" ||
    (role !== "USER" && role !== "AGENT")
  ) {
    throw new Error("Invalid authentication token");
  }

  return {
    userId,
    role,
  };
}
