
import React, {
  useEffect,
  useState,
} from "react";

import {
  Link,
} from "react-router-dom";

import "./SermonAdmin.css";


const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api";


const getCsrfToken = () => {
  const cookie = document.cookie
    .split("; ")
    .find((item) =>
      item.startsWith("csrftoken=")
    );

  return cookie
    ? decodeURIComponent(
        cookie.split("=").slice(1).join("=")
      )
    : "";
};


const getErrorMessage = (data, fallback) => {
  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (typeof data === "string") {
    return data;
  }

  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([field, messages]) => {
        const message = Array.isArray(messages)
          ? messages.join(", ")
          : String(messages);

        return `${field}: ${message}`;
      })
      .join(" | ") || fallback;
  }

  return fallback;
};


const SermonAdmin = () => {
  const [sermons, setSermons] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [deletingId, setDeletingId] =
    useState(null);


  // LOAD SERMONS

  const loadSermons = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE}/admin/sermons/`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data,
            "Unable to load sermons."
          )
        );
      }

      setSermons(
        Array.isArray(data)
          ? data
          : data.results || []
      );

    } catch (err) {
      console.error(err);

      setError(err.message);

    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadSermons();
  }, []);


  // DELETE SERMON

  const deleteSermon = async (sermon) => {
    const confirmed = window.confirm(
      `Delete "${sermon.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(sermon.id);
      setError("");

      const csrfToken = getCsrfToken();

      const response = await fetch(
        `${API_BASE}/admin/sermons/${sermon.id}/`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRFToken": csrfToken,
          },
        }
      );

      if (!response.ok && response.status !== 204) {
        let data = {};

        try {
          data = await response.json();
        } catch {
          // Response did not contain JSON.
        }

        throw new Error(
          getErrorMessage(
            data,
            "Unable to delete sermon."
          )
        );
      }

      setSermons((previous) =>
        previous.filter(
          (item) => item.id !== sermon.id
        )
      );

    } catch (err) {
      console.error(err);
      setError(err.message);

    } finally {
      setDeletingId(null);
    }
  };


  // SEARCH

  const filteredSermons = sermons.filter(
    (sermon) => {
      const query = search
        .toLowerCase()
        .trim();

      if (!query) return true;

      return (
        sermon.title
          ?.toLowerCase()
          .includes(query) ||

        sermon.preacher
          ?.toLowerCase()
          .includes(query) ||

        sermon.scripture
          ?.toLowerCase()
          .includes(query) ||

        sermon.series_name
          ?.toLowerCase()
          .includes(query)
      );
    }
  );


  // SERMON IMAGE

  const getImage = (sermon) => {
    return (
      sermon.thumbnail ||
      sermon.image ||
      null
    );
  };


  return (
    <div className="sermon-admin-page">

      {/* HEADER */}

      <div className="sermon-admin-heading">

        <div>

          <span>
            CONTENT MANAGEMENT
          </span>

          <h2>
            Sermons
          </h2>

          <p>
            Add, update and manage sermon
            messages published on the website.
          </p>

        </div>

        <Link
          to="/media-admin/sermons/add"
          className="sermon-admin-add-btn"
        >
          + Add Sermon
        </Link>

      </div>


      {/* TOOLBAR */}

      <div className="sermon-admin-toolbar">

        <div className="sermon-admin-search">

          <input
            type="text"
            placeholder="Search sermons..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

        </div>

        <div className="sermon-admin-total">

          <span>
            Total Sermons
          </span>

          <strong>
            {sermons.length}
          </strong>

        </div>

      </div>


      {/* ERROR */}

      {error && (
        <div className="sermon-admin-error">
          {error}
        </div>
      )}


      {/* TABLE */}

      <div className="sermon-admin-table-wrapper">

        {loading ? (

          <div className="sermon-admin-loading">
            Loading sermons...
          </div>

        ) : filteredSermons.length > 0 ? (

          <table className="sermon-admin-table">

            <thead>
              <tr>
                <th>Sermon</th>
                <th>Preacher</th>
                <th>Scripture</th>
                <th>Series</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredSermons.map((sermon) => (

                <tr key={sermon.id}>

                  <td>

                    <div className="sermon-admin-sermon">

                      <div className="sermon-admin-thumb">

                        {getImage(sermon) ? (

                          <img
                            src={getImage(sermon)}
                            alt={sermon.title}
                          />

                        ) : (

                          <span>
                            No Image
                          </span>

                        )}

                      </div>

                      <div>

                        <strong>
                          {sermon.title}
                        </strong>

                        <span>
                          {sermon.slug}
                        </span>

                      </div>

                    </div>

                  </td>


                  <td>
                    {sermon.preacher || "-"}
                  </td>


                  <td>
                    {sermon.scripture || "-"}
                  </td>


                  <td>
                    {
                      sermon.series_name ||
                      sermon.series ||
                      "-"
                    }
                  </td>


                  <td>
                    {
                      sermon.sermon_date ||
                      sermon.date ||
                      "-"
                    }
                  </td>


                  <td>

                    <span
                      className={
                        sermon.is_published === false
                          ? "sermon-status draft"
                          : "sermon-status published"
                      }
                    >
                      {
                        sermon.is_published === false
                          ? "Draft"
                          : "Published"
                      }
                    </span>

                  </td>


                  <td>

                    <div className="sermon-admin-actions">

                      <Link
                        to={`/sermons/${sermon.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sermon-action view"
                      >
                        View
                      </Link>


                      <Link
                        to={`/media-admin/sermons/${sermon.slug}/edit`}
                        className="sermon-action edit"
                      >
                        Edit
                      </Link>


                      <button
                        type="button"
                        className="sermon-action delete"
                        disabled={deletingId === sermon.id}
                        onClick={() =>
                          deleteSermon(sermon)
                        }
                      >
                        {
                          deletingId === sermon.id
                            ? "Deleting..."
                            : "Delete"
                        }
                      </button>

                    </div>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        ) : (

          <div className="sermon-admin-empty">

            <h3>
              No sermons found
            </h3>

            <p>
              Add your first sermon or try
              another search.
            </p>

            <Link
              to="/media-admin/sermons/add"
            >
              Add Sermon
            </Link>

          </div>

        )}

      </div>

    </div>
  );
};


export default SermonAdmin;
