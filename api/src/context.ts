import { PrismaClient } from "@prisma/client";
import type { Request, Response } from "express";

export const prisma = new PrismaClient();

export type AppContext = {
  prisma: PrismaClient;
  req: Request;
  res: Response;
  user?: { sub: string; email?: string };
};
