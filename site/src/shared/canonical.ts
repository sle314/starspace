const siteUrl = process.env.SITE_URL;

/** The site's public address, which absolute links in page metadata need; without it Next would
 * fill in its own host (localhost, or a preview deployment's). */
export const metadataBase = siteUrl ? new URL(siteUrl) : undefined;
