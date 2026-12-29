/**
 * The external hosts that album and show images can come from. These are
 * allowed by both the Next.js image optimizer and the Content Security Policy.
 */
export const IMAGE_HOSTS = [
  // Bandcamp
  "f4.bcbits.com",
  // Internet Archive
  "ia801002.us.archive.org",
  // KGLW.net
  "i.songfishapp.com",
];

/**
 * Returns an error message if an image URL isn't one that the site can display.
 */
export function getImageUrlError(imageUrl: string): string | null {
  // Images in the `public` directory. Two leading slashes would make it a
  // protocol-relative URL to another host.
  if (/^\/(?!\/)/u.test(imageUrl)) {
    return null;
  }

  const url = URL.parse(imageUrl);
  if (url?.protocol === "https:" && IMAGE_HOSTS.includes(url.hostname)) {
    return null;
  }

  return `The image URL must start with https:// and be from one of these sites: ${IMAGE_HOSTS.join(", ")}.`;
}
