import { and, eq, ne, or } from "drizzle-orm";

import { db } from "@/drizzle/db";
import { albums } from "@/drizzle/schema";

/**
 * Checks an album's details against the unique constraints on the albums table,
 * and returns an error message about the first conflict, if any.
 *
 * `excludeAlbumId` is the album being edited, which is allowed to keep its own
 * details.
 */
export async function findAlbumConflict({
  slug,
  title,
  bandcampAlbumId,
  excludeAlbumId,
}: {
  slug: string;
  title: string;
  bandcampAlbumId: string;
  excludeAlbumId?: string;
}): Promise<string | null> {
  const conflict = await db.query.albums.findFirst({
    where: and(
      or(
        eq(albums.slug, slug),
        eq(albums.title, title),
        eq(albums.bandcampAlbumId, bandcampAlbumId),
      ),
      excludeAlbumId ? ne(albums.id, excludeAlbumId) : undefined,
    ),
  });
  if (!conflict) {
    return null;
  }

  if (conflict.slug === slug) {
    return `An album with the slug "${slug}" already exists.`;
  }
  if (conflict.title === title) {
    return `An album with the title "${title}" already exists.`;
  }
  return `That Bandcamp album is already used by ${conflict.title}.`;
}
