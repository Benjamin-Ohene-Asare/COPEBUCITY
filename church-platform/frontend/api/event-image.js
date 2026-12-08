
const API_BASE_URL = "https://copebukrom-backend-six.vercel.app/api";
const FALLBACK_IMAGE = "https://copebukrom.vercel.app/church-logo.png";

export default async function handler(req, res) {
  const slug = req.query.slug;

  if (!slug || !/^[a-zA-Z0-9-]+$/.test(slug)) {
    return res.status(400).send("Invalid event slug");
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/events/${encodeURIComponent(slug)}/`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      return res.redirect(302, FALLBACK_IMAGE);
    }

    const event = await response.json();

    let image = event.image || "";

    // Handle both normal URLs and Markdown-formatted URLs.
    const markdownMatch = image.match(/\]\((https?:\/\/[^)]+)\)/i);

    if (markdownMatch) {
      image = markdownMatch[1].replace(/\\&/g, "&");
    }

    if (!image.startsWith("https://")) {
      return res.redirect(302, FALLBACK_IMAGE);
    }

    const imageUrl = new URL(image);

    // Only allow your Supabase storage host.
    if (!imageUrl.hostname.endsWith(".supabase.co")) {
      return res.redirect(302, FALLBACK_IMAGE);
    }

    // Do not cache the temporary signed URL.
    res.setHeader("Cache-Control", "no-store");

    // Redirect to the newly generated image URL.
    return res.redirect(302, imageUrl.toString());

  } catch (error) {
    console.error("Event image error:", error);

    return res.redirect(302, FALLBACK_IMAGE);
  }
}
