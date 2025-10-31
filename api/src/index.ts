import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { createYoga } from "graphql-yoga";
import { schema } from "./schema.js";
import type { AppContext } from "./context.js";
import { prisma } from "./context.js";

const app = express();
app.use(cookieParser());
app.use(cors({ origin: process.env.WEB_ORIGIN, credentials: true }));

const yoga = createYoga<AppContext>({
  schema,
  context: ({ req, res }) => ({ prisma, req, res }),
  graphqlEndpoint: "/graphql",
});

app.use(yoga.graphqlEndpoint, yoga as any);

const port = 4000;
app.listen(port, () => {
  console.log(`GraphQL API on http://localhost:${port}/graphql`);
});
