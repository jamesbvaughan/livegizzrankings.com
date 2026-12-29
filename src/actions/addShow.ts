"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { zfd } from "zod-form-data";
import z from "zod/v4";

import type { ActionState } from "@/lib/actionState";

import { ensureSignedIn } from "../auth/utils";
import { db } from "../drizzle/db";
import { shows, showVideos } from "../drizzle/schema";
import { logCreate } from "../lib/activityLogger";
import { sendEditNotification } from "../lib/emailNotification";
import { getImageUrlError } from "../lib/imageUrls";
import { findShowConflict } from "../lib/showConflicts";
import { parseShowVideos } from "../lib/showVideos";
import { getShowPath } from "../utils";

const addShowSchema = zfd.formData({
  slug: zfd.text(),
  location: zfd.text(),
  date: zfd.text(),
  bandcampAlbumId: zfd.text(z.string().optional()),
  youtubeVideoId: zfd.text(z.string().optional()),
  imageUrl: zfd.text(),
  videos: zfd.text(z.string().optional()),
});

export async function addShow(
  _initialState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await ensureSignedIn();

  const {
    slug,
    location,
    date,
    bandcampAlbumId,
    youtubeVideoId,
    imageUrl,
    videos: videosJson,
  } = addShowSchema.parse(formData);

  const imageUrlError = getImageUrlError(imageUrl);
  if (imageUrlError) {
    return { errorMessage: imageUrlError, formData };
  }

  const conflict = await findShowConflict({
    slug,
    date,
    imageUrl,
    bandcampAlbumId,
  });
  if (conflict) {
    return { errorMessage: conflict, formData };
  }

  const parsedVideos = parseShowVideos(videosJson);
  if ("errorMessage" in parsedVideos) {
    return { errorMessage: parsedVideos.errorMessage, formData };
  }
  const { videos } = parsedVideos;

  const newShow = await db.transaction(async (tx) => {
    const [show] = await tx
      .insert(shows)
      .values({
        slug,
        location,
        date,
        bandcampAlbumId: bandcampAlbumId ?? null,
        youtubeVideoId: youtubeVideoId ?? null,
        imageUrl,
      })
      .returning();

    await logCreate("show", show.id, show, userId, tx);

    // Insert videos
    if (videos.length > 0) {
      await tx.insert(showVideos).values(
        videos.map((video) => ({
          showId: show.id,
          youtubeVideoId: video.youtubeVideoId,
          title: video.title,
        })),
      );
    }

    return show;
  });

  console.log(`New show added: ${location} ${date} by user ${userId}`);

  await sendEditNotification({
    entityType: "show",
    action: "create",
    entityId: newShow.id,
    details: `${location} - ${date}`,
  });

  updateTag("shows");

  const showPath = getShowPath(newShow);
  return redirect(showPath);
}
