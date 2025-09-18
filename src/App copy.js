import { useEffect, useState, useCallback, useRef } from "react";
import echo from "./echo";

function App() {
  const [comments, setComments] = useState([]);
  const [connectionState, setConnectionState] = useState("idle");
  const [error, setError] = useState(null);

  const channelRef = useRef(null);
  const timeoutRef = useRef(null);

  // Config from env
  const config = {
    type: process.env.REACT_APP_TYPE,
    id: process.env.REACT_APP_TYPE_ID,
    subscriptionDelay: 500,
    events: ["TestCommentCreated", "TestCommentUpdated"],
  };

  const channelName = `commentable.${config.type}.${config.id}`;

  // --- Handlers ---
  const handleCommentCreated = useCallback((data) => {
    console.log("🎉 Comment Created:", data);
    setComments((prev) => [
      ...prev,
      { ...data, receivedAt: new Date().toISOString() },
    ]);
  }, []);

  const handleCommentUpdated = useCallback((data) => {
    console.log("✏️ Comment Updated:", data);
    setComments((prev) =>
      prev.map((c) => (c.id === data.id ? { ...c, ...data } : c))
    );
  }, []);

  const handleConnectionError = useCallback((err) => {
    console.error("❌ Connection error:", err);
    setConnectionState("error");
    setError(err.message || "Connection failed");
  }, []);

  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (channelRef.current) {
      console.log("🚪 Leaving channel:", channelName);
      try {
        echo.leave(channelName);
      } catch (err) {
        console.warn("Warning: Error leaving channel:", err);
      }
      channelRef.current = null;
    }
  }, [channelName]);

  const subscribe = useCallback(() => {
    setConnectionState("connecting");
    setError(null);

    timeoutRef.current = setTimeout(() => {
      try {
        console.log("🔎 Subscribing to:", channelName);

        const channel = echo.private(channelName);
        channelRef.current = channel;

        // Listen to events
        channel.listen("TestCommentCreated", handleCommentCreated);
        channel.listen("TestCommentUpdated", handleCommentUpdated);

        // Subscription callback
        if (channel.subscribed) {
          channel.subscribed(() => {
            console.log("✅ Successfully subscribed to:", channelName);
            setConnectionState("connected");
          });
        } else {
          setConnectionState("connected"); // fallback
        }

        if (channel.error) {
          channel.error(handleConnectionError);
        }
      } catch (err) {
        handleConnectionError(err);
      }
    }, config.subscriptionDelay);
  }, [
    channelName,
    config.subscriptionDelay,
    handleCommentCreated,
    handleCommentUpdated,
    handleConnectionError,
  ]);

  const reconnect = useCallback(() => {
    cleanup();
    setTimeout(subscribe, 1000); // Wait 1s before reconnecting
  }, [cleanup, subscribe]);

  useEffect(() => {
    subscribe();
    return cleanup;
  }, [subscribe, cleanup]);

  const clearComments = () => setComments([]);

  const getStatusColor = () => {
    switch (connectionState) {
      case "connected":
        return "#22c55e";
      case "connecting":
        return "#f59e0b";
      case "error":
        return "#ef4444";
      default:
        return "#6b7280";
    }
  };

  const getStatusText = () => {
    switch (connectionState) {
      case "connected":
        return "🟢 Connected";
      case "connecting":
        return "🟡 Connecting...";
      case "error":
        return "🔴 Error";
      default:
        return "⚪ Idle";
    }
  };

  return (
    <div
      style={{
        padding: "2rem",
        fontFamily: "system-ui, -apple-system, sans-serif",
        maxWidth: "800px",
        margin: "0 auto",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
          paddingBottom: "1rem",
          borderBottom: "1px solid #e5e7eb",
        }}
      >
        <h1 style={{ margin: 0, color: "#1f2937" }}>Echo Listener Dashboard</h1>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <span
            style={{
              color: getStatusColor(),
              fontWeight: "600",
              fontSize: "0.875rem",
            }}
          >
            {getStatusText()}
          </span>
          {connectionState === "error" && (
            <button
              onClick={reconnect}
              style={{
                padding: "0.5rem 1rem",
                backgroundColor: "#3b82f6",
                color: "white",
                border: "none",
                borderRadius: "0.375rem",
                cursor: "pointer",
                fontSize: "0.875rem",
                fontWeight: "500",
              }}
            >
              Reconnect
            </button>
          )}
        </div>
      </div>

      {/* Configuration Info */}
      <div
        style={{
          backgroundColor: "#f9fafb",
          padding: "1rem",
          borderRadius: "0.5rem",
          marginBottom: "1.5rem",
          fontSize: "0.875rem",
        }}
      >
        <strong>Listening on:</strong> {channelName}
        <br />
        <strong>Events:</strong> {config.events.join(", ")}
        <br />
        <strong>Delay:</strong> {config.subscriptionDelay}ms
      </div>

      {/* Error Display */}
      {error && (
        <div
          style={{
            backgroundColor: "#fee2e2",
            border: "1px solid #fecaca",
            color: "#dc2626",
            padding: "1rem",
            borderRadius: "0.5rem",
            marginBottom: "1.5rem",
          }}
        >
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Comments Section */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1rem",
        }}
      >
        <h2 style={{ margin: 0, color: "#374151" }}>
          Comments ({comments.length})
        </h2>
        {comments.length > 0 && (
          <button
            onClick={clearComments}
            style={{
              padding: "0.5rem 1rem",
              backgroundColor: "#6b7280",
              color: "white",
              border: "none",
              borderRadius: "0.375rem",
              cursor: "pointer",
              fontSize: "0.875rem",
            }}
          >
            Clear All
          </button>
        )}
      </div>

      {comments.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "3rem",
            color: "#6b7280",
            backgroundColor: "#f9fafb",
            borderRadius: "0.5rem",
            border: "2px dashed #d1d5db",
          }}
        >
          <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>💬</div>
          <p style={{ margin: 0, fontSize: "1.125rem", fontWeight: "500" }}>
            No comments yet...
          </p>
          <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
            Waiting for events
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {comments.map((comment, index) => (
            <div
              key={comment.id || index}
              style={{
                backgroundColor: "white",
                border: "1px solid #e5e7eb",
                borderRadius: "0.5rem",
                padding: "1.5rem",
                boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)",
              }}
            >
              {/* Comment Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "1rem",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      marginBottom: "0.25rem",
                    }}
                  >
                    <div
                      style={{
                        width: "2rem",
                        height: "2rem",
                        borderRadius: "50%",
                        backgroundColor: "#3b82f6",
                        color: "white",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "0.875rem",
                        fontWeight: "600",
                      }}
                    >
                      {comment.creator?.name?.charAt(0).toUpperCase() || "U"}
                    </div>
                    <div>
                      <div style={{ fontWeight: "600", color: "#1f2937" }}>
                        {comment.creator?.name || "Unknown User"}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                        {comment.creator?.email}
                      </div>
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "#9ca3af",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {comment.created_at
                      ? new Date(comment.created_at).toLocaleString()
                      : ""}
                  </div>
                  {comment.receivedAt && (
                    <div style={{ fontSize: "0.75rem", color: "#22c55e" }}>
                      Received:{" "}
                      {new Date(comment.receivedAt).toLocaleTimeString()}
                    </div>
                  )}
                </div>
              </div>

              {/* Comment Content */}
              <div style={{ marginBottom: "1rem" }}>
                <div
                  style={{
                    backgroundColor: "#f9fafb",
                    padding: "1rem",
                    borderRadius: "0.375rem",
                    border: "1px solid #e5e7eb",
                  }}
                  dangerouslySetInnerHTML={{ __html: comment.content }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
