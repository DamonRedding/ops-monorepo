import { useEffect, useState } from "react";

// The browser talks only to the app's own server (/api/*). It holds no keys and has no way to dial, send,
// publish or pay. Until the server is given its read-only Retell key (and always in AI Studio) the data is synthetic.
type Agent = { id: string; name: string; voice: string; published: boolean; updatedAt: string };
type AgentsResponse = { source?: "retell" | "synthetic"; agents?: Agent[]; error?: string };

export default function App() {
  const [data, setData] = useState<AgentsResponse | null>(null);

  useEffect(() => {
    fetch("/api/agents")
      .then((r) => r.json())
      .then(setData)
      .catch((e: Error) => setData({ error: e.message }));
  }, []);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 760, margin: "2rem auto", padding: "0 16px" }}>
      <h1>Voice ops console</h1>
      <p>Read-only. Agents and gate status; calls are placed by the owner, outside this app.</p>
      {!data && <p>Loading agents…</p>}
      {data?.error && <p role="alert">Couldn't load agents: {data.error}</p>}
      {data?.agents && (
        <>
          <p>Source: <strong>{data.source === "synthetic" ? "synthetic demo data" : "Retell (read-only)"}</strong></p>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr><th align="left">Agent</th><th align="left">Voice</th><th align="left">Published</th><th align="left">Updated</th></tr>
            </thead>
            <tbody>
              {data.agents.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td><td>{a.voice}</td><td>{a.published ? "yes" : "draft"}</td><td>{a.updatedAt.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}
