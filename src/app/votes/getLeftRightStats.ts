import { asc, count, eq, sql } from "drizzle-orm";

import { db } from "@/drizzle/db";
import { votes } from "@/drizzle/schema";

/** Roughly how many points to draw on the chart, however many votes exist. */
const MAX_CHART_POINTS = 500;

export interface LeftRightPoint {
  /** How many votes had been cast at this point, starting from the first. */
  voteCount: number;
  /** Left votes per right vote so far, or null before the first right vote. */
  ratio: number | null;
}

/**
 * Get the running ratio of left to right votes, from the first vote to the
 * latest. This is aggregated and sampled in the database since there are too
 * many votes to load and render individually.
 */
export async function getLeftRightStats(): Promise<{
  totalVotes: number;
  points: LeftRightPoint[];
}> {
  const chronological = sql`(order by ${votes.createdAt}, ${votes.id} rows unbounded preceding)`;
  const leftWon = eq(votes.winnerId, votes.performance1Id);

  const running = db
    .select({
      voteCount: sql<number>`count(*) over ${chronological}`
        .mapWith(Number)
        .as("vote_count"),
      leftVotes:
        sql<number>`count(*) filter (where ${leftWon}) over ${chronological}`
          .mapWith(Number)
          .as("left_votes"),
      totalVotes: sql<number>`${count()} over ()`
        .mapWith(Number)
        .as("total_votes"),
    })
    .from(votes)
    .as("running");

  const rows = await db
    .select()
    .from(running)
    .where(
      // Always include the latest vote so that the chart ends on the current
      // ratio.
      sql`${running.voteCount} = ${running.totalVotes} or ${running.voteCount} % ceil(${running.totalVotes} / ${MAX_CHART_POINTS}::numeric) = 0`,
    )
    .orderBy(asc(running.voteCount));

  return {
    totalVotes: rows.at(-1)?.totalVotes ?? 0,
    points: rows.map(({ voteCount, leftVotes }) => {
      const rightVotes = voteCount - leftVotes;
      return {
        voteCount,
        ratio: rightVotes === 0 ? null : leftVotes / rightVotes,
      };
    }),
  };
}
