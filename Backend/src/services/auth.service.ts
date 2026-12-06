import crypto from "crypto";
import { User } from "@prisma/client";
import { prisma } from "../config/database";
import { env } from "../config/env";
import { hashPassword, comparePassword } from "../utils/password";
import { generateTwoFactorChallenge } from "../utils/jwt";
import { conflict, notFound, unauthorized, badRequest, forbidden, HttpError } from "../utils/errors";
import { authErrors } from "./i18nErrors.service";
import { sendMail } from "./mail.service";
import { revokeAllSessions, startSession, Session, type ClientInfo } from "./session.service";
import { sendVerificationEmail } from "./emailVerification.service";
import {
  RegisterInput,
  LoginInput,
  UpdateProfileInput,
  ChangePasswordInput,
  ResetPasswordInput,
} from "../validators/auth";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
// Per-account lockout: this many wrong passwords in a row lock the account for LOCK_MINUTES.
export const MAX_FAILED_LOGINS = 8;
export const LOCK_MINUTES = 15;
// Maximum recovery codes to prevent abuse
export const MAX_RECOVERY_CODES = 20;

// A valid bcrypt hash used to keep login timing similar when the email is unknown.
const DUMMY_HASH = "$2a$10$TZK7Qn8z/lHkDkzQvNVyau.gMZm6zXZqoAfJcbE3ylYXyu9wop4Li";

export const toPublicUser = (user: User) => ({
  id: user.id,
  name: user.name,
  nickname: user.nickname ?? undefined,
  email: user.email ?? undefined,
  phone: user.phone ?? undefined,
  avatarUrl: user.avatarUrl ?? undefined,
  role: user.role,
  // Public numbers: user0005 (freed when the account becomes a teacher), student0001, teacher0001.
  userNumber: user.userNumber ?? undefined,
  studentNumber: user.studentNumber ?? undefined,
  teacherNumber: user.teacherNumber ?? undefined,
  staffNumber: user.staffNumber ?? undefined,
  emailVerified: user.email ? Boolean(user.emailVerifiedAt) : undefined,
  twoFactorEnabled: Boolean(user.totpEnabledAt),
  hasPassword: Boolean(user.passwordHash),
  guest: !user.passwordHash && !user.googleId && user.role === "USER",
  // Sign-in methods linked to the account (Settings -> linked accounts).
  googleLinked: Boolean(user.googleId),
  googleEmail: user.googleId ? user.googleEmail ?? undefined : undefined,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/** Either a finished login (session) or the second step of a 2FA login. */
export type LoginOutcome =
  | { kind: "session"; user: User; session: Session }
  | { kind: "2fa"; challengeToken: string };

/**
 * The last step of password login: accounts with 2FA get a
 * short-lived challenge instead of a session.
 */
export const completeLogin = async (user: User, client?: ClientInfo): Promise<LoginOutcome> => {
  if (user.totpEnabledAt && user.totpSecret) {
    return { kind: "2fa", challengeToken: generateTwoFactorChallenge(user.id, user.tokenVersion) };
  }
  return { kind: "session", user, session: await startSession(user, client) };
};

export const register = async (input: RegisterInput, client?: ClientInfo) => {
  if (input.email && (await prisma.user.findUnique({ where: { email: input.email } }))) 
    throw authErrors.emailExists();
  if (input.phone && (await prisma.user.findUnique({ where: { phone: input.phone } }))) 
    throw authErrors.phoneExists();

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      nickname: input.nickname,
      email: input.email,
      phone: input.phone,
      passwordHash,
      role: "USER", // roles can never be chosen by the client
    },
  });

  const emailVerification = await sendVerificationEmail(user);
  return { user, session: await startSession(user, client), emailVerification };
};

/** Anonymous visitors receive an ordinary USER account with no reusable password. */
export const createGuest = async (client?: ClientInfo) => {
  const user = await prisma.user.create({ data: { name: "Mehmon", role: "USER" } });
  return { user, session: await startSession(user, client) };
};

/** Claim a guest account before buying a course, preserving its progress and identity. */
export const upgradeGuest = async (userId: string, input: RegisterInput, client?: ClientInfo) => {
  const passwordHash = await hashPassword(input.password);
  const user = await prisma.$transaction(async (tx) => {
    const current = await tx.user.findUnique({ where: { id: userId } });
    if (!current || current.passwordHash || current.googleId || current.role !== "USER") {
      throw forbidden("Only a guest account can be upgraded");
    }
    const updated = await tx.user.update({ where: { id: userId }, data: {
      name: input.name, nickname: input.nickname, email: input.email, phone: input.phone,
      passwordHash, tokenVersion: { increment: 1 },
    } });
    await revokeAllSessions(userId, tx);
    return updated;
  });
  return { user, session: await startSession(user, client) };
};

export const login = async (input: LoginInput, client?: ClientInfo): Promise<LoginOutcome> =>
  completeLogin(await checkPassword(input), client);

/**
 * Password check with the per-account lockout, without opening a session. Used by the site login
 * and by account-management flows that need to verify the current password.
 */
export const checkPassword = async (input: LoginInput): Promise<User> => {
  const user = input.nickname
    ? await prisma.user.findUnique({ where: { nickname: input.nickname } })
    : input.phone
    ? await prisma.user.findUnique({ where: { phone: input.phone } })
    : await prisma.user.findUnique({ where: { email: input.email! } });

  // While locked, even the correct password is refused (so the lock cannot be probed with guesses).
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    throw authErrors.accountLocked();
  }

  const valid = await comparePassword(input.password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !user.passwordHash || !valid) {
    if (user) {
      // Atomic increment; the account locks itself once the limit is reached.
      const updated = await prisma.user.update({ where: { id: user.id }, data: { failedLogins: { increment: 1 } }, select: { failedLogins: true } });
      if (updated.failedLogins >= MAX_FAILED_LOGINS) {
        await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
      }
    }
    throw authErrors.invalidCredentials();
  }
  if (!user.isActive) throw authErrors.accountDisabled();
  if (user.failedLogins > 0 || user.lockedUntil) {
    await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  }
  return user;
};

export const getMe = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound("User not found");
  return toPublicUser(user);
};

export const updateProfile = async (userId: string, input: UpdateProfileInput) => {
  if (input.email) {
    const existing = await prisma.user.findFirst({
      where: { email: input.email, NOT: { id: userId } },
    });
    if (existing) throw conflict("Email already in use");
  }
  if (input.phone) {
    const taken = await prisma.user.findFirst({ where: { phone: input.phone, NOT: { id: userId } }, select: { id: true } });
    if (taken) throw conflict("Phone number already in use");
  }

  const before = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  const emailChanged = input.email !== undefined && input.email !== before?.email;
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.nickname !== undefined ? { nickname: input.nickname } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      // A new address is unconfirmed until its own link is opened.
      ...(emailChanged ? { email: input.email, emailVerifiedAt: null } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
    },
  });
  if (emailChanged && user.email) await sendVerificationEmail(user);
  return toPublicUser(user);
};

export const changePassword = async (userId: string, input: ChangePasswordInput, client?: ClientInfo) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound("User not found");
  if (!user.passwordHash) throw badRequest("This account does not have a password");
  if (!(await comparePassword(input.currentPassword, user.passwordHash))) {
    throw badRequest("Current password is incorrect");
  }
  // Bumping tokenVersion and revoking refresh tokens signs the user out everywhere else;
  // this device gets a fresh session.
  const passwordHash = await hashPassword(input.newPassword);
  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.user.update({ where: { id: userId }, data: { passwordHash, tokenVersion: { increment: 1 } } });
    await revokeAllSessions(userId, tx);
    return saved;
  });
  return { changed: true, session: await startSession(updated, client) };
};

export const logoutEverywhere = async (userId: string) => {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
    await revokeAllSessions(userId, tx);
  });
  return { loggedOut: true };
};

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

/**
 * Creates a one-time reset token and e-mails it when SMTP is configured (otherwise the link is only
 * logged outside production); the response never reveals whether the account exists.
 */
export const requestPasswordReset = async (email: string) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;

  const token = crypto.randomBytes(32).toString("hex");
  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    },
  });

  const link = `${env.CLIENT_URL.split(",")[0].trim()}/reset-password?token=${token}`;
  const sent = await sendMail({
    to: email,
    subject: "E-Avto Test: parolni tiklash",
    text: `Parolni tiklash uchun havola (30 daqiqa amal qiladi):
${link}

Agar bu so'rovni siz yubormagan bo'lsangiz, xatni e'tiborsiz qoldiring.`,
  });
  // Without SMTP the link is only printed outside production, never returned to the caller.
  if (!sent && env.NODE_ENV !== "production") {
    console.log(`[dev] password reset link for ${email}: ${link}`);
  }
};

export const resetPassword = async (input: ResetPasswordInput) => {
  const record = await prisma.passwordReset.findUnique({
    where: { tokenHash: hashToken(input.token) },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw badRequest("Reset token is invalid or expired");
  }

  const passwordHash = await hashPassword(input.password);
  await prisma.$transaction(async (tx) => {
    // Claim the token first: of two simultaneous requests with the same token only one can win.
    const claimed = await tx.passwordReset.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count !== 1) throw badRequest("Reset token is invalid or expired");
    await tx.user.update({ where: { id: record.userId }, data: { passwordHash, tokenVersion: { increment: 1 } } });
    await revokeAllSessions(record.userId, tx);
    // Any other outstanding reset link for this account stops working too.
    await tx.passwordReset.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: new Date() } });
  });
  return { reset: true };
};

export default {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  requestPasswordReset,
  resetPassword,
};

/**
 * Unlinking must leave the user a way back in: a password, or the other linked sign-in method.
 */
export const unlinkSignIn = async (userId: string, method: "google") => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound("User not found");
  if (!user.passwordHash) throw conflict("Set a password before unlinking your only sign-in method");
  if (!user.googleId) return toPublicUser(user);
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { googleId: null, googleEmail: null, googleUnlinkedAt: new Date() },
  });
  return toPublicUser(updated);
};
