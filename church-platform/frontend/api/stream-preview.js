
const API_BASE_URL = (
  process.env.VITE_API_BASE_URL ||
  "https://copebukrom-backend-six.vercel.app/api"
).replace(/\/+$/, "");

const SITE_URL = "https://copebukrom.vercel.app";

const escapeHTML = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const cleanDescription = (value = "") =>
  String(value)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 250);

const replaceMeta = (html, pattern, replacement) => {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }

  return html.replace("</head>", `${replacement}\n</head>`);
};

export default async function handler(req, res) {
  const slug = String(req.query.slug || "").trim();

  if (!slug) {
    return res.status(400).send("Missing stream slug");
  }

  try {
    const [streamResponse, pageResponse] = await Promise.all([
      fetch(
        `${API_BASE_URL}/streams/${encodeURIComponent(slug)}/`
      ),
      fetch(`${SITE_URL}/index.html`),
    ]);

    if (!streamResponse.ok) {
      return res.status(streamResponse.status).send("Stream not found");
    }

    if (!pageResponse.ok) {
      return res.status(502).send("Website page unavailable");
    }

    const stream = await streamResponse.json();

    let html = await pageResponse.text();

    const title = escapeHTML(
      stream.title || "Watch our livestream"
    );

    const description = escapeHTML(
      cleanDescription(
        stream.description ||
        stream.channel_name ||
        "Watch church services, sermons and programmes from The Church Of Pentecost."
      )
    );

    const canonical = `${SITE_URL}/stream/${encodeURIComponent(slug)}`;

    const image = `${SITE_URL}/api/stream-image?slug=${encodeURIComponent(slug)}`;

    // Remove existing generic metadata.
    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, "")
      .replace(/<meta[^>]+name=["']description["'][^>]*>/gi, "")
      .replace(/<meta[^>]+property=["']og:[^"']+["'][^>]*>/gi, "")
      .replace(/<meta[^>]+name=["']twitter:[^"']+["'][^>]*>/gi, "")
      .replace(/<link[^>]+rel=["']canonical["'][^>]*>/gi, "");

    const metadata = `
      <title>${title} | The Church Of Pentecost</title>

      <meta name="description" content="${description}" />

      <link rel="canonical" href="${canonical}" />

      <meta property="og:type" content="video.other" />
      <meta property="og:site_name" content="The Church Of Pentecost" />
      <meta property="og:title" content="${title}" />
      <meta property="og:description" content="${description}" />
      <meta property="og:url" content="${canonical}" />
      <meta property="og:image" content="${image}" />
      <meta property="og:image:secure_url" content="${image}" />
      <meta property="og:image:alt" content="${title}" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="${title}" />
      <meta name="twitter:description" content="${description}" />
      <meta name="twitter:image" content="${image}" />
    `;

    html = html.replace("</head>", `${metadata}\n</head>`);

    res.setHeader(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=600"
    );

    res.setHeader("Content-Type", "text/html; charset=utf-8");

    return res.status(200).send(html);

  } catch (error) {
    console.error("Stream preview error:", error);

    return res.status(500).send("Unable to generate stream preview");
  }
}
