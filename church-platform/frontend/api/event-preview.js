
const API_BASE_URL = "https://copebukrom-backend-six.vercel.app/api";
const SITE_URL = "https://copebukrom.vercel.app";

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

const cleanDescription = (value = "") =>
  String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 250);

export default async function handler(req, res) {
  const slug = req.query.slug;

  if (!slug || !/^[a-zA-Z0-9-]+$/.test(slug)) {
    return res.status(400).send("Invalid event slug");
  }

  try {
    // Fetch the event from Django
    const eventResponse = await fetch(
      `${API_BASE_URL}/events/${encodeURIComponent(slug)}/`
    );

    let event = null;

    if (eventResponse.ok) {
      event = await eventResponse.json();
    }

    // Get the existing React application HTML
    const pageResponse = await fetch(
      `${SITE_URL}/index.html`,
      { cache: "no-store" }
    );

    if (!pageResponse.ok) {
      throw new Error("Could not load the website HTML");
    }

    let html = await pageResponse.text();

    const title = event?.title
      ? `${event.title} | The Church of Pentecost, Ebukrom District`
      : "The Church of Pentecost, Ebukrom District";

    const description = cleanDescription(
      event?.short_description ||
      event?.description ||
      "Discover church events and programmes from The Church of Pentecost, Ebukrom District."
    );

    // Use a permanent Vercel image endpoint.
    // This endpoint fetches a fresh Supabase image URL.
    const imageUrl = event?.image
      ? `${SITE_URL}/api/event-image?slug=${encodeURIComponent(slug)}`
      : `${SITE_URL}/church-logo.png`;

    const pageUrl = `${SITE_URL}/events/${encodeURIComponent(slug)}`;

    // Remove the general website title.
    html = html.replace(
      /<title\b[^>]*>[\s\S]*?<\/title>/i,
      ""
    );

    // Remove general social metadata so it cannot conflict
    // with the event-specific metadata.
    html = html.replace(/<meta\b[^>]*>/gi, (tag) => {
      if (
        /\b(?:property|name)\s*=\s*["'](?:og:|twitter:|description)/i.test(tag)
      ) {
        return "";
      }

      return tag;
    });

    // Remove an existing canonical URL if present.
    html = html.replace(
      /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi,
      ""
    );

    const metadata = `
      <title>${escapeHtml(title)}</title>

      <meta name="description" content="${escapeHtml(description)}" />

      <link rel="canonical" href="${escapeHtml(pageUrl)}" />

      <meta property="og:type" content="article" />
      <meta property="og:site_name" content="The Church of Pentecost — Ebukrom District" />
      <meta property="og:title" content="${escapeHtml(event?.title || title)}" />
      <meta property="og:description" content="${escapeHtml(description)}" />
      <meta property="og:image" content="${escapeHtml(imageUrl)}" />
      <meta property="og:image:alt" content="${escapeHtml(event?.title || "Church Event Flyer")}" />
      <meta property="og:url" content="${escapeHtml(pageUrl)}" />
      <meta property="og:locale" content="en_GH" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="${escapeHtml(event?.title || title)}" />
      <meta name="twitter:description" content="${escapeHtml(description)}" />
      <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />
    `;

    // Insert event metadata into the HTML head.
    html = html.replace("</head>", `${metadata}\n</head>`);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=600"
    );

    return res.status(200).send(html);

  } catch (error) {
    console.error("Event preview error:", error);

    return res.status(500).send("Unable to load event preview");
  }
}
