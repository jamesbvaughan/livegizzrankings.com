import { asc, count, desc, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/drizzle/db";
import type { Show } from "@/drizzle/schema";
import { performances, shows, votes } from "@/drizzle/schema";

export interface SongSummary {
  performanceCount: number;
  /** The show with the song's highest rated performance. */
  topShow: Show;
}

/**
 * Get a summary of every song that has performances, by song ID.
 *
 * This covers all of the songs at once so that lists of songs only need a
 * single query, and so that every page with a list shares one cache entry.
 */
export async function getSongSummaries(): Promise<
  Partial<Record<string, SongSummary>>
> {
  "use cache";
  cacheTag("performances", "ratings", "shows");
  cacheLife("hours");

  const rows = await db
    .selectDistinctOn([performances.songId], {
      songId: performances.songId,
      performanceCount:
        sql<number>`count(*) over (partition by ${performances.songId})`.mapWith(
          Number,
        ),
      topShow: shows,
    })
    .from(performances)
    .innerJoin(shows, eq(shows.id, performances.showId))
    .orderBy(
      performances.songId,
      desc(performances.eloRating),
      // Break ties the same way as the song page.
      asc(performances.id),
    );

  return Object.fromEntries(
    rows.map(({ songId, ...summary }) => [songId, summary]),
  );
}

/**
 * Get the number of votes on each song that has any, by song ID.
 */
export async function getSongVoteCounts(): Promise<
  Partial<Record<string, number>>
> {
  "use cache";
  cacheTag("votes", "performances");
  cacheLife("hours");

  const rows = await db
    .select({ songId: performances.songId, voteCount: count() })
    .from(votes)
    .innerJoin(performances, eq(votes.winnerId, performances.id))
    .groupBy(performances.songId);

  return Object.fromEntries(rows.map((row) => [row.songId, row.voteCount]));
}
