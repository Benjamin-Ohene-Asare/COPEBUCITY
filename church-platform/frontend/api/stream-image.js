
const API_BASE_URL = (
  process.env.VITE_API_BASE_URL ||
  "https://copebukrom-backend-six.vercel.app/api"
).replace(/\/+$/, "");

const SITE_URL = "https://copebukrom.vercel.app";

const getThumbnailURL = (value) => {
  if (!value || typeof value !== "string") return null;

  let url = value.trim();

  // Handle Markdown image values.
  const markdownMatch = url.match(/!\[[^\]]*\]\((https?:\/\/[^)]+)\)/);

  if (markdownMatch) {
    url = markdownMatch[1];
  }

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:") return null;

    const hostname = parsed.hostname.toLowerCase();

    const allowed =
      hostname === "supabase.co" ||
      hostname.endsWith(".supabase.co") ||
      hostname === "i.ytimg.com" ||
      hostname === "img.youtube.com";

    return allowed ? parsed.toString() : null;
  } catch {
    return null;
  }
};

export default async function handler(req, res) {
  const slug = String(req.query.slug || "").trim();

  if (!slug) {
    return res.status(400).send("Missing stream slug");
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/streams/${encodeURIComponent(slug)}/`
    );

    if (!response.ok) {
      return res.redirect(302, `${SITE_URL}/church-logo.png`);
    }

    const stream = await response.json();

    const thumbnail = getThumbnailURL(stream.thumbnail);

    res.setHeader("Cache-Control", "no-store");

    if (!thumbnail) {
      return res.redirect(302, `${SITE_URL}/church-logo.png`);
    }

    return res.redirect(302, thumbnail);

  } catch (error) {
    console.error("Stream image error:", error);

    return res.redirect(302, `${SITE_URL}/church-logo.png`);
  }
}
