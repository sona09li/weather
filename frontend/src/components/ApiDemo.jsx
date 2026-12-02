import { useState } from "react";
import { ArrowDownToLine, Send } from "lucide-react";

async function submitDemoPost(method, title, body) {
  const response = await fetch(`/api/demo/posts${method === "PUT" ? "/1" : ""}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, body }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The demo request failed.");
  return result;
}

export default function ApiDemo() {
  const [title, setTitle] = useState("A sunny day");
  const [body, setBody] = useState("Learning how POST and PUT requests work.");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function send(method) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await submitDemoPost(method, title, body);
      setMessage(`${result.message} Demo post ID: ${result.post.id}.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="api-demo">
      <p className="eyebrow">LEARN THE BASICS</p>
      <h3>Try a demo request</h3>
      <p className="demo-description">JSONPlaceholder is a free test service. These demo posts are not permanently saved.</p>
      <label className="demo-label" htmlFor="demo-title">Post title</label>
      <input id="demo-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} />
      <label className="demo-label" htmlFor="demo-body">Message</label>
      <textarea id="demo-body" value={body} onChange={(event) => setBody(event.target.value)} maxLength={500} rows={3} />
      <div className="demo-actions">
        <button type="button" onClick={() => send("POST")} disabled={busy}><Send size={13} /> {busy ? "Sending..." : "POST new"}</button>
        <button type="button" onClick={() => send("PUT")} disabled={busy}><ArrowDownToLine size={13} /> {busy ? "Sending..." : "PUT update"}</button>
      </div>
      {message && <p className="demo-feedback" role="status">{message}</p>}
      {error && <p className="demo-feedback demo-error" role="alert">{error}</p>}
    </section>
  );
}
