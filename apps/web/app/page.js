import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "56px 24px 96px" }}>
      <p style={{ margin: 0, color: "#475569", fontSize: 14 }}>OpenSiteChat P0</p>
      <h1 style={{ margin: "8px 0 16px", fontSize: 48, lineHeight: 1.1 }}>Embeddable website AI assistant</h1>
      <p style={{ fontSize: 18, lineHeight: 1.6, color: "#334155", maxWidth: 720 }}>
        Import Markdown, TXT, or a single page URL, then drop a floating AI assistant into any site with one script tag.
      </p>

      <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
        <Link href="/widget" style={buttonStyle(true)}>
          Open widget
        </Link>
        <a href="/widget.js" style={buttonStyle(false)}>
          Open embed script
        </a>
        <a href="/api/health" style={buttonStyle(false)}>
          Health check
        </a>
      </div>

      <section style={cardStyle}>
        <h2 style={headingStyle}>Embed snippet</h2>
        <pre style={preStyle}>{`<script
  src="http://localhost:3000/widget.js"
  data-title="AI Assistant"
></script>`}</pre>
      </section>

      <section style={cardStyle}>
        <h2 style={headingStyle}>Quick start</h2>
        <pre style={preStyle}>{`cp .env.example .env
npm install
docker compose up -d
npm run db:migrate
npm run ingest:file -- examples/knowledge/faq.md
npm run dev`}</pre>
      </section>

      <section style={cardStyle}>
        <h2 style={headingStyle}>What P0 includes</h2>
        <ul style={{ paddingLeft: 20, lineHeight: 1.8 }}>
          <li>floating script-based widget launcher</li>
          <li>iframe-powered chat panel</li>
          <li>CLI ingest for Markdown/TXT and one URL</li>
          <li>OpenAI-compatible chat and embeddings</li>
          <li>Postgres + pgvector</li>
          <li>Server-generated source citations</li>
        </ul>
      </section>
    </main>
  );
}

function buttonStyle(primary) {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "12px 16px",
    borderRadius: 10,
    textDecoration: "none",
    border: primary ? "1px solid #111827" : "1px solid #cbd5e1",
    background: primary ? "#111827" : "#fff",
    color: primary ? "#fff" : "#111827",
    minWidth: 132
  };
}

const cardStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 24,
  marginTop: 24
};

const headingStyle = {
  margin: "0 0 12px",
  fontSize: 22
};

const preStyle = {
  margin: 0,
  padding: 16,
  background: "#0f172a",
  color: "#e2e8f0",
  borderRadius: 10,
  overflowX: "auto"
};
