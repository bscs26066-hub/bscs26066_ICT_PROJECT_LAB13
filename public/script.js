(() => {
  "use strict";

  const STORAGE_KEYS = {
    SESSIONS: "pdf_chatbot_sessions_v1",
    ACTIVE_ID: "pdf_chatbot_active_session_v1",
    THEME: "pdf_chatbot_theme_v1",
  };

  const API_ENDPOINT = "/chat";
  const MAX_MESSAGE_LENGTH = 4000;

  const HERO_COLORS = {
    ironman: ["#e23636", "#f59e0b", "#00d4ff"],
    cap: ["#00d4ff", "#3b82f6", "#e2e8f0"],
    strange: ["#f59e0b", "#fbbf24", "#fb7185"],
    panther: ["#a855f7", "#00d4ff", "#c084fc"],
    default: ["#00d4ff", "#e23636", "#f59e0b", "#a855f7"],
  };

  const ARC_REACTOR_ICON =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none">' +
    '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 3"></circle>' +
    '<circle cx="12" cy="12" r="5.8" stroke="currentColor" stroke-width="1.3"></circle>' +
    '<polygon points="12,8.8 14.8,13.6 9.2,13.6" fill="currentColor"></polygon>' +
    "</svg>";

  // DOM Elements
  const appShell = document.getElementById("app-shell");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");
  const sidebarToggleBtn = document.getElementById("sidebar-toggle-btn");
  const sidebarCloseBtn = document.getElementById("sidebar-close-btn");
  const newChatBtn = document.getElementById("new-chat-btn");
  const clearChatBtn = document.getElementById("clear-chat-btn");
  const themeToggleBtn = document.getElementById("theme-toggle-btn");

  const historyList = document.getElementById("history-list");
  const chatCountPill = document.getElementById("chat-count-pill");
  const activeChatTitle = document.getElementById("active-chat-title");
  const sessionBadge = document.getElementById("session-badge");
  const connectionDot = document.getElementById("connection-dot");
  const connectionLabel = document.getElementById("connection-label");

  const marvelCanvas = document.getElementById("marvel-bg-canvas");
  const chatViewport = document.getElementById("chat-viewport");
  const welcomeState = document.getElementById("welcome-state");
  const promptGrid = document.getElementById("prompt-grid");
  const messagesList = document.getElementById("messages-list");
  const scrollBottomBtn = document.getElementById("scroll-bottom-btn");

  const composerForm = document.getElementById("composer-form");
  const messageInput = document.getElementById("message-input");
  const charCounter = document.getElementById("char-counter");
  const sendBtn = document.getElementById("send-btn");

  // Application State
  let sessions = [];
  let activeSessionId = null;
  let isSending = false;

  // Particle System State
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let canvasCtx = null;
  let ambientParticles = [];
  let burstParticles = [];
  let canvasWidth = 0;
  let canvasHeight = 0;

  // ---------------------------------------------------------------------------
  // Ambient Marvel Quantum & Mystic Spark Canvas
  // ---------------------------------------------------------------------------

  function createAmbientParticle(randomY = false) {
    const colors = HERO_COLORS.default;
    return {
      x: Math.random() * Math.max(canvasWidth, 1),
      y: randomY ? Math.random() * Math.max(canvasHeight, 1) : canvasHeight + 10,
      radius: 0.9 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.18 - Math.random() * 0.36,
      alpha: 0.16 + Math.random() * 0.35,
      color: colors[Math.floor(Math.random() * colors.length)],
    };
  }

  function resizeMarvelCanvas() {
    if (!marvelCanvas) return;
    const rect = marvelCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasWidth = rect.width;
    canvasHeight = rect.height;
    marvelCanvas.width = Math.floor(canvasWidth * dpr);
    marvelCanvas.height = Math.floor(canvasHeight * dpr);
    if (canvasCtx) {
      canvasCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function emitEnergyBurst(clientX, clientY, heroKey = "default") {
    if (prefersReducedMotion || !marvelCanvas || !canvasCtx) return;
    const rect = marvelCanvas.getBoundingClientRect();
    const originX = clientX - rect.left;
    const originY = clientY - rect.top;
    const palette = HERO_COLORS[heroKey] || HERO_COLORS.default;

    const count = 22;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 1.6 + Math.random() * 3.8;
      burstParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.5 + Math.random() * 2.2,
        life: 1,
        decay: 0.02 + Math.random() * 0.02,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    }
  }

  function emitBurstFromElement(el, heroKey = "default") {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    emitEnergyBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, heroKey);
  }

  function animateMarvelCanvas() {
    if (!canvasCtx || prefersReducedMotion) return;

    canvasCtx.clearRect(0, 0, canvasWidth, canvasHeight);
    const isDark = (document.documentElement.getAttribute("data-theme") || "dark") === "dark";
    const alphaScale = isDark ? 1 : 0.45;

    for (let i = 0; i < ambientParticles.length; i += 1) {
      const p = ambientParticles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.y < -12 || p.x < -12 || p.x > canvasWidth + 12) {
        ambientParticles[i] = createAmbientParticle(false);
        continue;
      }

      canvasCtx.globalAlpha = p.alpha * alphaScale;
      canvasCtx.fillStyle = p.color;
      canvasCtx.beginPath();
      canvasCtx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      canvasCtx.fill();
    }

    for (let i = burstParticles.length - 1; i >= 0; i -= 1) {
      const b = burstParticles[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.96;
      b.vy *= 0.96;
      b.life -= b.decay;

      if (b.life <= 0) {
        burstParticles.splice(i, 1);
        continue;
      }

      canvasCtx.globalAlpha = Math.max(0, b.life) * 0.9;
      canvasCtx.fillStyle = b.color;
      canvasCtx.beginPath();
      canvasCtx.arc(b.x, b.y, b.radius * b.life, 0, Math.PI * 2);
      canvasCtx.fill();
    }

    canvasCtx.globalAlpha = 1;
    window.requestAnimationFrame(animateMarvelCanvas);
  }

  function initMarvelCanvas() {
    if (!marvelCanvas || prefersReducedMotion) return;
    canvasCtx = marvelCanvas.getContext("2d");
    if (!canvasCtx) return;

    resizeMarvelCanvas();
    ambientParticles = Array.from({ length: 34 }, () => createAmbientParticle(true));
    window.requestAnimationFrame(animateMarvelCanvas);
  }

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------

  function generateSessionId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "sess-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function formatTime(timestamp) {
    try {
      return new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(timestamp));
    } catch {
      return "";
    }
  }

  function formatRelativeDate(timestamp) {
    const diffMs = Date.now() - timestamp;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInlineMarkdown(escapedLine) {
    return escapedLine
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  /**
   * Safely formats plain or lightly structured text into clean HTML paragraphs and lists.
   */
  function renderBotHtml(rawText) {
    const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");
    const blocks = [];
    let currentList = null;
    let listTag = null;
    let paragraphLines = [];

    function flushParagraph() {
      if (paragraphLines.length > 0) {
        const joined = paragraphLines.map((l) => formatInlineMarkdown(escapeHtml(l))).join("<br>");
        blocks.push(`<p>${joined}</p>`);
        paragraphLines = [];
      }
    }

    function flushList() {
      if (currentList && currentList.length > 0) {
        blocks.push(`<${listTag}>${currentList.join("")}</${listTag}>`);
      }
      currentList = null;
      listTag = null;
    }

    for (const line of lines) {
      const trimmed = line.trim();
      const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
      const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);

      if (bulletMatch) {
        flushParagraph();
        if (listTag !== "ul") {
          flushList();
          listTag = "ul";
          currentList = [];
        }
        currentList.push(`<li>${formatInlineMarkdown(escapeHtml(bulletMatch[1]))}</li>`);
      } else if (orderedMatch) {
        flushParagraph();
        if (listTag !== "ol") {
          flushList();
          listTag = "ol";
          currentList = [];
        }
        currentList.push(`<li>${formatInlineMarkdown(escapeHtml(orderedMatch[1]))}</li>`);
      } else if (trimmed === "") {
        flushParagraph();
        flushList();
      } else {
        flushList();
        paragraphLines.push(line);
      }
    }

    flushParagraph();
    flushList();

    return blocks.length > 0 ? blocks.join("") : `<p>${escapeHtml(String(rawText || ""))}</p>`;
  }

  function createSession(title = "New Conversation") {
    const now = Date.now();
    return {
      id: generateSessionId(),
      title,
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
  }

  // ---------------------------------------------------------------------------
  // Storage
  // ---------------------------------------------------------------------------

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed) && parsed.length > 0) {
        sessions = parsed;
      } else {
        sessions = [createSession()];
      }
    } catch {
      sessions = [createSession()];
    }

    const savedActiveId = localStorage.getItem(STORAGE_KEYS.ACTIVE_ID);
    const exists = sessions.some((s) => s.id === savedActiveId);
    activeSessionId = exists ? savedActiveId : sessions[0].id;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
      localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, activeSessionId);
    } catch {
      // Ignore storage errors
    }
  }

  function getActiveSession() {
    return sessions.find((s) => s.id === activeSessionId) || sessions[0];
  }

  // ---------------------------------------------------------------------------
  // Theme Handling
  // ---------------------------------------------------------------------------

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // Ignore storage errors
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEYS.THEME);
    } catch {
      saved = null;
    }
    applyTheme(saved === "light" ? "light" : "dark");
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
    emitBurstFromElement(themeToggleBtn, "strange");
  }

  // ---------------------------------------------------------------------------
  // Connection Status & Visual Transitions
  // ---------------------------------------------------------------------------

  function setConnectionStatus(online, text) {
    connectionDot.classList.toggle("offline", !online);
    connectionLabel.textContent = text;
  }

  function triggerPortalTransition() {
    messagesList.classList.remove("portal-transition");
    void messagesList.offsetWidth;
    messagesList.classList.add("portal-transition");
  }

  function triggerRepulsorFire() {
    sendBtn.classList.remove("firing");
    void sendBtn.offsetWidth;
    sendBtn.classList.add("firing");
    window.setTimeout(() => sendBtn.classList.remove("firing"), 480);
  }

  // ---------------------------------------------------------------------------
  // Sidebar & Navigation
  // ---------------------------------------------------------------------------

  function isMobileViewport() {
    return window.matchMedia("(max-width: 900px)").matches;
  }

  function toggleSidebar(forceOpen) {
    if (isMobileViewport()) {
      const shouldOpen =
        typeof forceOpen === "boolean"
          ? forceOpen
          : !appShell.classList.contains("sidebar-open");
      appShell.classList.toggle("sidebar-open", shouldOpen);
      sidebarToggleBtn.setAttribute("aria-expanded", String(shouldOpen));
    } else {
      const shouldCollapse =
        typeof forceOpen === "boolean"
          ? !forceOpen
          : !appShell.classList.contains("sidebar-collapsed");
      appShell.classList.toggle("sidebar-collapsed", shouldCollapse);
      sidebarToggleBtn.setAttribute("aria-expanded", String(!shouldCollapse));
    }
    window.setTimeout(resizeMarvelCanvas, 270);
  }

  function closeMobileSidebar() {
    if (isMobileViewport()) {
      appShell.classList.remove("sidebar-open");
      sidebarToggleBtn.setAttribute("aria-expanded", "false");
    }
  }

  function renderSidebar() {
    historyList.innerHTML = "";
    chatCountPill.textContent = String(sessions.length);

    const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);

    for (const session of sorted) {
      const item = document.createElement("div");
      item.className = "history-item" + (session.id === activeSessionId ? " active" : "");
      item.setAttribute("role", "button");
      item.setAttribute("tabindex", "0");
      item.setAttribute("aria-current", session.id === activeSessionId ? "page" : "false");

      const main = document.createElement("div");
      main.className = "history-item-main";

      const title = document.createElement("span");
      title.className = "history-item-title";
      title.textContent = session.title;

      const meta = document.createElement("span");
      meta.className = "history-item-meta";
      const count = session.messages.length;
      meta.textContent =
        count === 0
          ? "Ready · " + formatRelativeDate(session.updatedAt)
          : `${count} msg${count === 1 ? "" : "s"} · ${formatRelativeDate(session.updatedAt)}`;

      main.appendChild(title);
      main.appendChild(meta);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "history-delete-btn";
      delBtn.setAttribute("aria-label", `Delete ${session.title}`);
      delBtn.title = "Delete conversation";
      delBtn.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteSession(session.id);
      });

      item.addEventListener("click", () => {
        if (isSending) return;
        switchSession(session.id);
        closeMobileSidebar();
      });

      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (isSending) return;
          switchSession(session.id);
          closeMobileSidebar();
        }
      });

      item.appendChild(main);
      item.appendChild(delBtn);
      historyList.appendChild(item);
    }
  }

  function switchSession(sessionId) {
    activeSessionId = sessionId;
    saveState();
    renderAll();
    triggerPortalTransition();
    messageInput.focus();
  }

  function startNewSession() {
    if (isSending) return;
    const current = getActiveSession();
    if (current && current.messages.length === 0) {
      current.id = generateSessionId();
      current.updatedAt = Date.now();
      activeSessionId = current.id;
      saveState();
      renderAll();
      closeMobileSidebar();
      messageInput.focus();
      return;
    }

    const next = createSession();
    sessions.unshift(next);
    activeSessionId = next.id;
    saveState();
    renderAll();
    triggerPortalTransition();
    closeMobileSidebar();
    messageInput.focus();
  }

  function clearCurrentSession() {
    if (isSending) return;
    const current = getActiveSession();
    if (!current) return;
    current.id = generateSessionId();
    current.title = "New Conversation";
    current.messages = [];
    current.updatedAt = Date.now();
    activeSessionId = current.id;
    saveState();
    renderAll();
    messageInput.focus();
  }

  function deleteSession(sessionId) {
    if (isSending) return;
    sessions = sessions.filter((s) => s.id !== sessionId);
    if (sessions.length === 0) {
      const fresh = createSession();
      sessions = [fresh];
      activeSessionId = fresh.id;
    } else if (activeSessionId === sessionId) {
      activeSessionId = sessions[0].id;
    }
    saveState();
    renderAll();
  }

  // ---------------------------------------------------------------------------
  // Message Rendering
  // ---------------------------------------------------------------------------

  function createMessageElement(msg, index) {
    const row = document.createElement("article");
    row.className = `message-row ${msg.role}`;
    if (msg.isError) row.classList.add("is-error");
    if (msg.isRefusal) row.classList.add("is-refusal");

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.setAttribute("aria-hidden", "true");
    if (msg.role === "user") {
      avatar.textContent = "YOU";
    } else {
      avatar.innerHTML = ARC_REACTOR_ICON;
    }

    const wrap = document.createElement("div");
    wrap.className = "message-content-wrap";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    if (msg.role === "user") {
      bubble.innerHTML = escapeHtml(msg.text).replace(/\n/g, "<br>");
    } else {
      bubble.innerHTML = renderBotHtml(msg.text);
    }

    const footer = document.createElement("div");
    footer.className = "message-footer";

    const timeSpan = document.createElement("span");
    timeSpan.textContent = formatTime(msg.timestamp);
    footer.appendChild(timeSpan);

    if (msg.role === "bot" && !msg.isError) {
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "msg-action-btn";
      copyBtn.innerHTML =
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg><span>Copy</span>';

      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(msg.text);
          copyBtn.classList.add("copied");
          copyBtn.querySelector("span").textContent = "Copied";
          setTimeout(() => {
            copyBtn.classList.remove("copied");
            copyBtn.querySelector("span").textContent = "Copy";
          }, 1600);
        } catch {
          // Clipboard permission denied
        }
      });

      footer.appendChild(copyBtn);
    }

    if (msg.isError && msg.retryPrompt && index === getActiveSession().messages.length - 1) {
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "msg-action-btn";
      retryBtn.innerHTML =
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg><span>Retry</span>';

      retryBtn.addEventListener("click", () => {
        if (isSending) return;
        const session = getActiveSession();
        session.messages.pop();
        saveState();
        renderMessages();
        requestBotReply(msg.retryPrompt);
      });

      footer.appendChild(retryBtn);
    }

    wrap.appendChild(bubble);
    wrap.appendChild(footer);

    row.appendChild(avatar);
    row.appendChild(wrap);
    return row;
  }

  function createInfinityLoader() {
    const row = document.createElement("article");
    row.className = "message-row bot";
    row.id = "typing-indicator";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.innerHTML = ARC_REACTOR_ICON;

    const wrap = document.createElement("div");
    wrap.className = "message-content-wrap";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.setAttribute("aria-label", "Assistant is consulting Stark Archives");
    bubble.innerHTML =
      '<div class="infinity-loader-wrap">' +
      '<div class="infinity-loader">' +
      '<span class="infinity-stone space"></span>' +
      '<span class="infinity-stone mind"></span>' +
      '<span class="infinity-stone reality"></span>' +
      '<span class="infinity-stone power"></span>' +
      '<span class="infinity-stone time"></span>' +
      '<span class="infinity-stone soul"></span>' +
      "</div>" +
      '<span class="infinity-loader-label">Scanning Archives...</span>' +
      "</div>";

    wrap.appendChild(bubble);
    row.appendChild(avatar);
    row.appendChild(wrap);
    return row;
  }

  function renderMessages() {
    const session = getActiveSession();
    const hasMessages = session.messages.length > 0;

    welcomeState.hidden = hasMessages;
    messagesList.innerHTML = "";

    session.messages.forEach((msg, idx) => {
      messagesList.appendChild(createMessageElement(msg, idx));
    });

    activeChatTitle.textContent = session.title;
    sessionBadge.textContent = session.id.slice(0, 8);
    sessionBadge.title = `Session ID: ${session.id}`;
    clearChatBtn.disabled = !hasMessages && !isSending;

    scrollToBottom(false);
  }

  function renderAll() {
    renderSidebar();
    renderMessages();
    updateComposerState();
  }

  function scrollToBottom(smooth = true) {
    chatViewport.scrollTo({
      top: chatViewport.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }

  function updateScrollButton() {
    const distanceFromBottom =
      chatViewport.scrollHeight - chatViewport.scrollTop - chatViewport.clientHeight;
    scrollBottomBtn.hidden = distanceFromBottom < 120;
  }

  // ---------------------------------------------------------------------------
  // Composer & API Communication
  // ---------------------------------------------------------------------------

  function autoResizeTextarea() {
    messageInput.style.height = "auto";
    messageInput.style.height = Math.min(messageInput.scrollHeight, 160) + "px";
  }

  function updateComposerState() {
    const len = messageInput.value.length;
    const trimmed = messageInput.value.trim();

    sendBtn.disabled = isSending || trimmed.length === 0;
    charCounter.textContent = len > 200 ? `${len}/${MAX_MESSAGE_LENGTH}` : "";
  }

  async function requestBotReply(messageText) {
    const session = getActiveSession();
    isSending = true;
    updateComposerState();

    const typingNode = createInfinityLoader();
    messagesList.appendChild(typingNode);
    scrollToBottom(true);

    try {
      const response = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          session_id: session.id,
        }),
      });

      if (!response.ok) {
        let errorMessage = `Server error (${response.status})`;
        try {
          const errPayload = await response.json();
          if (errPayload && errPayload.detail) {
            errorMessage = `${errorMessage}: ${errPayload.detail}`;
          }
        } catch {
          // Non-JSON error body
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      const answer = typeof data.answer === "string" ? data.answer : String(data.answer ?? "");
      const isRefusal = answer.trim().toLowerCase() === "i cant execute";

      session.messages.push({
        role: "bot",
        text: answer,
        timestamp: Date.now(),
        isRefusal,
      });
      session.updatedAt = Date.now();
      setConnectionStatus(true, "Connected to /chat");
    } catch (error) {
      session.messages.push({
        role: "bot",
        text: `Unable to reach the assistant (${error.message}). Please check that the backend server is running and try again.`,
        timestamp: Date.now(),
        isError: true,
        retryPrompt: messageText,
      });
      session.updatedAt = Date.now();
      setConnectionStatus(false, "Connection issue");
    } finally {
      const existingTyping = document.getElementById("typing-indicator");
      if (existingTyping) existingTyping.remove();

      isSending = false;
      saveState();
      renderSidebar();
      renderMessages();
      updateComposerState();
      scrollToBottom(true);

      const lastBot = messagesList.querySelector(".message-row.bot:last-child .message-avatar");
      if (lastBot) emitBurstFromElement(lastBot, "cap");
      messageInput.focus();
    }
  }

  async function sendMessage(rawText, heroKey = "ironman") {
    const text = (rawText !== undefined ? rawText : messageInput.value).trim();
    if (!text || isSending) return;

    const session = getActiveSession();

    if (session.messages.length === 0) {
      session.title = text.length > 42 ? text.slice(0, 42).trim() + "..." : text;
    }

    session.messages.push({
      role: "user",
      text,
      timestamp: Date.now(),
    });
    session.updatedAt = Date.now();

    if (rawText === undefined) {
      messageInput.value = "";
      autoResizeTextarea();
      triggerRepulsorFire();
      emitBurstFromElement(sendBtn, heroKey);
    }

    saveState();
    renderSidebar();
    renderMessages();
    scrollToBottom(true);

    await requestBotReply(text);
  }

  // ---------------------------------------------------------------------------
  // Event Listeners & Initialization
  // ---------------------------------------------------------------------------

  function bindEvents() {
    composerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      sendMessage();
    });

    messageInput.addEventListener("input", () => {
      autoResizeTextarea();
      updateComposerState();
    });

    messageInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        sendMessage();
      }
    });

    promptGrid.addEventListener("click", (e) => {
      const chip = e.target.closest(".prompt-chip");
      if (!chip || isSending) return;
      const prompt = chip.getAttribute("data-prompt");
      const hero = chip.getAttribute("data-hero") || "default";
      emitBurstFromElement(chip, hero);
      if (prompt) sendMessage(prompt, hero);
    });

    newChatBtn.addEventListener("click", startNewSession);
    clearChatBtn.addEventListener("click", clearCurrentSession);
    themeToggleBtn.addEventListener("click", toggleTheme);

    sidebarToggleBtn.addEventListener("click", () => toggleSidebar());
    sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
    sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    chatViewport.addEventListener("scroll", updateScrollButton);
    scrollBottomBtn.addEventListener("click", () => scrollToBottom(true));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMobileSidebar();
    });

    window.addEventListener("resize", () => {
      if (!isMobileViewport()) {
        appShell.classList.remove("sidebar-open");
      }
      resizeMarvelCanvas();
    });
  }

  function init() {
    initTheme();
    loadState();
    bindEvents();
    renderAll();
    autoResizeTextarea();
    initMarvelCanvas();
    messageInput.focus();
  }

  init();
})();
