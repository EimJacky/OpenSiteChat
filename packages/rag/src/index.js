import OpenAI from "openai";
import {
  attachAssistantMessageToRetrievalLog,
  createConversation,
  insertMessage,
  insertRetrievalLog,
  retrieveChunks
} from "@opensitechat/db";
import { getConfig, parseMaybeJson, resolveChatProvider, resolveEmbeddingConfig } from "@opensitechat/shared";

function getEmbeddingClient() {
  const config = getConfig();
  const embeddingConfig = resolveEmbeddingConfig();
  const apiKey = getApiKeyForEmbedding(embeddingConfig, {
    openai: config.openAiApiKey,
    gemini: config.geminiApiKey,
    dashscope: config.dashscopeApiKey
  });

  if (["openai", "openai_compatible"].includes(embeddingConfig.provider)) {
    return new OpenAI({
      apiKey,
      baseURL: embeddingConfig.baseUrl || config.openAiBaseUrl
    });
  }

  return null;
}

export async function embedText(text) {
  const embeddingConfig = resolveEmbeddingConfig();
  const client = getEmbeddingClient();
  if (["openai", "openai_compatible"].includes(embeddingConfig.provider)) {
    const response = await client.embeddings.create({
      model: embeddingConfig.model,
      input: text
    });

    return response.data[0].embedding;
  }

  if (embeddingConfig.provider === "gemini") {
    return generateGeminiEmbedding({ text, embeddingConfig });
  }

  throw new Error(`Unsupported embedding provider: ${embeddingConfig.provider}`);
}

export async function chatWithSources({ message, conversationId, providerId, onEvent }) {
  if (!message || typeof message !== "string") {
    throw new Error("message is required");
  }

  const config = getConfig();
  const selectedModel = resolveChatProvider(providerId);
  const embeddingConfig = resolveEmbeddingConfig();
  const emit = (event) => onEvent?.(event);

  console.log("[opensitechat] chat config", {
    chat_provider: selectedModel.id,
    chat_model: selectedModel.model,
    embedding_provider: embeddingConfig.provider,
    embedding_model: embeddingConfig.model,
    embedding_source: embeddingConfig.source
  });

  emit({ type: "status", label: "connecting" });
  const activeConversationId = conversationId || (await createConversation());
  const userMessageId = await insertMessage({
    conversationId: activeConversationId,
    role: "user",
    content: message,
    metadata: {
      requested_provider_id: providerId || null,
      resolved_provider_id: selectedModel.id
    }
  });

  const localGeneralAnswer = getLocalGeneralAnswer(message, config);
  if (localGeneralAnswer) {
    const assistantMessageId = await insertMessage({
      conversationId: activeConversationId,
      role: "assistant",
      content: localGeneralAnswer,
      sources: [],
      metadata: {
        model: selectedModel.model,
        model_id: selectedModel.id,
        provider: selectedModel.provider,
        can_answer: true,
        mode: "general_local",
        parse_error: false
      }
    });

    emit({ type: "answer", answer: localGeneralAnswer, canAnswer: true, sources: [] });
    console.log("[opensitechat] general local reply latencyMs=0");
    return {
      conversationId: activeConversationId,
      messageId: assistantMessageId,
      answer: localGeneralAnswer,
      canAnswer: true,
      sources: []
    };
  }

  if (isGeneralAssistantMessage(message)) {
    emit({ type: "status", label: "thinking" });
    const generalStartedAt = Date.now();
    const rawOutput = await generateChatCompletion({
      selectedModel,
      prompt: buildGeneralAssistantPrompt(message),
      systemPrompt:
        "You are a friendly website AI assistant. Answer general greetings, meta questions, and simple capability questions naturally. Do not invent facts about the website, product, pricing, policies, or imported documents.",
      onDelta: (delta) => emit({ type: "answer_delta", delta }),
      strictJson: false
    });
    const generalLatencyMs = Date.now() - generalStartedAt;
    const answer = rawOutput.trim() || config.fallbackMessage;
    const assistantMessageId = await insertMessage({
      conversationId: activeConversationId,
      role: "assistant",
      content: answer,
      sources: [],
      metadata: {
        model: selectedModel.model,
        model_id: selectedModel.id,
        provider: selectedModel.provider,
        can_answer: true,
        mode: "general",
        chat_latency_ms: generalLatencyMs,
        parse_error: false
      }
    });

    emit({ type: "answer", answer, canAnswer: true, sources: [] });
    console.log(`[opensitechat] general reply latencyMs=${generalLatencyMs}`);
    return {
      conversationId: activeConversationId,
      messageId: assistantMessageId,
      answer,
      canAnswer: true,
      sources: []
    };
  }

  emit({ type: "status", label: "searching" });
  const embeddingStartedAt = Date.now();
  const queryEmbedding = await embedText(message);
  const embeddingLatencyMs = Date.now() - embeddingStartedAt;

  const retrievalStartedAt = Date.now();
  const minScore = config.retrievalMinScore === "" ? null : Number(config.retrievalMinScore);
  const chunks = await retrieveChunks({
    embedding: queryEmbedding,
    topK: config.topK,
    minScore
  });
  const retrievalLatencyMs = Date.now() - retrievalStartedAt;

  const retrievalLogId = await insertRetrievalLog({
    conversationId: activeConversationId,
    userMessageId,
    query: message,
    matchedChunks: chunks.map((chunk) => ({
      id: chunk.id,
      title: chunk.title,
      sourcePathOrUrl: chunk.sourcePathOrUrl,
      score: chunk.score
    })),
    latencyMs: embeddingLatencyMs + retrievalLatencyMs
  });

  if (chunks.length === 0) {
    const assistantMessageId = await insertMessage({
      conversationId: activeConversationId,
      role: "assistant",
      content: config.fallbackMessage,
      sources: [],
      metadata: {
        can_answer: false,
        fallback_reason: "no_valid_chunks",
        embedding_latency_ms: embeddingLatencyMs,
        retrieval_latency_ms: retrievalLatencyMs
      }
    });
    await attachAssistantMessageToRetrievalLog({ retrievalLogId, assistantMessageId });
    emit({ type: "answer", answer: config.fallbackMessage, canAnswer: false, sources: [] });

    return {
      conversationId: activeConversationId,
      messageId: assistantMessageId,
      answer: config.fallbackMessage,
      canAnswer: false,
      sources: []
    };
  }

  const sources = dedupeSources(chunks);
  emit({ type: "status", label: "answering", sources });

  const prompt = buildPrompt(message, chunks);
  const chatStartedAt = Date.now();
  const rawOutput = await generateChatCompletion({
    selectedModel,
    prompt,
    systemPrompt: buildRagSystemPrompt(config.ragStrictJson),
    onDelta: (delta) => emit({ type: "answer_delta", delta }),
    strictJson: config.ragStrictJson
  });
  const chatLatencyMs = Date.now() - chatStartedAt;
  const resolution = resolveAnswerFromModel({
    strictJson: config.ragStrictJson,
    rawOutput,
    fallbackMessage: config.fallbackMessage
  });
  let metadata = {
    model: selectedModel.model,
    model_id: selectedModel.id,
    provider: selectedModel.provider,
    can_answer: resolution.canAnswer,
    embedding_latency_ms: embeddingLatencyMs,
    retrieval_latency_ms: retrievalLatencyMs,
    chat_latency_ms: chatLatencyMs,
    parse_error: resolution.parseError
  };
  if (resolution.fallbackReason) {
    metadata = {
      ...metadata,
      fallback_reason: resolution.fallbackReason
    };
  }

  const assistantMessageId = await insertMessage({
    conversationId: activeConversationId,
    role: "assistant",
    content: resolution.answer,
    sources,
    metadata
  });

  await attachAssistantMessageToRetrievalLog({ retrievalLogId, assistantMessageId });
  emit({ type: "answer", answer: resolution.answer, canAnswer: resolution.canAnswer, sources });
  console.log("[opensitechat] chat latency", {
    chat_provider: selectedModel.id,
    chat_model: selectedModel.model,
    embedding_provider: embeddingConfig.provider,
    embedding_model: embeddingConfig.model,
    embedding_ms: embeddingLatencyMs,
    retrieval_ms: retrievalLatencyMs,
    model_ms: chatLatencyMs,
    total_ms: embeddingLatencyMs + retrievalLatencyMs + chatLatencyMs
  });

  return {
    conversationId: activeConversationId,
    messageId: assistantMessageId,
    answer: resolution.answer,
    canAnswer: resolution.canAnswer,
    sources
  };
}

function isGeneralAssistantMessage(message) {
  const normalized = message.trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  const compact = compactMessage(normalized);
  if (getLocalGeneralAnswer(message, { assistantName: "AI Assistant", assistantWelcomeMessage: "" })) {
    return true;
  }

  const generalPatterns = [
    /^(who are you|what are you|what can you do|how can you help|help me|introduce yourself)\??$/,
    /^(\u4f60\u662f.*\u5417|\u4f60\u4f1a.*\u5417)$/
  ];

  return generalPatterns.some((pattern) => pattern.test(normalized) || pattern.test(compact));
}

function getLocalGeneralAnswer(message, config) {
  const compact = compactMessage(message.trim().toLowerCase());
  const greetings = new Set([
    "hi",
    "hello",
    "hey",
    "yo",
    "\u4f60\u597d",
    "\u60a8\u597d",
    "\u5728\u5417",
    "\u55e8",
    "\u54c8\u55bd",
    "hello\u4f60\u597d",
    "hi\u4f60\u597d"
  ]);
  if (greetings.has(compact)) {
    return config.assistantWelcomeMessage;
  }

  const identityQuestions = new Set([
    "\u4f60\u662f\u8c01",
    "\u4f60\u80fd\u505a\u4ec0\u4e48",
    "\u4f60\u53ef\u4ee5\u505a\u4ec0\u4e48",
    "\u4f60\u6709\u4ec0\u4e48\u7528",
    "\u600e\u4e48\u4f7f\u7528\u4f60",
    "\u4ecb\u7ecd\u4e00\u4e0b\u4f60"
  ]);
  if (identityQuestions.has(compact)) {
    return `I am ${config.assistantName}. I can answer questions about this site and show sources when I use the knowledge base.`;
  }

  const thanks = new Set(["\u8c22\u8c22", "\u8c22\u4e86", "thanks", "thankyou", "\u597d\u7684", "ok", "okay"]);
  if (thanks.has(compact)) {
    return "You are welcome.";
  }

  return "";
}

function compactMessage(message) {
  return message.replace(/[!?？！，。,.~\s]/g, "");
}

function buildGeneralAssistantPrompt(message) {
  return `User message:\n${message}\n\nReturn JSON only. Keep the answer concise. If the user asks about website-specific facts, pricing, policies, docs, or product details, say you can help answer based on the imported knowledge base and ask them to ask the specific question.`;
}

function buildPrompt(message, chunks) {
  const context = chunks
    .slice(0, 3)
    .map(
      (chunk, index) =>
        `Source ${index + 1}\nTitle: ${chunk.title}\nURL: ${chunk.sourcePathOrUrl}\nScore: ${chunk.score.toFixed(3)}\nContent:\n${chunk.content.slice(0, 900)}`
    )
    .join("\n\n---\n\n");

  return `Question:\n${message}\n\nContext:\n${context}`;
}

function dedupeSources(chunks) {
  const seen = new Set();
  const sources = [];

  for (const chunk of chunks) {
    const key = `${chunk.title}|${chunk.sourcePathOrUrl}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    sources.push({
      title: chunk.title,
      url: chunk.sourceType === "url" ? chunk.sourcePathOrUrl : null
    });
  }

  return sources.slice(0, 3);
}

async function generateChatCompletion({ selectedModel, prompt, systemPrompt, onDelta, strictJson }) {
  switch (selectedModel.provider) {
    case "openai":
    case "openai_compatible":
      return generateOpenAiCompatibleCompletion({ selectedModel, prompt, systemPrompt, onDelta });
    case "anthropic":
      return generateAnthropicCompletion({ selectedModel, prompt, systemPrompt, onDelta });
    case "gemini":
      return generateGeminiCompletion({ selectedModel, prompt, systemPrompt, onDelta, strictJson });
    default:
      throw new Error(`Unsupported provider: ${selectedModel.provider}`);
  }
}

async function generateOpenAiCompatibleCompletion({ selectedModel, prompt, systemPrompt, onDelta }) {
  const config = getConfig();
  const apiKey = getApiKeyForModel(selectedModel, {
    openai: config.openAiApiKey,
    anthropic: config.anthropicApiKey,
    gemini: config.geminiApiKey
  });
  const client = new OpenAI({
    apiKey,
    baseURL: selectedModel.baseUrl || config.openAiBaseUrl
  });
  const stream = await client.chat.completions.create({
    model: selectedModel.model,
    messages: [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: prompt
      }
    ],
    max_tokens: config.maxOutputTokens,
    temperature: 0.2,
    stream: true
  });

  let fullText = "";
  for await (const part of stream) {
    const delta = part.choices?.[0]?.delta?.content || "";
    if (delta) {
      fullText += delta;
      onDelta?.(delta);
    }
  }
  return fullText;
}

async function generateAnthropicCompletion({ selectedModel, prompt, systemPrompt, onDelta }) {
  const config = getConfig();
  const apiKey = getApiKeyForModel(selectedModel, {
    openai: config.openAiApiKey,
    anthropic: config.anthropicApiKey,
    gemini: config.geminiApiKey
  });
  const baseUrl = selectedModel.baseUrl.replace(/\/+$/, "");
  const response = await fetch(`${baseUrl}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: selectedModel.model,
      max_tokens: config.maxOutputTokens,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Anthropic request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const text = data.content?.map((item) => item.text || "").join("\n").trim() || "";
  emitChunkedDelta(text, onDelta);
  return text;
}

async function generateGeminiCompletion({ selectedModel, prompt, systemPrompt, onDelta, strictJson }) {
  const config = getConfig();
  const apiKey = getApiKeyForModel(selectedModel, {
    openai: config.openAiApiKey,
    anthropic: config.anthropicApiKey,
    gemini: config.geminiApiKey
  });
  const response = await fetch(
    `${selectedModel.baseUrl.replace(/\/+$/, "")}/v1beta/models/${selectedModel.model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          maxOutputTokens: config.maxOutputTokens,
          temperature: 0.2,
          responseMimeType: strictJson ? "application/json" : "text/plain"
        }
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  const text = parts.map((part) => part.text || "").join("\n").trim();
  emitChunkedDelta(text, onDelta);
  return text;
}

async function generateGeminiEmbedding({ text, embeddingConfig }) {
  const config = getConfig();
  const apiKey = getApiKeyForEmbedding(embeddingConfig, {
    openai: config.openAiApiKey,
    gemini: config.geminiApiKey,
    dashscope: config.dashscopeApiKey
  });
  const response = await fetch(
    `${embeddingConfig.baseUrl.replace(/\/+$/, "")}/v1beta/models/${embeddingConfig.model}:embedContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: `models/${embeddingConfig.model}`,
        content: {
          parts: [{ text }]
        },
        taskType: "RETRIEVAL_DOCUMENT"
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini embedding request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.embedding?.values || [];
}

function getApiKeyForModel(selectedModel, keys) {
  if (selectedModel.apiKeyEnv) {
    const envValue = process.env[selectedModel.apiKeyEnv];
    if (!envValue) {
      throw new Error(
        `${selectedModel.apiKeyEnv} is missing for chat provider "${selectedModel.id}".\n` +
          `Current config:\n- CHAT_PROVIDER=${selectedModel.id}\n- EMBEDDING_PROVIDER=${getConfig().embeddingProvider}`
      );
    }

    return envValue;
  }

  switch (selectedModel.provider) {
    case "openai":
    case "openai_compatible":
      if (!keys.openai) {
        throw new Error("OPENAI_API_KEY is missing");
      }
      return keys.openai;
    case "anthropic":
      if (!keys.anthropic) {
        throw new Error("ANTHROPIC_API_KEY is missing");
      }
      return keys.anthropic;
    case "gemini":
      if (!keys.gemini) {
        throw new Error("GEMINI_API_KEY is missing");
      }
      return keys.gemini;
    default:
      throw new Error(`Unsupported provider: ${selectedModel.provider}`);
  }
}

function getApiKeyForEmbedding(embeddingConfig, keys) {
  if (embeddingConfig.apiKeyEnv) {
    const envValue = process.env[embeddingConfig.apiKeyEnv];
    if (!envValue) {
      throw new Error(
        `${embeddingConfig.apiKeyEnv} is missing for EMBEDDING_PROVIDER=${embeddingConfig.provider}.\n` +
          `Chat and embedding are configured separately.\n` +
          `Current config:\n- CHAT_PROVIDER=${getConfig().chatProvider}\n- EMBEDDING_PROVIDER=${getConfig().embeddingProvider}`
      );
    }

    return envValue;
  }

  switch (embeddingConfig.provider) {
    case "openai":
    case "openai_compatible":
      if (!keys.openai) {
        throw new Error("OPENAI_API_KEY is missing");
      }
      return keys.openai;
    case "gemini":
      if (!keys.gemini) {
        throw new Error("GEMINI_API_KEY is missing");
      }
      return keys.gemini;
    default:
      throw new Error(`Unsupported embedding provider: ${embeddingConfig.provider}`);
  }
}

function emitChunkedDelta(text, onDelta) {
  if (!text || !onDelta) {
    return;
  }
  const step = 14;
  for (let i = 0; i < text.length; i += step) {
    onDelta(text.slice(i, i + step));
  }
}

function buildRagSystemPrompt(strictJson) {
  if (strictJson) {
    return "You answer only from the provided context. Return JSON only with keys answer and can_answer. If the context is insufficient, set can_answer to false.";
  }
  return "You answer only from the provided context. Be concise and accurate. If context is insufficient, say you do not know based on the current knowledge base.";
}

function resolveAnswerFromModel({ strictJson, rawOutput, fallbackMessage }) {
  if (!strictJson) {
    const text = (rawOutput || "").trim();
    if (!text) {
      return {
        answer: fallbackMessage,
        canAnswer: false,
        parseError: false,
        fallbackReason: "empty_output"
      };
    }
    return {
      answer: text,
      canAnswer: true,
      parseError: false,
      fallbackReason: null
    };
  }

  const parsed = parseMaybeJson(rawOutput);
  if (parsed.value && typeof parsed.value.answer === "string") {
    const canAnswer = parsed.value.can_answer === true;
    return {
      answer: canAnswer ? parsed.value.answer.trim() : fallbackMessage,
      canAnswer,
      parseError: parsed.parseError,
      fallbackReason: canAnswer ? null : "model_refused"
    };
  }
  if (parsed.parseError) {
    return {
      answer: rawOutput.trim() || fallbackMessage,
      canAnswer: false,
      parseError: true,
      fallbackReason: "parse_error"
    };
  }
  return {
    answer: fallbackMessage,
    canAnswer: false,
    parseError: false,
    fallbackReason: "model_refused"
  };
}
