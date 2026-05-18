import Link from "next/link";

const workflowSteps = [
  {
    index: "01",
    title: "Ingest knowledge",
    body: "Import markdown, text, or source pages into a searchable knowledge base your assistant can ground on.",
    code: "pnpm ingest:file"
  },
  {
    index: "02",
    title: "Choose your model",
    body: "Configure chat and embeddings separately so you can match provider, latency, and retrieval quality to your stack.",
    code: "CHAT_MODEL=qwen-plus"
  },
  {
    index: "03",
    title: "Embed one script",
    body: "Drop the widget into any site with iframe isolation built in, then let visitors ask questions in place.",
    code: "<script src=\"/widget.js\">"
  }
];

const trustPoints = [
  {
    marker: "01",
    title: "Iframe isolated",
    body: "Keep host pages clean while shipping an assistant that behaves consistently across sites."
  },
  {
    marker: "02",
    title: "Streaming answers",
    body: "Respond progressively so the interface feels alive instead of waiting on a full blocking reply."
  },
  {
    marker: "03",
    title: "Source citation",
    body: "Attach references to grounded answers so users can verify where each response came from."
  }
];

const useCases = [
  {
    eyebrow: "Support teams",
    title: "Reduce repetitive questions without turning your site into a generic chatbot.",
    body: "Turn docs, pricing, policies, and product knowledge into a calm support layer that stays inside your brand surface.",
    bullets: ["Answer product and policy questions on the page", "Preserve source links for trust and escalation", "Keep deployment self-hosted and provider-flexible"]
  },
  {
    eyebrow: "Docs and product sites",
    title: "Give visitors a guided way to explore your knowledge instead of forcing search-first navigation.",
    body: "Use a floating assistant as a second path through documentation, onboarding, or launch content when users need fast orientation.",
    bullets: ["Ground answers in markdown and website content", "Expose recent conversation context across a session", "Ship a live demo and embed flow from the same app"]
  }
];

export default function HomePage() {
  return (
    <main className="site-home">
      <div className="site-topbar site-frame site-animate site-animate--soft">
        <div className="site-brand">
          <div className="site-brand__mark">
            <SparklesMark />
          </div>
          <div>
            <p className="site-brand__eyebrow">Open-source AI for websites</p>
            <h1 className="site-brand__name">OpenSiteChat</h1>
          </div>
        </div>

        <nav className="site-nav" aria-label="Primary">
          <a className="site-nav__link" href="#workflow">
            Workflow
          </a>
          <a className="site-nav__link" href="#embed">
            Embed
          </a>
          <Link className="button button--secondary" href="/widget">
            Live demo
          </Link>
        </nav>
      </div>

      <section className="hero">
        <div className="hero__copy site-frame site-animate">
          <p className="section-heading__eyebrow">Embeddable AI assistant</p>
          <h2 className="hero__title">A grounded AI support layer for modern websites.</h2>
          <p className="hero__body">
            Import your knowledge base, choose a model, and add a source-aware assistant to any site with one script. Built for self-hosted teams who want product-level UX without
            surrendering control.
          </p>

          <div className="hero__actions">
            <Link href="/widget" className="button button--primary">
              Open live widget
            </Link>
            <a href="/widget.js" className="button button--secondary">
              View embed script
            </a>
          </div>

          <div className="hero__meta">
            <span className="hero__pill">Self-hosted runtime</span>
            <span className="hero__pill">RAG source citation</span>
            <span className="hero__pill">Widget + iframe isolation</span>
          </div>
        </div>

        <ProductScenePreview />
      </section>

      <section id="workflow" className="workflow site-animate site-animate--delay-1">
        <SectionHeading
          eyebrow="How it works"
          title="From knowledge ingest to a live assistant in three restrained steps."
          body="The product story should feel immediate: prepare content, configure the model stack, then embed a usable assistant directly into the surface your visitors already know."
        />
        <div className="workflow-grid">
          {workflowSteps.map((step) => (
            <article key={step.index} className="workflow-card site-frame surface-lift">
              <span className="workflow-card__index">{step.index}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
              <code>{step.code}</code>
            </article>
          ))}
        </div>
      </section>

      <section id="embed" className="embed-proof site-animate site-animate--delay-2">
        <article className="embed-snippet surface-lift">
          <p className="section-heading__eyebrow" style={{ color: "rgba(247, 244, 238, 0.78)" }}>
            Embed proof
          </p>
          <h2 className="section-heading__title" style={{ fontSize: "clamp(28px, 4vw, 44px)" }}>
            One script, isolated UI, and citations that travel with the answer.
          </h2>
          <p className="section-heading__body" style={{ color: "rgba(247, 244, 238, 0.74)" }}>
            The embed should feel lightweight to integrate and trustworthy to operate.
          </p>
          <pre>{`<script
  src="https://your-domain/widget.js"
  data-title="AI Assistant"
></script>`}</pre>
        </article>

        <aside className="trust-panel">
          <SectionHeading
            eyebrow="Why it feels reliable"
            title="The UX should communicate engineering confidence, not just model output."
            body="A good support widget is quiet, readable, and easy to trust. These are the product qualities worth surfacing."
          />
          <div className="trust-panel__list">
            {trustPoints.map((point) => (
              <article key={point.marker} className="trust-point site-frame surface-lift">
                <div className="trust-point__marker">{point.marker}</div>
                <div>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </article>
            ))}
          </div>
        </aside>
      </section>

      <section className="use-cases site-animate site-animate--delay-3">
        <SectionHeading
          eyebrow="Use cases"
          title="Built for product surfaces, not generic chatbot landing pages."
          body="OpenSiteChat is strongest when it acts like an extension of the site itself: support layer, docs guide, launch companion, or policy assistant."
        />
        <div className="use-case-grid">
          {useCases.map((useCase) => (
            <article key={useCase.eyebrow} className="use-case site-frame surface-lift">
              <span className="use-case__eyebrow">{useCase.eyebrow}</span>
              <h3>{useCase.title}</h3>
              <p>{useCase.body}</p>
              <ul>
                {useCase.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="final-cta site-animate site-animate--delay-4">
        <article className="cta-panel cta-panel--accent surface-lift">
          <p className="section-heading__eyebrow" style={{ color: "rgba(247, 244, 238, 0.72)" }}>
            Open-source and ready
          </p>
          <h3>Self-hosted, source-aware, and designed to feel like part of your product.</h3>
          <p>Use the demo to feel the interaction model, then move into quick start when you are ready to wire your own knowledge base and provider stack.</p>
          <div className="cta-actions">
            <Link href="/widget" className="button button--secondary" style={{ background: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.18)", color: "#f7f4ee" }}>
              Open widget
            </Link>
            <a href="/api/health" className="button button--secondary" style={{ background: "transparent", borderColor: "rgba(255,255,255,0.2)", color: "#f7f4ee" }}>
              Health check
            </a>
          </div>
        </article>

        <article className="cta-panel cta-panel--plain site-frame surface-lift">
          <p className="section-heading__eyebrow">Quick start</p>
          <h3>Bring up the stack, ingest content, then preview the widget locally.</h3>
          <ul>
            <li>`cp .env.example .env`</li>
            <li>`pnpm install` + `docker compose up -d`</li>
            <li>`pnpm db:migrate` and `pnpm ingest:file examples/knowledge/faq.md`</li>
            <li>`pnpm dev` to open the app and widget preview</li>
          </ul>
        </article>
      </section>
    </main>
  );
}

function ProductScenePreview() {
  return (
    <div className="product-scene hero__visual site-animate site-animate--delay-2">
      <div className="product-scene__browser">
        <div className="product-scene__dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="product-scene__canvas">
          <div className="product-scene__masthead">
            <p className="product-scene__kicker">Product surface preview</p>
            <h3 className="product-scene__headline">Answer docs, pricing, and policy questions without leaving the page.</h3>
          </div>

          <div className="product-scene__deck">
            <div className="product-scene__story">
              <h3>Embedded support that stays inside your site</h3>
              <p>
                The product surface remains calm while the assistant handles orientation, retrieval, and citation. Visitors get guidance in context instead of being pushed into a separate help
                destination.
              </p>
            </div>

            <div className="product-scene__stack">
              <div className="product-scene__card">
                <h3>Grounded answers</h3>
                <p>Use markdown, text, or source pages as knowledge inputs and keep citation attached to the response.</p>
              </div>
              <div className="product-scene__card">
                <h3>Self-hosted control</h3>
                <p>Choose your provider setup and operate the assistant inside your own infrastructure footprint.</p>
              </div>
            </div>
          </div>

          <div className="product-scene__widget">
            <div className="product-scene__widget-top">
              <div className="product-scene__widget-badge">
                <span />
                Live assistant
              </div>
              <div className="hero__pill" style={{ padding: "8px 10px", minHeight: "auto" }}>
                iframe isolated
              </div>
            </div>
            <h3>How do I embed this on my docs site?</h3>
            <p>Drop the widget script into your page, point it at your configured backend, and let the assistant answer from your knowledge base with source links attached.</p>
            <div className="product-scene__sources">
              <span>docs/architecture.md</span>
              <span>faq.md</span>
              <span>pricing.md</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, body }) {
  return (
    <div className="section-heading">
      <p className="section-heading__eyebrow">{eyebrow}</p>
      <h2 className="section-heading__title">{title}</h2>
      {body ? <p className="section-heading__body">{body}</p> : null}
    </div>
  );
}

function SparklesMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2v6" />
      <path d="M12 16v6" />
      <path d="M2 12h6" />
      <path d="M16 12h6" />
      <path d="m6 6 2.5 2.5" />
      <path d="m15.5 15.5 2.5 2.5" />
      <path d="m18 6-2.5 2.5" />
      <path d="m8.5 15.5-2.5 2.5" />
    </svg>
  );
}
