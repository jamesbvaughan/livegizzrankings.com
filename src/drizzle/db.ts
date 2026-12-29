// eslint-disable-next-line no-unassigned-import
import "@/drizzle/envConfig";
import type { NeonQueryResultHKT } from "drizzle-orm/neon-serverless";
import { drizzle as drizzleWebsocket } from "drizzle-orm/neon-serverless";
import type { PgDatabase } from "drizzle-orm/pg-core";

import * as schema from "./schema";

const postgresUrl = process.env.DATABASE_URL!;

export const db = drizzleWebsocket(postgresUrl, { schema });

/** Either the top-level `db` or a transaction. */
export type DrizzleClient = PgDatabase<NeonQueryResultHKT, typeof schema>;
