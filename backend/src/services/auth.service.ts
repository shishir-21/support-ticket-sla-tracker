import { prisma } from "../db/prisma";
import { hashPassword } from "../auth/password";
import { verifyPassword } from "../auth/password";
import { createAccessToken } from "../auth/token";
import { graphqlError } from "../graphql/errors";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "AGENT";
  createdAt: Date;
  updatedAt: Date;
}

export async function registerUser(
  input: RegisterInput,
): Promise<PublicUser> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (name.length < 2) {
    throw graphqlError("Name must be at least 2 characters", "VALIDATION_ERROR");
  }

  if (email.length === 0 || !email.includes("@")) {
    throw graphqlError("A valid email is required", "VALIDATION_ERROR");
  }

  if (password.length < 8) {
    throw graphqlError("Password must be at least 8 characters", "VALIDATION_ERROR");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw graphqlError("A user with this email already exists", "CONFLICT");
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "USER",
    },
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function loginUser(input: Pick<RegisterInput, "email" | "password">): Promise<{ token: string; user: PublicUser }> {
  const email = input.email.trim().toLowerCase();
  const invalidCredentials = (): never => { throw graphqlError("Invalid email or password", "UNAUTHENTICATED"); };
  if (!email || !input.password) return invalidCredentials();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return invalidCredentials();
  if (!(await verifyPassword(input.password, user.passwordHash))) return invalidCredentials();
  return {
    token: await createAccessToken({ userId: user.id, role: user.role }),
    user: { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt, updatedAt: user.updatedAt },
  };
}
