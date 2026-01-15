import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import prisma from "../../lib/prisma";
import { AuthUser, signAccessToken } from "../../middleware/auth";

const SALT_ROUNDS = 10;

function getRefreshTokenTtlMs() {
  const days = Number(process.env.REFRESH_TOKEN_DAYS || "7");
  return days * 24 * 60 * 60 * 1000;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

function getRefreshTokenSecret() {
  return process.env.JWT_REFRESH_SECRET || "dev-refresh-secret";
}

export function signRefreshToken(payload: AuthUser) {
  return jwt.sign(payload, getRefreshTokenSecret(), { expiresIn: "7d" });
}

export async function createRefreshToken(userId: number) {
  const token = crypto.randomBytes(40).toString("hex");
  const expiresAt = new Date(Date.now() + getRefreshTokenTtlMs());

  const record = await prisma.refreshToken.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  });

  return record.token;
}

export async function rotateRefreshToken(oldToken: string, user: AuthUser) {
  const existing = await prisma.refreshToken.findUnique({
    where: { token: oldToken },
  });

  if (!existing || existing.revoked || existing.expiresAt < new Date()) {
    return null;
  }

  await prisma.refreshToken.update({
    where: { token: oldToken },
    data: { revoked: true },
  });

  const token = await createRefreshToken(user.id);
  const accessToken = signAccessToken(user);

  return { accessToken, refreshToken: token };
}

export async function revokeRefreshToken(token: string) {
  await prisma.refreshToken.updateMany({
    where: { token },
    data: { revoked: true },
  });
}

export async function issueTokens(userId: number, role: string) {
  const payload: AuthUser = { id: userId, role: role as AuthUser["role"] };
  const accessToken = signAccessToken(payload);
  const refreshToken = await createRefreshToken(userId);
  return { accessToken, refreshToken };
}

