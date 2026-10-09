import { useEffect, useMemo, useState } from "react";
import api from "../api/axiosInstance";
import "../css/adminAiPostingCenter.css";

const currentDate = new Date();

const AdminAiPostingCenter = () => {
  const [clients, setClients] = useState([]);
  const [posts, setPosts] = useState([]);

  const [selectedClientId, setSelectedClientId] = useState("");
  const [year, setYear] = useState(String(currentDate.getFullYear()));
  const [month, setMonth] = useState(String(currentDate.getMonth() + 1));

  const [generatedPost, setGeneratedPost] = useState(null);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState("");

  const [message, setMessage] = useState("");
  const [isLoadingClients, setIsLoadingClients] = useState(false);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [isGeneratingContent, setIsGeneratingContent] = useState(false);
  const [isGeneratingPoster, setIsGeneratingPoster] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const [sourceData, setSourceData] = useState(null);

  const selectedClient = useMemo(() => {
    return clients.find((item) => item.clientId === selectedClientId) || null;
  }, [clients, selectedClientId]);

  const getPostStatusLabel = (status) => {
    if (status === "content_generated") return "Content Generated";
    if (status === "poster_generated") return "Poster Generated";
    if (status === "google_processing") return "Google Pending";
    if (status === "posted_to_google") return "Live on Google";
    if (status === "google_rejected") return "Rejected by Google";
    if (status === "failed") return "Failed";

    return status || "-";
  };

  const canRefreshGoogleStatus = (post) => {
    return (
      !!post?.googlePost?.postName &&
      ["google_processing", "posted_to_google", "google_rejected"].includes(
        post.status
      )
    );
  };

  const formatDateTime = (value) => {
    if (!value) return "-";
    return new Date(value).toLocaleString("en-IN");
  };

  useEffect(() => {
    loadEligibleClients();
  }, []);

  const loadEligibleClients = async () => {
    try {
      setIsLoadingClients(true);
      setMessage("");

      const res = await api.get("/admin/ai-poster-eligible-clients");

      const eligibleClients = res.data.clients || [];
      setClients(eligibleClients);

      if (eligibleClients.length > 0) {
        const firstClientId = eligibleClients[0].clientId;

        setSelectedClientId(firstClientId);
        await loadGeneratedPosts(firstClientId);
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to load eligible clients"
      );
    } finally {
      setIsLoadingClients(false);
    }
  };

  const loadGeneratedPosts = async (clientId) => {
    if (!clientId) {
      setPosts([]);
      return;
    }

    try {
      setIsLoadingPosts(true);

      const res = await api.get("/ai/generated-posts", {
        params: {
          clientId,
          limit: 30,
        },
      });

      setPosts(res.data.posts || []);
    } catch (error) {
      setPosts([]);
      setMessage(
        error.response?.data?.message || "Failed to load generated posts"
      );
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const generateContent = async () => {
    if (!selectedClientId) {
      setMessage("Please select a client first");
      return;
    }

    try {
      setIsGeneratingContent(true);
      setMessage("");
      setPosterPreviewUrl("");
      setGeneratedPost(null);
      setSourceData(null);

      const res = await api.post("/ai/generate-gbp-content", {
        clientId: selectedClientId,
        postType: "manual",
        year: Number(year),
        month: Number(month),
      });

      setGeneratedPost(res.data.generatedPost);
      setSourceData(res.data.aiSourceData || null);
      setMessage("AI content generated successfully");

      await loadGeneratedPosts(selectedClientId);
    } catch (error) {
      setMessage(
        error.response?.data?.reason ||
        error.response?.data?.message ||
        "Failed to generate AI content"
      );
    } finally {
      setIsGeneratingContent(false);
    }
  };

  const generatePoster = async () => {
    if (!generatedPost?._id) {
      setMessage("Generate content first before creating poster");
      return;
    }

    try {
      setIsGeneratingPoster(true);
      setMessage("");

      const res = await api.post(
        `/ai/generated-posts/${generatedPost._id}/generate-poster`
      );

      setGeneratedPost(res.data.generatedPost);
      setPosterPreviewUrl(`${res.data.posterUrl}?v=${Date.now()}`);
      setMessage("Poster generated successfully");

      await loadGeneratedPosts(selectedClientId);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to generate poster"
      );
    } finally {
      setIsGeneratingPoster(false);
    }
  };

  const publishToGoogle = async () => {
    if (!generatedPost?._id) {
      setMessage("Select or generate a post first");
      return;
    }

    if (!generatedPost.poster?.publicUrl) {
      setMessage("Generate poster first before publishing to Google");
      return;
    }

    const confirmPublish = window.confirm(
      "Are you sure you want to publish this post to Google Business Profile?"
    );

    if (!confirmPublish) return;

    try {
      setIsPublishing(true);
      setMessage("");

      const res = await api.post(
        `/google/generated-posts/${generatedPost._id}/publish`
      );

      setGeneratedPost(res.data.generatedPost);
      setMessage(res.data.message || "Post submitted to Google Business Profile");

      await loadGeneratedPosts(selectedClientId);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Failed to publish post to Google Business Profile"
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const refreshGooglePostStatus = async (postId) => {
    if (!postId) {
      setMessage("Post ID is missing");
      return;
    }

    try {
      setIsRefreshingStatus(true);
      setMessage("");

      const res = await api.get(`/google/generated-posts/${postId}/status`);

      setGeneratedPost(res.data.generatedPost);
      setMessage(res.data.message || "Google post status refreshed");

      await loadGeneratedPosts(selectedClientId);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to refresh Google post status"
      );
    } finally {
      setIsRefreshingStatus(false);
    }
  };

  const selectOldPost = (post) => {
    setGeneratedPost(post);
    setSourceData(null);

    if (post.poster?.publicUrl) {
      setPosterPreviewUrl(`${post.poster.publicUrl}?v=${Date.now()}`);
    } else {
      setPosterPreviewUrl("");
    }
  };

  const content = generatedPost?.content || {};

  return (
    <div className="ai-posting-page">
      <div className="ai-page-header">
        <div>
          <span>AI Posting Center</span>
          <h1>Generate Content & Poster</h1>
          <p>
            Create fresh Google Business Profile content and posters using
            business profile data, monthly keywords, services, and previous post
            history.
          </p>
        </div>

        <button
          type="button"
          className="refresh-btn"
          onClick={() => {
            loadEligibleClients();

            if (selectedClientId) {
              loadGeneratedPosts(selectedClientId);
            }
          }}
        >
          Refresh
        </button>
      </div>

      {message && <div className="ai-message">{message}</div>}

      <div className="ai-main-grid">
        <section className="ai-card">
          <h2>1. Select Business</h2>
          <p>
            Only eligible clients will show here. Client must have GBP
            Optimization, AI Weekly Poster, Auto Posting, and Google Mapping.
          </p>

          <div className="ai-form-grid">
            <div className="ai-field full">
              <label>Eligible Client</label>
              <select
                value={selectedClientId}
                onChange={(e) => {
                  const clientId = e.target.value;

                  setSelectedClientId(clientId);
                  setGeneratedPost(null);
                  setPosterPreviewUrl("");
                  setSourceData(null);
                  setPosts([]);

                  loadGeneratedPosts(clientId);
                }}
              >
                <option value="">
                  {isLoadingClients ? "Loading..." : "Select client"}
                </option>

                {clients.map((client) => (
                  <option key={client.clientId} value={client.clientId}>
                    {client.businessName} - {client.clientId}
                  </option>
                ))}
              </select>
            </div>

            <div className="ai-field">
              <label>Keyword Year</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>

            <div className="ai-field">
              <label>Keyword Month</label>
              <select value={month} onChange={(e) => setMonth(e.target.value)}>
                <option value="1">January</option>
                <option value="2">February</option>
                <option value="3">March</option>
                <option value="4">April</option>
                <option value="5">May</option>
                <option value="6">June</option>
                <option value="7">July</option>
                <option value="8">August</option>
                <option value="9">September</option>
                <option value="10">October</option>
                <option value="11">November</option>
                <option value="12">December</option>
              </select>
            </div>
          </div>

          {selectedClient && (
            <div className="selected-client-box">
              <h3>{selectedClient.businessName}</h3>
              <p>
                {selectedClient.businessCategory || "-"} •{" "}
                {selectedClient.businessLocation || "-"}
              </p>

              <div className="mini-pill-row">
                <span>GBP Optimization</span>
                <span>AI Weekly Poster</span>
                <span>Auto Post Enabled</span>
              </div>
            </div>
          )}

          <div className="ai-action-row">
            <button
              type="button"
              className="primary-ai-btn"
              onClick={generateContent}
              disabled={isGeneratingContent || !selectedClientId}
            >
              {isGeneratingContent ? "Generating..." : "Generate AI Content"}
            </button>

            <button
              type="button"
              className="secondary-ai-btn"
              onClick={generatePoster}
              disabled={isGeneratingPoster || !generatedPost?._id}
            >
              {isGeneratingPoster ? "Creating Poster..." : "Generate Poster"}
            </button>
            <button
              type="button"
              className="publish-ai-btn"
              onClick={publishToGoogle}
              disabled={
                isPublishing ||
                !generatedPost?._id ||
                !generatedPost?.poster?.publicUrl ||
                ["google_processing", "posted_to_google", "google_rejected"].includes(
                  generatedPost?.status
                )
              }
            >
              {isPublishing ? "Publishing..." : "Post to GBP"}
            </button>
          </div>
        </section>

        <section className="ai-card preview-card">
          <h2>2. Poster Preview</h2>

          {posterPreviewUrl ? (
            <>
              <img
                className="poster-preview-img"
                src={posterPreviewUrl}
                alt="Generated poster preview"
              />

              <a
                className="open-poster-link"
                href={posterPreviewUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open Poster
              </a>
            </>
          ) : (
            <div className="empty-preview">
              <p>Poster preview will appear here after generation.</p>
            </div>
          )}
        </section>
      </div>

      {generatedPost && (
        <section className="ai-card">
          <div className="content-preview-header">
            <div>
              <h2>Generated Content</h2>
              <p>
                Review the content before generating poster or posting to GBP.
              </p>
            </div>

            <span className={`status-badge ${generatedPost.status}`}>
              {getPostStatusLabel(generatedPost.status)}
            </span>
          </div>

          {generatedPost.googlePost?.postName && (
            <div className="google-post-status-box">
              <div>
                <span>Google State</span>
                <strong>{generatedPost.googlePost?.state || "-"}</strong>
              </div>

              <div>
                <span>Google Post Name</span>
                <p>{generatedPost.googlePost?.postName || "-"}</p>
              </div>

              <div>
                <span>Last Checked</span>
                <p>{formatDateTime(generatedPost.googlePost?.lastCheckedAt)}</p>
              </div>

              <div className="google-status-actions">
                <button
                  type="button"
                  className="refresh-status-btn"
                  onClick={() => refreshGooglePostStatus(generatedPost._id)}
                  disabled={isRefreshingStatus}
                >
                  {isRefreshingStatus ? "Checking..." : "Refresh Google Status"}
                </button>

                {generatedPost.googlePost?.searchUrl && (
                  <a
                    className="google-post-link"
                    href={generatedPost.googlePost.searchUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open Google Post
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="content-grid">
            <div className="content-block">
              <span>Weekly Theme</span>
              <h3>{content.weeklyTheme || "-"}</h3>
            </div>

            <div className="content-block">
              <span>Layout Type</span>
              <h3>{content.layoutType || "-"}</h3>
            </div>

            <div className="content-block">
              <span>Design Family</span>
              <h3>{content.designFamily || "-"}</h3>
            </div>

            <div className="content-block">
              <span>Layout Template</span>
              <h3>{content.layoutTemplate || "-"}</h3>
            </div>

            <div className="content-block">
              <span>Visual Category</span>
              <h3>{content.visualCategory || "-"}</h3>
            </div>

            <div className="content-block">
              <span>Variant ID</span>
              <h3>{content.variantId || "-"}</h3>
            </div>

            <div className="content-block full">
              <span>Background Scene</span>
              <p>{content.backgroundScene || "-"}</p>
            </div>

            <div className="content-block full">
              <span>Composition Style</span>
              <p>{content.compositionStyle || "-"}</p>
            </div>

            <div className="content-block">
              <span>Visual Scene</span>
              <p>{content.visualScene || "-"}</p>
            </div>

            <div className="content-block">
              <span>Color Palette</span>
              <p>{content.colorPalette || "-"}</p>
            </div>

            <div className="content-block">
              <span>Headline</span>
              <h3>{content.headline || "-"}</h3>
            </div>

            <div className="content-block">
              <span>Poster Text</span>
              <p>{content.posterText || "-"}</p>
            </div>

            <div className="content-block full">
              <span>Poster Subheading</span>
              <p>{content.posterSubheading || "-"}</p>
            </div>

            <div className="content-block full">
              <span>Feature Points</span>

              {content.featurePoints && content.featurePoints.length > 0 ? (
                <ul className="feature-point-list">
                  {content.featurePoints.map((point, index) => (
                    <li key={`${point}-${index}`}>{point}</li>
                  ))}
                </ul>
              ) : (
                <p>-</p>
              )}
            </div>

            <div className="content-block full">
              <span>Caption</span>
              <p>{content.caption || "-"}</p>
            </div>

            <div className="content-block">
              <span>CTA</span>
              <h3>{content.ctaText || "-"}</h3>
            </div>

            <div className="content-block full">
              <span>No Repeat Reason</span>
              <p>{content.noRepeatReason || "-"}</p>
            </div>
          </div>
        </section>
      )}

      {sourceData && (
        <section className="ai-card">
          <h2>AI Source Data Used</h2>

          <div className="source-grid">
            <div>
              <h3>Top Google Keywords Used</h3>
              <ul>
                {(sourceData.topKeywordsUsed || []).map((item) => (
                  <li key={item._id || item.keyword}>
                    {item.keyword} — {item.displayValue || item.impressions}
                  </li>
                ))}

                {(sourceData.topKeywordsUsed || []).length === 0 && (
                  <li>No Google keyword data found for this month.</li>
                )}
              </ul>
            </div>

            <div>
              <h3>Target Keywords</h3>
              <ul>
                {(sourceData.targetKeywordsUsed || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}

                {(sourceData.targetKeywordsUsed || []).length === 0 && (
                  <li>No target keywords added.</li>
                )}
              </ul>
            </div>

            <div>
              <h3>Services Used</h3>
              <ul>
                {(sourceData.servicesUsed || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}

                {(sourceData.servicesUsed || []).length === 0 && (
                  <li>No services added.</li>
                )}
              </ul>
            </div>

            <div>
              <h3>History Checked</h3>
              <p>{sourceData.previousPostsChecked || 0} previous posts checked.</p>
            </div>
          </div>
        </section>
      )}

      <section className="ai-card">
        <h2>Recent Generated Posts</h2>

        <div className="ai-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Business</th>
                <th>Theme</th>
                <th>Status</th>
                <th>Poster</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {isLoadingPosts ? (
                <tr>
                  <td colSpan="6">Loading generated posts...</td>
                </tr>
              ) : posts.length === 0 ? (
                <tr>
                  <td colSpan="6">No generated posts found yet.</td>
                </tr>
              ) : (
                posts.map((post) => (
                  <tr key={post._id}>
                    <td>{new Date(post.createdAt).toLocaleString("en-IN")}</td>
                    <td>{post.businessName}</td>
                    <td>{post.content?.weeklyTheme || "-"}</td>
                    <td>
                      <span className={`status-badge ${post.status}`}>
                        {getPostStatusLabel(post.status)}
                      </span>
                    </td>
                    <td>{post.poster?.publicUrl ? "Generated" : "Not Yet"}</td>
                    <td>
                      <div className="table-action-group">
                        <button
                          type="button"
                          className="table-action-btn"
                          onClick={() => selectOldPost(post)}
                        >
                          View
                        </button>

                        {canRefreshGoogleStatus(post) && (
                          <button
                            type="button"
                            className="table-action-btn refresh-mini-btn"
                            onClick={() => refreshGooglePostStatus(post._id)}
                            disabled={isRefreshingStatus}
                          >
                            Refresh
                          </button>
                        )}

                        {post.googlePost?.searchUrl && (
                          <a
                            className="table-google-link"
                            href={post.googlePost.searchUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Open
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default AdminAiPostingCenter;