import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

let envLoaded = false;

function loadRootEnv() {
  if (envLoaded) {
    return;
  }
  envLoaded = true;

  let currentDir = process.cwd();
  while (true) {
    const envPath = path.join(currentDir, ".env");
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false });
      return;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return;
    }
    currentDir = parentDir;
  }
}

export function getRequiredEnv(name) {
  loadRootEnv();
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is missing`);
  }

  return value;
}

export function getOptionalEnv(name, fallback = "") {
  loadRootEnv();
  const value = process.env[name];
  return value === undefined || value === "" ? fallback : value;
}

export function getDatabaseConfig() {
  return {
    databaseUrl: getRequiredEnv("DATABASE_URL"),
    embeddingDim: resolveEmbeddingConfig().dimension
  };
}

export function getModelConfig() {
  const availableProviders = parseEnabledChatProviders();
  const defaultChatProvider = getOptionalEnv("CHAT_PROVIDER", getOptionalEnv("DEFAULT_CHAT_PROVIDER", availableProviders[0] || "openai"));
  const activeChatModel = getOptionalEnv("CHAT_MODEL", "");

  return {
    openAiApiKey: getOptionalEnv("OPENAI_API_KEY", ""),
    openAiBaseUrl: getOptionalEnv("OPENAI_BASE_URL", "https://api.openai.com/v1"),
    anthropicApiKey: getOptionalEnv("ANTHROPIC_API_KEY", ""),
    anthropicBaseUrl: getOptionalEnv("ANTHROPIC_BASE_URL", "https://api.anthropic.com"),
    geminiApiKey: getOptionalEnv("GEMINI_API_KEY", ""),
    geminiBaseUrl: getOptionalEnv("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com"),
    deepseekApiKey: getOptionalEnv("DEEPSEEK_API_KEY", ""),
    deepseekBaseUrl: getOptionalEnv("DEEPSEEK_BASE_URL", "https://api.deepseek.com"),
    dashscopeApiKey: getOptionalEnv("DASHSCOPE_API_KEY", ""),
    dashscopeBaseUrl: getOptionalEnv("DASHSCOPE_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1"),
    chatProvider: defaultChatProvider,
    chatModel: activeChatModel,
    openAiChatModel: getOptionalEnv("OPENAI_CHAT_MODEL", "gpt-4o-mini"),
    claudeChatModel: getOptionalEnv("CLAUDE_CHAT_MODEL", "claude-3-5-sonnet-latest"),
    geminiChatModel: getOptionalEnv("GEMINI_CHAT_MODEL", "gemini-2.0-flash"),
    deepseekChatModel: getOptionalEnv("DEEPSEEK_CHAT_MODEL", "deepseek-chat"),
    qwenChatModel: getOptionalEnv("QWEN_CHAT_MODEL", "qwen-plus"),
    embeddingProvider: getOptionalEnv("EMBEDDING_PROVIDER", "openai"),
    embeddingModel: getOptionalEnv("EMBEDDING_MODEL", "text-embedding-3-small"),
    embeddingDim: Number.parseInt(getOptionalEnv("EMBEDDING_DIM", "1536"), 10),
    availableChatProviders: availableProviders,
    defaultChatProvider
  };
}

export function getAppConfig() {
  return {
    assistantName: getOptionalEnv("ASSISTANT_NAME", "OpenSiteChat"),
    assistantWelcomeMessage: getOptionalEnv("ASSISTANT_WELCOME_MESSAGE", "Ask me anything about this site."),
    fallbackMessage: getOptionalEnv("FALLBACK_MESSAGE", "I don't know based on the current knowledge base."),
    topK: Number.parseInt(getOptionalEnv("TOP_K", "3"), 10),
    maxOutputTokens: Number.parseInt(getOptionalEnv("MAX_OUTPUT_TOKENS", "300"), 10),
    ragStrictJson: getOptionalEnv("RAG_STRICT_JSON", "false").toLowerCase() === "true",
    retrievalMinScore: getOptionalEnv("RETRIEVAL_MIN_SCORE", "")
  };
}

export function getConfig() {
  return {
    ...getDatabaseConfig(),
    ...getModelConfig(),
    ...getAppConfig()
  };
}

export function getPublicConfig() {
  const appConfig = getAppConfig();
  const modelConfig = getModelConfig();
  const embeddingConfig = resolveEmbeddingConfig();
  const configuredProviders = getConfiguredChatProviders();
  const defaultProvider =
    configuredProviders.find((provider) => provider.id === modelConfig.defaultChatProvider) || configuredProviders[0];

  return {
    assistantName: appConfig.assistantName,
    assistantWelcomeMessage: appConfig.assistantWelcomeMessage,
    embeddingProvider: embeddingConfig.provider,
    embeddingModel: embeddingConfig.model,
    embeddingSource: embeddingConfig.source,
    availableChatProviders: configuredProviders.map((provider) => ({
      id: provider.id,
      label: provider.label,
      model: provider.model
    })),
    defaultChatProvider: defaultProvider?.id || modelConfig.defaultChatProvider,
    defaultChatModel: defaultProvider?.model || resolveChatProvider(modelConfig.defaultChatProvider).model
  };
}

export function normalizeWhitespace(text) {
  return text.replace(/\s+/g, " ").trim();
}

export async function toContentHash(text) {
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function splitIntoChunks(text, options = {}) {
  const maxLength = options.maxLength || 900;
  const overlap = options.overlap || 120;
  const cleanText = text.trim();

  if (!cleanText) {
    return [];
  }

  const segments = cleanText.split(/\n\s*\n/).map((segment) => segment.trim()).filter(Boolean);
  const chunks = [];
  let buffer = "";

  for (const segment of segments) {
    if (!buffer) {
      buffer = segment;
      continue;
    }

    if (`${buffer}\n\n${segment}`.length <= maxLength) {
      buffer = `${buffer}\n\n${segment}`;
      continue;
    }

    chunks.push(buffer);
    const tail = buffer.slice(Math.max(0, buffer.length - overlap));
    buffer = `${tail}\n\n${segment}`.slice(0, maxLength);
  }

  if (buffer) {
    chunks.push(buffer);
  }

  return chunks;
}

export function parseMaybeJson(text) {
  try {
    return { value: JSON.parse(text), parseError: false };
  } catch {
    return { value: null, parseError: true };
  }
}

export function resolveChatProvider(providerId) {
  const modelConfig = getModelConfig();
  const configuredProviders = getConfiguredChatProviders();
  const configuredProviderIds = configuredProviders.map((provider) => provider.id);
  const requestedProvider = modelConfig.availableChatProviders.find((provider) => provider === providerId);
  const selectedProvider =
    configuredProviderIds.find((provider) => provider === requestedProvider) ||
    configuredProviderIds.find((provider) => provider === modelConfig.defaultChatProvider) ||
    configuredProviderIds[0] ||
    modelConfig.defaultChatProvider;

  const providerDefinition = resolveChatProviderDefinition(selectedProvider, modelConfig);
  if (!providerDefinition) {
    throw new Error(`Unsupported chat provider: ${selectedProvider}`);
  }
  return providerDefinition;
}

export function resolveEmbeddingConfig() {
  const modelConfig = getModelConfig();
  const provider = modelConfig.embeddingProvider;
  if (provider === "openai") {
    return {
      provider: "openai",
      model: modelConfig.embeddingModel || "text-embedding-3-small",
      baseUrl: modelConfig.openAiBaseUrl,
      apiKeyEnv: "OPENAI_API_KEY",
      dimension: modelConfig.embeddingDim || 1536,
      source: "explicit"
    };
  }
  if (provider === "qwen") {
    return {
      provider: "openai_compatible",
      model: modelConfig.embeddingModel || "text-embedding-v4",
      baseUrl: modelConfig.dashscopeBaseUrl,
      apiKeyEnv: "DASHSCOPE_API_KEY",
      dimension: modelConfig.embeddingDim || 1024,
      source: "explicit"
    };
  }
  if (provider === "gemini") {
    return {
      provider: "gemini",
      model: modelConfig.embeddingModel || "text-embedding-004",
      baseUrl: modelConfig.geminiBaseUrl,
      apiKeyEnv: "GEMINI_API_KEY",
      dimension: modelConfig.embeddingDim || 768,
      source: "explicit"
    };
  }
  throw new Error(`Unsupported EMBEDDING_PROVIDER: ${provider}. Use one of: openai, qwen, gemini.`);
}

function parseEnabledChatProviders() {
  const raw = getOptionalEnv("ENABLED_CHAT_PROVIDERS", "openai,claude,gemini,deepseek,qwen");
  const providers = raw
    .split(",")
    .map((provider) => provider.trim())
    .filter(Boolean);

  if (providers.length === 0) {
    throw new Error("ENABLED_CHAT_PROVIDERS must contain at least one provider");
  }

  return providers;
}

function getProviderLabel(provider) {
  switch (provider) {
    case "openai":
      return "GPT-4o mini";
    case "claude":
      return "Claude 3.5 Sonnet";
    case "gemini":
      return "Gemini 2.0 Flash";
    case "deepseek":
      return "DeepSeek Chat";
    case "qwen":
      return "Qwen Plus";
    default:
      return provider;
  }
}

function getConfiguredChatProviders() {
  const modelConfig = getModelConfig();
  return modelConfig.availableChatProviders
    .map((provider) => resolveChatProviderDefinition(provider, modelConfig))
    .filter((provider) => provider && getOptionalEnv(provider.apiKeyEnv, ""));
}

function resolveChatProviderDefinition(provider, modelConfig) {
  const modelOverride = modelConfig.chatModel;
  switch (provider) {
    case "openai":
      return {
        id: "openai",
        label: "GPT-4o mini",
        provider: "openai",
        model: modelOverride || modelConfig.openAiChatModel,
        baseUrl: modelConfig.openAiBaseUrl,
        apiKeyEnv: "OPENAI_API_KEY"
      };
    case "claude":
      return {
        id: "claude",
        label: "Claude 3.5 Sonnet",
        provider: "anthropic",
        model: modelOverride || modelConfig.claudeChatModel,
        baseUrl: modelConfig.anthropicBaseUrl,
        apiKeyEnv: "ANTHROPIC_API_KEY"
      };
    case "gemini":
      return {
        id: "gemini",
        label: "Gemini 2.0 Flash",
        provider: "gemini",
        model: modelOverride || modelConfig.geminiChatModel,
        baseUrl: modelConfig.geminiBaseUrl,
        apiKeyEnv: "GEMINI_API_KEY"
      };
    case "deepseek":
      return {
        id: "deepseek",
        label: "DeepSeek Chat",
        provider: "openai_compatible",
        model: modelOverride || modelConfig.deepseekChatModel,
        baseUrl: modelConfig.deepseekBaseUrl,
        apiKeyEnv: "DEEPSEEK_API_KEY"
      };
    case "qwen":
      return {
        id: "qwen",
        label: "Qwen Plus",
        provider: "openai_compatible",
        model: modelOverride || modelConfig.qwenChatModel,
        baseUrl: modelConfig.dashscopeBaseUrl,
        apiKeyEnv: "DASHSCOPE_API_KEY"
      };
    default:
      return null;
  }
}
