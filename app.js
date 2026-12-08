// ShopSathi Interactive Frontend Controller v2.6
// Features: TOPSIS Live Weight Sliders, Circular Match Ring, Card X-Ray Score Breakdown,
// Interactive Algorithm Lab (Pareto SVG Scatter Plot + 0/1 Knapsack DP Bundle Builder),
// 5-Axis SVG Comparison Radar Chart, EWMA 7-Day Price Forecast, Dark Mode, and Phase 2 Bridge.

(function () {
  const STORAGE_KEY = "shopsathi_mvp_state_v1";
  const THEME_KEY = "shopsathi_theme_v2";
  const catalog = window.SHOPSATHI_CATALOG || [];
  const baseUrls = window.SHOPSATHI_PLATFORM_BASE || {};
  const Engine = window.ShopSathiEngine;

  let state = loadState();
  if (!Array.isArray(state.wishlist)) state.wishlist = [];
  if (!Array.isArray(state.cart)) state.cart = [];
  if (!Array.isArray(state.recentSearches)) state.recentSearches = [];
  if (!Array.isArray(state.clicks)) state.clicks = [];
  if (!state.cartBudget) state.cartBudget = 3000;

  let currentSlots = Engine.parseUserQuery("", { location: state.location });
  let customWeights = null;
  let compareIds = [];
  let lastOrganicResults = [];
  let lastCompareItems = [];
  let dealRadarOnly = false;
  let savedOnly = false;
  let selectedBankCard = "none";
  let activePlatforms = ["myntra", "flipkart", "amazon", "ajio", "shopsy", "ondc"];
  let waReplyCount = 0;
  let activeLabTab = "pareto";
  let selectedScatterId = null;
  let knapsackBudget = state.cartBudget || 3000;
  let knapsackPresetCats = null;
  let activeQuickViewId = null;

  const SIZE_CHARTS = {
    apparel: [
      { label: "36–38 in (Slim)", standard: "S", myntra: "S (38)", flipkart: "S", ajio: "S", fitTip: "For slim-fit ethnic kurtas (like Vastraa), consider M if you prefer relaxed shoulders." },
      { label: "38–40 in (Regular)", standard: "M", myntra: "M (40)", flipkart: "M", ajio: "M", fitTip: "True-to-size on House of Pataudi & HRX; oversized streetwear (Bewakoof) runs 1 size roomier." },
      { label: "40–42 in (Regular)", standard: "L", myntra: "L (42)", flipkart: "L", ajio: "L", fitTip: "Standard L fits most Indian brands; check chest width on cotton blends after first wash." },
      { label: "42–44 in (Broad)", standard: "XL", myntra: "XL (44)", flipkart: "XL", ajio: "XL", fitTip: "Prefer 100% pure cotton or 2% elastane blends for comfortable movement." }
    ],
    shoes: [
      { label: "24.5 – 25.0 cm", standard: "UK 6", myntra: "UK 6 / EU 40", flipkart: "IND 6", ajio: "UK 6", fitTip: "Puma & Nike run true to UK sizing; Campus runs slightly snug." },
      { label: "25.5 – 26.0 cm", standard: "UK 7", myntra: "UK 7 / EU 41", flipkart: "IND 7", ajio: "UK 7", fitTip: "Best match for wide feet: order UK 7 in Red Tape / Puma Smashic." },
      { label: "26.5 – 27.0 cm", standard: "UK 8", myntra: "UK 8 / EU 42", flipkart: "IND 8", ajio: "UK 8", fitTip: "Most common Indian men's size; stocks move fast during weekend sales." },
      { label: "27.5 – 28.0 cm", standard: "UK 9", myntra: "UK 9 / EU 43", flipkart: "IND 9", ajio: "UK 9", fitTip: "For running shoes (Campus/Nike), leave 0.5 cm toe room." },
      { label: "28.5 – 29.0 cm", standard: "UK 10", myntra: "UK 10 / EU 44", flipkart: "IND 10", ajio: "UK 10", fitTip: "Check Amazon/Myntra first for better UK 10+ inventory." }
    ]
  };

  const PLATFORM_COUPONS = {
    Myntra: [{ code: "MYNTRA100", desc: "₹100 off on orders above ₹999 (App first/festive)" }, { code: "UPI5", desc: "Extra 5% instant UPI savings" }],
    Flipkart: [{ code: "FKAXIS5", desc: "5% unlimited cashback on Flipkart Axis Card" }, { code: "SUPERCOIN", desc: "Redeem SuperCoins for ₹50 extra off" }],
    Amazon: [{ code: "AMZPAY5", desc: "5% back with Amazon Pay ICICI / UPI" }, { code: "STYLE10", desc: "Up to 10% fashion & tech bank offer" }],
    Ajio: [{ code: "AJIO100", desc: "Flat ₹100 off on trend styles" }, { code: "NEW200", desc: "Extra ₹200 off for new users" }],
    Shopsy: [{ code: "SHOPSY20", desc: "₹20 instant budget deal coupon" }],
    ONDC: [{ code: "ONDC50", desc: "₹50 network buyer subsidy on select sellers" }]
  };

  // DOM Refs
  const chatMessages = document.getElementById("chatMessages");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const btnVoiceInput = document.getElementById("btnVoiceInput");
  const cardsGrid = document.getElementById("cardsGrid");
  const bundleSection = document.getElementById("bundleSection");
  const sponsoredSection = document.getElementById("sponsoredSection");
  const sponsoredGrid = document.getElementById("sponsoredGrid");
  const resultsSummary = document.getElementById("resultsSummary");
  const savingsAnchor = document.getElementById("savingsAnchor");
  const paretoCountLabel = document.getElementById("paretoCountLabel");
  const rankingModeBadge = document.getElementById("rankingModeBadge");
  const headerLocation = document.getElementById("headerLocation");
  const categoryPillsBar = document.getElementById("categoryPillsBar");
  const quickSearchInput = document.getElementById("quickSearchInput");
  const activeFiltersBar = document.getElementById("activeFiltersBar");
  const filterCategory = document.getElementById("filterCategory");
  const filterLocation = document.getElementById("filterLocation");
  const filterBankCard = document.getElementById("filterBankCard");
  const filterMaxDays = document.getElementById("filterMaxDays");
  const filterSort = document.getElementById("filterSort");
  const filterEasyReturn = document.getElementById("filterEasyReturn");
  const filterBudget = document.getElementById("filterBudget");
  const budgetLabel = document.getElementById("budgetLabel");
  const filtersDrawer = document.getElementById("filtersDrawer");
  const moreMenu = document.getElementById("moreMenu");
  const compareBar = document.getElementById("compareBar");
  const compareCount = document.getElementById("compareCount");
  const alertCount = document.getElementById("alertCount");
  const cartCount = document.getElementById("cartCount");
  const savedCount = document.getElementById("savedCount");
  const dockSavedBadge = document.getElementById("dockSavedBadge");
  const dockCartBadge = document.getElementById("dockCartBadge");
  const btnDealRadar = document.getElementById("btnDealRadar");
  const btnSavedOnly = document.getElementById("btnSavedOnly");
  const btnFocusGrid = document.getElementById("btnFocusGrid");
  const btnCollapseChat = document.getElementById("btnCollapseChat");
  const quickBudgetBar = document.getElementById("quickBudgetBar");
  const quickBankBar = document.getElementById("quickBankBar");
  const btnThemeToggle = document.getElementById("btnThemeToggle");
  const toastEl = document.getElementById("toast");
  const toastMsgEl = document.getElementById("toastMsg");
  const toastUndoBtn = document.getElementById("toastUndoBtn");
  const workspaceEl = document.querySelector(".workspace");
  const cmdPaletteModal = document.getElementById("cmdPaletteModal");
  const cmdPaletteInput = document.getElementById("cmdPaletteInput");
  const cmdPaletteList = document.getElementById("cmdPaletteList");

  const wSliders = {
    preference: { el: document.getElementById("wSliderPref"), out: document.getElementById("wValPref") },
    price: { el: document.getElementById("wSliderPrice"), out: document.getElementById("wValPrice") },
    quality: { el: document.getElementById("wSliderQual"), out: document.getElementById("wValQual") },
    delivery: { el: document.getElementById("wSliderDel"), out: document.getElementById("wValDel") },
    trust: { el: document.getElementById("wSliderTrust"), out: document.getElementById("wValTrust") }
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInr(num) {
    return Math.round(num || 0).toLocaleString("en-IN");
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { location: "Haridwar (249401)", waPhone: "", alerts: [], cart: [], recentSearches: [], cartBudget: 3000, clicks: [] };
  }

  function canUseRemoteApi() {
    return typeof window !== "undefined" && /^https?:$/.test(window.location.protocol) && !window.location.hostname.endsWith("github.io");
  }

  function updateAlertsSyncBadge(modeText) {
    const el = document.getElementById("alertsSyncStatus");
    if (!el) return;
    el.textContent = modeText;
  }

  async function refreshAlertsSyncStatus() {
    if (!canUseRemoteApi()) {
      updateAlertsSyncBadge("Local Vault");
      return;
    }
    try {
      const resp = await fetch("/api/alerts");
      if (!resp.ok) return;
      const data = await resp.json();
      updateAlertsSyncBadge(data && data.mode === "supabase" ? "Cloud Synced · Supabase" : "Local Vault · Cloud Ready");
    } catch (e) {
      updateAlertsSyncBadge("Local Vault");
    }
  }

  async function syncAlertToServer(alertItem) {
    if (!canUseRemoteApi() || !alertItem) return;
    try {
      const resp = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: alertItem.productId,
          targetPrice: alertItem.targetPrice,
          waPhone: state.waPhone || ""
        })
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data && data.mode === "supabase" && data.alert && data.alert.id) {
        alertItem.remoteId = data.alert.id;
        persistState();
        updateAlertsSyncBadge("Cloud Synced · Supabase");
      } else {
        updateAlertsSyncBadge("Local Vault · Cloud Ready");
      }
    } catch (e) {}
  }

  async function deleteAlertOnServer(alertItem) {
    if (!canUseRemoteApi() || !alertItem || !alertItem.remoteId) return;
    try {
      await fetch(`/api/alerts?id=${encodeURIComponent(alertItem.remoteId)}`, { method: "DELETE" });
    } catch (e) {}
  }

  function persistState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    updateCounters();
  }

  function popBadge(el) {
    if (!el) return;
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }

  function updateCounters() {
    alertCount.textContent = state.alerts.length;
    cartCount.textContent = state.cart.length;
    if (savedCount) savedCount.textContent = state.wishlist.length;
    if (dockSavedBadge) dockSavedBadge.textContent = state.wishlist.length;
    if (dockCartBadge) dockCartBadge.textContent = state.cart.length;
  }

  let toastUndoHandler = null;
  if (toastUndoBtn) {
    toastUndoBtn.addEventListener("click", () => {
      if (typeof toastUndoHandler === "function") {
        const fn = toastUndoHandler;
        toastUndoHandler = null;
        fn();
      }
      toastEl.classList.remove("show");
    });
  }

  function showToast(msg, onUndo = null) {
    if (toastMsgEl) toastMsgEl.textContent = msg;
    else toastEl.textContent = msg;
    toastUndoHandler = typeof onUndo === "function" ? onUndo : null;
    if (toastUndoBtn) toastUndoBtn.style.display = toastUndoHandler ? "inline-flex" : "none";
    toastEl.classList.add("show");
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => {
      toastEl.classList.remove("show");
      toastUndoHandler = null;
    }, toastUndoHandler ? 4200 : 2600);
  }

  function toggleWishlist(productId) {
    const exists = state.wishlist.includes(productId);
    state.wishlist = exists
      ? state.wishlist.filter((x) => x !== productId)
      : [productId, ...state.wishlist];
    persistState();
    popBadge(savedCount);
    renderResults();
    if (exists) {
      showToast("Removed from Saved Wishlist", () => {
        if (!state.wishlist.includes(productId)) state.wishlist.unshift(productId);
        persistState();
        renderResults();
        showToast("♥ Restored to Wishlist");
      });
    } else {
      showToast("♥ Saved to your Wishlist");
    }
  }

  function toggleQuickAlert(productId) {
    const p = catalog.find((item) => item.id === productId);
    if (!p) return;
    const existing = state.alerts.find((a) => a.productId === productId);
    if (existing) {
      state.alerts = state.alerts.filter((a) => a.productId !== productId);
      persistState();
      popBadge(alertCount);
      renderResults();
      deleteAlertOnServer(existing);
      showToast(`Alert removed for ${p.brand}`, () => {
        state.alerts.unshift(existing);
        persistState();
        renderResults();
        syncAlertToServer(existing);
        showToast(`🔔 Alert restored for ${p.brand}`);
      });
    } else {
      const insight = Engine.getPriceInsight(p);
      const net = getNetPrice(p);
      const target = Math.max(299, Math.min(insight.minPrice, Math.round((net * 0.92) / 10) * 10));
      setCustomAlert(p, target);
    }
  }

  // Dark / Light Theme
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (btnThemeToggle) btnThemeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  }

  (function initTheme() {
    let saved = "light";
    try { saved = localStorage.getItem(THEME_KEY) || "light"; } catch (e) {}
    applyTheme(saved);
  })();

  if (btnThemeToggle) {
    btnThemeToggle.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      showToast(next === "dark" ? "🌙 Dark mode enabled" : "☀️ Light mode enabled");
    });
  }

  function getBankDiscount(product) {
    return Engine.getBankDiscount(product, selectedBankCard);
  }

  function getNetPrice(product) {
    return Engine.getEffectivePrice(product, selectedBankCard);
  }

  function formatDeliveryDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + (days || 3));
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  }

  function buildPlatformUrl(product) {
    if (window.ShopSathiPhase2 && typeof window.ShopSathiPhase2.buildAffiliateUrl === "function") {
      return window.ShopSathiPhase2.buildAffiliateUrl(product);
    }
    const base = baseUrls[product.platform] || "https://www.google.com/search?q=";
    if (product.platform === "ONDC") return base;
    return base + encodeURIComponent(product.searchSlug || product.title);
  }

  function appendMessage(role, html) {
    const div = document.createElement("div");
    div.className = `msg ${role}`;
    if (role === "bot") {
      div.innerHTML = `<div class="msg-bot-head"><span class="msg-bot-avatar">S</span> ShopSathi AI</div><div>${html}</div>`;
    } else {
      div.innerHTML = html;
    }
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return div;
  }

  function formatSlotPills(slots) {
    const pills = [];
    if (slots.category) pills.push(`<span class="slot-pill">${escapeHtml(slots.category)}</span>`);
    if (slots.minPrice && slots.maxPrice) pills.push(`<span class="slot-pill">₹${formatInr(slots.minPrice)}–₹${formatInr(slots.maxPrice)}</span>`);
    else if (slots.maxPrice) pills.push(`<span class="slot-pill">≤ ₹${formatInr(slots.maxPrice)}</span>`);
    if (slots.size) pills.push(`<span class="slot-pill">Size ${escapeHtml(slots.size)}</span>`);
    if (slots.colors.length) pills.push(`<span class="slot-pill">${escapeHtml(slots.colors.join(", "))}</span>`);
    if (slots.maxDeliveryDays) pills.push(`<span class="slot-pill">≤ ${slots.maxDeliveryDays}d</span>`);
    if (slots.easyReturnOnly) pills.push(`<span class="slot-pill">Easy Return</span>`);
    if (slots.fuzzyCorrected && slots.fuzzyCorrected.length) {
      pills.push(`<span class="slot-pill fuzzy">✨ Typo Fixed: ${escapeHtml(slots.fuzzyCorrected.join(", "))}</span>`);
    }
    pills.push(`<span class="slot-pill">${escapeHtml(slots.location)}</span>`);
    return `<div class="slot-pills">${pills.join("")}</div>`;
  }

  function renderMatchRing(score) {
    const r = 19;
    const c = 2 * Math.PI * r;
    const offset = c - (Math.min(100, Math.max(0, score)) / 100) * c;
    const stroke = score >= 82 ? "#047857" : score >= 68 ? "#4f46e5" : "#ea580c";
    return `
      <div class="match-ring js-xray-toggle" title="Click to inspect TOPSIS 5-axis score breakdown">
        <svg viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="${r}" fill="none" stroke="var(--border)" stroke-width="4.5" />
          <circle cx="24" cy="24" r="${r}" fill="none" stroke="${stroke}" stroke-width="4.5" stroke-linecap="round"
            stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
        </svg>
        <div class="match-ring-text">${score}%</div>
      </div>
    `;
  }

  const STUDIO_PHOTO_CATS = new Set(["mobile", "earbuds", "laptop", "kurta", "sneakers", "jeans", "tshirt", "backpack", "watch"]);

  function renderStudioVisual(cat, swatch, uid) {
    const svgHtml = getCategorySvgIcon(cat, swatch, uid);
    if (!STUDIO_PHOTO_CATS.has(cat)) return svgHtml;
    const tint = swatch || "#6366f1";
    return `
      <div class="studio-photo-lens" style="box-shadow:0 8px 20px rgba(15,23,42,0.14), 0 0 0 2px ${tint}44;">
        <img class="studio-photo-img" src="assets/studio/${cat}.jpg" alt="${escapeHtml(cat)} studio showcase" loading="lazy"
          onerror="this.parentElement.style.display='none'; this.parentElement.nextElementSibling.style.display='grid';" />
      </div>
      <span class="studio-svg-fallback" style="display:none; width:100%; height:100%; place-items:center;">${svgHtml}</span>
    `;
  }

  function getCategorySvgIcon(cat, swatch = "#6366f1", uid = "card") {
    const tint = swatch || "#6366f1";
    const safeId = String(uid).replace(/[^a-zA-Z0-9_-]/g, "");
    const gBody = `sg-${safeId}-b`;
    const gAccent = `sg-${safeId}-a`;
    const gGloss = `sg-${safeId}-g`;
    const sharedDefs = `
      <defs>
        <linearGradient id="${gBody}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${tint}" stop-opacity="0.96"/>
          <stop offset="65%" stop-color="${tint}" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0.88"/>
        </linearGradient>
        <linearGradient id="${gAccent}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="${tint}" stop-opacity="0.28"/>
        </linearGradient>
        <linearGradient id="${gGloss}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/>
          <stop offset="45%" stop-color="#ffffff" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
      </defs>`;

    const icons = {
      mobile: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <rect x="40" y="6" width="40" height="62" rx="8" fill="#0f172a" stroke="#475569" stroke-width="1.5"/>
        <rect x="43" y="9" width="34" height="56" rx="6" fill="url(#${gBody})"/>
        <path d="M43 44 C52 34, 67 49, 77 32 L77 59 C77 62.5 74.5 65 71 65 L49 65 C45.5 65 43 62.5 43 59 Z" fill="url(#${gAccent})"/>
        <rect x="53" y="12" width="14" height="3.2" rx="1.6" fill="#020617"/>
        <circle cx="64" cy="13.6" r="0.9" fill="#38bdf8"/>
        <rect x="46" y="19" width="15" height="17" rx="4" fill="#0f172a" fill-opacity="0.58" stroke="#ffffff" stroke-opacity="0.28" stroke-width="0.7"/>
        <circle cx="51" cy="24" r="2.6" fill="#020617" stroke="#94a3b8" stroke-width="0.8"/>
        <circle cx="51" cy="31" r="2.6" fill="#020617" stroke="#94a3b8" stroke-width="0.8"/>
        <circle cx="56.5" cy="27.5" r="2.2" fill="#020617" stroke="#94a3b8" stroke-width="0.8"/>
        <path d="M43 9 L77 9 L61 65 L43 65 Z" fill="url(#${gGloss})"/>
      </svg>`,
      earbuds: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <path d="M32 42 V31 C32 14 44 8 60 8 C76 8 88 14 88 31 V42" stroke="#334155" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M32 42 V31 C32 14 44 8 60 8 C76 8 88 14 88 31 V42" stroke="url(#${gGloss})" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="24" y="34" width="14" height="26" rx="7" fill="url(#${gBody})" stroke="#1e293b" stroke-width="1.2"/>
        <rect x="82" y="34" width="14" height="26" rx="7" fill="url(#${gBody})" stroke="#1e293b" stroke-width="1.2"/>
        <rect x="35" y="36" width="6" height="22" rx="3" fill="#0f172a" fill-opacity="0.85"/>
        <rect x="79" y="36" width="6" height="22" rx="3" fill="#0f172a" fill-opacity="0.85"/>
        <circle cx="30" cy="47" r="3" fill="#ffffff" fill-opacity="0.35"/>
        <circle cx="90" cy="47" r="3" fill="#ffffff" fill-opacity="0.35"/>
        <circle cx="30" cy="54" r="1.2" fill="#10b981"/>
      </svg>`,
      laptop: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <rect x="22" y="10" width="76" height="46" rx="4.5" fill="#0f172a" stroke="#64748b" stroke-width="1.4"/>
        <rect x="25" y="13" width="70" height="40" rx="2.5" fill="url(#${gBody})"/>
        <path d="M25 39 Q46 21 63 35 T95 25 L95 53 L25 53 Z" fill="url(#${gAccent})"/>
        <path d="M25 13 L68 13 L48 53 L25 53 Z" fill="url(#${gGloss})"/>
        <circle cx="60" cy="11.5" r="0.9" fill="#94a3b8"/>
        <path d="M12 57 H108 L103 64 H17 L12 57 Z" fill="#cbd5e1" stroke="#475569" stroke-width="1.1" stroke-linejoin="round"/>
        <rect x="51" y="57" width="18" height="2.4" rx="1.2" fill="#64748b"/>
      </svg>`,
      kurta: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <path d="M48 9 L60 15 L72 9 L89 19 L97 41 L85 45 L80 28 V66 H40 V28 L35 45 L23 41 L31 19 L48 9 Z" fill="url(#${gBody})" stroke="#1e293b" stroke-opacity="0.45" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M51 9 C55 14 65 14 69 9" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="58" y="14" width="4" height="21" rx="2" fill="#ffffff" fill-opacity="0.22"/>
        <circle cx="60" cy="18" r="1.2" fill="#f8fafc"/>
        <circle cx="60" cy="24" r="1.2" fill="#f8fafc"/>
        <circle cx="60" cy="30" r="1.2" fill="#f8fafc"/>
        <rect x="67" y="23" width="8" height="9" rx="1.5" fill="#ffffff" fill-opacity="0.16" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.8"/>
        <path d="M40 28 V66 H56 L58 15 L48 9 L31 19 Z" fill="url(#${gGloss})"/>
      </svg>`,
      sneakers: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <path d="M18 47 C20 34 31 28 40 28 L52 17 L64 25 C71 30 82 33 96 36 C103 38 106 43 105 49 L18 49 Z" fill="url(#${gBody})" stroke="#0f172a" stroke-opacity="0.45" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M17 49 H106 C106 55 101 59 94 59 H24 C18 59 16 54 17 49 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.2"/>
        <path d="M22 59 H98" stroke="#0f172a" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="5 3"/>
        <path d="M55 24 L61 29 M60 28 L66 32 M65 31 L71 35" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
        <path d="M35 37 Q54 44 82 39" stroke="url(#${gAccent})" stroke-width="4" stroke-linecap="round"/>
        <path d="M21 44 C26 35 36 30 46 29 L55 47 H20 Z" fill="url(#${gGloss})"/>
      </svg>`,
      jeans: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <path d="M38 10 H82 L88 64 H66 L60 32 L54 64 H32 L38 10 Z" fill="url(#${gBody})" stroke="#0f172a" stroke-opacity="0.45" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M37.5 16 H82.5" stroke="#fbbf24" stroke-opacity="0.7" stroke-width="1.2" stroke-dasharray="3 2"/>
        <path d="M39 24 C45 24 49 20 50 16 M81 24 C75 24 71 20 70 16" stroke="#fbbf24" stroke-opacity="0.75" stroke-width="1.1"/>
        <line x1="60" y1="10" x2="60" y2="31" stroke="#0f172a" stroke-opacity="0.4" stroke-width="1.2"/>
        <circle cx="60" cy="13" r="1.4" fill="#d97706"/>
        <path d="M40 34 H50 M70 34 H80" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M38 10 H60 V32 L54 64 H32 Z" fill="url(#${gGloss})"/>
      </svg>`,
      tshirt: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <path d="M44 10 C49 16 71 16 76 10 L96 19 L91 34 L81 31 V64 H39 V31 L29 34 L24 19 L44 10 Z" fill="url(#${gBody})" stroke="#0f172a" stroke-opacity="0.4" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M44 10 C49 18 71 18 76 10" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2" fill="none"/>
        <rect x="65" y="25" width="9" height="10" rx="1.5" fill="#ffffff" fill-opacity="0.16" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.9"/>
        <line x1="39" y1="60" x2="81" y2="60" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1" stroke-dasharray="3 2"/>
        <path d="M44 10 C49 16 60 15 60 15 V64 H39 V31 L29 34 L24 19 Z" fill="url(#${gGloss})"/>
      </svg>`,
      backpack: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <path d="M49 14 V10 C49 7 53 6 60 6 C67 6 71 7 71 10 V14" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
        <rect x="36" y="14" width="48" height="52" rx="14" fill="url(#${gBody})" stroke="#0f172a" stroke-opacity="0.5" stroke-width="1.3"/>
        <rect x="42" y="34" width="36" height="24" rx="7" fill="#0f172a" fill-opacity="0.22" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1"/>
        <line x1="47" y1="39" x2="73" y2="39" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="55" y="37" width="10" height="4" rx="1.5" fill="#e2e8f0"/>
        <path d="M36 26 C36 18 42 14 50 14 H62 L50 66 H48 C40 66 36 60 36 52 Z" fill="url(#${gGloss})"/>
      </svg>`,
      watch: `<svg viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg">${sharedDefs}
        <rect x="49" y="5" width="22" height="15" rx="3" fill="#334155"/>
        <rect x="49" y="54" width="22" height="15" rx="3" fill="#334155"/>
        <circle cx="60" cy="37" r="21" fill="#0f172a" stroke="#94a3b8" stroke-width="2.2"/>
        <circle cx="60" cy="37" r="17.5" fill="url(#${gBody})"/>
        <rect x="80" y="34" width="4.5" height="6" rx="1.5" fill="#cbd5e1"/>
        <circle cx="60" cy="37" r="13.5" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="2 3"/>
        <polyline points="60 27 60 37 67 41" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="60" cy="37" r="2" fill="#f8fafc"/>
        <path d="M44 26 A18 18 0 0 1 73 25 L52 50 A18 18 0 0 1 44 26 Z" fill="url(#${gGloss})"/>
      </svg>`
    };
    return icons[cat] || icons.kurta;
  }

  function renderPriceSparkline(history, width = 170, height = 48) {
    const vals = history && history.length ? history : [1000];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const pad = 6;
    const pts = vals.map((v, i) => {
      const x = pad + (i / Math.max(1, vals.length - 1)) * (width - pad * 2);
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const last = pts[pts.length - 1].split(",");
    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display:block;">
        <polyline fill="none" stroke="var(--cta)" stroke-width="2" points="${pts.join(" ")}" />
        <circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="var(--trust)" />
      </svg>
    `;
  }

  function renderDetailedPriceChart(product) {
    const hist = product.priceHistory60d || [product.basePrice];
    const insight = product.priceInsight || Engine.getPriceInsight(product);
    const vals = [...hist, insight.predicted7d];
    const labels = ["60d", "48d", "36d", "24d", "12d", "Today", "+7d EWMA"];
    const w = 560, h = 185, padL = 50, padR = 32, padT = 28, padB = 30;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = insight.avgPrice;
    const span = max - min || 100;

    const coords = vals.map((v, i) => {
      const x = padL + (i / Math.max(1, vals.length - 1)) * (w - padL - padR);
      const y = padT + (1 - (v - min) / span) * (h - padT - padB);
      return { x, y, v, label: labels[i] || `T-${i}`, isForecast: i === vals.length - 1 };
    });

    const histCoords = coords.slice(0, -1);
    const lastHist = histCoords[histCoords.length - 1];
    const forecastPt = coords[coords.length - 1];
    const avgY = padT + (1 - (avg - min) / span) * (h - padT - padB);
    const poly = histCoords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const area = `${padL},${h - padB} ${poly} ${lastHist.x.toFixed(1)},${h - padB}`;

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;">
        <defs>
          <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ea580c" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#ea580c" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${avgY.toFixed(1)}" x2="${w - padR}" y2="${avgY.toFixed(1)}" stroke="#94a3b8" stroke-dasharray="4 4" stroke-width="1" />
        <text x="${w - padR}" y="${Math.max(13, avgY - 5).toFixed(1)}" text-anchor="end" fill="var(--text-muted)" font-size="9.5">60d Avg ₹${formatInr(avg)} (σ=₹${formatInr(insight.stdDev)})</text>
        <polygon points="${area}" fill="url(#priceFill)" />
        <polyline fill="none" stroke="var(--cta)" stroke-width="2.5" points="${poly}" />
        <line x1="${lastHist.x.toFixed(1)}" y1="${lastHist.y.toFixed(1)}" x2="${forecastPt.x.toFixed(1)}" y2="${forecastPt.y.toFixed(1)}" stroke="var(--indigo)" stroke-width="2.2" stroke-dasharray="5 4" />
        ${coords.map((c, idx) => `
          <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c.isForecast ? 5 : idx === histCoords.length - 1 ? 5 : 3.5}" fill="${c.isForecast ? "var(--indigo)" : c.v === min ? "var(--trust)" : "var(--navy)"}" />
          <text x="${c.x.toFixed(1)}" y="${Math.max(14, c.y - 9).toFixed(1)}" text-anchor="middle" fill="${c.isForecast ? "var(--indigo)" : "var(--navy)"}" font-size="9.5" font-weight="700">₹${formatInr(c.v)}</text>
          <text x="${c.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="var(--text-muted)" font-size="9.5">${c.label}</text>
        `).join("")}
      </svg>
    `;
  }

  // 5-Axis SVG Radar Chart for Comparison Modal
  function renderComparisonRadar(items) {
    const axes = [
      { key: "preference", label: "Style" },
      { key: "price", label: "Price" },
      { key: "quality", label: "Quality" },
      { key: "delivery", label: "Speed" },
      { key: "trust", label: "Trust" }
    ];
    const colors = ["#ea580c", "#4f46e5", "#047857"];
    const cx = 135, cy = 115, maxR = 82;
    const angleFor = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;

    const rings = [0.33, 0.66, 1].map((f) => {
      const pts = axes.map((_, i) => {
        const a = angleFor(i);
        return `${(cx + Math.cos(a) * maxR * f).toFixed(1)},${(cy + Math.sin(a) * maxR * f).toFixed(1)}`;
      }).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="${f < 1 ? "3 3" : "none"}" />`;
    }).join("");

    const spokes = axes.map((ax, i) => {
      const a = angleFor(i);
      const x2 = cx + Math.cos(a) * maxR;
      const y2 = cy + Math.sin(a) * maxR;
      const lx = cx + Math.cos(a) * (maxR + 18);
      const ly = cy + Math.sin(a) * (maxR + 14);
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--border)" stroke-width="1" />
        <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="var(--text-secondary)" font-size="10" font-weight="700">${ax.label}</text>
      `;
    }).join("");

    const polygons = items.map((item, idx) => {
      const col = colors[idx % colors.length];
      const pts = axes.map((ax, i) => {
        const val = ((item.scoreBreakdown && item.scoreBreakdown[ax.key]) || 65) / 100;
        const a = angleFor(i);
        return `${(cx + Math.cos(a) * maxR * val).toFixed(1)},${(cy + Math.sin(a) * maxR * val).toFixed(1)}`;
      }).join(" ");
      return `<polygon points="${pts}" fill="${col}" fill-opacity="0.18" stroke="${col}" stroke-width="2.2" />`;
    }).join("");

    const legend = items.map((item, idx) => `
      <span style="display:inline-flex; align-items:center; gap:6px; font-size:0.75rem; font-weight:600; color:var(--navy);">
        <span style="width:10px; height:10px; border-radius:3px; background:${colors[idx % colors.length]}; display:inline-block;"></span>
        ${escapeHtml(item.brand)} (${escapeHtml(item.platform)}) · ${item.matchScore}%
      </span>
    `).join("");

    return `
      <div class="info-box" style="margin-bottom:14px; display:flex; align-items:center; justify-content:space-around; flex-wrap:wrap; gap:14px;">
        <svg width="270" height="225" viewBox="0 0 270 225">${rings}${spokes}${polygons}</svg>
        <div style="display:flex; flex-direction:column; gap:8px; max-width:300px;">
          <div style="font-size:0.78rem; font-weight:800; color:var(--navy);">🎯 5-Axis TOPSIS Profile Radar</div>
          <p style="font-size:0.74rem; color:var(--text-muted);">Visualizes normalized performance across Style/TF-IDF, Net Price, Bayesian Quality, Delivery Speed, and Return Trust.</p>
          <div style="display:flex; flex-direction:column; gap:5px;">${legend}</div>
        </div>
      </div>
    `;
  }

  // Helper: look up product with full-catalog TOPSIS ranking so scores always match cards
  function getRankedItemById(productId) {
    const inCurrent = lastOrganicResults.find((p) => p.id === productId);
    if (inCurrent) return inCurrent;
    const raw = catalog.find((p) => p.id === productId);
    if (!raw) return null;
    const peerGroup = catalog.filter((p) => p.category === raw.category);
    const ranked = Engine.rankProducts(peerGroup.length ? peerGroup : [raw], { ...currentSlots, category: raw.category, maxPrice: null, minPrice: null, size: null }, { bankCard: selectedBankCard }, customWeights);
    return ranked.organic.find((p) => p.id === productId) || ranked.sponsored.find((p) => p.id === productId) || raw;
  }

  // Interactive Algorithm Lab (Pareto Scatter Plot + 0/1 Knapsack + Math Specs)
  function renderParetoScatterSvg(items) {
    if (!items.length) return `<p style="font-size:0.8rem; color:var(--text-muted);">No products in current filter to plot.</p>`;
    const w = 480, h = 260, padL = 48, padR = 24, padT = 20, padB = 34;
    const prices = items.map(getNetPrice);
    const scores = items.map((p) => p.matchScore);
    const minP = Math.max(200, Math.min(...prices) - Math.round((Math.max(...prices) - Math.min(...prices)) * 0.08 + 100));
    const maxP = Math.max(...prices) + Math.round((Math.max(...prices) - Math.min(...prices)) * 0.08 + 100);
    const minS = Math.max(40, Math.min(...scores) - 6);
    const maxS = Math.min(100, Math.max(...scores) + 4);

    const xOf = (p) => padL + ((getNetPrice(p) - minP) / Math.max(1, maxP - minP)) * (w - padL - padR);
    const yOf = (p) => padT + (1 - (p.matchScore - minS) / Math.max(1, maxS - minS)) * (h - padT - padB);

    const paretoPts = items
      .filter((p) => p.isParetoOptimal)
      .sort((a, b) => getNetPrice(a) - getNetPrice(b));

    const frontierLine = paretoPts.length >= 2
      ? `<polyline fill="none" stroke="var(--trust)" stroke-width="2" stroke-dasharray="5 4" points="${paretoPts.map((p) => `${xOf(p).toFixed(1)},${yOf(p).toFixed(1)}`).join(" ")}" />`
      : "";

    const dots = items.map((p) => {
      const cx = xOf(p).toFixed(1);
      const cy = yOf(p).toFixed(1);
      const isSelected = p.id === selectedScatterId;
      const col = isSelected ? "var(--cta)" : p.isParetoOptimal ? "var(--trust)" : "var(--text-muted)";
      const r = isSelected ? 8.5 : p.isParetoOptimal ? 7 : 5;
      return `
        <g class="js-scatter-dot" data-id="${p.id}" style="cursor:pointer;">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" fill-opacity="0.9" stroke="#fff" stroke-width="${isSelected ? 2.5 : 1.5}">
            <title>${escapeHtml(p.brand)} (${p.platform}) — ₹${formatInr(getNetPrice(p))} | TOPSIS ${p.matchScore}% ${p.isParetoOptimal ? "💎 Pareto Optimal" : ""}</title>
          </circle>
          ${p.isParetoOptimal || isSelected ? `<text x="${cx}" y="${(parseFloat(cy) - 10).toFixed(1)}" text-anchor="middle" fill="var(--navy)" font-size="9" font-weight="700">${escapeHtml(p.brand)}</text>` : ""}
        </g>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;">
        <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="var(--border-strong)" stroke-width="1.2" />
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="var(--border-strong)" stroke-width="1.2" />
        <text x="${(padL + w - padR) / 2}" y="${h - 8}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="600">Net Price (₹) — Lower is Better →</text>
        <text x="14" y="${(padT + h - padB) / 2}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="600" transform="rotate(-90 14 ${(padT + h - padB) / 2})">TOPSIS Score (%)</text>
        <text x="${padL + 6}" y="${padT + 10}" fill="var(--trust)" font-size="9.5" font-weight="700">★ Ideal Zone (Low Price + High Score)</text>
        ${frontierLine}
        ${dots}
      </svg>
    `;
  }

  function renderScatterSelectionPreview(items) {
    const picked = (selectedScatterId && items.find((p) => p.id === selectedScatterId)) || items.find((p) => p.isParetoOptimal) || items[0];
    if (!picked) return "";
    return `
      <div class="list-item" style="margin-top:10px; margin-bottom:0; background:var(--surface);">
        <div>
          <strong>${picked.icon} ${escapeHtml(picked.title)}</strong>
          <div style="font-size:0.74rem; color:var(--text-muted); margin-top:2px;">
            ${picked.platform} · <strong style="color:var(--trust);">₹${formatInr(getNetPrice(picked))}</strong> · TOPSIS ${picked.matchScore}% · ${picked.deliveryDays}d ETA ${picked.isParetoOptimal ? "· 💎 Pareto Best" : ""}
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          <button type="button" class="btn-ghost js-lab-forecast" data-id="${picked.id}" style="padding:5px 9px; font-size:0.73rem;">📈 Forecast</button>
          <a href="${buildPlatformUrl(picked)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="flex:none; padding:5px 11px; font-size:0.73rem;">Buy ↗</a>
        </div>
      </div>
    `;
  }

  function renderAlgoLab() {
    const box = document.getElementById("algoLabContent");
    if (!box) return;

    if (activeLabTab === "pareto") {
      const items = lastOrganicResults.length ? lastOrganicResults : Engine.rankProducts(catalog, currentSlots, { bankCard: selectedBankCard }, customWeights).organic;
      const paretoItems = items.filter((p) => p.isParetoOptimal);
      const w = customWeights || Engine.DEFAULT_WEIGHTS;
      box.innerHTML = `
        <div class="lab-grid-2">
          <div class="scatter-box">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <strong style="font-size:0.84rem; color:var(--navy);">💎 Pareto Skyline Frontier (Click any dot)</strong>
              <span style="font-size:0.72rem; color:var(--trust); font-weight:700;">${paretoItems.length} Non-Dominated Deals</span>
            </div>
            ${renderParetoScatterSvg(items)}
            <div id="labScatterPreview">${renderScatterSelectionPreview(items)}</div>
          </div>
          <div class="info-box" style="display:flex; flex-direction:column; gap:10px;">
            <strong style="font-size:0.84rem; color:var(--navy);">🎛️ Live TOPSIS Weight Sensitivity</strong>
            <p style="font-size:0.75rem; color:var(--text-muted);">Drag any slider to recompute Euclidean distance to Ideal Solution (A⁺) &amp; re-rank all cards live:</p>
            ${[
              ["preference", "Style / TF-IDF", w.preference],
              ["price", "Net Price", w.price],
              ["quality", "Bayesian Quality", w.quality],
              ["delivery", "Delivery Speed", w.delivery],
              ["trust", "Seller & Return Trust", w.trust]
            ].map(([k, lbl, val]) => `
              <label class="weight-item">
                <div style="display:flex; justify-content:space-between;"><span>${lbl}</span><strong id="labW_${k}">${val}%</strong></div>
                <input type="range" class="js-lab-weight" data-key="${k}" min="5" max="60" value="${val}" />
              </label>
            `).join("")}
            <button type="button" class="btn-ghost" id="btnResetLabWeights" style="margin-top:4px;">↺ Reset to Balanced Defaults</button>
          </div>
        </div>
      `;
    } else if (activeLabTab === "knapsack") {
      const opt = Engine.optimizeBudgetCart(catalog, knapsackBudget, {
        slots: currentSlots,
        customWeights,
        bankCard: selectedBankCard,
        categories: knapsackPresetCats,
        priceFn: getNetPrice
      });
      box.innerHTML = `
        <div class="info-box" style="margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <strong style="font-size:0.9rem; color:var(--navy);">🎒 0/1 Multiple-Choice Knapsack DP Optimizer</strong>
            <span style="font-family:var(--font-mono); font-size:0.88rem; font-weight:800; color:var(--cta);">Budget: ₹${formatInr(knapsackBudget)}</span>
          </div>
          <p style="font-size:0.77rem; color:var(--text-muted); margin-bottom:10px;">
            Picks the highest-utility multi-store bundle across distinct categories strictly within your budget. Try a preset kit or drag up to ₹65,000:
          </p>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
            <button type="button" class="chip js-knap-preset" data-budget="2500" data-cats="kurta,tshirt,backpack,watch">₹2,500 Hostel Kit</button>
            <button type="button" class="chip js-knap-preset" data-budget="5000" data-cats="kurta,sneakers,jeans,watch">₹5,000 Festive Wardrobe</button>
            <button type="button" class="chip js-knap-preset" data-budget="19000" data-cats="mobile,earbuds,backpack">₹19,000 Phone + ANC Buds</button>
            <button type="button" class="chip js-knap-preset" data-budget="55000" data-cats="laptop,earbuds,backpack">₹55,000 B.Tech Coding Setup</button>
            <button type="button" class="chip js-knap-preset" data-budget="4000" data-cats="">All Categories</button>
          </div>
          <input type="range" id="labKnapsackSlider" min="1000" max="65000" step="250" value="${knapsackBudget}" style="width:100%; accent-color:var(--cta);" />
          <div class="stat-row" style="margin-top:12px; margin-bottom:0;">
            <div class="stat-pill"><span>Optimal Items</span><strong>${opt.items.length}</strong></div>
            <div class="stat-pill"><span>Bundle Net Cost</span><strong>₹${formatInr(opt.totalCost)}</strong></div>
            <div class="stat-pill"><span>Total Savings vs MRP</span><strong style="color:var(--trust);">₹${formatInr(opt.totalSavings)}</strong></div>
            <div class="stat-pill"><span>Budget Left</span><strong>₹${formatInr(opt.remaining)}</strong></div>
          </div>
        </div>
        ${opt.items.length ? opt.items.map((p) => `
          <div class="list-item">
            <div>
              <strong>${p.icon} ${escapeHtml(p.title)}</strong>
              <div style="font-size:0.74rem; color:var(--text-muted); margin-top:2px;">
                ${p.platform} · <strong style="color:var(--trust);">₹${formatInr(getNetPrice(p))}</strong> (MRP ₹${formatInr(p.mrp)}) · TOPSIS ${p.matchScore}% ${p.isParetoOptimal ? "· 💎 Pareto" : ""}
              </div>
            </div>
            <span class="platform-pill">${p.category}</span>
          </div>
        `).join("") : `<p style="font-size:0.82rem; color:var(--text-muted);">Increase budget slider or switch kit preset to fit items.</p>`}
        <div style="display:flex; justify-content:flex-end; margin-top:12px;">
          <button type="button" class="btn-primary" id="btnApplyKnapsackCart" style="flex:none; padding:10px 18px;" ${opt.items.length ? "" : "disabled"}>
            ⚡ Load Optimal Bundle into Budget Cart (${opt.items.length} items)
          </button>
        </div>
      `;
    } else {
      box.innerHTML = `
        <div class="algo-card-grid">
          <div class="algo-card">
            <strong>1. Damerau-Levenshtein Fuzzy NLP</strong>
            Corrects Hinglish &amp; English shopping typos (e.g. "sneekrs" → sneakers) and extracts ₹1,200 / 50k budgets, sizes, colors, urgency, and pincode tiers.
            <div class="algo-formula">d(s,t) ≤ 2 · Slot Extraction</div>
          </div>
          <div class="algo-card">
            <strong>2. TF-IDF Cosine Similarity</strong>
            Scores semantic overlap between query tokens and normalized multi-store product attributes (title, brand, fabric, tags, reviews).
            <div class="algo-formula">cos(θ) = (q · d) / (‖q‖ ‖d‖)</div>
          </div>
          <div class="algo-card">
            <strong>3. TOPSIS MCDM Ranking</strong>
            Computes vector-normalized Euclidean distance to Positive Ideal (A⁺) &amp; Negative Ideal (A⁻) across 5 weighted criteria including post-card net price.
            <div class="algo-formula">Cᵢ = Dᵢ⁻ / (Dᵢ⁺ + Dᵢ⁻)</div>
          </div>
          <div class="algo-card">
            <strong>4. Bayesian + Wilson Rating</strong>
            Smooths low-review bias so a 5★ item with 4 reviews cannot outrank a 4.5★ item with 5,000 verified buyers.
            <div class="algo-formula">R_b = (v·R + C·m) / (v + C)</div>
          </div>
          <div class="algo-card">
            <strong>5. Z-Score + EWMA 7d Forecast</strong>
            Detects real price drops vs fake inflated MRP using 60-day standard deviation and predicts 7-day price trend + Buy-Now Gauge.
            <div class="algo-formula">Sₜ = α·Pₜ + (1-α)·Sₜ₋₁</div>
          </div>
          <div class="algo-card">
            <strong>6. Pareto Skyline Frontier</strong>
            Flags mathematically non-dominated deals where no rival product is simultaneously cheaper, higher-rated, and faster.
            <div class="algo-formula">∄ b : b ≻ a (Price, Rating, ETA)</div>
          </div>
          <div class="algo-card">
            <strong>7. 0/1 Multiple-Choice Knapsack DP</strong>
            Maximizes multi-store shopping bundle utility &amp; savings across distinct categories strictly within your rupee budget.
            <div class="algo-formula">dp[c] = max(dp[c], dp[c-wᵢ] + vᵢ)</div>
          </div>
        </div>
      `;
    }
  }

  function openPriceHistoryModal(productId) {
    const p = getRankedItemById(productId);
    if (!p) return;
    const insight = p.priceInsight || Engine.getPriceInsight(p);
    const netPrice = getNetPrice(p);
    const coupons = PLATFORM_COUPONS[p.platform] || [];
    const authScore = p.reviewCount >= 1500 ? "94% Verified Buyers (High Confidence)" : p.reviewCount >= 400 ? "88% Verified Buyers" : "79% Moderate Sample";
    const defaultTarget = Math.max(299, Math.min(insight.minPrice, Math.round((netPrice * 0.9) / 10) * 10));

    document.getElementById("priceHistoryContent").innerHTML = `
      <div style="margin-bottom:12px;">
        <div style="font-size:0.75rem; color:var(--text-muted);">${p.platform} · ${p.sellerBadge} · Bayesian ★ ${p.bayesianRating || p.rating} (Wilson ${p.wilsonConfidence || 85}%)</div>
        <div style="font-size:0.96rem; font-weight:700; margin-top:2px; color:var(--navy);">${escapeHtml(p.title)}</div>
      </div>

      <div class="stat-row">
        <div class="stat-pill"><span>Your Net Price</span><strong>₹${formatInr(netPrice)}</strong></div>
        <div class="stat-pill"><span>60-Day Lowest</span><strong style="color:var(--trust);">₹${formatInr(insight.minPrice)}</strong></div>
        <div class="stat-pill"><span>7d EWMA Forecast</span><strong style="color:var(--indigo);">₹${formatInr(insight.predicted7d)}</strong></div>
        <div class="stat-pill"><span>Buy-Now Gauge</span><strong style="color:${insight.buyConfidence >= 70 ? "var(--trust)" : "var(--amber)"};">${insight.buyConfidence}%</strong></div>
      </div>

      <div class="price-chart-box">${renderDetailedPriceChart(p)}</div>

      <div style="margin-bottom:12px;">
        <div style="font-size:0.78rem; font-weight:700; margin-bottom:6px; color:var(--navy);">🎟️ Applicable Coupons &amp; Bank Offers (${p.platform})</div>
        ${coupons.map((c) => `
          <div class="coupon-row">
            <div><span class="coupon-code">${c.code}</span> <span style="margin-left:6px; color:var(--navy);">${c.desc}</span></div>
            <button type="button" class="btn-ghost js-copy-coupon" data-code="${c.code}" style="padding:4px 9px; font-size:0.72rem;">Copy</button>
          </div>
        `).join("")}
      </div>

      <div class="info-box" style="margin-bottom:12px; font-size:0.8rem; line-height:1.6;">
        <strong>Buy vs. Wait Advisor (Z-Score ${insight.zScore >= 0 ? "+" : ""}${insight.zScore}):</strong> <span style="color:${insight.tone === "good" ? "var(--trust)" : "var(--amber)"}; font-weight:700;">${insight.verdict}</span><br/>
        <strong>🔍 MRP Reality Check:</strong> Advertised ${Math.round(((p.mrp - netPrice) / p.mrp) * 100)}% off MRP · <strong>Real Discount vs 60d Avg: ${Math.max(0, Math.round(((insight.avgPrice - netPrice) / insight.avgPrice) * 100))}%</strong> ${insight.isInflatedMrp ? "(⚠️ Inflated MRP detected — judge by 60d avg)" : "(✓ Genuine pricing)"}<br/>
        <strong>🎁 Loyalty Rewards Value:</strong> ${p.platform === "Flipkart" ? `~${Math.min(50, Math.round(netPrice * 0.02))} SuperCoins` : p.platform === "Amazon" ? `~₹${Math.round(netPrice * 0.05)} Amazon Pay Back` : p.platform === "Myntra" ? `~${Math.round(netPrice * 0.04)} SuperCoins / Insider Pts` : `~₹${Math.round(netPrice * 0.03)} Store Reward Points`}<br/>
        ${netPrice >= 1200 ? `<strong>💳 Easy EMI Estimate:</strong> ~₹${formatInr(Math.round(netPrice / 3))}/mo (3m) or ~₹${formatInr(Math.round(netPrice / 6))}/mo (6m)<br/>` : ""}
        <strong>Review Authenticity:</strong> ${authScore} — <em>"${escapeHtml(p.reviewSummary)}"</em>
      </div>

      ${!p.sizes.includes("Free Size") ? `
      <div style="margin-bottom:12px; font-size:0.78rem; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
        <span><strong>Variants / Sizes In Stock:</strong> ${escapeHtml(p.sizes.join(", "))}</span>
        <button type="button" class="link-subtle" id="btnRestockAlert">🔔 Notify if my size restocks</button>
      </div>` : ""}

      <div style="margin-bottom:14px;">
        <div style="font-size:0.76rem; font-weight:700; color:var(--navy); margin-bottom:6px;">💬 Quick Product Q&amp;A</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
          <button type="button" class="chip js-pqa" data-q="fit">True to size / specs?</button>
          <button type="button" class="chip js-pqa" data-q="return">Safe refund?</button>
          <button type="button" class="chip js-pqa" data-q="fabric">Fabric / Build?</button>
          <button type="button" class="chip js-pqa" data-q="gift">Good for gifting?</button>
        </div>
        <div id="pqaAnswer" style="font-size:0.78rem; color:var(--text-secondary); min-height:20px;"></div>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding-top:8px; border-top:1px solid var(--border);">
        <div style="font-size:0.8rem; display:flex; align-items:center; gap:8px;">
          <span>Target Alert: <strong id="modalTargetVal">₹${formatInr(defaultTarget)}</strong></span>
          <input type="range" id="modalTargetSlider" min="${Math.max(250, Math.round(insight.minPrice * 0.75))}" max="${Math.max(defaultTarget, netPrice)}" step="10" value="${defaultTarget}" style="accent-color:var(--cta);" />
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn-ghost" id="btnLogToVault">🛡️ Log to Return Vault</button>
          <button type="button" class="btn-ghost" id="btnSetCustomAlert">🔔 Set Price Alert</button>
          <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}" style="flex:none;">Buy on ${p.platform} ↗</a>
        </div>
      </div>
    `;

    const slider = document.getElementById("modalTargetSlider");
    const valEl = document.getElementById("modalTargetVal");
    slider.addEventListener("input", () => { valEl.textContent = `₹${formatInr(parseInt(slider.value, 10))}`; });
    document.getElementById("btnSetCustomAlert").addEventListener("click", () => {
      setCustomAlert(p, parseInt(slider.value, 10));
      document.getElementById("priceHistoryModal").classList.remove("open");
    });
    const vaultBtn = document.getElementById("btnLogToVault");
    if (vaultBtn) {
      vaultBtn.addEventListener("click", () => {
        if (window.ShopSathiPhase2Plus && typeof window.ShopSathiPhase2Plus.logOrder === "function") {
          window.ShopSathiPhase2Plus.logOrder({
            title: p.title,
            platform: p.platform,
            price: netPrice,
            returnDays: p.returnDays || 7,
            warrantyMonths: ["mobile", "earbuds", "laptop", "watch"].includes(p.category) ? 12 : 0
          });
          showToast(`🛡️ Logged ${p.brand} to Phase 2 Return & Warranty Vault`);
        } else {
          showToast("Vault available in Phase 2 · Return & Warranty tab");
        }
      });
    }
    const restockBtn = document.getElementById("btnRestockAlert");
    if (restockBtn) {
      restockBtn.addEventListener("click", () => {
        state.alerts.unshift({
          id: `rst_${Date.now()}`,
          productId: p.id,
          title: `[Restock Alert] ${p.title}`,
          platform: p.platform,
          currentPrice: netPrice,
          targetPrice: netPrice
        });
        persistState();
        popBadge(alertCount);
        showToast(`🔔 Size restock alert enabled for ${p.brand}`);
      });
    }
    document.querySelectorAll("#priceHistoryContent .js-pqa").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = btn.dataset.q;
        const ansBox = document.getElementById("pqaAnswer");
        if (q === "fit") ansBox.innerHTML = `<strong>Fit / Variant:</strong> ${escapeHtml(p.reviewSummary)} (Options: ${escapeHtml(p.sizes.join(", "))}).`;
        else if (q === "return") ansBox.innerHTML = p.returnType === "Easy Free Return" ? `<strong>✓ Safe Refund:</strong> ${p.returnDays}-day free doorstep return pickup on ${p.platform}.` : `<strong>⚠️ Note:</strong> ${p.returnDays}-day ${p.returnType} only (not a cash refund).`;
        else if (q === "fabric") ansBox.innerHTML = `<strong>Specs / Build:</strong> ${escapeHtml(p.fabric)} · Rated ${p.rating}★ across ${p.reviewCount.toLocaleString("en-IN")} buyers.`;
        else ansBox.innerHTML = `<strong>Gifting:</strong> Arrives by <strong>${formatDeliveryDate(p.deliveryDays)}</strong> · ${p.sellerBadge} (${p.returnDays}d return safety).`;
      });
    });
    document.getElementById("priceHistoryModal").classList.add("open");
  }

  function openQuickViewModal(productId) {
    const p = getRankedItemById(productId);
    if (!p) return;
    activeQuickViewId = p.id;
    const modal = document.getElementById("quickViewModal");
    const box = document.getElementById("quickViewContent");
    if (!modal || !box) return;

    const netPrice = getNetPrice(p);
    const bankSave = getBankDiscount(p);
    const discountPct = Math.round(((p.mrp - netPrice) / p.mrp) * 100);
    const insight = p.priceInsight || Engine.getPriceInsight(p);
    const sb = p.scoreBreakdown || { preference: 75, price: 75, quality: 75, delivery: 75, trust: 75 };
    const inCart = state.cart.includes(p.id);
    const isCompared = compareIds.includes(p.id);
    const isSaved = state.wishlist.includes(p.id);
    const isAlerted = state.alerts.some((a) => a.productId === p.id);
    const platClass = `platform-${p.platform.toLowerCase()}`;

    const variantHtml = (p.sizes && p.sizes.length)
      ? `<div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
          <span style="font-size:0.72rem; font-weight:700; color:var(--text-muted);">Options:</span>
          ${p.sizes.map((s) => {
            const active = currentSlots.size && s.toUpperCase() === currentSlots.size;
            return `<button type="button" class="variant-chip js-size-chip ${active ? "active" : ""}" data-size="${escapeHtml(s)}">${escapeHtml(s)}</button>`;
          }).join("")}
        </div>`
      : "";

    const storeSiblings = p.groupId
      ? catalog
          .filter((item) => item.groupId === p.groupId && !item.isSponsored)
          .sort((a, b) => getNetPrice(a) - getNetPrice(b))
      : [];
    const storeSwitcherHtml = storeSiblings.length > 1
      ? `<div class="qv-store-switcher">
          <div style="font-size:0.71rem; font-weight:800; color:var(--navy);">🏪 Switch Store Price (${storeSiblings.length} Listings)</div>
          <div class="qv-store-list">
            ${storeSiblings.map((sib, idx) => {
              const isCur = sib.id === p.id;
              return `<button type="button" class="qv-store-pill ${isCur ? "active" : "js-qv-switch"}" data-id="${sib.id}" ${isCur ? "disabled" : ""}>
                <span>${escapeHtml(sib.platform)}</span>
                <strong style="font-family:var(--font-mono);">₹${formatInr(getNetPrice(sib))}</strong>
                ${idx === 0 ? `<span style="font-size:0.62rem; opacity:0.9;">(Lowest)</span>` : ""}
              </button>`;
            }).join("")}
          </div>
        </div>`
      : "";

    const axes = [
      ["Preference Fit", sb.preference, "var(--indigo)"],
      ["Price Value", sb.price, "var(--trust)"],
      ["Quality & Spec", sb.quality, "var(--amber)"],
      ["Speed & Delivery", sb.delivery, "#0284c7"],
      ["Seller Trust", sb.trust, "#0d9488"]
    ];

    box.innerHTML = `
      <div class="qv-grid">
        <div class="qv-stage">
          <div style="width:100%; display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <span class="cat-micro-label">${escapeHtml(p.subCategory || p.category)}</span>
            <span class="star-pill">★ ${p.rating} (${p.reviewCount.toLocaleString("en-IN")})</span>
          </div>
          <div class="qv-art-box" aria-hidden="true">
            ${renderStudioVisual(p.category, p.swatch, `qv-${p.id}`)}
          </div>
          <div class="studio-pedestal" style="width:124px; background:${p.swatch || "#4f46e5"};"></div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:center;">
            <span class="studio-color-pill">
              <span class="swatch-dot" style="background:${p.swatch || "#94a3b8"};"></span>
              ${escapeHtml(p.color || "Classic")}
            </span>
            <span class="studio-color-pill">${escapeHtml(p.fabric || "Standard")}</span>
          </div>
          <div style="width:100%; background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:10px 12px; display:flex; flex-direction:column; gap:6px;">
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.71rem; color:var(--text-secondary);">
              <span>60-Day Price Curve</span>
              <strong style="color:var(--indigo);">7d Forecast ₹${formatInr(insight.predicted7d)}</strong>
            </div>
            <div style="display:flex; justify-content:center;">${renderPriceSparkline(p.priceHistory60d, 210, 42)}</div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="deal-gauge-pill ${insight.tone}">${insight.badgeLabel}</span>
              <span style="font-size:0.7rem; font-weight:700; color:var(--text-muted);">${insight.buyConfidence}% Buy Score</span>
            </div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="platform-pill ${platClass}">${p.platform}</span>
            <span class="meta-badge">${escapeHtml(p.sellerBadge)}</span>
            ${p.isSponsored ? `<span class="sponsored-tag">Sponsored</span>` : `<span class="rank-num top-pick">TOPSIS ${p.matchScore}%</span>`}
            ${p.isParetoOptimal ? `<span class="pareto-tag">💎 Pareto Best</span>` : ""}
          </div>

          <div>
            <h4 style="font-size:1.08rem; font-weight:800; color:var(--navy); line-height:1.35;">${escapeHtml(p.title)}</h4>
            <div style="font-size:0.78rem; color:var(--text-secondary); margin-top:3px;">
              By <strong>${escapeHtml(p.brand)}</strong> · Bayesian ★ ${p.bayesianRating || p.rating} · Wilson Trust ${p.wilsonConfidence || 85}%
            </div>
          </div>

          <div class="price-row" style="padding:10px 12px; background:var(--bg); border:1px solid var(--border); border-radius:12px;">
            <span class="eff-price" style="font-size:1.35rem;">₹${formatInr(netPrice)}</span>
            <span class="mrp">₹${formatInr(p.mrp)}</span>
            <span class="save-tag">${discountPct}% off${bankSave > 0 ? ` · Extra ₹${formatInr(bankSave)} card off` : ""}</span>
          </div>

          ${storeSwitcherHtml}
          ${variantHtml}

          <div class="info-box" style="padding:10px 12px; display:flex; flex-direction:column; gap:6px;">
            <div style="font-size:0.72rem; font-weight:800; color:var(--navy);">🧠 5-Axis TOPSIS Breakdown</div>
            ${axes.map(([label, val, col]) => `
              <div class="xray-row">
                <span style="font-size:0.7rem; color:var(--text-secondary);">${label}</span>
                <div class="xray-bar-bg"><div class="xray-bar-fill" style="width:${val}%; background:${col};"></div></div>
                <span class="xray-val">${val}</span>
              </div>
            `).join("")}
          </div>

          <div class="pros-cons" style="font-size:0.76rem; line-height:1.5;">
            <div><strong style="color:var(--trust);">✓ Why Buy:</strong> ${escapeHtml(p.rationale)}</div>
            <div><strong style="color:var(--text-secondary);">🛡️ Policy & ETA:</strong> Arrives <strong>${formatDeliveryDate(p.deliveryDays)}</strong> · ${p.returnDays}-day ${escapeHtml(p.returnType)}</div>
            <div><strong style="color:var(--text-muted);">💬 Buyer Summary:</strong> ${escapeHtml(p.reviewSummary)}</div>
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap; padding-top:4px;">
            <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}" style="min-width:165px;">Buy on ${p.platform} ↗</a>
            <button type="button" class="btn-ghost js-qv-cart ${inCart ? "selected" : ""}" data-id="${p.id}">${inCart ? "✓ In Cart" : "+ Add to Cart"}</button>
            <button type="button" class="btn-ghost js-qv-heart ${isSaved ? "selected" : ""}" data-id="${p.id}">${isSaved ? "♥ Saved" : "♡ Save"}</button>
            <button type="button" class="btn-ghost js-qv-alert ${isAlerted ? "selected" : ""}" data-id="${p.id}">${isAlerted ? "🔔 Watching" : "🔔 Watch Price"}</button>
            <button type="button" class="btn-ghost js-qv-compare ${isCompared ? "selected" : ""}" data-id="${p.id}">${isCompared ? "✓ Comparing" : "+ Compare"}</button>
            <button type="button" class="btn-ghost js-qv-forecast" data-id="${p.id}">📈 Full 60d Forecast</button>
            <button type="button" class="btn-ghost js-qv-vault" data-id="${p.id}">🛡️ Log to Vault</button>
          </div>
        </div>
      </div>
    `;
    modal.classList.add("open");
  }

  function setCustomAlert(product, targetPrice) {
    const eff = getNetPrice(product);
    const removed = state.alerts.find((a) => a.productId === product.id);
    if (removed) deleteAlertOnServer(removed);
    state.alerts = state.alerts.filter((a) => a.productId !== product.id);
    const newAlert = {
      id: `al_${Date.now()}`,
      productId: product.id,
      title: product.title,
      platform: product.platform,
      currentPrice: eff,
      targetPrice
    };
    state.alerts.unshift(newAlert);
    persistState();
    popBadge(alertCount);
    renderResults();
    syncAlertToServer(newAlert);
    showToast(`Alert set: ${product.brand} @ ₹${formatInr(targetPrice)}`);
  }

  // Unified Multi-Store Budget Cart
  function toggleCart(productId) {
    if (state.cart.includes(productId)) {
      state.cart = state.cart.filter((id) => id !== productId);
      showToast("Removed from Budget Cart", () => {
        if (!state.cart.includes(productId)) state.cart.unshift(productId);
        persistState();
        popBadge(cartCount);
        renderResults();
        showToast("🛒 Restored to Budget Cart");
      });
    } else {
      state.cart.unshift(productId);
      showToast("Added to Multi-Store Budget Cart");
    }
    persistState();
    popBadge(cartCount);
    renderResults();
  }

  function renderCartModal() {
    const box = document.getElementById("cartContent");
    const items = state.cart.map((id) => catalog.find((p) => p.id === id)).filter(Boolean);
    const totalNet = items.reduce((sum, p) => sum + getNetPrice(p), 0);
    const totalMrp = items.reduce((sum, p) => sum + p.mrp, 0);
    const totalSave = Math.max(0, totalMrp - totalNet);
    const pct = Math.min(100, Math.round((totalNet / Math.max(500, state.cartBudget)) * 100));
    const overBudget = totalNet > state.cartBudget;

    const knapsackBanner = `
      <div class="info-box" style="margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; border-color:rgba(79,70,229,0.28); background:var(--indigo-soft);">
        <div style="font-size:0.78rem; color:var(--navy);">
          <strong>🎒 0/1 Knapsack AI Auto-Builder:</strong> Let DP pick the highest-value multi-store bundle under <strong>₹${formatInr(state.cartBudget)}</strong>.
        </div>
        <button type="button" class="btn-navy" id="btnAutoKnapsackCart" style="padding:6px 12px; font-size:0.74rem;">⚡ Auto-Optimize Cart</button>
      </div>
    `;

    if (!items.length) {
      box.innerHTML = `
        ${knapsackBanner}
        <p style="font-size:0.84rem; color:var(--text-muted);">Aapka multi-store budget cart abhi khaali hai. Kisi bhi product card par <strong>+ Cart</strong> dabakar items jodein ya upar <strong>⚡ Auto-Optimize Cart</strong> chalayein.</p>
      `;
      const autoBtn = document.getElementById("btnAutoKnapsackCart");
      if (autoBtn) autoBtn.addEventListener("click", applyKnapsackToCart);
      return;
    }

    box.innerHTML = `
      ${knapsackBanner}
      <div class="info-box" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <div style="font-size:0.82rem;">
            <strong>Cart Total: ₹${formatInr(totalNet)}</strong> / Target Budget: <strong id="cartBudgetVal">₹${formatInr(state.cartBudget)}</strong>
          </div>
          <span id="cartBudgetStatus" style="font-size:0.75rem; font-weight:700; color:${overBudget ? "var(--rose)" : "var(--trust)"};">
            ${overBudget ? `₹${formatInr(totalNet - state.cartBudget)} over budget` : `₹${formatInr(state.cartBudget - totalNet)} left · Saving ₹${formatInr(totalSave)} vs MRP`}
          </span>
        </div>
        <div style="height:8px; background:var(--border); border-radius:999px; overflow:hidden; margin-bottom:10px;">
          <div id="cartBudgetFill" style="width:${pct}%; height:100%; background:${overBudget ? "var(--rose)" : "var(--trust)"}; transition:width 0.25s ease;"></div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; font-size:0.76rem; color:var(--text-secondary);">
          <span>Adjust Budget:</span>
          <input type="range" id="cartBudgetSlider" min="1000" max="65000" step="250" value="${state.cartBudget}" style="flex:1; accent-color:var(--cta);" />
        </div>
      </div>

      ${items.map((p) => `
        <div class="list-item">
          <div class="list-item-main">
            <div class="mini-studio-thumb" aria-hidden="true">${getCategorySvgIcon(p.category, p.swatch, `cart-${p.id}`)}</div>
            <div style="min-width:0;">
              <strong class="js-quickview-btn" data-id="${p.id}" style="cursor:pointer;">${escapeHtml(p.title)}</strong>
              <div style="font-size:0.75rem; color:var(--text-muted); margin-top:3px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span class="platform-pill platform-${p.platform.toLowerCase()}" style="padding:1px 7px; font-size:0.65rem;">${p.platform}</span>
                <strong style="color:var(--trust);">₹${formatInr(getNetPrice(p))}</strong> · ↩️ ${p.returnDays}d return
              </div>
            </div>
          </div>
          <div style="display:flex; gap:6px; flex-shrink:0;">
            <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}" style="flex:none; padding:6px 11px;">Checkout ↗</a>
            <button class="btn-ghost js-del-cart" data-id="${p.id}" style="color:var(--rose);">Remove</button>
          </div>
        </div>
      `).join("")}
      <div style="margin-top:12px; display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap;">
        ${items.length >= 2 ? `<button type="button" class="btn-navy" id="btnCompareCartItems">📊 Compare Cart Items</button>` : ""}
        <button type="button" class="nav-btn wa-accent" id="btnShareCartWa">📤 Copy Cart Plan for WhatsApp</button>
      </div>
    `;

    document.getElementById("btnAutoKnapsackCart").addEventListener("click", applyKnapsackToCart);
    const budgetSliderEl = document.getElementById("cartBudgetSlider");
    budgetSliderEl.addEventListener("input", (e) => {
      state.cartBudget = parseInt(e.target.value, 10);
      knapsackBudget = state.cartBudget;
      const valEl = document.getElementById("cartBudgetVal");
      const statusEl = document.getElementById("cartBudgetStatus");
      const fillEl = document.getElementById("cartBudgetFill");
      const isOver = totalNet > state.cartBudget;
      const barPct = Math.min(100, Math.round((totalNet / Math.max(500, state.cartBudget)) * 100));
      if (valEl) valEl.textContent = `₹${formatInr(state.cartBudget)}`;
      if (statusEl) {
        statusEl.style.color = isOver ? "var(--rose)" : "var(--trust)";
        statusEl.textContent = isOver
          ? `₹${formatInr(totalNet - state.cartBudget)} over budget`
          : `₹${formatInr(state.cartBudget - totalNet)} left · Saving ₹${formatInr(totalSave)} vs MRP`;
      }
      if (fillEl) {
        fillEl.style.width = `${barPct}%`;
        fillEl.style.background = isOver ? "var(--rose)" : "var(--trust)";
      }
    });
    budgetSliderEl.addEventListener("change", () => {
      persistState();
      renderCartModal();
    });
    const cmpCartBtn = document.getElementById("btnCompareCartItems");
    if (cmpCartBtn) {
      cmpCartBtn.addEventListener("click", () => {
        compareIds = items.slice(0, 3).map((p) => p.id);
        updateCompareBar();
        document.getElementById("cartModal").classList.remove("open");
        openCompareModal();
      });
    }
    document.getElementById("btnShareCartWa").addEventListener("click", () => {
      const txt = "🛒 *My ShopSathi Shopping Plan* (Budget: ₹" + formatInr(state.cartBudget) + "):\n" +
        items.map((p, i) => `${i + 1}. ${p.brand} (${p.platform}) — ₹${formatInr(getNetPrice(p))}`).join("\n") +
        `\n\n*Total: ₹${formatInr(totalNet)}* (Saving ₹${formatInr(totalSave)} vs MRP)`;
      if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
      showToast("📤 Cart plan copied for WhatsApp!");
    });
  }

  function applyKnapsackToCart() {
    const opt = Engine.optimizeBudgetCart(catalog, state.cartBudget, {
      slots: currentSlots,
      customWeights,
      bankCard: selectedBankCard,
      categories: knapsackPresetCats,
      priceFn: getNetPrice
    });
    if (!opt.items.length) {
      showToast("Budget too low for multi-item bundle — try ₹1,250+");
      return;
    }
    state.cart = opt.items.map((p) => p.id);
    persistState();
    popBadge(cartCount);
    renderResults();
    renderCartModal();
    showToast(`🎒 Knapsack DP packed ${opt.items.length} optimal items (₹${formatInr(opt.totalCost)}, saving ₹${formatInr(opt.totalSavings)})!`);
  }

  function renderQuickRecentChips() {
    const container = document.getElementById("quickPrompts");
    if (!container || !state.recentSearches.length) return;
    container.innerHTML = state.recentSearches.slice(0, 3).map((q) => {
      const label = q.length > 26 ? q.slice(0, 26) + "…" : q;
      return `<button class="chip" data-query="${escapeHtml(q)}">🕒 ${escapeHtml(label)}</button>`;
    }).join("");
  }

  // Visual Photo Color Analyzer
  function classifyRgbColor(r, g, b) {
    if (r > 205 && g > 205 && b > 205) return "white";
    if (r < 65 && g < 65 && b < 65) return "black";
    if (g > r + 15 && g > b + 10) return "green";
    if (b > r + 18 && b > g + 10) return "blue";
    if (r > g + 35 && r > b + 10) return "pink";
    return "pastel";
  }

  function handlePhotoUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, 40, 40);
        const data = ctx.getImageData(8, 8, 24, 24).data;
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
        }
        r = Math.round(r / count); g = Math.round(g / count); b = Math.round(b / count);
        const detectedColor = classifyRgbColor(r, g, b);
        const cat = document.getElementById("visualCatHint").value;
        const query = `${detectedColor} ${cat}`;

        document.getElementById("visualPreviewResult").innerHTML = `
          <div class="info-box" style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <img src="${ev.target.result}" alt="Uploaded" style="width:48px; height:48px; object-fit:cover; border-radius:9px; border:1px solid var(--border);" />
              <div style="font-size:0.8rem;">
                <strong>Detected Tone:</strong> <span style="text-transform:capitalize;">${detectedColor}</span>
                <div style="color:var(--text-muted); font-size:0.74rem;">Category: ${escapeHtml(cat)}</div>
              </div>
            </div>
            <button type="button" class="btn-primary" id="btnApplyVisualSearch" style="flex:none; padding:8px 14px;">Find Matches ↗</button>
          </div>
        `;
        document.getElementById("btnApplyVisualSearch").addEventListener("click", () => {
          document.getElementById("visualModal").classList.remove("open");
          handleUserQuery(`Visual photo match: ${query}`);
        });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function getActiveFilters() {
    const maxSlider = parseInt(filterBudget.value, 10);
    return {
      category: filterCategory.value,
      platforms: activePlatforms,
      easyReturnOnly: filterEasyReturn.checked,
      maxPrice: maxSlider < 60000 ? maxSlider : null,
      sortBy: filterSort.value,
      bankCard: selectedBankCard,
      searchText: quickSearchInput ? quickSearchInput.value : ""
    };
  }

  function syncCategoryPills(catVal) {
    if (!categoryPillsBar) return;
    categoryPillsBar.querySelectorAll(".cat-pill").forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.cat === catVal);
    });
  }

  function renderActiveFiltersBar() {
    if (!activeFiltersBar) return;
    const chips = [];
    const cat = filterCategory.value !== "all" ? filterCategory.value : currentSlots.category;
    if (cat) chips.push({ key: "category", label: `Category: ${cat}` });
    const maxSlider = parseInt(filterBudget.value, 10);
    const maxBudget = maxSlider < 60000 ? maxSlider : currentSlots.maxPrice;
    if (maxBudget) chips.push({ key: "budget", label: `Budget ≤ ₹${formatInr(maxBudget)}` });
    if (currentSlots.size) chips.push({ key: "size", label: `Size: ${currentSlots.size}` });
    if (currentSlots.colors && currentSlots.colors.length) chips.push({ key: "colors", label: `Color: ${currentSlots.colors.join(", ")}` });
    if (parseInt(filterMaxDays.value, 10) > 0 || currentSlots.maxDeliveryDays) {
      const d = parseInt(filterMaxDays.value, 10) || currentSlots.maxDeliveryDays;
      chips.push({ key: "delivery", label: `Delivery ≤ ${d}d` });
    }
    if (filterEasyReturn.checked || currentSlots.easyReturnOnly) chips.push({ key: "return", label: "Safe Refund Only" });
    if (dealRadarOnly) chips.push({ key: "dealRadar", label: "🔥 Verified 60d Lows" });
    if (savedOnly) chips.push({ key: "saved", label: "♥ Saved Wishlist" });
    if (selectedBankCard !== "none") chips.push({ key: "bank", label: `Card: ${selectedBankCard.toUpperCase()}` });
    if (quickSearchInput && quickSearchInput.value.trim()) chips.push({ key: "search", label: `Search: "${quickSearchInput.value.trim()}"` });
    if (activePlatforms.length < 6) chips.push({ key: "platforms", label: `Stores: ${activePlatforms.length}/6` });
    if (customWeights) chips.push({ key: "weights", label: "Custom TOPSIS Weights" });

    if (!chips.length) {
      activeFiltersBar.style.display = "none";
      activeFiltersBar.innerHTML = "";
      return;
    }

    activeFiltersBar.style.display = "flex";
    activeFiltersBar.innerHTML = `
      <span style="font-size:0.72rem; font-weight:700; color:var(--text-muted);">Active Filters:</span>
      ${chips.map((c) => `<button type="button" class="active-filter-chip" data-clear="${c.key}">${escapeHtml(c.label)} <span>✕</span></button>`).join("")}
      <button type="button" class="link-subtle" id="btnClearAllActiveFilters" style="margin-left:auto;">Clear All</button>
    `;
  }

  function renderCard(p, rankIdx, isSponsoredCard = false) {
    const isCompared = compareIds.includes(p.id);
    const inCart = state.cart.includes(p.id);
    const isSaved = state.wishlist.includes(p.id);
    const isAlerted = state.alerts.some((a) => a.productId === p.id);
    const bankOff = getBankDiscount(p);
    const netPrice = getNetPrice(p);
    const discountPct = Math.round(((p.mrp - netPrice) / p.mrp) * 100);
    const savedRs = Math.max(0, p.mrp - netPrice);
    const productUrl = buildPlatformUrl(p);
    const insight = p.priceInsight || Engine.getPriceInsight(p);
    const sb = p.scoreBreakdown || { preference: 75, price: 75, quality: 75, delivery: 75, trust: 75 };
    const vsAvgDelta = insight.avgPrice - netPrice;

    let siblingHtml = "";
    if (p.siblings && p.siblings.length > 0) {
      const cheapest = [...p.siblings, { platform: p.platform, effectivePrice: netPrice }]
        .sort((a, b) => a.effectivePrice - b.effectivePrice)[0];
      const sibIds = [p.id, ...p.siblings.map((s) => s.id)].slice(0, 3).join(",");
      siblingHtml = `
        <div class="sibling-note">
          <span>Also on ${p.siblings.map((s) => `${s.platform} ₹${formatInr(s.effectivePrice)}`).join(", ")} · <strong style="color:var(--trust);">Best: ${cheapest.platform}</strong></span>
          <button type="button" class="sibling-compare-btn js-compare-bundle" data-ids="${sibIds}">Compare ⚖️</button>
        </div>
      `;
    }

    const watchOut = bankOff > 0
      ? `Includes ₹${formatInr(bankOff)} extra ${selectedBankCard.toUpperCase()} bank discount`
      : p.shippingFee > 0
        ? `Adds ₹${p.shippingFee} shipping`
        : p.returnType !== "Easy Free Return"
          ? `${p.returnType} only`
          : vsAvgDelta >= 80
            ? `₹${formatInr(vsAvgDelta)} below 60d avg · 7d EWMA: ₹${formatInr(insight.predicted7d)}`
            : insight.tone === "wait"
              ? `60d low was ₹${formatInr(insight.minPrice)} (7d EWMA: ₹${formatInr(insight.predicted7d)})`
              : `7d EWMA forecast: ₹${formatInr(insight.predicted7d)} · Zero hidden fees`;

    const platClass = `plat-${(p.platform || "").toLowerCase()}`;
    const catClass = `cat-${(p.category || "kurta").toLowerCase()}`;

    const variantPillsHtml = (p.sizes && p.sizes.length && !p.sizes.includes("Free Size"))
      ? `<div class="variant-pills">${p.sizes.slice(0, 4).map((s) => {
          const isSizeActive = currentSlots.size && s.toUpperCase() === currentSlots.size;
          return `<button type="button" class="variant-chip js-size-chip ${isSizeActive ? "active" : ""}" data-size="${escapeHtml(s)}" title="Filter by ${escapeHtml(s)}">${escapeHtml(s)}</button>`;
        }).join("")}${p.sizes.length > 4 ? `<span class="variant-chip">+${p.sizes.length - 4}</span>` : ""}</div>`
      : "";

    return `
      <article class="product-card ${catClass} ${isSponsoredCard ? "sponsored" : ""} ${!isSponsoredCard && rankIdx === 0 ? "rank-top" : ""}" style="animation-delay:${Math.min(rankIdx * 45, 280)}ms;">
        <div class="card-visual js-studio-stage" data-id="${p.id}" title="Click for Studio Quick-View">
          <div class="studio-top-row">
            <div class="rank-ribbon">
              <span class="cat-micro-label">${escapeHtml(p.subCategory || p.category)}</span>
              <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                ${isSponsoredCard ? `<span class="sponsored-tag">Sponsored</span>` : `<span class="rank-num ${rankIdx === 0 ? "top-pick" : ""}">${rankIdx === 0 ? "🏆 #1 Best Pick" : `#${rankIdx + 1} TOPSIS`}</span>`}
                ${p.isParetoOptimal ? `<span class="pareto-tag">💎 Pareto Best</span>` : ""}
              </div>
            </div>
            <div class="visual-badges">
              <span class="platform-pill ${platClass}">${p.platform}</span>
              ${!isSponsoredCard ? renderMatchRing(p.matchScore) : ""}
            </div>
          </div>

          <div class="studio-stage-center">
            <div class="studio-art-wrap" aria-hidden="true">
              ${renderStudioVisual(p.category, p.swatch, p.id)}
            </div>
            <div class="studio-pedestal" style="background:${p.swatch || "#4f46e5"};"></div>
          </div>

          <div class="studio-bottom-row">
            <span class="studio-color-pill">
              <span class="swatch-dot" style="background:${p.swatch || "#94a3b8"};" title="${escapeHtml(p.color)}"></span>
              ${escapeHtml(p.color || "Classic")}
            </span>
            <div class="studio-pill-group">
              <button type="button" class="studio-alert-btn js-quick-alert ${isAlerted ? "alerted" : ""}" data-id="${p.id}" aria-label="${isAlerted ? "Remove Price Alert" : "Set 1-Tap Price Alert"}" title="${isAlerted ? "Watching Price Drop (click to remove)" : "1-Tap Price Drop Alert"}">🔔</button>
              <button type="button" class="studio-heart-btn js-heart-btn ${isSaved ? "saved" : ""}" data-id="${p.id}" aria-label="${isSaved ? "Remove from Wishlist" : "Save to Wishlist"}" title="${isSaved ? "Saved in Wishlist" : "Save to Wishlist"}">${isSaved ? "♥" : "♡"}</button>
              <button type="button" class="studio-qv-pill js-quickview-btn" data-id="${p.id}" aria-label="Quick view ${escapeHtml(p.title)}">Quick View ↗</button>
            </div>
          </div>
        </div>

        <div class="card-body">
          <div>
            <div class="product-title js-quickview-btn" data-id="${p.id}" style="cursor:pointer;" title="Open Quick View">${escapeHtml(p.title)}</div>
            <div class="product-sub">${escapeHtml(p.brand)} · ${escapeHtml(p.fabric)}</div>
            ${variantPillsHtml}
          </div>

          <div class="price-stars-block">
            <div class="price-row">
              <span class="eff-price">₹${formatInr(netPrice)}</span>
              <span class="mrp">₹${formatInr(p.mrp)}</span>
              <span class="save-tag">${discountPct}% off · Save ₹${formatInr(savedRs)}</span>
            </div>
            <span class="star-pill" title="Bayesian Trust Rating: ${p.bayesianRating}★ | Wilson Confidence: ${p.wilsonConfidence}%">★ ${p.rating} (${p.reviewCount.toLocaleString("en-IN")})</span>
          </div>

          <div class="deal-meta-strip">
            <span class="deal-gauge-pill ${insight.tone}">${insight.badgeLabel} · ${insight.buyConfidence}%</span>
            <span class="js-history-btn" data-id="${p.id}" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;" title="Click for full 60d price history & EWMA forecast">
              ${renderPriceSparkline(p.priceHistory60d, 64, 18)}
            </span>
            <span style="font-size:0.72rem; color:var(--text-secondary);">🚚 <strong>${formatDeliveryDate(p.deliveryDays)}</strong></span>
          </div>

          <div class="pros-cons">
            <div><strong style="color:var(--trust);">✓ Pro:</strong> ${escapeHtml(p.rationale)}</div>
            <div><strong style="color:var(--text-muted);">• Intel:</strong> ${escapeHtml(watchOut)}</div>
          </div>

          ${!isSponsoredCard ? `
          <div class="mini-xray-strip js-xray-toggle" title="5-Axis TOPSIS Profile (Style · Price · Quality · Speed · Trust) — Click to expand">
            <div class="mini-xray-seg"><span style="width:${sb.preference}%; background:#7c3aed;"></span></div>
            <div class="mini-xray-seg"><span style="width:${sb.price}%; background:#059669;"></span></div>
            <div class="mini-xray-seg"><span style="width:${sb.quality}%; background:#d97706;"></span></div>
            <div class="mini-xray-seg"><span style="width:${sb.delivery}%; background:#0284c7;"></span></div>
            <div class="mini-xray-seg"><span style="width:${sb.trust}%; background:#0d9488;"></span></div>
          </div>` : ""}

          <!-- Expandable Color-Coded TOPSIS X-Ray Panel -->
          <div class="xray-panel">
            <div style="display:flex; justify-content:space-between; font-weight:700; color:var(--navy); margin-bottom:2px;">
              <span>🧠 TOPSIS Closeness: ${p.topsisCloseness}</span>
              <span style="color:var(--indigo);">Z-Score: ${insight.zScore >= 0 ? "+" : ""}${insight.zScore}</span>
            </div>
            ${[
              ["Style/TF-IDF", sb.preference, "bar-pref"],
              ["Net Price", sb.price, "bar-price"],
              ["Bayesian ★", sb.quality, "bar-qual"],
              ["Delivery ETA", sb.delivery, "bar-del"],
              ["Seller Trust", sb.trust, "bar-trust"]
            ].map(([label, val, barCls]) => `
              <div class="xray-row">
                <span>${label}</span>
                <div class="xray-bar-bg"><div class="xray-bar-fill ${barCls}" style="width:${val}%;"></div></div>
                <span class="xray-val">${val}</span>
              </div>
            `).join("")}
          </div>

          ${siblingHtml}

          <div class="card-actions">
            <a href="${productUrl}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}">
              Buy on ${p.platform} ↗
            </a>
            <button type="button" class="btn-ghost js-cart-btn ${inCart ? "selected" : ""}" data-id="${p.id}" title="Add to Multi-Store Budget Cart">
              ${inCart ? "✓ Cart" : "+ Cart"}
            </button>
            <button type="button" class="btn-ghost js-compare-btn ${isCompared ? "selected" : ""}" data-id="${p.id}" title="Add to Side-by-Side Comparison">
              ${isCompared ? "✓" : "⚖️"}
            </button>
          </div>

          <div class="cta-trust-line">
            <span style="color:${p.returnType === "Easy Free Return" ? "var(--trust)" : "var(--amber)"};">${p.returnType === "Easy Free Return" ? "✓ Safe Refund" : "⚠️ Replacement"} (${p.returnDays}d) · ${p.verifiedMinsAgo}m ago</span>
            <div class="card-micro-links">
              <button type="button" class="link-subtle js-xray-toggle">🧠 Why #${rankIdx + 1}?</button>
              <button type="button" class="link-subtle js-history-btn" data-id="${p.id}">📈 Forecast</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderBundleSuggestion(organic) {
    if (!organic.length) { bundleSection.style.display = "none"; return; }
    const primary = organic[0];
    const complementMap = { kurta: "watch", sneakers: "jeans", mobile: "earbuds", laptop: "backpack", earbuds: "mobile", jeans: "tshirt", tshirt: "sneakers", backpack: "laptop", watch: "kurta" };
    const complementCat = complementMap[primary.category] || "backpack";
    const complement = catalog.find((p) => p.category === complementCat && !p.isSponsored);
    if (!complement || complement.id === primary.id) { bundleSection.style.display = "none"; return; }

    const bundleTotal = getNetPrice(primary) + getNetPrice(complement);
    bundleSection.style.display = "block";
    bundleSection.innerHTML = `
      <div class="bundle-card">
        <div>
          <div style="font-size:0.72rem; font-weight:800; color:var(--indigo); text-transform:uppercase; letter-spacing:0.03em;">✨ Smart Complete-the-Look Pair · Cross-Store</div>
          <div style="font-size:0.87rem; font-weight:600; color:var(--navy); margin-top:2px;">
            Pair <strong>${escapeHtml(primary.brand)}</strong> (${primary.platform}) + <strong>${escapeHtml(complement.brand)}</strong> (${complement.platform}) for <strong>₹${formatInr(bundleTotal)}</strong> total
          </div>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn-ghost js-open-knapsack-lab">🎒 Optimize Budget</button>
          <button type="button" class="btn-navy js-compare-bundle" data-ids="${primary.id},${complement.id}">Compare Pair</button>
        </div>
      </div>
    `;
  }

  function syncQuickStoreBar() {
    const bar = document.getElementById("quickStoreBar");
    if (!bar) return;
    const isAll = activePlatforms.length === 6;
    bar.querySelectorAll(".store-qchip").forEach((btn) => {
      const store = btn.dataset.store;
      if (store === "all") btn.classList.toggle("active", isAll);
      else btn.classList.toggle("active", !isAll && activePlatforms.includes(store));
    });
  }

  function syncBudgetBarUI(maxVal) {
    if (!quickBudgetBar) return;
    const cap = !maxVal || maxVal >= 60000 ? 60000 : maxVal;
    quickBudgetBar.querySelectorAll(".budget-qchip").forEach((chip) => {
      const target = parseInt(chip.dataset.budget, 10);
      chip.classList.toggle("active", target === cap);
    });
  }

  function syncBankBarUI(bankVal) {
    if (!quickBankBar) return;
    quickBankBar.querySelectorAll(".bank-qchip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.bank === (bankVal || "none"));
    });
  }

  function renderResults() {
    const filters = getActiveFilters();
    syncCategoryPills(filters.category);
    syncQuickStoreBar();
    syncBudgetBarUI(filters.maxPrice || currentSlots.maxPrice);
    syncBankBarUI(selectedBankCard);
    renderActiveFiltersBar();

    const res = Engine.rankProducts(catalog, currentSlots, filters, customWeights);
    let organic = res.organic;
    const sponsored = res.sponsored;
    const weights = res.weights;

    const maxDays = parseInt(filterMaxDays.value, 10) || currentSlots.maxDeliveryDays || 0;
    if (maxDays > 0) organic = organic.filter((p) => p.deliveryDays <= maxDays);
    if (dealRadarOnly) organic = organic.filter((p) => p.priceInsight && p.basePrice <= p.priceInsight.minPrice * 1.08);
    if (savedOnly) organic = organic.filter((p) => state.wishlist.includes(p.id));

    lastOrganicResults = organic;
    const paretoCount = organic.filter((p) => p.isParetoOptimal).length;
    if (paretoCountLabel) paretoCountLabel.textContent = `${paretoCount} Pareto Optimal`;

    resultsSummary.textContent = `${organic.length} ${savedOnly ? "saved wishlist item" : (dealRadarOnly ? "verified 60d-low deal" : "TOPSIS-ranked match")}${organic.length === 1 ? "" : "s"} for ${currentSlots.location}`;
    rankingModeBadge.textContent = selectedBankCard !== "none" ? `${weights.modeLabel} · ${selectedBankCard.toUpperCase()} Applied` : weights.modeLabel;

    if (organic.length > 0) {
      const maxSave = Math.max(...organic.map((p) => p.mrp - getNetPrice(p)));
      savingsAnchor.innerHTML = `✓ Comparing ${activePlatforms.length} Indian stores · <strong>Save up to ₹${formatInr(maxSave)}</strong> with verified net pricing`;
    }

    if (organic.length === 0) {
      cardsGrid.innerHTML = `
        <div class="empty-state-card">
          <div style="font-size:1.8rem; margin-bottom:8px;">${savedOnly ? "♡" : "🔍"}</div>
          <p style="font-size:0.98rem; font-weight:800; color:var(--navy);">${savedOnly ? "Your Wishlist is empty (for current filters)." : "No exact matches for these filters."}</p>
          <p style="font-size:0.81rem; color:var(--text-muted); margin-top:5px; margin-bottom:14px;">${savedOnly ? "Tap the ♡ icon on any product Studio card to bookmark deals across all 6 stores." : "Try clearing a constraint chip above, raising your budget slider, or resetting all filters."}</p>
          <button type="button" class="btn-navy js-reset-filters-inline">Reset All Filters</button>
        </div>
      `;
    } else {
      cardsGrid.innerHTML = organic.map((p, i) => renderCard(p, i, false)).join("");
    }

    renderBundleSuggestion(organic);

    if (sponsored.length > 0 && !dealRadarOnly && !savedOnly && !(quickSearchInput && quickSearchInput.value.trim())) {
      sponsoredSection.style.display = "block";
      sponsoredGrid.innerHTML = sponsored.map((p, i) => renderCard(p, i, true)).join("");
    } else {
      sponsoredSection.style.display = "none";
    }
  }

  function resetAllFilters(keepLocation = true) {
    currentSlots = Engine.parseUserQuery("", { location: keepLocation ? state.location : "Haridwar (249401)" });
    filterCategory.value = "all";
    filterBudget.value = 60000;
    budgetLabel.textContent = "Any";
    filterMaxDays.value = "0";
    filterEasyReturn.checked = false;
    filterSort.value = "match";
    if (quickSearchInput) quickSearchInput.value = "";
    dealRadarOnly = false;
    btnDealRadar.classList.remove("active-toggle");
    savedOnly = false;
    if (btnSavedOnly) btnSavedOnly.classList.remove("active-toggle");
    customWeights = null;
    syncSlidersToWeights(Engine.DEFAULT_WEIGHTS);
    document.querySelectorAll("#priorityPresets .plat-chip").forEach((c) => c.classList.toggle("active", c.dataset.preset === "balanced"));
    activePlatforms = ["myntra", "flipkart", "amazon", "ajio", "shopsy", "ondc"];
    document.querySelectorAll("#platformToggles .plat-chip").forEach((c) => c.classList.add("active"));
    document.querySelectorAll("#occasionPills .occ-chip").forEach((c) => c.classList.remove("active"));
    renderResults();
  }

  function handleUserQuery(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();

    // Conversational UI shortcuts
    if (lower === "reset" || lower === "clear" || lower === "clear filters") {
      appendMessage("user", escapeHtml(trimmed));
      resetAllFilters(true);
      appendMessage("bot", "Filters & chat context reset! Sabhi 9 categories aur 6 stores live hain.");
      return;
    }
    if (/\bcompare\b/.test(lower) && /\b(top|3|them|these|results)\b/.test(lower)) {
      appendMessage("user", escapeHtml(trimmed));
      document.getElementById("btnCompareTop3").click();
      appendMessage("bot", "Top 3 ranked picks ka side-by-side Radar & TOPSIS comparison khol diya hai!");
      return;
    }
    if (/\b(dark mode|night mode)\b/.test(lower)) {
      applyTheme("dark");
      appendMessage("user", escapeHtml(trimmed));
      appendMessage("bot", "🌙 Dark mode enabled!");
      return;
    }
    if (/\b(light mode|day mode)\b/.test(lower)) {
      applyTheme("light");
      appendMessage("user", escapeHtml(trimmed));
      appendMessage("bot", "☀️ Light mode enabled!");
      return;
    }
    if (/\b(open phase 2|phase 2|scale mode)\b/.test(lower) && window.ShopSathiPhase2) {
      window.ShopSathiPhase2.setMode("phase2");
      return;
    }

    state.recentSearches = [trimmed, ...state.recentSearches.filter((s) => s !== trimmed)].slice(0, 4);
    persistState();
    renderQuickRecentChips();
    appendMessage("user", escapeHtml(trimmed));

    const thinkingBubble = appendMessage("bot", `<span class="typing-dots"><span></span><span></span><span></span></span> <span style="font-size:0.74rem; color:var(--text-muted); margin-left:6px;">Running Fuzzy NLP + TOPSIS across 6 stores...</span>`);

    cardsGrid.innerHTML = Array.from({ length: 3 }, () => `
      <div class="skeleton-card" aria-hidden="true">
        <div class="skeleton-shimmer" style="height:156px; border-radius:14px;"></div>
        <div class="skeleton-shimmer" style="height:20px; width:82%;"></div>
        <div class="skeleton-shimmer" style="height:14px; width:55%;"></div>
        <div class="skeleton-shimmer" style="height:36px;"></div>
      </div>
    `).join("");

    setTimeout(() => {
      thinkingBubble.remove();
      const prevSlots = currentSlots;
      const parsed = Engine.parseUserQuery(trimmed, { location: state.location });
      const isFollowUp = !parsed.category && prevSlots && prevSlots.category && (
        parsed.maxPrice || parsed.minPrice || parsed.budgetMode || parsed.urgentMode ||
        parsed.easyReturnOnly || parsed.platforms.length || parsed.size || parsed.colors.length
      );
      if (isFollowUp) {
        parsed.category = prevSlots.category;
        if (!parsed.size && prevSlots.size) parsed.size = prevSlots.size;
        if (!parsed.colors.length && prevSlots.colors.length) parsed.colors = prevSlots.colors;
        if (!parsed.maxPrice && prevSlots.maxPrice && !parsed.budgetMode) parsed.maxPrice = prevSlots.maxPrice;
      }

      currentSlots = parsed;
      if (quickSearchInput) quickSearchInput.value = "";
      dealRadarOnly = false;
      btnDealRadar.classList.remove("active-toggle");

      if (currentSlots.location) {
        state.location = currentSlots.location;
        filterLocation.value = state.location;
        headerLocation.textContent = state.location;
        persistState();
      }
      filterCategory.value = currentSlots.category || "all";

      if (currentSlots.maxPrice && currentSlots.maxPrice <= 60000) {
        filterBudget.value = Math.min(60000, Math.ceil(currentSlots.maxPrice / 500) * 500);
        budgetLabel.textContent = `₹${formatInr(parseInt(filterBudget.value, 10))}`;
      } else {
        filterBudget.value = 60000;
        budgetLabel.textContent = "Any";
      }

      // Sync delivery & easy-return filters cleanly so old constraints never trap a new search
      filterEasyReturn.checked = !!currentSlots.easyReturnOnly;
      filterMaxDays.value = currentSlots.maxDeliveryDays && [2, 4].includes(currentSlots.maxDeliveryDays)
        ? String(currentSlots.maxDeliveryDays)
        : "0";

      renderResults();
      const organic = lastOrganicResults;
      const resMeta = Engine.rankProducts(catalog, currentSlots, getActiveFilters(), customWeights);

      if (organic.length > 0) {
        const top = organic[0];
        const cheapestSib = top.siblings && top.siblings.length
          ? top.siblings.find((s) => s.effectivePrice < getNetPrice(top))
          : null;

        let reply = `<strong>${organic.length} match${organic.length === 1 ? "" : "es"}</strong> (${resMeta.weights.modeLabel} · ${resMeta.paretoCount} 💎 Pareto):<br/>`;
        reply += `<span style="font-size:0.75rem; color:var(--text-secondary);">${escapeHtml(top.rationale)}${cheapestSib ? ` · Cheaper: ₹${formatInr(cheapestSib.effectivePrice)} on ${cheapestSib.platform}` : ""}</span>`;
        const miniCards = organic.slice(0, 2).map((item) => {
          const thumb = STUDIO_PHOTO_CATS.has(item.category)
            ? `<img src="assets/studio/${item.category}.jpg" alt="${escapeHtml(item.category)}" loading="lazy" />`
            : getCategorySvgIcon(item.category, item.swatch, `chat-${item.id}`);
          return `
            <button type="button" class="chat-mini-card js-quickview-btn" data-id="${item.id}" title="Click for Quick-View">
              <div class="chat-mini-thumb">${thumb}</div>
              <div class="chat-mini-info">
                <div class="chat-mini-title">${escapeHtml(item.brand)} · ${escapeHtml(item.title)}</div>
                <div class="chat-mini-meta">
                  <span>${escapeHtml(item.platform)}</span>
                  <span>• TOPSIS ${item.matchScore}%</span>
                  <span>• ${item.deliveryDays}d</span>
                </div>
              </div>
              <span class="chat-mini-price">₹${formatInr(getNetPrice(item))}</span>
            </button>
          `;
        }).join("");
        reply += `<div class="chat-mini-cards">${miniCards}</div>`;
        reply += formatSlotPills(currentSlots);
        reply += `
          <div class="chat-action-row">
            ${organic.length >= 2 ? `<button type="button" class="chat-action-btn js-chat-compare">⚖️ Compare Top ${Math.min(3, organic.length)}</button>` : ""}
            <button type="button" class="chat-action-btn js-chat-lows">🔥 Verified Lows</button>
            <button type="button" class="chat-action-btn js-chat-knapsack">🎒 Auto-Build Cart</button>
          </div>
        `;
        appendMessage("bot", reply);
      } else {
        appendMessage("bot", `Is exact filter par match nahi mila — budget thoda badha kar try karein ya filter chip hata dein.${formatSlotPills(currentSlots)}`);
      }
    }, 220);
  }

  // Sync Live Weight Sliders
  function syncSlidersToWeights(wObj) {
    const w = wObj || Engine.DEFAULT_WEIGHTS;
    Object.keys(wSliders).forEach((k) => {
      if (wSliders[k].el) wSliders[k].el.value = Math.round(w[k]);
      if (wSliders[k].out) wSliders[k].out.textContent = `${Math.round(w[k])}%`;
    });
  }

  Object.keys(wSliders).forEach((key) => {
    if (!wSliders[key].el) return;
    wSliders[key].el.addEventListener("input", () => {
      customWeights = {
        preference: parseInt(wSliders.preference.el.value, 10),
        price: parseInt(wSliders.price.el.value, 10),
        quality: parseInt(wSliders.quality.el.value, 10),
        delivery: parseInt(wSliders.delivery.el.value, 10),
        trust: parseInt(wSliders.trust.el.value, 10)
      };
      wSliders[key].out.textContent = `${customWeights[key]}%`;
      document.querySelectorAll("#priorityPresets .plat-chip").forEach((c) => c.classList.remove("active"));
      renderResults();
    });
  });

  // WhatsApp Companion Bot
  const waMessages = document.getElementById("waMessages");
  const waEconPill = document.getElementById("waEconPill");

  function appendWaBubble(type, html) {
    const d = document.createElement("div");
    d.className = `wa-bubble ${type}`;
    d.innerHTML = html;
    waMessages.appendChild(d);
    waMessages.scrollTop = waMessages.scrollHeight;
  }

  function handleWaMessage(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    appendWaBubble("out", escapeHtml(trimmed));
    waReplyCount += 1;
    waEconPill.textContent = `Replies: ${waReplyCount} · Cost: ₹0 (Free 1,000/mo tier)`;

    const slots = Engine.parseUserQuery(trimmed, { location: state.location });
    const { organic } = Engine.rankProducts(catalog, slots, { bankCard: selectedBankCard });
    const top3 = organic.slice(0, 3);
    if (!top3.length) {
      appendWaBubble("in", "Koi exact match nahi mila. Thoda broader keyword bhejein (jaise 'pastel kurta 1200' ya '5g phone 18k').");
      return;
    }

    const lines = top3.map((p, i) =>
      `${i + 1}. <strong>${escapeHtml(p.brand)} (${p.platform})</strong> — ₹${formatInr(getNetPrice(p))} · ★ ${p.rating} · ${p.deliveryDays}d`
    ).join("<br/>");
    const topIds = top3.map((p) => p.id).join(",");

    appendWaBubble(
      "in",
      `<strong>Top ${top3.length} TOPSIS Picks:</strong><br/>${lines}<br/>
      <button type="button" class="wa-handoff-btn js-wa-handoff" data-query="${escapeHtml(trimmed)}" data-compare="${topIds}">
        Open Full Comparison in ShopSathi ↗
      </button>`
    );
  }

  // Size Converter
  const sizeTypeSelect = document.getElementById("sizeTypeSelect");
  const sizeMeasureSelect = document.getElementById("sizeMeasureSelect");
  const sizeMatchResult = document.getElementById("sizeMatchResult");

  function populateSizeOptions() {
    const rows = SIZE_CHARTS[sizeTypeSelect.value] || [];
    sizeMeasureSelect.innerHTML = rows.map((r, i) => `<option value="${i}">${r.label}</option>`).join("");
    renderSizeMatch();
  }

  function renderSizeMatch() {
    const row = (SIZE_CHARTS[sizeTypeSelect.value] || [])[parseInt(sizeMeasureSelect.value, 10) || 0];
    if (!row) return;
    sizeMatchResult.innerHTML = `
      <table class="comp-table" style="margin-bottom:12px;">
        <thead><tr><th>Platform / Brand</th><th>Recommended Size</th></tr></thead>
        <tbody>
          <tr><th>Standard Indian Size</th><td><strong style="color:var(--trust);">${row.standard}</strong></td></tr>
          <tr><th>Myntra (Pataudi / Puma / HRX)</th><td>${row.myntra}</td></tr>
          <tr><th>Flipkart &amp; Shopsy</th><td>${row.flipkart}</td></tr>
          <tr><th>Ajio &amp; ONDC D2C</th><td>${row.ajio}</td></tr>
        </tbody>
      </table>
      <div class="info-box" style="font-size:0.8rem;"><strong>Fit Tip:</strong> ${row.fitTip}</div>
    `;
  }

  // Voice Input
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    btnVoiceInput.addEventListener("click", () => {
      try {
        btnVoiceInput.classList.add("listening");
        recognition.start();
        showToast("Listening... speak in Hinglish or English");
      } catch (e) { btnVoiceInput.classList.remove("listening"); }
    });
    recognition.onresult = (event) => {
      btnVoiceInput.classList.remove("listening");
      handleUserQuery(event.results[0][0].transcript);
    };
    recognition.onerror = () => btnVoiceInput.classList.remove("listening");
    recognition.onend = () => btnVoiceInput.classList.remove("listening");
  } else {
    btnVoiceInput.addEventListener("click", () => showToast("Voice input works in Chrome/Safari"));
  }

  function updateCompareBar() {
    compareCount.textContent = compareIds.length;
    const miniChips = document.getElementById("compareMiniChips");
    if (miniChips) {
      miniChips.innerHTML = compareIds
        .map((id) => catalog.find((p) => p.id === id))
        .filter(Boolean)
        .map((p) => `<button type="button" class="compare-mini-pill js-remove-compare" data-id="${p.id}" title="Remove from compare">${escapeHtml(p.brand)} <span>×</span></button>`)
        .join("");
    }
    compareBar.classList.toggle("visible", compareIds.length > 0);
  }

  function openCompareModal() {
    const items = compareIds
      .map((id) => getRankedItemById(id))
      .filter(Boolean);
    if (!items.length) return;
    lastCompareItems = items;

    const bestOverall = [...items].sort((a, b) => b.matchScore - a.matchScore)[0];
    const bestBudget = [...items].sort((a, b) => getNetPrice(a) - getNetPrice(b))[0];
    const fastest = [...items].sort((a, b) => a.deliveryDays - b.deliveryDays)[0];

    const minPrice = Math.min(...items.map(getNetPrice));
    const maxScore = Math.max(...items.map((i) => i.matchScore));
    const minDays = Math.min(...items.map((i) => i.deliveryDays));
    const maxReturn = Math.max(...items.map((i) => i.returnDays));
    const maxRating = Math.max(...items.map((i) => i.bayesianRating || i.rating));

    const verdictHtml = `
      <div class="verdict-strip">
        <div class="verdict-card"><span>🏆 Best TOPSIS Pick</span><strong>${escapeHtml(bestOverall.brand)} (${bestOverall.platform})</strong> · ${bestOverall.matchScore}% match</div>
        <div class="verdict-card"><span>💰 Lowest Net Price</span><strong>${escapeHtml(bestBudget.brand)} (${bestBudget.platform})</strong> · ₹${formatInr(getNetPrice(bestBudget))}</div>
        <div class="verdict-card"><span>⚡ Fastest Delivery</span><strong>${escapeHtml(fastest.brand)} (${fastest.platform})</strong> · ${fastest.deliveryDays} days</div>
      </div>
      ${renderComparisonRadar(items)}
    `;

    const rows = [
      { label: "Platform & Seller", win: () => false, fn: (p) => `<strong>${p.platform}</strong><br/><span style="color:var(--text-muted)">${escapeHtml(p.sellerBadge)}</span>` },
      { label: "Net Price", win: (p) => getNetPrice(p) === minPrice, fn: (p) => `<strong>₹${formatInr(getNetPrice(p))}</strong> <span style="color:var(--text-muted); text-decoration:line-through;">₹${formatInr(p.mrp)}</span>` },
      { label: "TOPSIS Score", win: (p) => p.matchScore === maxScore, fn: (p) => `<strong>${p.matchScore}%</strong> (Cᵢ=${p.topsisCloseness})<br/><span style="color:var(--text-muted); font-size:0.74rem;">${escapeHtml(p.rationale)}</span>` },
      { label: "Bayesian Rating", win: (p) => (p.bayesianRating || p.rating) === maxRating, fn: (p) => `★ ${p.rating} (Bayes ${p.bayesianRating}★ · ${p.reviewCount.toLocaleString("en-IN")})<br/><span style="color:var(--text-muted); font-size:0.74rem;">${escapeHtml(p.reviewSummary)}</span>` },
      { label: "Delivery ETA", win: (p) => p.deliveryDays === minDays, fn: (p) => `${p.deliveryDays} days (${formatDeliveryDate(p.deliveryDays)})` },
      { label: "Return Policy", win: (p) => p.returnDays === maxReturn && p.returnType === "Easy Free Return", fn: (p) => `${p.returnDays} days · ${p.returnType}` },
      {
        label: "EWMA Price Intel",
        win: () => false,
        fn: (p) => `${renderPriceSparkline(p.priceHistory60d)}<div style="font-size:0.72rem; color:var(--text-secondary); margin-top:4px;">${p.priceInsight.badgeLabel} (${p.priceInsight.buyConfidence}%) · 7d Est: ₹${formatInr(p.priceInsight.predicted7d)}</div>`
      },
      {
        label: "Action",
        win: () => false,
        fn: (p) => `<a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}" style="display:inline-block;">Buy on ${p.platform} ↗</a>`
      }
    ];

    const headerCells = items.map((p) => `
      <td>
        <div class="cmp-thumb-wrap" aria-hidden="true">${getCategorySvgIcon(p.category, p.swatch, `cmp-${p.id}`)}</div>
        <div style="margin-bottom:4px;"><span class="platform-pill platform-${p.platform.toLowerCase()}">${p.platform}</span></div>
        <strong>${escapeHtml(p.brand)}</strong><br/>
        <span style="color:var(--text-muted); font-size:0.74rem;">${escapeHtml(p.title)}</span>
      </td>
    `).join("");
    const bodyRows = rows.map((r) => `<tr><th>${r.label}</th>${items.map((p) => `<td class="${r.win(p) ? "comp-win" : ""}">${r.fn(p)}</td>`).join("")}</tr>`).join("");

    document.getElementById("compareContent").innerHTML = `
      ${verdictHtml}
      <div class="table-scroll-wrap">
        <table class="comp-table">
          <thead><tr><th>Attribute</th>${headerCells}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    `;
    document.getElementById("compareModal").classList.add("open");
  }

  function renderAlertsModal() {
    const box = document.getElementById("alertsList");
    if (!state.alerts.length) {
      box.innerHTML = `<p style="font-size:0.84rem; color:var(--text-muted);">No active price alerts yet. Click <strong>📈 Forecast &amp; Coupons</strong> on any card to set a custom target alert.</p>`;
      return;
    }
    box.innerHTML = state.alerts.map((a) => {
      const matched = catalog.find((p) => p.id === a.productId);
      const thumbHtml = matched
        ? `<div class="mini-studio-thumb" aria-hidden="true">${getCategorySvgIcon(matched.category, matched.swatch, `al-${matched.id}`)}</div>`
        : "";
      return `
      <div class="list-item">
        <div class="list-item-main">
          ${thumbHtml}
          <div style="min-width:0;">
            <strong>${escapeHtml(a.title)}</strong>
            <div style="color:var(--text-muted); font-size:0.75rem; margin-top:3px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="platform-pill platform-${String(a.platform || "amazon").toLowerCase()}" style="padding:1px 7px; font-size:0.65rem;">${escapeHtml(a.platform)}</span>
              <span>Current: ₹${formatInr(a.currentPrice)} → Target: <strong style="color:var(--trust);">₹${formatInr(a.targetPrice)}</strong></span>
            </div>
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          <button class="btn-ghost js-sim-drop" data-id="${a.id}">Simulate</button>
          <button class="btn-ghost js-del-alert" data-id="${a.id}" style="color:var(--rose);">Remove</button>
        </div>
      </div>
    `;
    }).join("");
  }

  function renderMemorySummary() {
    const recentHtml = state.recentSearches.length
      ? `<br/>• <strong>Recent Searches:</strong> ${state.recentSearches.map((q) => `<em>"${escapeHtml(q.slice(0, 32))}${q.length > 32 ? "..." : ""}"</em>`).join(", ")}`
      : "";
    document.getElementById("memorySummaryBox").innerHTML = `
      • <strong>Delivery Location:</strong> ${escapeHtml(state.location)}<br/>
      • <strong>Selected Card/UPI:</strong> ${escapeHtml(selectedBankCard.toUpperCase())}<br/>
      • <strong>Budget Cart:</strong> ${state.cart.length} items (Target ₹${formatInr(state.cartBudget)}) · <strong>Alerts:</strong> ${state.alerts.length}${recentHtml}
    `;
  }

  // Event Wiring
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    handleUserQuery(chatInput.value);
    chatInput.value = "";
  });

  document.getElementById("quickPrompts").addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (btn && btn.dataset.query) handleUserQuery(btn.dataset.query);
  });

  document.getElementById("occasionPills").addEventListener("click", (e) => {
    const btn = e.target.closest(".occ-chip");
    if (!btn || !btn.dataset.query) return;
    document.querySelectorAll("#occasionPills .occ-chip").forEach((c) => c.classList.toggle("active", c === btn));
    handleUserQuery(btn.dataset.query);
  });

  if (categoryPillsBar) {
    categoryPillsBar.addEventListener("click", (e) => {
      const pill = e.target.closest(".cat-pill");
      if (!pill) return;
      const cat = pill.dataset.cat;
      filterCategory.value = cat;
      currentSlots.category = cat === "all" ? null : cat;
      renderResults();
    });
  }

  if (quickSearchInput) {
    quickSearchInput.addEventListener("input", () => {
      renderResults();
    });
  }

  if (activeFiltersBar) {
    activeFiltersBar.addEventListener("click", (e) => {
      if (e.target.id === "btnClearAllActiveFilters") {
        resetAllFilters(true);
        return;
      }
      const chip = e.target.closest(".active-filter-chip");
      if (!chip) return;
      const key = chip.dataset.clear;
      if (key === "category") { filterCategory.value = "all"; currentSlots.category = null; }
      else if (key === "budget") { filterBudget.value = 60000; budgetLabel.textContent = "Any"; currentSlots.maxPrice = null; currentSlots.minPrice = null; }
      else if (key === "size") { currentSlots.size = null; }
      else if (key === "colors") { currentSlots.colors = []; }
      else if (key === "delivery") { filterMaxDays.value = "0"; currentSlots.maxDeliveryDays = null; currentSlots.urgentMode = false; }
      else if (key === "return") { filterEasyReturn.checked = false; currentSlots.easyReturnOnly = false; }
      else if (key === "dealRadar") { dealRadarOnly = false; btnDealRadar.classList.remove("active-toggle"); }
      else if (key === "saved") { savedOnly = false; if (btnSavedOnly) btnSavedOnly.classList.remove("active-toggle"); }
      else if (key === "bank") { selectedBankCard = "none"; filterBankCard.value = "none"; }
      else if (key === "search" && quickSearchInput) { quickSearchInput.value = ""; }
      else if (key === "platforms") {
        activePlatforms = ["myntra", "flipkart", "amazon", "ajio", "shopsy", "ondc"];
        document.querySelectorAll("#platformToggles .plat-chip").forEach((c) => c.classList.add("active"));
      } else if (key === "weights") {
        customWeights = null;
        syncSlidersToWeights(Engine.DEFAULT_WEIGHTS);
        document.querySelectorAll("#priorityPresets .plat-chip").forEach((c) => c.classList.toggle("active", c.dataset.preset === "balanced"));
      }
      renderResults();
    });
  }

  // Algorithm Lab Modal Openers & Interactions
  function openAlgoLab(tab = "pareto") {
    activeLabTab = tab;
    document.querySelectorAll("#algoLabTabs .lab-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.lab === tab);
    });
    renderAlgoLab();
    document.getElementById("algoLabModal").classList.add("open");
  }

  const btnAlgoLab = document.getElementById("btnAlgoLab");
  if (btnAlgoLab) btnAlgoLab.addEventListener("click", () => openAlgoLab("pareto"));
  const btnParetoQuick = document.getElementById("btnParetoQuick");
  if (btnParetoQuick) btnParetoQuick.addEventListener("click", () => openAlgoLab("pareto"));

  const algoLabTabs = document.getElementById("algoLabTabs");
  if (algoLabTabs) {
    algoLabTabs.addEventListener("click", (e) => {
      const tab = e.target.closest(".lab-tab");
      if (!tab) return;
      openAlgoLab(tab.dataset.lab);
    });
  }

  const algoLabContent = document.getElementById("algoLabContent");
  if (algoLabContent) {
    algoLabContent.addEventListener("input", (e) => {
      if (e.target.classList.contains("js-lab-weight")) {
        const w = customWeights ? { ...customWeights } : { ...Engine.DEFAULT_WEIGHTS };
        w[e.target.dataset.key] = parseInt(e.target.value, 10);
        customWeights = w;
        const lbl = document.getElementById(`labW_${e.target.dataset.key}`);
        if (lbl) lbl.textContent = `${w[e.target.dataset.key]}%`;
        syncSlidersToWeights(customWeights);
        renderResults();
        const scatterWrap = algoLabContent.querySelector(".scatter-box");
        if (scatterWrap) {
          const items = lastOrganicResults.length ? lastOrganicResults : Engine.rankProducts(catalog, currentSlots, { bankCard: selectedBankCard }, customWeights).organic;
          const svgOld = scatterWrap.querySelector("svg");
          if (svgOld) svgOld.outerHTML = renderParetoScatterSvg(items);
          const prevBox = document.getElementById("labScatterPreview");
          if (prevBox) prevBox.innerHTML = renderScatterSelectionPreview(items);
        }
      } else if (e.target.id === "labKnapsackSlider") {
        knapsackBudget = parseInt(e.target.value, 10);
        knapsackPresetCats = null;
        renderAlgoLab();
      }
    });

    algoLabContent.addEventListener("click", (e) => {
      if (e.target.id === "btnResetLabWeights") {
        customWeights = null;
        syncSlidersToWeights(Engine.DEFAULT_WEIGHTS);
        renderResults();
        renderAlgoLab();
        showToast("TOPSIS weights reset to balanced defaults");
      } else if (e.target.id === "btnApplyKnapsackCart") {
        state.cartBudget = knapsackBudget;
        applyKnapsackToCart();
        document.getElementById("algoLabModal").classList.remove("open");
        document.getElementById("cartModal").classList.add("open");
      } else {
        const presetBtn = e.target.closest(".js-knap-preset");
        if (presetBtn) {
          knapsackBudget = parseInt(presetBtn.dataset.budget, 10) || 3000;
          knapsackPresetCats = presetBtn.dataset.cats ? presetBtn.dataset.cats.split(",").filter(Boolean) : null;
          renderAlgoLab();
          return;
        }
        const forecastBtn = e.target.closest(".js-lab-forecast");
        if (forecastBtn) {
          document.getElementById("algoLabModal").classList.remove("open");
          openPriceHistoryModal(forecastBtn.dataset.id);
          return;
        }
        const dot = e.target.closest(".js-scatter-dot");
        if (dot && dot.dataset.id) {
          selectedScatterId = dot.dataset.id;
          const items = lastOrganicResults.length ? lastOrganicResults : Engine.rankProducts(catalog, currentSlots, { bankCard: selectedBankCard }, customWeights).organic;
          const scatterWrap = algoLabContent.querySelector(".scatter-box");
          if (scatterWrap) {
            const svgOld = scatterWrap.querySelector("svg");
            if (svgOld) svgOld.outerHTML = renderParetoScatterSvg(items);
            const prevBox = document.getElementById("labScatterPreview");
            if (prevBox) prevBox.innerHTML = renderScatterSelectionPreview(items);
          }
        }
      }
    });
  }

  btnDealRadar.addEventListener("click", () => {
    dealRadarOnly = !dealRadarOnly;
    btnDealRadar.classList.toggle("active-toggle", dealRadarOnly);
    renderResults();
    showToast(dealRadarOnly ? "🔥 Showing verified 60-day lowest prices only" : "Showing all ranked matches");
  });

  if (btnSavedOnly) {
    btnSavedOnly.addEventListener("click", () => {
      savedOnly = !savedOnly;
      btnSavedOnly.classList.toggle("active-toggle", savedOnly);
      renderResults();
      showToast(savedOnly ? `♥ Showing ${state.wishlist.length} saved wishlist item(s)` : "Showing all ranked matches");
    });
  }

  const btnViewGrid = document.getElementById("btnViewGrid");
  const btnViewList = document.getElementById("btnViewList");
  if (btnViewGrid && btnViewList) {
    btnViewGrid.addEventListener("click", () => {
      cardsGrid.classList.remove("list-view");
      btnViewGrid.classList.add("active");
      btnViewList.classList.remove("active");
    });
    btnViewList.addEventListener("click", () => {
      cardsGrid.classList.add("list-view");
      btnViewList.classList.add("active");
      btnViewGrid.classList.remove("active");
    });
  }

  filterBankCard.addEventListener("change", () => {
    selectedBankCard = filterBankCard.value;
    renderResults();
    showToast(selectedBankCard === "none" ? "Bank offer filter cleared" : `Applied ${selectedBankCard.toUpperCase()} net price optimizer`);
  });

  document.getElementById("btnBudgetCart").addEventListener("click", () => {
    renderCartModal();
    document.getElementById("cartModal").classList.add("open");
  });

  document.getElementById("cartContent").addEventListener("click", (e) => {
    const del = e.target.closest(".js-del-cart");
    if (del) { toggleCart(del.dataset.id); renderCartModal(); }
  });

  document.getElementById("btnShareCompareWa").addEventListener("click", () => {
    if (!lastCompareItems.length) return;
    const summary = "🛍️ *ShopSathi TOPSIS Comparison*:\n" + lastCompareItems.map((p, i) =>
      `${i + 1}. *${p.brand} (${p.platform})* — ₹${formatInr(getNetPrice(p))} | TOPSIS ${p.matchScore}% | ★ ${p.rating} | ${p.deliveryDays}d ETA`
    ).join("\n") + "\n\nKonsa lena best rahega?";
    if (navigator.clipboard) navigator.clipboard.writeText(summary).catch(() => {});
    showToast("📤 WhatsApp comparison summary copied! Paste in any chat.");
  });

  document.getElementById("btnGiftFinder").addEventListener("click", () => {
    moreMenu.classList.remove("open");
    document.getElementById("giftModal").classList.add("open");
  });

  document.getElementById("btnRunGiftFinder").addEventListener("click", () => {
    const who = document.getElementById("giftRecipient").value;
    const budget = parseInt(document.getElementById("giftBudget").value, 10);
    const occ = document.getElementById("giftOccasion").value;
    let query = `Gift watch under ${budget} easy return`;
    if (budget >= 15000) query = `Best 5G mobile phone under ${budget}`;
    else if (budget >= 2800) query = `ANC TWS earbuds under ${budget}`;
    else if (occ === "festive") query = `Festive cotton kurta gift under ${budget} easy return`;
    else if (occ === "daily") query = who === "friend" ? `College backpack under ${budget}` : `Gift watch under ${budget} easy return`;

    document.getElementById("giftModal").classList.remove("open");
    handleUserQuery(query);
  });

  document.getElementById("btnPhotoSearch").addEventListener("click", () => {
    document.getElementById("visualModal").classList.add("open");
  });

  document.getElementById("btnVisualSearchMenu").addEventListener("click", () => {
    moreMenu.classList.remove("open");
    document.getElementById("visualModal").classList.add("open");
  });

  document.getElementById("photoFileInput").addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) handlePhotoUpload(e.target.files[0]);
  });

  document.getElementById("btnCompareTop3").addEventListener("click", () => {
    if (!lastOrganicResults.length) { showToast("No products to compare"); return; }
    compareIds = lastOrganicResults.slice(0, 3).map((p) => p.id);
    updateCompareBar();
    renderResults();
    openCompareModal();
  });

  document.getElementById("btnToggleFilters").addEventListener("click", () => filtersDrawer.classList.toggle("open"));
  document.getElementById("btnEditLocation").addEventListener("click", () => {
    filtersDrawer.classList.add("open");
    filtersDrawer.scrollIntoView({ behavior: "smooth", block: "nearest" });
    filterLocation.focus();
    filterLocation.select();
  });

  document.getElementById("btnMoreMenu").addEventListener("click", (e) => {
    e.stopPropagation();
    moreMenu.classList.toggle("open");
  });

  filterCategory.addEventListener("change", () => {
    currentSlots.category = filterCategory.value === "all" ? null : filterCategory.value;
    renderResults();
  });
  filterMaxDays.addEventListener("change", () => {
    currentSlots.maxDeliveryDays = parseInt(filterMaxDays.value, 10) || null;
    renderResults();
  });
  filterSort.addEventListener("change", renderResults);
  filterEasyReturn.addEventListener("change", () => {
    currentSlots.easyReturnOnly = filterEasyReturn.checked;
    renderResults();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop.open").forEach((m) => m.classList.remove("open"));
      if (moreMenu) moreMenu.classList.remove("open");
      if (filtersDrawer) filtersDrawer.classList.remove("open");
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openCommandPalette();
      return;
    }
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      e.preventDefault();
      chatInput.focus();
    }
  });

  filterBudget.addEventListener("input", () => {
    const v = parseInt(filterBudget.value, 10);
    budgetLabel.textContent = v >= 60000 ? "Any" : `₹${formatInr(v)}`;
    renderResults();
  });

  function applyLocationInput() {
    const resolved = Engine.resolvePincodeTier(filterLocation.value);
    currentSlots.location = resolved.label;
    currentSlots.locationTier = resolved.tier;
    state.location = resolved.label;
    headerLocation.textContent = resolved.label;
    persistState();
    renderResults();
    showToast(`Delivery updated for ${resolved.label}`);
  }
  filterLocation.addEventListener("change", applyLocationInput);
  filterLocation.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); applyLocationInput(); }
  });

  document.getElementById("platformToggles").addEventListener("click", (e) => {
    const chip = e.target.closest(".plat-chip");
    if (!chip) return;
    const plat = chip.dataset.platform;
    chip.classList.toggle("active");
    if (chip.classList.contains("active")) {
      if (!activePlatforms.includes(plat)) activePlatforms.push(plat);
    } else {
      activePlatforms = activePlatforms.filter((p) => p !== plat);
    }
    renderResults();
  });

  const quickStoreBar = document.getElementById("quickStoreBar");
  if (quickStoreBar) {
    quickStoreBar.addEventListener("click", (e) => {
      const btn = e.target.closest(".store-qchip");
      if (!btn) return;
      const store = btn.dataset.store;
      if (store === "all") {
        activePlatforms = ["myntra", "flipkart", "amazon", "ajio", "shopsy", "ondc"];
      } else {
        activePlatforms = [store];
      }
      document.querySelectorAll("#platformToggles .plat-chip").forEach((c) => {
        c.classList.toggle("active", activePlatforms.includes(c.dataset.platform));
      });
      renderResults();
    });
  }

  const PRESET_WEIGHTS = {
    balanced: null,
    budget: { preference: 20, price: 45, quality: 15, delivery: 10, trust: 10 },
    fast: { preference: 20, price: 15, quality: 15, delivery: 40, trust: 10 },
    trust: { preference: 20, price: 10, quality: 30, delivery: 10, trust: 30 }
  };

  document.getElementById("priorityPresets").addEventListener("click", (e) => {
    const chip = e.target.closest(".plat-chip");
    if (!chip) return;
    document.querySelectorAll("#priorityPresets .plat-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    customWeights = PRESET_WEIGHTS[chip.dataset.preset] || null;
    syncSlidersToWeights(customWeights || Engine.DEFAULT_WEIGHTS);
    renderResults();
    showToast(`TOPSIS mode: ${chip.textContent.trim()}`);
  });

  function renderWelcomeBubble() {
    appendMessage("bot", `
      Namaste! Main <strong>ShopSathi AI v2.6</strong> hoon. Apni need Hinglish ya English mein likho (typos &amp; ₹50k budgets chalenge), 🎙️ bolo, ya 📷 photo upload karo.
      <div class="chat-starter-grid">
        <button type="button" class="chat-starter-card js-starter-query" data-query="₹1,200 ke andar pastel green pure cotton kurta chahiye, size M, easy return">
          <span>👘 Pastel Cotton Kurta ≤ ₹1,200</span><span>Try ↗</span>
        </button>
        <button type="button" class="chat-starter-card js-starter-query" data-query="Best 5G mobile phone under 18k">
          <span>📱 5G Smartphones under 18k</span><span>Try ↗</span>
        </button>
        <button type="button" class="chat-starter-card js-starter-query" data-query="Student coding laptop 16GB RAM under 50k">
          <span>💻 Coding Laptops 16GB ≤ 50k</span><span>Try ↗</span>
        </button>
        <button type="button" class="chat-starter-card js-starter-query" data-query="White sneekrs under 2000 size 8 college wear">
          <span>👟 White sneekrs (Typo Test)</span><span>Try ↗</span>
        </button>
      </div>
    `);
  }

  document.getElementById("btnResetChat").addEventListener("click", () => {
    chatMessages.innerHTML = "";
    renderWelcomeBubble();
    resetAllFilters(true);
  });

  document.getElementById("btnWaDemo").addEventListener("click", () => {
    moreMenu.classList.remove("open");
    if (!waMessages.children.length) {
      appendWaBubble("in", "Namaste! Main <strong>ShopSathi Bot</strong> hoon. Apni query bhejein ya product link forward karein — top 3 picks yahin milenge!");
    }
    document.getElementById("waModal").classList.add("open");
  });

  document.getElementById("waForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = document.getElementById("waInput");
    handleWaMessage(inp.value);
    inp.value = "";
  });

  document.getElementById("waQuickChips").addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (btn && btn.dataset.wa) handleWaMessage(btn.dataset.wa);
  });

  document.getElementById("btnSizeGuide").addEventListener("click", () => {
    moreMenu.classList.remove("open");
    populateSizeOptions();
    document.getElementById("sizeModal").classList.add("open");
  });
  sizeTypeSelect.addEventListener("change", populateSizeOptions);
  sizeMeasureSelect.addEventListener("change", renderSizeMatch);

  document.getElementById("btnShareLink").addEventListener("click", () => {
    moreMenu.classList.remove("open");
    document.getElementById("shareLinkModal").classList.add("open");
  });

  document.getElementById("btnRunShareCompare").addEventListener("click", () => {
    const val = document.getElementById("shareLinkInput").value.trim();
    if (!val) return;
    const res = Engine.matchSharedLink(catalog, val, state.location);
    const box = document.getElementById("shareLinkResults");
    if (!res.alternatives.length) {
      box.innerHTML = `<p style="font-size:0.82rem; color:var(--text-muted);">No direct match found — include keywords like "cotton kurta" or "white sneakers".</p>`;
      return;
    }
    box.innerHTML = res.alternatives.map((p) => `
      <div class="list-item">
        <div class="list-item-main">
          <div class="mini-studio-thumb" aria-hidden="true">${getCategorySvgIcon(p.category, p.swatch, `sl-${p.id}`)}</div>
          <div style="min-width:0;">
            <strong>${escapeHtml(p.title)}</strong>
            <div style="font-size:0.75rem; color:var(--text-muted); margin-top:3px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="platform-pill platform-${p.platform.toLowerCase()}" style="padding:1px 7px; font-size:0.65rem;">${p.platform}</span>
              <strong style="color:var(--trust);">₹${formatInr(getNetPrice(p))}</strong> · TOPSIS ${p.matchScore}% · ${p.deliveryDays}d ETA
            </div>
          </div>
        </div>
        <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}" style="flex:none; padding:6px 12px;">Open ↗</a>
      </div>
    `).join("");
  });

  document.getElementById("btnAlerts").addEventListener("click", () => {
    const waInput = document.getElementById("alertWaPhoneInput");
    if (waInput) waInput.value = state.waPhone || "";
    renderAlertsModal();
    refreshAlertsSyncStatus();
    document.getElementById("alertsModal").classList.add("open");
  });

  const btnSaveAlertWaPhone = document.getElementById("btnSaveAlertWaPhone");
  if (btnSaveAlertWaPhone) {
    btnSaveAlertWaPhone.addEventListener("click", () => {
      const waInput = document.getElementById("alertWaPhoneInput");
      const raw = waInput ? waInput.value.replace(/[^\d]/g, "") : "";
      if (raw && (raw.length < 10 || raw.length > 15)) {
        showToast("Valid 10–15 digit WhatsApp number daalo (e.g. 9198XXXXXXXX)");
        return;
      }
      state.waPhone = raw;
      persistState();
      state.alerts.forEach((a) => syncAlertToServer(a));
      showToast(raw ? "WhatsApp alerts number saved" : "WhatsApp number cleared");
    });
  }

  document.getElementById("alertsList").addEventListener("click", (e) => {
    const del = e.target.closest(".js-del-alert");
    if (del) {
      const removed = state.alerts.find((a) => a.id === del.dataset.id);
      if (removed) deleteAlertOnServer(removed);
      state.alerts = state.alerts.filter((a) => a.id !== del.dataset.id);
      persistState();
      renderAlertsModal();
      renderResults();
    }
    const sim = e.target.closest(".js-sim-drop");
    if (sim) {
      const a = state.alerts.find((x) => x.id === sim.dataset.id);
      if (a) showToast(`Price Drop: ${a.title.slice(0, 26)}... now ₹${formatInr(a.targetPrice)} on ${a.platform}`);
    }
  });

  document.getElementById("btnPrivacy").addEventListener("click", () => {
    moreMenu.classList.remove("open");
    renderMemorySummary();
    document.getElementById("privacyModal").classList.add("open");
  });

  document.getElementById("btnEraseData").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = { location: "Haridwar (249401)", waPhone: "", alerts: [], wishlist: [], cart: [], recentSearches: [], cartBudget: 3000, clicks: [] };
    compareIds = [];
    chatMessages.innerHTML = "";
    appendMessage("bot", "Aapka saara local data, cart, alerts aur chat history DPDP Act ke mutabik erase ho gaya hai.");
    persistState();
    updateCompareBar();
    resetAllFilters(false);
    document.getElementById("privacyModal").classList.remove("open");
    showToast("All user data erased");
  });

  document.getElementById("btnOpenCompare").addEventListener("click", openCompareModal);
  document.getElementById("btnClearCompare").addEventListener("click", () => {
    compareIds = [];
    updateCompareBar();
    renderResults();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".topbar-actions")) moreMenu.classList.remove("open");

    if (e.target.classList.contains("modal-backdrop")) {
      e.target.classList.remove("open");
      return;
    }

    const resetInline = e.target.closest(".js-reset-filters-inline");
    if (resetInline) { resetAllFilters(true); return; }

    const chatCmp = e.target.closest(".js-chat-compare");
    if (chatCmp) { document.getElementById("btnCompareTop3").click(); return; }

    const chatLows = e.target.closest(".js-chat-lows");
    if (chatLows) {
      if (!dealRadarOnly) btnDealRadar.click();
      return;
    }

    const chatKnap = e.target.closest(".js-chat-knapsack");
    if (chatKnap) { openAlgoLab("knapsack"); return; }

    const xrayBtn = e.target.closest(".js-xray-toggle");
    if (xrayBtn) {
      const card = xrayBtn.closest(".product-card");
      const panel = card && card.querySelector(".xray-panel");
      if (panel) panel.classList.toggle("open");
      return;
    }

    const openKnap = e.target.closest(".js-open-knapsack-lab");
    if (openKnap) { openAlgoLab("knapsack"); return; }

    const histBtn = e.target.closest(".js-history-btn");
    if (histBtn) openPriceHistoryModal(histBtn.dataset.id);

    const copyBtn = e.target.closest(".js-copy-coupon");
    if (copyBtn) {
      const code = copyBtn.dataset.code;
      if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
      showToast(`Copied coupon code: ${code}`);
    }

    const bundleBtn = e.target.closest(".js-compare-bundle");
    if (bundleBtn) {
      compareIds = (bundleBtn.dataset.ids || "").split(",").filter(Boolean);
      updateCompareBar();
      renderResults();
      openCompareModal();
    }

    const cartBtn = e.target.closest(".js-cart-btn");
    if (cartBtn) toggleCart(cartBtn.dataset.id);

    const compBtn = e.target.closest(".js-compare-btn");
    if (compBtn) {
      const id = compBtn.dataset.id;
      if (compareIds.includes(id)) compareIds = compareIds.filter((x) => x !== id);
      else if (compareIds.length < 3) compareIds.push(id);
      else { showToast("Max 3 products can be compared"); return; }
      updateCompareBar();
      renderResults();
    }

    const buyLink = e.target.closest(".js-buy-link");
    if (buyLink) {
      state.clicks.push({ id: buyLink.dataset.id, platform: buyLink.dataset.platform, at: Date.now() });
      persistState();
    }

    const handoffBtn = e.target.closest(".js-wa-handoff");
    if (handoffBtn) {
      const q = handoffBtn.dataset.query || "";
      const ids = (handoffBtn.dataset.compare || "").split(",").filter(Boolean).slice(0, 3);
      document.getElementById("waModal").classList.remove("open");
      if (q) handleUserQuery(q);
      if (ids.length) {
        compareIds = ids;
        updateCompareBar();
        renderResults();
        openCompareModal();
      }
      showToast("Opened full comparison from WhatsApp Bot");
    }

    const quickAlertBtn = e.target.closest(".js-quick-alert");
    if (quickAlertBtn && quickAlertBtn.dataset.id) {
      toggleQuickAlert(quickAlertBtn.dataset.id);
      return;
    }

    const qvAlertBtn = e.target.closest(".js-qv-alert");
    if (qvAlertBtn && qvAlertBtn.dataset.id) {
      toggleQuickAlert(qvAlertBtn.dataset.id);
      openQuickViewModal(qvAlertBtn.dataset.id);
      return;
    }

    const heartBtn = e.target.closest(".js-heart-btn");
    if (heartBtn && heartBtn.dataset.id) {
      toggleWishlist(heartBtn.dataset.id);
      return;
    }

    const qvHeart = e.target.closest(".js-qv-heart");
    if (qvHeart && qvHeart.dataset.id) {
      toggleWishlist(qvHeart.dataset.id);
      openQuickViewModal(qvHeart.dataset.id);
      return;
    }

    const qvBtn = e.target.closest(".js-quickview-btn, .js-studio-stage, .js-qv-switch");
    if (qvBtn && qvBtn.dataset.id) {
      openQuickViewModal(qvBtn.dataset.id);
      return;
    }

    const qvCart = e.target.closest(".js-qv-cart");
    if (qvCart && qvCart.dataset.id) {
      toggleCart(qvCart.dataset.id);
      openQuickViewModal(qvCart.dataset.id);
      return;
    }

    const qvComp = e.target.closest(".js-qv-compare");
    if (qvComp && qvComp.dataset.id) {
      const id = qvComp.dataset.id;
      if (compareIds.includes(id)) compareIds = compareIds.filter((x) => x !== id);
      else if (compareIds.length < 3) compareIds.push(id);
      else { showToast("Max 3 products can be compared"); return; }
      updateCompareBar();
      renderResults();
      openQuickViewModal(id);
      return;
    }

    const qvForecast = e.target.closest(".js-qv-forecast");
    if (qvForecast && qvForecast.dataset.id) {
      document.getElementById("quickViewModal").classList.remove("open");
      openPriceHistoryModal(qvForecast.dataset.id);
      return;
    }

    const qvVault = e.target.closest(".js-qv-vault");
    if (qvVault && qvVault.dataset.id) {
      const p = getRankedItemById(qvVault.dataset.id);
      if (p && window.ShopSathiPhase2Plus && typeof window.ShopSathiPhase2Plus.logOrder === "function") {
        window.ShopSathiPhase2Plus.logOrder({
          title: p.title,
          platform: p.platform,
          price: getNetPrice(p),
          returnDays: p.returnDays || 10,
          warrantyMonths: /mobile|laptop|earbuds|watch/i.test(p.category) ? 12 : 0
        });
        showToast("🛡️ Logged to Return & Warranty Vault (Phase 2)!");
      } else {
        showToast("Open Phase 2 Scale Suite to track orders in Vault");
      }
      return;
    }

    const starterBtn = e.target.closest(".js-starter-query");
    if (starterBtn && starterBtn.dataset.query) {
      handleUserQuery(starterBtn.dataset.query);
      return;
    }

    const remCompBtn = e.target.closest(".js-remove-compare");
    if (remCompBtn && remCompBtn.dataset.id) {
      compareIds = compareIds.filter((x) => x !== remCompBtn.dataset.id);
      updateCompareBar();
      renderResults();
      return;
    }

    const sizeBtn = e.target.closest(".js-size-chip");
    if (sizeBtn && sizeBtn.dataset.size) {
      const sz = sizeBtn.dataset.size.toUpperCase();
      currentSlots.size = currentSlots.size === sz ? null : sz;
      renderResults();
      const qvModal = document.getElementById("quickViewModal");
      if (qvModal && qvModal.classList.contains("open") && activeQuickViewId) {
        openQuickViewModal(activeQuickViewId);
      }
      showToast(currentSlots.size ? `Filtered by size/variant: ${currentSlots.size}` : "Size filter cleared");
      return;
    }

    const closeBtn = e.target.closest("[data-close]");
    if (closeBtn) document.getElementById(closeBtn.dataset.close).classList.remove("open");
  });

  const btnScrollTop = document.getElementById("btnScrollTop");
  if (btnScrollTop) {
    window.addEventListener("scroll", () => {
      btnScrollTop.classList.toggle("visible", window.scrollY > 360);
    }, { passive: true });
    btnScrollTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Focus Grid / Collapsible AI Chat Mode
  function toggleFocusGrid(forceState) {
    if (!workspaceEl) return;
    const isCollapsed = typeof forceState === "boolean"
      ? forceState
      : !workspaceEl.classList.contains("chat-collapsed");
    workspaceEl.classList.toggle("chat-collapsed", isCollapsed);
    if (btnFocusGrid) {
      btnFocusGrid.classList.toggle("active-toggle", isCollapsed);
      btnFocusGrid.textContent = isCollapsed ? "💬 Show AI Chat" : "⛶ Focus Grid";
    }
    showToast(isCollapsed ? "⛶ Full-Width Focus Grid enabled" : "💬 Split AI Assistant Chat restored");
  }
  if (btnFocusGrid) btnFocusGrid.addEventListener("click", () => toggleFocusGrid());
  if (btnCollapseChat) btnCollapseChat.addEventListener("click", () => toggleFocusGrid(true));

  // 1-Click Quick Budget Bar
  if (quickBudgetBar) {
    quickBudgetBar.addEventListener("click", (e) => {
      const chip = e.target.closest(".budget-qchip");
      if (!chip) return;
      const val = parseInt(chip.dataset.budget, 10) || 60000;
      const currentSlider = parseInt(filterBudget.value, 10) || 60000;
      const nextVal = (val < 60000 && val === currentSlider) ? 60000 : val;
      filterBudget.value = nextVal;
      budgetLabel.textContent = nextVal >= 60000 ? "Any" : `₹${formatInr(nextVal)}`;
      currentSlots.maxPrice = nextVal >= 60000 ? null : nextVal;
      if (nextVal >= 60000) currentSlots.minPrice = null;
      renderResults();
      showToast(nextVal >= 60000 ? "💰 Budget filter cleared (All prices)" : `💰 Budget capped at ≤ ₹${formatInr(nextVal)}`);
    });
  }

  // 1-Click Live Bank / UPI Card Offer Pills
  if (quickBankBar) {
    quickBankBar.addEventListener("click", (e) => {
      const chip = e.target.closest(".bank-qchip");
      if (!chip) return;
      const bank = chip.dataset.bank || "none";
      selectedBankCard = selectedBankCard === bank && bank !== "none" ? "none" : bank;
      filterBankCard.value = selectedBankCard;
      renderResults();
      showToast(selectedBankCard === "none" ? "💳 Card/UPI offer cleared" : `💳 ${selectedBankCard.toUpperCase()} discount applied live across all stores`);
    });
  }

  // Apple/Linear Style Spotlight Command Palette (⌘K)
  let cmdActiveIndex = 0;
  let cmdCurrentItems = [];

  function buildCommandItems(rawQuery) {
    const q = (rawQuery || "").trim().toLowerCase();
    const list = [
      { group: "Quick Actions", label: "🌙 Toggle Dark / Light Mode", sub: "Theme", run: () => btnThemeToggle && btnThemeToggle.click() },
      { group: "Quick Actions", label: "⛶ Toggle 4-Column Focus Grid / Chat", sub: "Layout", run: () => toggleFocusGrid() },
      { group: "Quick Actions", label: "🛒 Open Multi-Store Budget Cart", sub: `${state.cart.length} items`, run: () => { renderCartModal(); document.getElementById("cartModal").classList.add("open"); } },
      { group: "Quick Actions", label: "♡ Toggle Saved Wishlist Filter", sub: `${state.wishlist.length} saved`, run: () => btnSavedOnly && btnSavedOnly.click() },
      { group: "Quick Actions", label: "⚖️ Compare Top 3 Products", sub: "TOPSIS", run: () => document.getElementById("btnCompareTop3").click() },
      { group: "Quick Actions", label: "🧠 Open Interactive Algorithm Lab", sub: "Pareto + Knapsack", run: () => openAlgoLab("pareto") },
      { group: "Quick Actions", label: "🚀 Switch to Phase 2 Scale Suite", sub: "Module", run: () => { const b = document.getElementById("btnPhase2Mode"); if (b) b.click(); } },
      { group: "Quick Actions", label: "↺ Reset All Filters", sub: "Clear", run: () => resetAllFilters(true) }
    ];

    const cats = [
      ["mobile", "📱 5G Smartphones"],
      ["earbuds", "🎧 ANC Earbuds"],
      ["laptop", "💻 Coding Laptops"],
      ["kurta", "👘 Pure Cotton Kurtas"],
      ["sneakers", "👟 Sneakers & Shoes"],
      ["jeans", "👖 Slim Jeans"],
      ["tshirt", "👕 Heavyweight T-Shirts"],
      ["backpack", "🎒 Urban Backpacks"],
      ["watch", "⌚ Smartwatches"]
    ];
    cats.forEach(([c, label]) => {
      list.push({
        group: "Categories",
        label: `Jump to ${label}`,
        sub: `cat:${c}`,
        run: () => {
          filterCategory.value = c;
          currentSlots.category = c;
          renderResults();
        }
      });
    });

    catalog.filter((p) => !p.isSponsored).forEach((p) => {
      list.push({
        group: "Products (Open Quick-View)",
        label: `${p.brand} · ${p.title}`,
        sub: `₹${formatInr(getNetPrice(p))} · ${p.platform}`,
        searchBlob: `${p.title} ${p.brand} ${p.category} ${p.color} ${p.platform} ${p.fabric}`.toLowerCase(),
        run: () => openQuickViewModal(p.id)
      });
    });

    const filtered = q
      ? list.filter((item) => (item.searchBlob || `${item.label} ${item.sub} ${item.group}`).toLowerCase().includes(q))
      : list.slice(0, 14);
    return filtered.slice(0, 18);
  }

  function renderCommandPalette(query = "") {
    if (!cmdPaletteList) return;
    cmdCurrentItems = buildCommandItems(query);
    if (!cmdCurrentItems.length) {
      cmdPaletteList.innerHTML = `<div style="padding:20px; text-align:center; font-size:0.82rem; color:var(--text-muted);">No matching commands or products for "${escapeHtml(query)}".</div>`;
      return;
    }
    cmdActiveIndex = Math.max(0, Math.min(cmdActiveIndex, cmdCurrentItems.length - 1));
    let lastGroup = "";
    cmdPaletteList.innerHTML = cmdCurrentItems.map((item, idx) => {
      const hdr = item.group !== lastGroup ? `<div class="cmd-group-label">${escapeHtml(item.group)}</div>` : "";
      lastGroup = item.group;
      return `${hdr}<button type="button" class="cmd-item ${idx === cmdActiveIndex ? "active" : ""}" data-cmd-idx="${idx}"><span>${escapeHtml(item.label)}</span><span class="cmd-item-sub">${escapeHtml(item.sub)}</span></button>`;
    }).join("");
  }

  function openCommandPalette() {
    if (!cmdPaletteModal || !cmdPaletteInput) return;
    cmdActiveIndex = 0;
    cmdPaletteInput.value = "";
    renderCommandPalette("");
    cmdPaletteModal.classList.add("open");
    setTimeout(() => cmdPaletteInput.focus(), 20);
  }

  function executeCommandAt(idx) {
    const item = cmdCurrentItems[idx];
    if (!item) return;
    if (cmdPaletteModal) cmdPaletteModal.classList.remove("open");
    item.run();
  }

  const btnCmdPalette = document.getElementById("btnCmdPalette");
  if (btnCmdPalette) btnCmdPalette.addEventListener("click", openCommandPalette);

  if (cmdPaletteInput) {
    cmdPaletteInput.addEventListener("input", () => {
      cmdActiveIndex = 0;
      renderCommandPalette(cmdPaletteInput.value);
    });
    cmdPaletteInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (cmdCurrentItems.length) {
          cmdActiveIndex = (cmdActiveIndex + 1) % cmdCurrentItems.length;
          renderCommandPalette(cmdPaletteInput.value);
          const activeEl = cmdPaletteList.querySelector(".cmd-item.active");
          if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (cmdCurrentItems.length) {
          cmdActiveIndex = (cmdActiveIndex - 1 + cmdCurrentItems.length) % cmdCurrentItems.length;
          renderCommandPalette(cmdPaletteInput.value);
          const activeEl = cmdPaletteList.querySelector(".cmd-item.active");
          if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        executeCommandAt(cmdActiveIndex);
      }
    });
  }

  if (cmdPaletteList) {
    cmdPaletteList.addEventListener("click", (e) => {
      const btn = e.target.closest(".cmd-item");
      if (btn) executeCommandAt(parseInt(btn.dataset.cmdIdx, 10));
    });
  }

  // Mobile Sticky Bottom Action Dock
  const mobileBottomDock = document.getElementById("mobileBottomDock");
  if (mobileBottomDock) {
    mobileBottomDock.addEventListener("click", (e) => {
      const btn = e.target.closest(".dock-btn");
      if (!btn) return;
      const action = btn.dataset.dock;
      if (action === "chat") {
        if (workspaceEl && workspaceEl.classList.contains("chat-collapsed")) toggleFocusGrid(false);
        const chatPanel = document.querySelector(".chat-panel");
        if (chatPanel) chatPanel.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(() => chatInput && chatInput.focus(), 250);
      } else if (action === "saved") {
        if (btnSavedOnly) btnSavedOnly.click();
      } else if (action === "cart") {
        renderCartModal();
        document.getElementById("cartModal").classList.add("open");
      } else if (action === "filters") {
        filtersDrawer.classList.toggle("open");
        if (filtersDrawer.classList.contains("open")) filtersDrawer.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else if (action === "cmd") {
        openCommandPalette();
      }
    });
  }

  // Boot
  const organicCatalog = catalog.filter((p) => !p.isSponsored);
  if (categoryPillsBar) {
    categoryPillsBar.querySelectorAll(".cat-pill").forEach((pill) => {
      const cat = pill.dataset.cat;
      const cnt = cat === "all" ? organicCatalog.length : organicCatalog.filter((p) => p.category === cat).length;
      if (cat === "all") pill.innerHTML = `All <span class="cat-pill-count">${cnt}</span>`;
      else pill.insertAdjacentHTML("beforeend", `<span class="cat-pill-count">${cnt}</span>`);
    });
  }

  headerLocation.textContent = state.location;
  filterLocation.value = state.location;
  updateCounters();
  renderWelcomeBubble();

  const initialQuery = new URLSearchParams(window.location.search).get("q");
  if (initialQuery) handleUserQuery(initialQuery);
  else renderResults();

  if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  // Accessibility & Background Scroll-Lock across all Modals
  const syncModalState = () => {
    const anyOpen = Boolean(document.querySelector(".modal-backdrop.open"));
    document.body.classList.toggle("modal-open", anyOpen);
  };
  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    if (typeof MutationObserver === "function") {
      new MutationObserver(() => {
        syncModalState();
        if (backdrop.classList.contains("open")) {
          const focusTarget = backdrop.querySelector("input:not([type=hidden]), .close-btn");
          if (focusTarget && document.activeElement && !backdrop.contains(document.activeElement)) {
            setTimeout(() => focusTarget.focus(), 10);
          }
        }
      }).observe(backdrop, { attributes: true, attributeFilter: ["class"] });
    }
  });
})();
