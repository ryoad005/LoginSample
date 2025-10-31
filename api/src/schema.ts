import { createSchema } from "graphql-yoga";
import bcrypt from "bcryptjs";
import { prisma } from "./context.js";
import { signAccess, rotateRefresh, verifyAccess } from "./auth.js";
import type { AppContext } from "./context.js";

export const schema = createSchema<AppContext>({
  typeDefs: /* GraphQL */ `
    type User { id: ID!, email: String!, createdAt: String! }
    type AuthPayload { accessToken: String! }

    type Query {
      me: User
    }

    type Mutation {
      signup(email: String!, password: String!): AuthPayload!
      login(email: String!, password: String!): AuthPayload!
      refresh: AuthPayload!
      logout: Boolean!
    }
  `,
  resolvers: {
    Query: {
      me: async (_root, _args, ctx) => {
        const authz = ctx.req.headers["authorization"] as string | undefined;
        const token = authz?.startsWith("Bearer ") ? authz.slice(7) : undefined;
        const payload = await verifyAccess(token);
        if (!payload) return null;
        return prisma.user.findUnique({ where: { id: (payload as any).sub } });
      },
    },
    Mutation: {
      signup: async (_root, { email, password }, ctx) => {
        const exists = await prisma.user.findUnique({ where: { email } });
        if (exists) throw new Error("email already used");
        const hash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({ data: { email, passwordHash: hash } });
        const accessToken = signAccess({ sub: user.id, email: user.email });
        const refreshToken = await rotateRefresh(undefined, user.id);
        ctx.res.cookie("refresh_token", refreshToken, {
          httpOnly: true, sameSite: "lax", secure: false, path: "/graphql"
        } as any);
        return { accessToken };
      },
      login: async (_root, { email, password }, ctx) => {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) throw new Error("bad credentials");
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) throw new Error("bad credentials");
        const accessToken = signAccess({ sub: user.id, email: user.email });
        const refreshToken = await rotateRefresh(ctx.req.cookies?.["refresh_token"], user.id);
        ctx.res.cookie("refresh_token", refreshToken, {
          httpOnly: true, sameSite: "lax", secure: false, path: "/graphql"
        });
        return { accessToken };
      },
      refresh: async (_r, _a, ctx) => {
        const old = ctx.req.cookies?.["refresh_token"];
        if (!old) throw new Error("no refresh");
        const rec = await prisma.refreshToken.findUnique({ where: { token: old } });
        if (!rec || rec.revokedAt || rec.expiresAt < new Date()) throw new Error("invalid refresh");
        const user = await prisma.user.findUnique({ where: { id: rec.userId } });
        if (!user) throw new Error("user not found");
        const accessToken = signAccess({ sub: user.id, email: user.email });
        const newToken = await rotateRefresh(old, user.id);
        ctx.res.cookie("refresh_token", newToken, {
          httpOnly: true, sameSite: "lax", secure: false, path: "/graphql"
        });
        return { accessToken };
      },
      logout: async (_r, _a, ctx) => {
        const old = ctx.req.cookies?.["refresh_token"];
        if (old) await prisma.refreshToken.updateMany({ where: { token: old }, data: { revokedAt: new Date() } });
        ctx.res.clearCookie("refresh_token", { path: "/graphql" });
        return true;
      },
    },
  },
});
