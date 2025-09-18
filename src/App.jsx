import { useEffect, useState } from "react";
import axios from "axios";
import echo from "./echo";

const App = () => {
  const type = process.env.REACT_APP_TYPE; // e.g. "defect"
  const typeId = process.env.REACT_APP_TYPE_ID; // e.g. uuid

  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");

  // Subscribe to real-time events
  useEffect(() => {
    const channelName = `commentable.${type}.${typeId}`;
    const channel = echo.private(channelName);

    console.log("🔔 Subscribing to:", channelName);

    channel.subscribed(() => console.log("✅ Subscribed to channel!"));
    channel.error((err) => console.error("❌ Subscription error", err));

    channel.listen(".TestCommentCreated", (data) => {
      console.log("📩 New Comment:", data);
      setComments((prev) => [data, ...prev]); // prepend new comment
    });

    channel.listen(".TestCommentUpdated", (data) => {
      console.log("✏️ Updated Comment:", data);
      setComments((prev) => prev.map((c) => (c.id === data.id ? data : c)));
    });

    return () => {
      echo.leave(channelName);
    };
  }, [type, typeId]);

  // Add a comment via API
  const addComment = async () => {
    if (!newComment.trim()) return;
    try {
      await axios.post(
        `${process.env.REACT_APP_API_URL}/projects/9e65fe57-428a-482d-ab94-dbb93af01b84/test-comments`,
        {
          content: newComment,
          commentable_type: type,
          commentable_id: typeId,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.REACT_APP_API_TOKEN}`, // if auth needed
          },
        }
      );
      setNewComment(""); // clear input
    } catch (err) {
      console.error("❌ Error adding comment", err);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>💬 Comments</h1>

      {/* Add new comment */}
      <div style={{ marginBottom: "15px" }}>
        <textarea
          rows="3"
          style={{ width: "100%", padding: "8px" }}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment..."
        />
        <button onClick={addComment} style={{ marginTop: "5px" }}>
          Add Comment
        </button>
      </div>

      {/* Display comments */}
      <div>
        {comments.length === 0 && <p>No comments yet.</p>}
        {comments.map((c) => (
          <div
            key={c.id}
            style={{
              border: "1px solid #ccc",
              borderRadius: "6px",
              padding: "10px",
              marginBottom: "10px",
            }}
          >
            <div>
              <strong>{c.creator?.name ?? "Unknown"}</strong> (
              {c.creator?.email})
            </div>
            {/* Render HTML content safely */}
            <div dangerouslySetInnerHTML={{ __html: c.content }} />
            <small>🕒 {new Date(c.created_at).toLocaleString()}</small>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;
