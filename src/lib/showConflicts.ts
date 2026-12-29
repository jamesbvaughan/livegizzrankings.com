import { and, eq, ne, or } from "drizzle-orm";

import { db } from "@/drizzle/db";
import { shows } from "@/drizzle/schema";
import { getShowTitle } from "@/utils";

/**
 * Checks a show's details against the unique constraints on the shows table,
 * and returns an error message about the first conflict, if any.
 *
 * `excludeShowId` is the show being edited, which is allowed to keep its own
 * details.
 */
export async function findShowConflict({
  slug,
  date,
  imageUrl,
  bandcampAlbumId,
  excludeShowId,
}: {
  slug: string;
  date: string;
  imageUrl: string;
  bandcampAlbumId: string | undefined;
  excludeShowId?: string;
}): Promise<string | null> {
  const conflict = await db.query.shows.findFirst({
    where: and(
      or(
        eq(shows.slug, slug),
        eq(shows.date, date),
        eq(shows.imageUrl, imageUrl),
        bandcampAlbumId
          ? eq(shows.bandcampAlbumId, bandcampAlbumId)
          : undefined,
      ),
      excludeShowId ? ne(shows.id, excludeShowId) : undefined,
    ),
  });
  if (!conflict) {
    return null;
  }

  if (conflict.slug === slug) {
    return `A show with the slug "${slug}" already exists.`;
  }

  const title = getShowTitle(conflict);
  if (conflict.date === date) {
    return `There's already a show on that date: ${title}.`;
  }
  if (conflict.imageUrl === imageUrl) {
    return `That image is already used by ${title}.`;
  }
  return `That Bandcamp album is already used by ${title}.`;
}
