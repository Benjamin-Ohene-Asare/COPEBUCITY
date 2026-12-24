
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api";


// ==========================================
// CSRF SECURITY
// ==========================================

let cachedCsrfToken = null;


const getCsrfToken = async (forceRefresh = false) => {
  if (cachedCsrfToken && !forceRefresh) {
    return cachedCsrfToken;
  }

  const response = await fetch(
    `${API_BASE_URL}/auth/csrf/`,
    {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.csrfToken) {
    throw new Error(
      data.detail || "Unable to prepare security token."
    );
  }

  cachedCsrfToken = data.csrfToken;

  return cachedCsrfToken;
};


// ==========================================
// GENERAL API REQUEST
// ==========================================

const request = async (endpoint, options = {}) => {
  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      credentials: "include",
    }
  );

  if (!response.ok) {
    let data = {};

    try {
      data = await response.json();
    } catch {
      // Response was not JSON.
    }

    throw new Error(
      data.detail || `API request failed: ${response.status}`
    );
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
};


// ==========================================
// MEDIA ADMIN AUTHENTICATION
// ==========================================

export const prepareAdminLogin = async () => {
  return getCsrfToken(true);
};


export const adminLogin = async (username, password) => {
  const csrfToken = await getCsrfToken(true);

  const response = await fetch(
    `${API_BASE_URL}/auth/login/`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRFToken": csrfToken,
      },
      body: JSON.stringify({
        username,
        password,
      }),
    }
  );

  const responseText = await response.text();

  let data = {};

  try {
    data = JSON.parse(responseText);
  } catch {
    // Preserve the original response for diagnosis.
  }

  if (!response.ok) {
    throw new Error(
      `Login error (${response.status}): ${
        data.detail || responseText.slice(0, 300) || "Unknown error"
      }`
    );
  }

  return data;
};


export const getAdminStatus = async () => {
  const response = await fetch(
    `${API_BASE_URL}/auth/status/`,
    {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (response.status === 401) {
    return {
      authenticated: false,
    };
  }

  if (!response.ok) {
    throw new Error(
      "Unable to verify administrator session."
    );
  }

  return response.json();
};


export const adminLogout = async () => {
  const csrfToken = await getCsrfToken(true);

  const response = await fetch(
    `${API_BASE_URL}/auth/logout/`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRFToken": csrfToken,
      },
      body: JSON.stringify({}),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.detail || "Logout failed."
    );
  }

  return data;
};


// ==========================================
// SITE SETTINGS
// ==========================================

export const getSiteSettings = () =>
  request("/site-settings/");


// ==========================================
// HERO
// ==========================================

export const getHeroSlides = () =>
  request("/hero-slides/");


// ==========================================
// ABOUT
// ==========================================

export const getAbout = () =>
  request("/about/");


// ==========================================
// MINISTRIES
// ==========================================

export const getMinistries = () =>
  request("/ministries/");


// ==========================================
// LEADERS
// ==========================================

export const getLeaders = () =>
  request("/leaders/");


// ==========================================
// SERMONS
// ==========================================

export const getSermonSeries = () =>
  request("/sermon-series/");


export const getSermons = () =>
  request("/sermons/");


export const getSermon = (slug) =>
  request(`/sermons/${slug}/`);


// ==========================================
// LIVE STREAMS / VIDEOS
// ==========================================

export const getStreams = () =>
  request("/streams/");


export const getStream = (slug) =>
  request(`/streams/${slug}/`);


// ==========================================
// DOCUMENTS
// ==========================================

export const getDocumentCategories = () =>
  request("/document-categories/");


export const getDocuments = () =>
  request("/documents/");


// ==========================================
// EVENTS
// ==========================================

export const getEvents = () =>
  request("/events/");


export const getEvent = (slug) =>
  request(`/events/${slug}/`);


// ==========================================
// GALLERY
// ==========================================

export const getGalleryAlbums = () =>
  request("/gallery/");


export const getGalleryAlbum = (slug) =>
  request(`/gallery/${slug}/`);


export const uploadGalleryImage = (slug, formData) =>
  request(
    `/gallery/${slug}/upload/`,
    {
      method: "POST",
      body: formData,
    }
  );


// ==========================================
// PHOTO TAGS
// ==========================================

export const getPhotoTags = () =>
  request("/photo-tags/");


export const applyPhotoTag = async (formData) => {
  const response = await fetch(
    `${API_BASE_URL}/photo-tags/apply/`,
    {
      method: "POST",
      body: formData,
      credentials: "include",
    }
  );

  if (!response.ok) {
    let message = "Failed to apply photo tag.";

    try {
      const data = await response.json();

      if (data.detail) {
        message = data.detail;
      }
    } catch {
      // Response was not JSON.
    }

    throw new Error(message);
  }

  return response.blob();
};


// ==========================================
// ANNOUNCEMENTS
// ==========================================

export const getAnnouncements = () =>
  request("/announcements/");


export const getAnnouncement = (slug) =>
  request(`/announcements/${slug}/`);


// ==========================================
// BIBLE / PRESENTER
// ==========================================

export const getBibleTranslations = (options = {}) =>
  request("/presenter/bible/translations/", options);


export const getBibleBooks = (options = {}) =>
  request("/presenter/bible/books/", options);


export const getBibleVerses = (params, options = {}) =>
  request(
    `/presenter/bible/verses/?${new URLSearchParams(params).toString()}`,
    options
  );
