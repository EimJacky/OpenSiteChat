"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const defaultWelcomeMessage = "\u4f60\u597d\uff0c\u6211\u53ef\u4ee5\u57fa\u4e8e\u7f51\u7ad9\u77e5\u8bc6\u5e93\u56de\u7b54\u95ee\u9898\uff0c\u5e76\u9644\u4e0a\u6765\u6e90\u3002";
const defaultAssistantName = "AI Assistant";
const conversationStorageKey = "opensitechat:lastConversationId";

const starterPrompts = [
  "\u8fd9\u4e2a\u52a9\u624b\u80fd\u505a\u4ec0\u4e48\uff1f",
  "\u5982\u4f55\u628a\u5b83\u63a5\u5165\u6211\u7684\u7f51\u7ad9\uff1f",
  "\u77e5\u8bc6\u5e93\u91cc\u73b0\u5728\u6709\u4ec0\u4e48\u5185\u5bb9\uff1f",
  "\u56de\u7b54\u91cc\u7684\u6765\u6e90\u662f\u600e\u4e48\u751f\u6210\u7684\uff1f"
];

const ui = {
  eyebrow: "\u7f51\u7ad9 AI \u52a9\u624b",
  newConversation: "\u65b0\u5efa\u4f1a\u8bdd",
  history: "\u5386\u53f2\u4f1a\u8bdd",
  more: "\u66f4\u591a",
  whatIsThis: "\u8fd9\u662f\u4ec0\u4e48\uff1f",
  dockWindow: "\u7a97\u53e3\u5438\u9644",
  fullscreen: "\u5168\u5c4f",
  settings: "\u8bbe\u7f6e",
  settingsTitle: "\u52a9\u624b\u8bbe\u7f6e",
  settingsSub: "\u8c03\u6574\u5f53\u524d\u4f1a\u8bdd\u4f7f\u7528\u7684\u6a21\u578b\u4e0e\u7b54\u9898\u98ce\u683c\u3002",
  currentModel: "\u5f53\u524d\u6a21\u578b",
  answerMode: "\u56de\u7b54\u6a21\u5f0f",
  groundedMode: "\u57fa\u4e8e\u77e5\u8bc6\u5e93",
  providerHelp: "\u4f18\u5148\u9009\u62e9\u4f60\u60f3\u8981\u7684\u804a\u5929\u6a21\u578b\uff0c\u56de\u7b54\u4ecd\u4f1a\u5c3d\u91cf\u9644\u4e0a\u53ef\u6838\u67e5\u6765\u6e90\u3002",
  close: "\u5173\u95ed",
  recentConversations: "\u6700\u8fd1\u4f1a\u8bdd",
  refresh: "\u5237\u65b0",
  noHistory: "\u6682\u65e0\u5386\u53f2\u4f1a\u8bdd",
  deleteConversation: "\u5220\u9664\u4f1a\u8bdd",
  deleteConfirm: "\u786e\u8ba4\u5220\u9664\u8fd9\u6761\u4f1a\u8bdd\uff1f\u5220\u9664\u540e\u65e0\u6cd5\u6062\u590d\u3002",
  controls: "\u529f\u80fd\u8bf4\u660e",
  controlsItems: [
    "+ \u5f00\u542f\u65b0\u4f1a\u8bdd",
    "\u65f6\u949f \u67e5\u770b\u5386\u53f2\u4f1a\u8bdd",
    "\u66f4\u591a \u6253\u5f00\u9762\u677f/\u5168\u5c4f/\u8bbe\u7f6e/\u5e2e\u52a9",
    "X \u5173\u95ed\u7a97\u53e3"
  ],
  provider: "\u6a21\u578b",
  heroTitle: "\u95ee\u4ea7\u54c1\u3001\u6587\u6863\u6216\u89c4\u5219\u95ee\u9898",
  heroSub: "\u6211\u4f1a\u5c3d\u91cf\u57fa\u4e8e\u7ad9\u70b9\u77e5\u8bc6\u5e93\u8fdb\u884c\u56de\u7b54\uff0c\u5e76\u5728\u53ef\u7528\u65f6\u9644\u4e0a\u6765\u6e90\u4f9b\u4f60\u6838\u67e5\u3002",
  grounded: "\u57fa\u4e8e\u7ad9\u70b9\u77e5\u8bc6\u56de\u7b54",
  defaultProvider: "\u9ed8\u8ba4\u6a21\u578b",
  ready: "\u5df2\u5c31\u7eea",
  quickPrompts: "\u5feb\u901f\u63d0\u95ee",
  quickPromptsHint: "\u4ece\u8fd9\u4e9b\u95ee\u9898\u5f00\u59cb\uff0c\u4e5f\u53ef\u4ee5\u76f4\u63a5\u8f93\u5165\u4f60\u7684\u95ee\u9898\u3002",
  sources: "\u53c2\u8003\u6765\u6e90",
  sourcePrefix: "\u6765\u6e90\uff1a",
  thinking: "\u601d\u8003\u4e2d...",
  inputPlaceholder: "\u8bf7\u8f93\u5165\u95ee\u9898\uff08Shift+Enter \u6362\u884c\uff09",
  sendMessage: "\u53d1\u9001\u6d88\u606f",
  loading: "\u52a0\u8f7d\u4e2d...",
  aiDisclaimer: "AI \u751f\u6210\u5185\u5bb9\u4ec5\u4f9b\u53c2\u8003\uff0c\u8bf7\u4ee5\u5b9e\u9645\u4e1a\u52a1\u89c4\u5219\u4e0e\u5b98\u65b9\u4fe1\u606f\u4e3a\u51c6\u3002"
};

export function WidgetClient() {
  const menuRef = useRef(null);
  const [assistantName, setAssistantName] = useState(defaultAssistantName);
  const [welcomeMessage, setWelcomeMessage] = useState(defaultWelcomeMessage);
  const [availableProviders, setAvailableProviders] = useState([]);
  const [selectedProviderId, setSelectedProviderId] = useState("");
  const [messages, setMessages] = useState([initialWelcomeMessage(defaultWelcomeMessage)]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState(null);
  const [conversationList, setConversationList] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canSend = useMemo(() => input.trim().length > 0 && !loading, [input, loading]);
  const selectedProvider = useMemo(
    () => availableProviders.find((provider) => provider.id === selectedProviderId) || null,
    [availableProviders, selectedProviderId]
  );
  const showStarterCards = messages.length <= 1 && !loading;
  const activeConversationId = conversationId;

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      try {
        const [configResponse, listResponse] = await Promise.all([
          fetch("/api/config", { cache: "no-store" }),
          fetch("/api/conversations?limit=30", { cache: "no-store" })
        ]);
        const configData = await configResponse.json();
        const listData = await listResponse.json();
        if (cancelled) return;

        const nextAssistantName = configData.assistantName || defaultAssistantName;
        const nextWelcome = configData.assistantWelcomeMessage || defaultWelcomeMessage;
        const providers = configData.availableChatProviders || [];
        const defaultProviderId = configData.defaultChatProvider || providers?.[0]?.id || "";
        const historyItems = listResponse.ok ? listData.conversations || [] : [];

        setAssistantName(nextAssistantName);
        setWelcomeMessage(nextWelcome);
        setAvailableProviders(providers);
        setSelectedProviderId(defaultProviderId);
        setConversationList(historyItems);
        setMessages([initialWelcomeMessage(nextWelcome)]);

        const savedConversationId = safeReadStorage(conversationStorageKey);
        if (savedConversationId && historyItems.some((item) => item.id === savedConversationId)) {
          await selectConversation(savedConversationId, nextWelcome);
        }
      } catch {
        if (!cancelled) setMessages([initialWelcomeMessage(defaultWelcomeMessage)]);
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (conversationId) safeWriteStorage(conversationStorageKey, conversationId);
    else safeRemoveStorage(conversationStorageKey);
  }, [conversationId]);

  useEffect(() => {
    if (isFullscreen) setHistoryOpen(false);
  }, [isFullscreen]);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!menuOpen) return;
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setHelpOpen(false);
        setSettingsOpen(false);
        setHistoryOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    function handleModeMessage(event) {
      if (!event?.data || event.data.source !== "opensitechat-host" || event.data.type !== "window_mode") {
        return;
      }
      setIsFullscreen(event.data.mode === "fullscreen");
    }
    window.addEventListener("message", handleModeMessage);
    return () => window.removeEventListener("message", handleModeMessage);
  }, []);

  async function refreshConversationList() {
    try {
      const response = await fetch("/api/conversations?limit=30");
      const data = await response.json();
      if (response.ok) setConversationList(data.conversations || []);
    } catch {
      // ignore
    }
  }

  async function handleDeleteConversation(id) {
    if (!id) return;
    const ok = window.confirm(ui.deleteConfirm);
    if (!ok) return;
    try {
      const response = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok || !data.deleted) {
        throw new Error(data.error || "Delete failed");
      }
      if (conversationId === id) {
        setConversationId(null);
        setMessages([initialWelcomeMessage(welcomeMessage)]);
      }
      await refreshConversationList();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Delete failed");
    }
  }

  async function selectConversation(id, welcomeOverride = welcomeMessage) {
    if (!id || loading) return;
    setLoadingHistory(true);
    setError("");
    try {
      const response = await fetch(`/api/conversations/${id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to load conversation");

      const loadedMessages = Array.isArray(data.messages)
        ? data.messages.map((item) => ({
            id: item.id,
            role: item.role,
            content: item.content,
            sources: Array.isArray(item.sources) ? item.sources : []
          }))
        : [];
      setConversationId(id);
      setMessages(loadedMessages.length > 0 ? loadedMessages : [initialWelcomeMessage(welcomeOverride)]);
      setHistoryOpen(false);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Failed to load conversation");
    } finally {
      setLoadingHistory(false);
    }
  }

  async function submitMessage(rawMessage) {
    const trimmed = rawMessage.trim();
    if (!trimmed || loading) return;

    const userMessage = { id: `user-${Date.now()}`, role: "user", content: trimmed, sources: [] };
    const assistantDraftId = `assistant-${Date.now()}`;
    setMessages((current) => [...current, userMessage, { id: assistantDraftId, role: "assistant", content: "Connecting...", sources: [] }]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage.content, conversationId, providerId: selectedProviderId || null, stream: true })
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Chat request failed");
      }

      await readChatStream(response, (event) => {
        if (event.type === "status") {
          const statusText = getStatusText(event.label);
          setMessages((current) =>
            current.map((message) => (message.id === assistantDraftId ? { ...message, content: statusText, sources: event.sources || message.sources || [] } : message))
          );
        }
        if (event.type === "answer_delta") {
          setMessages((current) =>
            current.map((message) =>
              message.id === assistantDraftId
                ? {
                    ...message,
                    content:
                      message.content === "Connecting..." ||
                      message.content === "Searching the knowledge base..." ||
                      message.content === "Found relevant content. Writing the answer..." ||
                      message.content === "Thinking..." ||
                      message.content === "Working..."
                        ? event.delta
                        : `${message.content}${event.delta}`
                  }
                : message
            )
          );
        }
        if (event.type === "answer") {
          setMessages((current) => current.map((message) => (message.id === assistantDraftId ? { ...message, content: event.answer, sources: event.sources || [] } : message)));
        }
        if (event.type === "done" && event.result) {
          const nextConversationId = event.result.conversationId || conversationId;
          setConversationId(nextConversationId);
          setMessages((current) =>
            current.map((message) =>
              message.id === assistantDraftId
                ? { ...message, id: event.result.messageId || message.id, content: event.result.answer, sources: event.result.sources || [] }
                : message
            )
          );
          void refreshConversationList();
        }
        if (event.type === "error") throw new Error(event.error || "Chat request failed");
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
      setMessages((current) => current.filter((message) => message.id !== assistantDraftId));
    } finally {
      setLoading(false);
    }
  }

  function resetConversation() {
    setConversationId(null);
    setError("");
    setHistoryOpen(false);
    setSettingsOpen(false);
    setHelpOpen(false);
    setMenuOpen(false);
    setMessages([initialWelcomeMessage(welcomeMessage)]);
  }

  function postHostMessage(action) {
    window.parent?.postMessage({ source: "opensitechat", action }, "*");
  }

  function toggleHistoryPanel() {
    setHistoryOpen((value) => !value);
    setSettingsOpen(false);
    setHelpOpen(false);
    setMenuOpen(false);
  }

  function toggleHelpPanel() {
    setHelpOpen((value) => !value);
    setSettingsOpen(false);
    setHistoryOpen(false);
    setMenuOpen(false);
  }

  function toggleSettingsPanel() {
    setSettingsOpen((value) => !value);
    setHelpOpen(false);
    setHistoryOpen(false);
    setMenuOpen(false);
  }

  return (
    <main style={shellStyle}>
      <div style={headerStickyShellStyle}>
        <div style={accentBarStyle} />
        <header style={headerStyle}>
          <div style={brandRowStyle}>
            <div style={brandGlyphStyle}>
              <SparklesIcon />
            </div>
            <div style={brandTextWrapStyle}>
              <div style={eyebrowStyle}>{ui.eyebrow}</div>
              <strong style={brandNameStyle}>{assistantName}</strong>
              <div style={brandSupportStyle}>{ui.grounded}</div>
            </div>
          </div>
          <div style={toolbarStyle}>
            <ToolButton title={ui.newConversation} onClick={resetConversation}>
              <PlusIcon />
            </ToolButton>
            <ToolButton title={ui.history} active={historyOpen} onClick={toggleHistoryPanel}>
              <ClockIcon />
            </ToolButton>
            <div style={menuWrapStyle} ref={menuRef}>
              <ToolButton title={ui.more} active={menuOpen} onClick={() => setMenuOpen((value) => !value)}>
                <MoreIcon />
              </ToolButton>
              {menuOpen ? (
                <div style={menuStyle}>
                  <button
                    type="button"
                    style={menuItemStyle(helpOpen)}
                    onClick={() => {
                      toggleHelpPanel();
                    }}
                  >
                    <InfoIcon />
                    {ui.whatIsThis}
                  </button>
                  <button
                    type="button"
                    style={menuItemStyle(false)}
                    onClick={() => {
                      postHostMessage("dock");
                      setMenuOpen(false);
                    }}
                  >
                    <PanelIcon />
                    {ui.dockWindow}
                  </button>
                  <button
                    type="button"
                    style={menuItemStyle(false)}
                    onClick={() => {
                      postHostMessage("fullscreen");
                      setMenuOpen(false);
                    }}
                  >
                    <ExpandIcon />
                    {ui.fullscreen}
                  </button>
                  <button
                    type="button"
                    style={menuItemStyle(settingsOpen)}
                    onClick={() => {
                      toggleSettingsPanel();
                    }}
                  >
                    <CogIcon />
                    {ui.settings}
                  </button>
                  <button
                    type="button"
                    style={menuItemStyle(false, true)}
                    onClick={() => {
                      postHostMessage("close");
                      setMenuOpen(false);
                    }}
                  >
                    <CloseIcon />
                    {ui.close}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>
      </div>

      <div style={scrollAreaStyle}>
        <div style={contentLayoutStyle(isFullscreen)}>
          <div style={mainContentStyle}>
        {historyOpen ? (
          <section style={historyPanelStyle}>
            <div style={historyPanelHeaderStyle}>
              <strong style={{ fontSize: 13, color: "#0f172a" }}>{ui.recentConversations}</strong>
              <button type="button" style={historyRefreshStyle} onClick={() => void refreshConversationList()}>
                {ui.refresh}
              </button>
            </div>
            <div style={historyListStyle}>
              {loadingHistory ? <p style={historyHintStyle}>{ui.loading}</p> : null}
              {!loadingHistory && conversationList.length === 0 ? <p style={historyHintStyle}>{ui.noHistory}</p> : null}
              {!loadingHistory
                ? conversationList.map((item) => (
                    <div key={item.id} style={historyRowStyle}>
                      <button type="button" style={historyItemStyle(item.id === activeConversationId)} onClick={() => void selectConversation(item.id)}>
                        <span style={historyItemTitleStyle}>{clip(item.title || "New conversation", 58)}</span>
                        <span style={historyItemMetaStyle}>{formatTime(item.lastMessageAt || item.createdAt)}</span>
                      </button>
                      <button
                        type="button"
                        style={deleteHistoryButtonStyle}
                        title={ui.deleteConversation}
                        aria-label={ui.deleteConversation}
                        onClick={() => void handleDeleteConversation(item.id)}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  ))
                : null}
            </div>
          </section>
        ) : null}

        {helpOpen ? (
          <section style={helpPanelStyle}>
            <div style={helpTitleStyle}>{ui.controls}</div>
            <div style={helpListStyle}>
              {ui.controlsItems.map((item) => (
                <div key={item}>{item}</div>
              ))}
            </div>
          </section>
        ) : null}

        {settingsOpen ? (
          <section style={settingsPanelStyle}>
            <div style={settingsHeaderStyle}>
              <div>
                <div style={settingsTitleStyle}>{ui.settingsTitle}</div>
                <p style={settingsSubStyle}>{ui.settingsSub}</p>
              </div>
              <div style={settingsStatusWrapStyle}>
                <div style={settingsStatusCardStyle}>
                  <span style={settingsStatusLabelStyle}>{ui.currentModel}</span>
                  <strong style={settingsStatusValueStyle}>{selectedProvider?.label || ui.defaultProvider}</strong>
                </div>
                <div style={settingsStatusCardStyle}>
                  <span style={settingsStatusLabelStyle}>{ui.answerMode}</span>
                  <strong style={settingsStatusValueStyle}>{ui.groundedMode}</strong>
                </div>
              </div>
            </div>

            <div style={settingsControlCardStyle}>
              <label style={modelLabelStyle}>
                <span style={modelLabelTextStyle}>{ui.provider}</span>
                <select value={selectedProviderId} onChange={(event) => setSelectedProviderId(event.target.value)} style={selectStyle}>
                  {availableProviders.length === 0 ? <option value="">Default</option> : null}
                  {availableProviders.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.label}
                    </option>
                  ))}
                </select>
              </label>
              <p style={settingsHelpStyle}>{ui.providerHelp}</p>
            </div>
          </section>
        ) : null}

        <section style={heroStyle}>
          <div style={heroKickerStyle}>{assistantName}</div>
          <h1 style={heroHeadingStyle}>{ui.heroTitle}</h1>
          <p style={heroSubTextStyle}>{ui.heroSub}</p>
          <div style={chipRowStyle}>
            <div style={pillStyle(true)}>{selectedProvider?.label || ui.defaultProvider}</div>
            <div style={pillStyle(false)}>{selectedProvider?.model || ui.ready}</div>
          </div>
        </section>

        {showStarterCards ? (
          <section style={starterGridStyle}>
            <PromptCard title={ui.quickPrompts} subtitle={ui.quickPromptsHint} items={starterPrompts} onSelect={submitMessage} />
          </section>
        ) : null}

        <section style={messagesStyle}>
          {messages.map((message) => (
            <article
              key={message.id}
              style={{
                ...bubbleStyle,
                alignSelf: message.role === "user" ? "flex-end" : "flex-start",
                background: message.role === "user" ? "linear-gradient(135deg, #334155 0%, #475569 100%)" : "#ffffff",
                color: message.role === "user" ? "#ffffff" : "#111827",
                border: message.role === "user" ? "none" : "1px solid rgba(148, 163, 184, 0.18)"
              }}
            >
              <div style={messageContentStyle}>{message.content}</div>
              {message.sources?.length > 0 ? (
                <div style={sourcesStyle}>
                  <div style={sourcesLabelStyle}>{ui.sources}</div>
                  {message.sources.map((source, index) => (
                    <a key={`${source.url || source.title}-${index}`} href={source.url || "#"} target={source.url ? "_blank" : undefined} rel={source.url ? "noreferrer" : undefined} style={sourceChipStyle}>
                      {ui.sourcePrefix} {source.title}
                    </a>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
          {loading ? <div style={loadingStyle}>{ui.thinking}</div> : null}
        </section>
          </div>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submitMessage(input);
        }}
        style={formShellStyle}
      >
        <div style={formStyle}>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (canSend) void submitMessage(input);
              }
            }}
            placeholder={ui.inputPlaceholder}
            rows={3}
            style={textareaStyle}
          />
          <button type="submit" disabled={!canSend} style={buttonStyle(canSend)} aria-label={ui.sendMessage}>
            <SendIcon />
          </button>
        </div>
        <p style={disclaimerStyle}>{ui.aiDisclaimer}</p>
      </form>

      {error ? <p style={errorStyle}>{error}</p> : null}
    </main>
  );
}

function ToolButton({ title, onClick, active = false, children }) {
  const [hovered, setHovered] = useState(false);
  return (
    <span style={toolButtonWrapStyle}>
      <button
        type="button"
        style={toolButtonStyle(active)}
        onClick={onClick}
        title=""
        aria-label={title}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {children}
      </button>
      <span style={{ ...toolTooltipStyle, opacity: hovered ? 1 : 0 }}>{title}</span>
    </span>
  );
}

function PromptCard({ title, subtitle, items, onSelect, badge }) {
  return (
    <div style={promptCardStyle}>
      <div style={promptCardHeaderStyle}>
        <strong style={{ color: "#0f172a" }}>{title}</strong>
        {badge ? <span style={promptBadgeStyle}>{badge}</span> : null}
      </div>
      {subtitle ? <p style={promptHintStyle}>{subtitle}</p> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((item) => (
          <button key={item} type="button" onClick={() => void onSelect(item)} style={promptButtonStyle}>
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}

async function readChatStream(response, onEvent) {
  if (!response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) if (line.trim()) onEvent(JSON.parse(line));
  }
  if (buffer.trim()) onEvent(JSON.parse(buffer));
}

function getStatusText(label) {
  if (label === "connecting") return "\u8fde\u63a5\u4e2d...";
  if (label === "searching") return "\u6b63\u5728\u68c0\u7d22\u77e5\u8bc6\u5e93...";
  if (label === "answering") return "\u5df2\u627e\u5230\u76f8\u5173\u5185\u5bb9\uff0c\u6b63\u5728\u751f\u6210\u56de\u7b54...";
  if (label === "thinking") return "\u601d\u8003\u4e2d...";
  return "\u5904\u7406\u4e2d...";
}

function safeReadStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeWriteStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {}
}
function safeRemoveStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

function initialWelcomeMessage(message) {
  return { id: "welcome", role: "assistant", content: message, sources: [] };
}
function formatTime(input) {
  if (!input) return "";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString();
}
function clip(text, max) {
  if (!text || text.length <= max) return text || "";
  return `${text.slice(0, max - 1)}...`;
}

function Icon({ children }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}
const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </Icon>
);
const ClockIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v5l3 2" />
  </Icon>
);
const PanelIcon = () => (
  <Icon>
    <rect x="4" y="5" width="16" height="14" rx="2" />
    <path d="M9 5v14" />
  </Icon>
);
const ExpandIcon = () => (
  <Icon>
    <path d="M8 4H4v4" />
    <path d="M16 4h4v4" />
    <path d="M20 16v4h-4" />
    <path d="M4 16v4h4" />
  </Icon>
);
const CogIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.5 1z" />
  </Icon>
);
const CloseIcon = () => (
  <Icon>
    <path d="m6 6 12 12" />
    <path d="M18 6 6 18" />
  </Icon>
);
const SendIcon = () => (
  <Icon>
    <path d="m22 2-7 20-4-9-9-4Z" />
    <path d="M22 2 11 13" />
  </Icon>
);
const SparklesIcon = () => (
  <Icon>
    <path d="M12 3v6" />
    <path d="M12 15v6" />
    <path d="M3 12h6" />
    <path d="M15 12h6" />
  </Icon>
);
const InfoIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 10v7" />
    <circle cx="12" cy="7" r="1" />
  </Icon>
);
const TrashIcon = () => (
  <Icon>
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M7 6l1 14h8l1-14" />
    <path d="M10 10v7" />
    <path d="M14 10v7" />
  </Icon>
);
const MoreIcon = () => (
  <Icon>
    <circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none" />
  </Icon>
);

const shellStyle = {
  display: "flex",
  flexDirection: "column",
  minHeight: "100vh",
  height: "100vh",
  overflow: "hidden",
  background: "linear-gradient(180deg, #f5f2ea 0%, #f2eee6 100%)"
};
const headerStickyShellStyle = { position: "sticky", top: 0, zIndex: 30, background: "rgba(252,249,243,0.92)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(23,33,29,0.08)" };
const scrollAreaStyle = { flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", WebkitOverflowScrolling: "touch", paddingBottom: 8 };
const contentLayoutStyle = (fullscreen) => ({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: 12,
  alignItems: "start",
  padding: fullscreen ? "10px 12px 0" : "0"
});
const mainContentStyle = { minWidth: 0, width: "100%" };
const accentBarStyle = { height: 2, background: "linear-gradient(90deg, #1f7a6b 0%, #125246 100%)" };
const headerStyle = { padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, position: "relative" };
const brandRowStyle = { display: "flex", gap: 10, alignItems: "center", minWidth: 0, flex: 1 };
const brandTextWrapStyle = { minWidth: 0, overflow: "hidden" };
const brandGlyphStyle = { width: 34, height: 34, borderRadius: 12, display: "grid", placeItems: "center", color: "#f7faf8", background: "linear-gradient(135deg, #1f7a6b 0%, #125246 100%)" };
const eyebrowStyle = { fontSize: 11, color: "#1f7a6b", marginBottom: 2, fontWeight: 600 };
const brandNameStyle = {
  fontSize: 16,
  color: "#17211d",
  lineHeight: 1.1,
  display: "block",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  maxWidth: 170
};
const brandSupportStyle = { marginTop: 3, fontSize: 11, color: "#7a8781", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 180 };
const toolbarStyle = { display: "flex", gap: 6, alignItems: "center", flexShrink: 0 };
const menuWrapStyle = { position: "relative", display: "inline-flex" };
const toolButtonWrapStyle = { position: "relative", display: "inline-flex" };
const toolTooltipStyle = {
  position: "absolute",
  left: "50%",
  transform: "translateX(-50%)",
  top: 36,
  fontSize: 11,
  lineHeight: 1,
  color: "#fff",
  background: "rgba(15,23,42,0.92)",
  borderRadius: 6,
  padding: "7px 9px",
  whiteSpace: "nowrap",
  pointerEvents: "none",
  boxShadow: "0 6px 16px rgba(15,23,42,0.25)",
  transition: "opacity 100ms ease"
};
const toolButtonStyle = (active) => ({
  width: 30,
  height: 30,
  border: active ? "1px solid rgba(31,122,107,0.32)" : "1px solid rgba(23,33,29,0.10)",
  borderRadius: 8,
  background: active ? "rgba(31,122,107,0.12)" : "rgba(255,255,255,0.72)",
  color: active ? "#125246" : "#5c6a65",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)"
});
const menuStyle = {
  position: "absolute",
  right: 0,
  top: 38,
  zIndex: 60,
  minWidth: 180,
  padding: 8,
  borderRadius: 14,
  border: "1px solid rgba(23,33,29,0.1)",
  background: "rgba(255,253,248,0.98)",
  boxShadow: "0 18px 40px rgba(17,29,24,0.14)",
  display: "flex",
  flexDirection: "column",
  gap: 4,
  animation: "menu-in 140ms ease"
};
const menuItemStyle = (active, danger = false) => ({
  display: "flex",
  alignItems: "center",
  gap: 10,
  width: "100%",
  border: "none",
  background: active ? "rgba(31,122,107,0.1)" : "transparent",
  color: danger ? "#b42318" : "#17211d",
  borderRadius: 10,
  padding: "10px 12px",
  textAlign: "left",
  cursor: "pointer"
});
const historyPanelStyle = { margin: "8px 16px 0", padding: 12, background: "rgba(255,253,248,0.96)", border: "1px solid rgba(23,33,29,0.08)", borderRadius: 18, boxShadow: "0 18px 40px rgba(17,29,24,0.06)" };
const historyPanelHeaderStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 };
const historyRefreshStyle = { border: "1px solid rgba(23,33,29,0.1)", background: "#fff", borderRadius: 999, padding: "6px 10px", fontSize: 12, cursor: "pointer", color: "#304540" };
const historyListStyle = { display: "flex", flexDirection: "column", gap: 7, maxHeight: 170, overflowY: "auto" };
const historyRowStyle = { display: "grid", gridTemplateColumns: "1fr auto", gap: 6, alignItems: "center" };
const historyHintStyle = { margin: 0, fontSize: 12, color: "#5c6a65" };
const historyItemStyle = (active) => ({ textAlign: "left", border: active ? "1px solid rgba(31,122,107,0.24)" : "1px solid rgba(23,33,29,0.08)", background: active ? "rgba(31,122,107,0.08)" : "rgba(255,255,255,0.74)", borderRadius: 12, padding: "10px 12px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 });
const historyItemTitleStyle = { fontSize: 12, color: "#17211d" };
const historyItemMetaStyle = { fontSize: 11, color: "#7a8781", whiteSpace: "nowrap" };
const deleteHistoryButtonStyle = {
  width: 30,
  height: 30,
  border: "1px solid rgba(180,35,24,0.18)",
  borderRadius: 10,
  background: "rgba(255,255,255,0.74)",
  color: "#b42318",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer"
};
const settingsPanelStyle = {
  margin: "8px 16px 0",
  padding: 14,
  display: "flex",
  flexDirection: "column",
  gap: 14,
  background: "rgba(255,253,248,0.94)",
  border: "1px solid rgba(23,33,29,0.08)",
  borderRadius: 18,
  boxShadow: "0 18px 40px rgba(17,29,24,0.06)"
};
const settingsHeaderStyle = { display: "flex", flexDirection: "column", gap: 12 };
const settingsTitleStyle = { fontSize: 15, fontWeight: 700, color: "#17211d" };
const settingsSubStyle = { margin: "6px 0 0", fontSize: 12, lineHeight: 1.55, color: "#5c6a65", maxWidth: 560 };
const settingsStatusWrapStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 };
const settingsStatusCardStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  padding: "12px 13px",
  borderRadius: 14,
  background: "rgba(255,255,255,0.72)",
  border: "1px solid rgba(23,33,29,0.08)"
};
const settingsStatusLabelStyle = { fontSize: 11, color: "#7a8781", letterSpacing: "0.08em", textTransform: "uppercase" };
const settingsStatusValueStyle = { fontSize: 14, color: "#17211d", lineHeight: 1.35 };
const settingsControlCardStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 10,
  padding: 14,
  borderRadius: 16,
  background: "linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(250,247,241,0.92) 100%)",
  border: "1px solid rgba(23,33,29,0.08)"
};
const helpPanelStyle = { margin: "8px 16px 0", padding: 12, background: "rgba(255,253,248,0.9)", border: "1px solid rgba(23,33,29,0.08)", borderRadius: 16, boxShadow: "0 18px 40px rgba(17,29,24,0.06)" };
const helpTitleStyle = { fontSize: 12, color: "#5c6a65", marginBottom: 8 };
const helpListStyle = { display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "#17211d", lineHeight: 1.55 };
const modelLabelStyle = { display: "flex", flexDirection: "column", gap: 8, minWidth: 150 };
const modelLabelTextStyle = { fontSize: 12, color: "#5c6a65" };
const selectStyle = { borderRadius: 14, border: "1px solid rgba(23,33,29,0.12)", padding: "12px 14px", font: "inherit", background: "#fff", color: "#17211d", boxShadow: "inset 0 1px 2px rgba(17,29,24,0.03)" };
const settingsHelpStyle = { margin: 0, fontSize: 12, lineHeight: 1.6, color: "#6b7872" };
const heroStyle = { padding: "12px 16px 12px" };
const heroKickerStyle = { fontSize: 12, color: "#1f7a6b", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 };
const heroHeadingStyle = { margin: 0, fontSize: 22, lineHeight: 1.18, color: "#17211d", maxWidth: 520 };
const heroSubTextStyle = { margin: "8px 0 0", fontSize: 13, lineHeight: 1.62, color: "#5c6a65", maxWidth: 560 };
const chipRowStyle = { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 };
const pillStyle = (primary) => ({ display: "inline-flex", alignItems: "center", borderRadius: 999, padding: "8px 12px", fontSize: 12, border: primary ? "none" : "1px solid rgba(23,33,29,0.08)", background: primary ? "#1b3832" : "rgba(255,255,255,0.78)", color: primary ? "#fff" : "#17211d" });
const starterGridStyle = { display: "block", padding: "8px 16px 6px" };
const promptCardStyle = { background: "rgba(255,253,248,0.92)", border: "1px solid rgba(23,33,29,0.08)", borderRadius: 18, padding: 14, boxShadow: "0 18px 40px rgba(17,29,24,0.05)" };
const promptCardHeaderStyle = { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 };
const promptHintStyle = { margin: "-2px 0 12px", fontSize: 12, color: "#7a8781", lineHeight: 1.5 };
const promptBadgeStyle = { color: "#94a3b8", fontSize: 12 };
const promptButtonStyle = { border: "1px solid rgba(23,33,29,0.08)", background: "rgba(255,255,255,0.7)", borderRadius: 12, textAlign: "left", padding: "10px 12px", fontSize: 13, lineHeight: 1.5, color: "#17211d", cursor: "pointer" };
const messagesStyle = { display: "flex", flexDirection: "column", gap: 12, padding: "14px 16px 20px", background: "linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(246,241,233,0.72) 100%)", borderTop: "1px solid rgba(23,33,29,0.06)", minHeight: 0 };
const bubbleStyle = { maxWidth: "min(92%, 760px)", borderRadius: 18, padding: "13px 14px", boxShadow: "0 16px 30px rgba(17,29,24,0.04)" };
const messageContentStyle = {
  whiteSpace: "pre-wrap",
  lineHeight: 1.6,
  overflowWrap: "anywhere",
  wordBreak: "break-word"
};
const sourcesStyle = { display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap", alignItems: "center" };
const sourcesLabelStyle = { fontSize: 11, color: "#7a8781", letterSpacing: "0.08em", textTransform: "uppercase", width: "100%" };
const sourceChipStyle = { display: "inline-flex", padding: "6px 10px", borderRadius: 999, background: "rgba(31,122,107,0.08)", color: "#125246", fontSize: 11, textDecoration: "none" };
const loadingStyle = { color: "#5c6a65", fontSize: 14, padding: "2px 4px" };
const formShellStyle = { position: "sticky", bottom: 0, zIndex: 20, padding: "0 14px 12px", background: "linear-gradient(180deg, rgba(242,238,230,0.12) 0%, rgba(242,238,230,0.88) 32%, rgba(242,238,230,0.98) 100%)", backdropFilter: "blur(10px)" };
const formStyle = { position: "relative", border: "1px solid rgba(23,33,29,0.12)", borderRadius: 18, background: "rgba(255,253,248,0.96)", boxShadow: "0 18px 40px rgba(17,29,24,0.08)", padding: 10 };
const textareaStyle = { width: "100%", resize: "none", borderRadius: 12, border: "none", padding: "10px 54px 10px 10px", minHeight: 72, font: "inherit", background: "transparent", outline: "none", color: "#17211d" };
const buttonStyle = (enabled) => ({ position: "absolute", right: 12, bottom: 12, width: 38, height: 38, border: "none", borderRadius: 12, background: enabled ? "linear-gradient(135deg,#1f7a6b 0%,#125246 100%)" : "#c8d1cb", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: enabled ? "pointer" : "not-allowed", boxShadow: enabled ? "0 14px 30px rgba(18,82,70,0.22)" : "none" });
const errorStyle = { margin: 0, padding: "0 16px 12px", color: "#b91c1c", fontSize: 13 };
const disclaimerStyle = {
  margin: "6px 2px 0",
  fontSize: 11,
  lineHeight: 1.45,
  color: "#8a9791",
  textAlign: "center"
};
