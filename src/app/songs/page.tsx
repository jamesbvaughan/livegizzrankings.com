import { asc, desc } from "drizzle-orm";
import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Image from "next/image";

import { AdminOnly } from "@/components/authGates";
import { BoxedButtonLink } from "@/components/BoxedButtonLink";
import { Link } from "@/components/Link";
import { SongRow } from "@/components/SongRow";
import { PageContent, PageTitle } from "@/components/ui";
import { db } from "@/drizzle/db";
import { albums, songs } from "@/drizzle/schema";
import { getSongSummaries } from "@/lib/songSummaries";
import { getAlbumPath } from "@/utils";

export const metadata: Metadata = {
  title: "Songs",
};

async function getAlbumsWithSongs() {
  "use cache";
  cacheTag("songs", "albums");
  cacheLife("hours");

  const result = await db.query.albums.findMany({
    orderBy: desc(albums.releaseDate),
    with: {
      songs: {
        orderBy: asc(songs.albumPosition),
      },
    },
  });

  return result;
}

// Not itself cached (the SongRow subtree contains auth-gated admin UI), but
// all the data it reads comes from cached queries.
async function SongList() {
  const [allAlbums, songSummaries] = await Promise.all([
    getAlbumsWithSongs(),
    getSongSummaries(),
  ]);

  return (
    <PageContent>
      <p>
        All the songs that have ranked performances, along with their top ranked
        performances
      </p>

      <div className="mt-6 space-y-8">
        {allAlbums.map((album) => {
          const albumPath = getAlbumPath(album);

          return (
            <div key={album.id} className="space-y-4">
              <Link
                href={albumPath}
                className="flex items-start space-x-2 text-2xl no-underline"
              >
                <Image
                  className="shrink-0"
                  src={album.imageUrl}
                  alt={album.title}
                  width={50}
                  height={50}
                />

                <div>{album.title}</div>
              </Link>

              <div className="space-y-2">
                {album.songs.map((song) => {
                  return (
                    <SongRow
                      key={song.id}
                      song={song}
                      summary={songSummaries[song.id]}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </PageContent>
  );
}

export default function Songs() {
  return (
    <>
      <div className="flex items-center justify-between">
        <PageTitle>All songs</PageTitle>
        <AdminOnly>
          <BoxedButtonLink href="/songs/add">Add Song</BoxedButtonLink>
        </AdminOnly>
      </div>

      <SongList />
    </>
  );
}
