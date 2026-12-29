import Image from "next/image";
import pluralize from "pluralize";

import { Link } from "@/components/Link";
import type { Show, Song } from "@/drizzle/schema";
import type { SongSummary } from "@/lib/songSummaries";
import { getSongVoteCounts } from "@/lib/songSummaries";
import { songsNeverPlayedLive } from "@/songsNeverPlayedLive";
import {
  getPerformancePathBySongAndShow,
  getShowTitle,
  getSongPath,
} from "@/utils";

import { AdminOnly } from "./authGates";

async function VoteCount({ songId }: { songId: string }) {
  const voteCounts = await getSongVoteCounts();

  return <> - {voteCounts[songId] ?? 0} votes</>;
}

function TopPerformance({ song, show }: { song: Song; show: Show }) {
  const showTitle = getShowTitle(show);
  const performancePath = getPerformancePathBySongAndShow(song, show);

  return (
    <Link
      href={performancePath}
      className="text-muted flex items-start space-x-2 text-right no-underline"
    >
      <div>Top: {showTitle}</div>

      {show.imageUrl ? (
        <Image
          className="shrink-0"
          src={show.imageUrl}
          alt={showTitle}
          width={24}
          height={24}
        />
      ) : null}
    </Link>
  );
}

export function SongRow({
  song,
  summary,
}: {
  song: Song;
  /** Undefined if the song doesn't have any performances. */
  summary: SongSummary | undefined;
}) {
  const songPath = getSongPath(song);

  return (
    <div className="flex items-baseline space-x-1">
      <div className="text-muted w-6 text-right">{song.albumPosition}.</div>

      <div className="grow">
        <Link href={songPath} className="text-lg no-underline">
          {song.title}
        </Link>

        <div className="text-muted flex justify-between space-x-2">
          {summary ? (
            <>
              <div className="shrink-0">
                {pluralize("performance", summary.performanceCount, true)}

                <AdminOnly>
                  <VoteCount songId={song.id} />
                </AdminOnly>
              </div>

              <TopPerformance song={song} show={summary.topShow} />
            </>
          ) : songsNeverPlayedLive.includes(song.title) ? (
            <span>They haven&apos;t played this live yet!</span>
          ) : (
            <span>
              No performances added yet -{" "}
              <Link href="/performances/add">add one</Link>!
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
