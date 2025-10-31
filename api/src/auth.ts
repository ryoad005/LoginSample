import jwt from "jsonwebtoken";
import { prisma } from "./context.js";
import { randomBytes } from "crypto";

const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET!;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET!; // kept for future use if switching to JWT refresh

export function signAccess(payload: object) {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: "15m" });
}

export async function issueRefresh(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { token, userId, expiresAt } });
  return token;
}

export async function rotateRefresh(oldToken: string | undefined, userId: string) {
  if (oldToken) {
    await prisma.refreshToken.updateMany({
      where: { token: oldToken, userId },
      data: { revokedAt: new Date() }
    });
  }
  return issueRefresh(userId);
}

export async function verifyAccess(token?: string) {
  if (!token) return null;
  try { return jwt.verify(token, ACCESS_SECRET) as any; } catch { return null; }
}
