import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";

import { PageContent, PageTitle } from "@/components/ui";
import { db } from "@/drizzle/db";
import { performances as performancesTable } from "@/drizzle/schema";
import { getPerformanceTitle } from "@/utils";

export const metadata: Metadata = {
  title: "Ranked Performances",
};

export default async function Rankings() {
  "use cache";
  // Elo ratings change with every vote, so the `vote` action invalidates the
  // "ratings" tag.
  cacheTag("performances", "ratings", "songs", "shows");
  cacheLife("hours");

  const performances = await db.query.performances.findMany({
    orderBy: desc(performancesTable.eloRating),
    with: { song: true, show: true },
  });

  return (
    <>
      <PageTitle>All rankings</PageTitle>

      <PageContent>
        {performances.map((performance) => {
          const performanceTitle = getPerformanceTitle(
            performance.song,
            performance.show,
          );
          return (
            <div key={performance.id}>
              {performanceTitle} ({performance.eloRating})
            </div>
          );
        })}
      </PageContent>
    </>
  );
}
