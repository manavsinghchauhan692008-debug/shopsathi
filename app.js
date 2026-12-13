// ShopSathi screens: chat, product cards, filters, cart, compare and price history

(function () {
  const STORAGE_KEY = "shopsathi_mvp_state_v1";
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

  const CATEGORY_NAMES = {
    mobile: "Phones", earbuds: "Earbuds", laptop: "Laptops", kurta: "Kurtas", sneakers: "Sneakers",
    jeans: "Jeans", tshirt: "T-shirts", backpack: "Backpacks", watch: "Watches"
  };
  const CATEGORY_ONE = {
    mobile: "phone", earbuds: "earbuds", laptop: "laptop", kurta: "kurta", sneakers: "sneakers",
    jeans: "jeans", tshirt: "T-shirt", backpack: "backpack", watch: "watch"
  };
  // The five points every product is scored on
  const SCORE_PARTS = [
    ["preference", "Style match"],
    ["price", "Price"],
    ["quality", "Rating"],
    ["delivery", "Delivery"],
    ["trust", "Seller trust"]
  ];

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
    Myntra: [{ code: "MYNTRA100", desc: "₹100 off on orders above ₹999 (first order in the app)" }, { code: "UPI5", desc: "Extra 5% instant UPI savings" }],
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
  const paretoCountLabel = document.getElementById("paretoCountLabel");
  const rankingModeBadge = document.getElementById("rankingModeBadge");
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
  const quickBudgetBar = document.getElementById("quickBudgetBar");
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

  function setToggle(btn, on) {
    if (!btn) return;
    btn.classList.toggle("active-toggle", on);
    btn.setAttribute("aria-pressed", String(on));
  }

  function cartStatusText(totalNet, totalSave) {
    return totalNet > state.cartBudget
      ? `₹${formatInr(totalNet - state.cartBudget)} over budget`
      : `₹${formatInr(state.cartBudget - totalNet)} left, saving ₹${formatInr(totalSave)} against MRP`;
  }

  function trackReturn(p) {
    const plus = window.ShopSathiPhase2Plus;
    if (!plus || typeof plus.logOrder !== "function") {
      showToast("The return tracker is in Phase 2");
      return;
    }
    plus.logOrder({
      title: p.title,
      platform: p.platform,
      price: getNetPrice(p),
      returnDays: p.returnDays || 7,
      warrantyMonths: ["mobile", "earbuds", "laptop", "watch"].includes(p.category) ? 12 : 0
    });
    showToast("Added to the return tracker in Phase 2");
  }

  function scoreBars(sb) {
    return SCORE_PARTS.map(([key, label]) => `
      <div class="xray-row">
        <span>${label}</span>
        <div class="xray-bar-bg"><div class="xray-bar-fill" style="width:${sb[key]}%;"></div></div>
        <span class="xray-val">${sb[key]}</span>
      </div>
    `).join("");
  }

  function returnText(p) {
    return p.returnType === "Easy Free Return"
      ? `${p.returnDays}-day free returns`
      : `${p.returnDays}-day ${p.returnType.toLowerCase().replace("center", "centre").replace(" only", "")} only, no refund`;
  }

  function deliveryText(days) {
    return `${days} day${days === 1 ? "" : "s"}`;
  }

  function renderPhoto(cat) {
    return `<img class="photo" src="assets/studio/${cat}.jpg" alt="" loading="lazy" />`;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { location: "Haridwar (249401)", waPhone: "", alerts: [], cart: [], recentSearches: [], cartBudget: 3000, clicks: [] };
  }

  function persistState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    updateCounters();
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
    renderResults();
    if (exists) {
      showToast("Removed from saved", () => {
        if (!state.wishlist.includes(productId)) state.wishlist.unshift(productId);
        persistState();
        renderResults();
        showToast("Saved again");
      });
    } else {
      showToast("Saved");
    }
  }

  function toggleQuickAlert(productId) {
    const p = catalog.find((item) => item.id === productId);
    if (!p) return;
    const existing = state.alerts.find((a) => a.productId === productId);
    if (existing) {
      state.alerts = state.alerts.filter((a) => a.productId !== productId);
      persistState();
      renderResults();
      showToast(`Alert removed for ${p.brand}`, () => {
        state.alerts.unshift(existing);
        persistState();
        renderResults();
        showToast(`Alert is back for ${p.brand}`);
      });
    } else {
      const insight = Engine.getPriceInsight(p);
      const net = getNetPrice(p);
      const target = Math.max(299, Math.min(insight.minPrice, Math.round((net * 0.92) / 10) * 10));
      setCustomAlert(p, target);
    }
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
    div.innerHTML = html;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return div;
  }

  function formatSlotPills(slots) {
    const pills = [];
    const add = (text) => pills.push(`<span class="slot-pill">${escapeHtml(text)}</span>`);
    if (slots.category) add(CATEGORY_NAMES[slots.category] || slots.category);
    if (slots.minPrice && slots.maxPrice) add(`₹${formatInr(slots.minPrice)} to ₹${formatInr(slots.maxPrice)}`);
    else if (slots.maxPrice) add(`Up to ₹${formatInr(slots.maxPrice)}`);
    if (slots.size) add(`Size ${slots.size}`);
    if (slots.colors.length) add(slots.colors.join(", "));
    if (slots.maxDeliveryDays) add(`Within ${slots.maxDeliveryDays} days`);
    if (slots.easyReturnOnly) add("Free returns");
    if (slots.fuzzyCorrected && slots.fuzzyCorrected.length) add(`Spelling fixed: ${slots.fuzzyCorrected.join(", ")}`);
    add(slots.location);
    return `<div class="slot-pills">${pills.join("")}</div>`;
  }




  function renderPriceSparkline(history, width = 170, height = 48) {
    const vals = history && history.length ? history : [1000];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const pad = 5;
    const pts = vals.map((v, i) => {
      const x = pad + (i / Math.max(1, vals.length - 1)) * (width - pad * 2);
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const last = pts[pts.length - 1].split(",");
    return `
      <svg class="spark" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
        <polyline points="${pts.join(" ")}" />
        <circle cx="${last[0]}" cy="${last[1]}" r="3" />
      </svg>
    `;
  }

  // Plain words for how today's price compares with its 60-day average
  function priceVsUsual(insight) {
    if (insight.zScore <= -0.3) return "below usual";
    if (insight.zScore >= 0.3) return "above usual";
    return "about usual";
  }

  function renderDetailedPriceChart(product) {
    const hist = product.priceHistory60d || [product.basePrice];
    const insight = product.priceInsight || Engine.getPriceInsight(product);
    const vals = [...hist, insight.predicted7d];
    const narrow = window.innerWidth < 600;
    const labels = narrow
      ? ["60 days ago", "", "", "", "", "Today", ""]
      : ["60 days ago", "48", "36", "24", "12", "Today", "In 7 days"];
    const w = narrow ? 340 : 560, h = 200, padL = 58, padR = 34, padT = 26, padB = 46;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = insight.avgPrice;
    const span = max - min || 100;
    const yOf = (v) => padT + (1 - (v - min) / span) * (h - padT - padB);

    const coords = vals.map((v, i) => ({
      x: padL + (i / Math.max(1, vals.length - 1)) * (w - padL - padR),
      y: yOf(v),
      v,
      label: labels[i] || ""
    }));
    const past = coords.slice(0, -1);
    const today = past[past.length - 1];
    const next = coords[coords.length - 1];
    const avgY = yOf(avg);
    // the price label goes under the line when the line dips
    const isDip = (i) => i > 0 && i < vals.length - 1 && vals[i] < vals[i - 1] && vals[i] < vals[i + 1];

    return `
      <svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Price over the last 60 days, with a 7-day estimate">
        <line class="chart-avg" x1="${padL}" y1="${avgY.toFixed(1)}" x2="${w - padR}" y2="${avgY.toFixed(1)}" />
        ${narrow ? `
        <text x="0" y="${(yOf(max) + 4).toFixed(1)}">₹${formatInr(max)}</text>
        <text x="0" y="${(yOf(min) + 4).toFixed(1)}">₹${formatInr(min)}</text>` : ""}
        <polyline class="chart-line" points="${past.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ")}" />
        <line class="chart-next" x1="${today.x.toFixed(1)}" y1="${today.y.toFixed(1)}" x2="${next.x.toFixed(1)}" y2="${next.y.toFixed(1)}" />
        ${coords.map((c, i) => `
          <circle class="${c === next ? "dot-next" : c === today ? "dot-today" : ""}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c === today || c === next ? 5 : 3.5}" />
          ${narrow ? "" : `<text class="chart-val" x="${c.x.toFixed(1)}" y="${(isDip(i) ? c.y + 19 : c.y - 10).toFixed(1)}" text-anchor="middle">₹${formatInr(c.v)}</text>`}
          <text x="${c.x.toFixed(1)}" y="${h - 6}" text-anchor="${narrow && i === 0 ? "start" : "middle"}">${c.label}</text>
        `).join("")}
      </svg>
      <p class="chart-note">The dashed grey line is the 60-day average, ₹${formatInr(avg)}. The dashed blue line is the 7-day estimate, ₹${formatInr(insight.predicted7d)}.${getNetPrice(product) !== product.basePrice ? " The chart shows the listed price, before coupon, card offer or delivery charge." : ""}</p>
    `;
  }

  // 5-Axis SVG Radar Chart for Comparison Modal
  function renderComparisonRadar(items) {
    const colors = ["#1a4fc4", "#b35c00", "#0b6b47"];
    const cx = 150, cy = 118, maxR = 82;
    const angleFor = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / SCORE_PARTS.length;
    const point = (i, f) => [cx + Math.cos(angleFor(i)) * maxR * f, cy + Math.sin(angleFor(i)) * maxR * f];
    const shape = (f) => SCORE_PARTS.map((_, i) => point(i, f(i)).map((n) => n.toFixed(1)).join(",")).join(" ");

    const rings = [0.33, 0.66, 1].map((f) => `<polygon class="radar-grid" points="${shape(() => f)}" />`).join("");
    const spokes = SCORE_PARTS.map(([, label], i) => {
      const [x, y] = point(i, 1);
      const [lx, ly] = point(i, 1.2);
      const anchor = Math.abs(lx - cx) < 5 ? "middle" : lx > cx ? "start" : "end";
      return `
        <line class="radar-grid" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" />
        <text x="${(lx - (anchor === "middle" ? 0 : Math.sign(lx - cx) * 10)).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle">${label}</text>
      `;
    }).join("");
    const shapes = items.map((item, n) => {
      const col = colors[n % colors.length];
      return `<polygon points="${shape((i) => ((item.scoreBreakdown && item.scoreBreakdown[SCORE_PARTS[i][0]]) || 65) / 100)}" fill="${col}" fill-opacity="0.08" stroke="${col}" stroke-width="2" />`;
    }).join("");

    return `
      <div class="radar">
        <svg class="chart" viewBox="0 0 300 235" role="img" aria-label="Scores of the chosen products on five points">${rings}${spokes}${shapes}</svg>
        <div>
          <h4>Where each one is strong</h4>
          <p>A point further from the centre means a better score on that side.</p>
          <ul class="legend">
            ${items.map((item, n) => `<li><span class="legend-key" style="background:${colors[n % colors.length]};"></span>${escapeHtml(item.brand)} (${escapeHtml(item.platform)}), ${item.matchScore}% match</li>`).join("")}
          </ul>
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
    if (!items.length) return `<svg class="chart" viewBox="0 0 330 40"><text x="0" y="24">No products in the current filter.</text></svg>`;
    const narrow = window.innerWidth < 600;
    const w = narrow ? 330 : 520, h = 290, padL = 44, padR = 20, padT = 24, padB = 40;
    const prices = items.map(getNetPrice);
    const scores = items.map((p) => p.matchScore);
    const minP = Math.floor((Math.min(...prices) * 0.85) / 50) * 50;
    const maxP = Math.ceil((Math.max(...prices) * 1.1) / 50) * 50;
    const minS = Math.max(40, Math.min(...scores) - 6);
    const maxS = Math.min(100, Math.max(...scores) + 4);

    // log scale, so ₹500 and ₹50,000 products both stay readable
    const xOf = (p) => padL + (Math.log(getNetPrice(p) / minP) / Math.log(maxP / minP)) * (w - padL - padR);
    const yOf = (p) => padT + (1 - (p.matchScore - minS) / Math.max(1, maxS - minS)) * (h - padT - padB);

    const best = items.filter((p) => p.isParetoOptimal).sort((a, b) => getNetPrice(a) - getNetPrice(b));
    const line = best.length >= 2
      ? `<polyline class="map-line" points="${best.map((p) => `${xOf(p).toFixed(1)},${yOf(p).toFixed(1)}`).join(" ")}" />`
      : "";
    const picked = items.find((p) => p.id === selectedScatterId) || best[0];

    const dots = items.map((p) => {
      const kind = p === picked ? "picked" : p.isParetoOptimal ? "best" : "";
      const name = `${escapeHtml(p.brand)} on ${p.platform}, ₹${formatInr(getNetPrice(p))}, ${p.matchScore}% match${p.isParetoOptimal ? ", Best Value" : ""}`;
      return `
        <g class="js-scatter-dot map-dot ${kind}" data-id="${p.id}">
          <circle cx="${xOf(p).toFixed(1)}" cy="${yOf(p).toFixed(1)}" r="${kind === "picked" ? 8 : kind ? 6.5 : 5}"><title>${name}</title></circle>
        </g>
      `;
    }).join("");

    return `
      <svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Price on the bottom, score on the side">
        <line class="chart-axis" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
        <line class="chart-axis" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
        <text x="${padL}" y="${h - padB + 18}">₹${formatInr(minP)}</text>
        <text x="${w - padR}" y="${h - padB + 18}" text-anchor="end">₹${formatInr(maxP)}</text>
        <text x="${(padL + w - padR) / 2}" y="${h - 6}" text-anchor="middle">Price</text>
        <text x="${padL - 6}" y="${padT + 4}" text-anchor="end">${maxS}%</text>
        <text x="${padL - 6}" y="${h - padB}" text-anchor="end">${minS}%</text>
        <text x="${padL + 8}" y="${padT - 6}">Score</text>
        ${line}
        ${dots}
      </svg>
    `;
  }

  function renderScatterSelectionPreview(items) {
    const picked = (selectedScatterId && items.find((p) => p.id === selectedScatterId)) || items.find((p) => p.isParetoOptimal) || items[0];
    if (!picked) return "";
    return `
      <div class="list-item">
        <div>
          <strong>${escapeHtml(picked.title)}</strong>
          <p class="muted">₹${formatInr(getNetPrice(picked))} on ${picked.platform}, ${picked.matchScore}% match, ${deliveryText(picked.deliveryDays)}${picked.isParetoOptimal ? ", Best Value" : ""}</p>
        </div>
        <div class="item-actions">
          <button type="button" class="btn-ghost js-lab-forecast" data-id="${picked.id}">Price history</button>
          <a href="${buildPlatformUrl(picked)}" target="_blank" rel="noopener noreferrer" class="btn-primary">Buy</a>
        </div>
      </div>
    `;
  }

  function renderAlgoLab() {
    const box = document.getElementById("algoLabContent");
    if (!box) return;

    if (activeLabTab === "pareto") {
      const items = lastOrganicResults.length ? lastOrganicResults : Engine.rankProducts(catalog, currentSlots, { bankCard: selectedBankCard }, customWeights).organic;
      const bestCount = items.filter((p) => p.isParetoOptimal).length;
      const w = customWeights || Engine.DEFAULT_WEIGHTS;
      box.innerHTML = `
        <div class="lab-grid-2">
          <div class="scatter-box">
            <p>Each dot is a product. Green dots are <strong>Best Value</strong> (${bestCount}): nothing else here is cheaper, better rated and faster at the same time. Choose a dot to see the product.</p>
            ${renderParetoScatterSvg(items)}
            <div id="labScatterPreview">${renderScatterSelectionPreview(items)}</div>
          </div>
          <div>
            <h4>What matters most to you?</h4>
            <p class="muted">Move a slider and the list is ranked again.</p>
            ${SCORE_PARTS.map(([k, label]) => `
              <label class="weight-item">
                <span>${label} <strong id="labW_${k}">${w[k]}%</strong></span>
                <input type="range" class="js-lab-weight" data-key="${k}" min="5" max="60" value="${w[k]}" />
              </label>
            `).join("")}
            <button type="button" class="btn-ghost" id="btnResetLabWeights">Reset to balanced</button>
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
        <p>Picks the best set of products within your budget, at most one from each category.</p>
        <div class="chip-row">
          <button type="button" class="chip js-knap-preset" data-budget="2500" data-cats="kurta,tshirt,backpack,watch">Hostel, ₹2,500</button>
          <button type="button" class="chip js-knap-preset" data-budget="5000" data-cats="kurta,sneakers,jeans,watch">Festive clothes, ₹5,000</button>
          <button type="button" class="chip js-knap-preset" data-budget="19000" data-cats="mobile,earbuds,backpack">Phone and earbuds, ₹19,000</button>
          <button type="button" class="chip js-knap-preset" data-budget="55000" data-cats="laptop,earbuds,backpack">Coding setup, ₹55,000</button>
          <button type="button" class="chip js-knap-preset" data-budget="4000" data-cats="">All categories, ₹4,000</button>
        </div>
        <label class="weight-item">
          <span>Budget <strong>₹${formatInr(knapsackBudget)}</strong></span>
          <input type="range" id="labKnapsackSlider" min="1000" max="65000" step="250" value="${knapsackBudget}" />
        </label>
        <div class="stat-row">
          <div class="stat-pill"><span>Products</span><strong>${opt.items.length}</strong></div>
          <div class="stat-pill"><span>Total</span><strong>₹${formatInr(opt.totalCost)}</strong></div>
          <div class="stat-pill"><span>Saved against MRP</span><strong>₹${formatInr(opt.totalSavings)}</strong></div>
          <div class="stat-pill"><span>Left</span><strong>₹${formatInr(opt.remaining)}</strong></div>
        </div>
        ${opt.items.length ? opt.items.map((p) => `
          <div class="list-item">
            <div>
              <strong>${escapeHtml(p.title)}</strong>
              <p class="muted">₹${formatInr(getNetPrice(p))} on ${p.platform} (MRP ₹${formatInr(p.mrp)}), ${p.matchScore}% match${p.isParetoOptimal ? ", Best Value" : ""}</p>
            </div>
            <span class="platform-pill">${CATEGORY_NAMES[p.category]}</span>
          </div>
        `).join("") : `<p class="muted">Nothing fits this budget. Move the slider up or choose another set.</p>`}
        <div class="modal-foot">
          <button type="button" class="btn-primary" id="btnApplyKnapsackCart" ${opt.items.length ? "" : "disabled"}>Put these ${opt.items.length} in my cart</button>
        </div>
      `;
    } else {
      box.innerHTML = `
        <ol class="steps">
          <li><strong>Read the request.</strong> It understands Hinglish, English and spelling mistakes ("sneekrs" becomes sneakers), and picks out budget, size, colour and pincode.</li>
          <li><strong>Match the style.</strong> Your words are compared with each product's title, brand, fabric, tags and reviews.</li>
          <li><strong>Check the rating.</strong> Stars and number of reviews are read together, so 5 stars from 4 people cannot beat 4.5 stars from 5,000.</li>
          <li><strong>Rank with TOPSIS.</strong> Every product is compared with the best and the worst possible option on style, price, rating, delivery and seller trust. Closer to the best means a higher score.</li>
          <li><strong>Mark Best Value.</strong> A product gets this label when no other is cheaper, better rated and faster at the same time.</li>
          <li><strong>Check the price.</strong> Today's price is compared with 60 days of sample history to spot an inflated MRP and estimate the next 7 days.</li>
          <li><strong>Fit the budget.</strong> The budget cart picks at most one product per category and tries to get the most out of your amount.</li>
        </ol>
      `;
    }
  }

  function openPriceHistoryModal(productId) {
    const p = getRankedItemById(productId);
    if (!p) return;
    const insight = p.priceInsight || Engine.getPriceInsight(p);
    const netPrice = getNetPrice(p);
    const coupons = PLATFORM_COUPONS[p.platform] || [];
    const defaultTarget = Math.max(299, Math.min(insight.minPrice, Math.round((netPrice * 0.9) / 10) * 10));
    const shownOff = Math.round(((p.mrp - netPrice) / p.mrp) * 100);
    const realOff = Math.max(0, Math.round(((insight.avgPrice - netPrice) / insight.avgPrice) * 100));
    const rewards = p.platform === "Flipkart" ? `about ${Math.min(50, Math.round(netPrice * 0.02))} SuperCoins`
      : p.platform === "Amazon" ? `about ₹${Math.round(netPrice * 0.05)} back with Amazon Pay`
      : p.platform === "Myntra" ? `about ${Math.round(netPrice * 0.04)} points`
      : `about ₹${Math.round(netPrice * 0.03)} in store points`;

    document.getElementById("priceHistoryContent").innerHTML = `
      <h4 class="modal-product">${escapeHtml(p.title)}</h4>
      <p class="muted">${p.platform}, ${p.sellerBadge}. Rated ★ ${p.rating} by ${p.reviewCount.toLocaleString("en-IN")} people.</p>

      <div class="stat-row">
        <div class="stat-pill"><span>Price now</span><strong>₹${formatInr(netPrice)}</strong></div>
        <div class="stat-pill"><span>60-day lowest</span><strong>₹${formatInr(insight.minPrice)}</strong></div>
        <div class="stat-pill"><span>7-day estimate</span><strong>₹${formatInr(insight.predicted7d)}</strong></div>
        <div class="stat-pill"><span>Good time to buy</span><strong>${insight.buyConfidence}%</strong></div>
      </div>

      <p class="verdict ${insight.tone}">${insight.verdict}.</p>
      ${renderDetailedPriceChart(p)}

      <h4>Is the discount real?</h4>
      <p>The store shows <strong>${shownOff}% off</strong> the MRP. Against the 60-day average the real discount is <strong>${realOff}%</strong>, so the price is ${priceVsUsual(insight)}. ${insight.isInflatedMrp ? "This MRP looks inflated, so judge by the average price." : "This MRP looks fair."}</p>

      <h4>Offers on ${p.platform} (sample)</h4>
      ${coupons.map((c) => `
        <div class="coupon-row">
          <div><span class="coupon-code">${c.code}</span> ${c.desc}</div>
          <button type="button" class="btn-ghost js-copy-coupon" data-code="${c.code}">Copy code</button>
        </div>
      `).join("")}
      <p class="muted">Rewards: ${rewards}.${netPrice >= 1200 ? ` EMI: about ₹${formatInr(Math.round(netPrice / 3))} a month for 3 months or ₹${formatInr(Math.round(netPrice / 6))} for 6.` : ""}</p>

      <h4>Ask about this product</h4>
      <div class="chip-row">
        <button type="button" class="chip js-pqa" data-q="fit">Is the size right?</button>
        <button type="button" class="chip js-pqa" data-q="return">Can I return it?</button>
        <button type="button" class="chip js-pqa" data-q="fabric">What is it made of?</button>
        <button type="button" class="chip js-pqa" data-q="gift">Is it a good gift?</button>
      </div>
      <p id="pqaAnswer" aria-live="polite"></p>
      ${!p.sizes.includes("Free Size") ? `<p>In stock: ${escapeHtml(p.sizes.join(", "))}. <button type="button" class="link-subtle" id="btnRestockAlert">Tell me when my size is back</button></p>` : ""}

      <div class="alert-set">
        <label class="weight-item">
          <span>Alert me at <strong id="modalTargetVal">₹${formatInr(defaultTarget)}</strong></span>
          <input type="range" id="modalTargetSlider" min="${Math.max(250, Math.round(insight.minPrice * 0.75))}" max="${Math.max(defaultTarget, netPrice)}" step="10" value="${defaultTarget}" />
        </label>
        <div class="modal-foot">
          <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}">Buy on ${p.platform}</a>
          <button type="button" class="btn-ghost" id="btnSetCustomAlert">Set alert</button>
          <button type="button" class="btn-ghost" id="btnLogToVault">Track return date</button>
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
    document.getElementById("btnLogToVault").addEventListener("click", () => trackReturn(p));
    const restockBtn = document.getElementById("btnRestockAlert");
    if (restockBtn) {
      restockBtn.addEventListener("click", () => {
        state.alerts.unshift({
          id: `rst_${Date.now()}`,
          productId: p.id,
          title: `Back in stock: ${p.title}`,
          platform: p.platform,
          currentPrice: netPrice,
          targetPrice: netPrice
        });
        persistState();
        showToast(`Size alert set for ${p.brand}`);
      });
    }
    document.querySelectorAll("#priceHistoryContent .js-pqa").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = btn.dataset.q;
        const ansBox = document.getElementById("pqaAnswer");
        if (q === "fit") ansBox.textContent = `${p.reviewSummary} Options: ${p.sizes.join(", ")}.`;
        else if (q === "return") ansBox.textContent = p.returnType === "Easy Free Return"
          ? `Yes. ${p.platform} gives a ${p.returnDays}-day free return with pickup.`
          : `Only ${returnText(p)}.`;
        else if (q === "fabric") ansBox.textContent = `${p.fabric}. Rated ${p.rating} stars by ${p.reviewCount.toLocaleString("en-IN")} buyers.`;
        else ansBox.textContent = `It can arrive by ${formatDeliveryDate(p.deliveryDays)} from a ${p.sellerBadge} listing, with ${returnText(p)}.`;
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

    const variantHtml = (p.sizes && p.sizes.length)
      ? `<div class="variant-pills"><span class="muted">Options</span>${p.sizes.map((s) => {
          const active = currentSlots.size && s.toUpperCase() === currentSlots.size;
          return `<button type="button" class="variant-chip js-size-chip ${active ? "active" : ""}" data-size="${escapeHtml(s)}">${escapeHtml(s)}</button>`;
        }).join("")}</div>`
      : "";

    const stores = p.groupId
      ? catalog
          .filter((item) => item.groupId === p.groupId && !item.isSponsored)
          .sort((a, b) => getNetPrice(a) - getNetPrice(b))
      : [];
    const storeSwitcherHtml = stores.length > 1
      ? `<div class="qv-store-list">${stores.map((sib, idx) => {
          const isCur = sib.id === p.id;
          return `<button type="button" class="qv-store-pill ${isCur ? "active" : "js-qv-switch"}" data-id="${sib.id}" ${isCur ? "disabled" : ""}>${escapeHtml(sib.platform)} <strong>₹${formatInr(getNetPrice(sib))}</strong>${idx === 0 ? " lowest" : ""}</button>`;
        }).join("")}</div>`
      : "";

    box.innerHTML = `
      <div class="qv-grid">
        <div class="qv-stage">
          ${renderPhoto(p.category)}
          <p class="muted">Sample photo for this category</p>
          <h4>Last 60 days</h4>
          ${renderPriceSparkline(p.priceHistory60d, 240, 48)}
          <p>${insight.verdict}. 7-day estimate: ₹${formatInr(insight.predicted7d)}.</p>
        </div>

        <div class="qv-info">
          <h4 class="modal-product">${escapeHtml(p.title)}</h4>
          <p class="muted">${escapeHtml(p.brand)} on ${p.platform}, ${escapeHtml(p.sellerBadge)}</p>
          <p class="price-row"><span class="eff-price">₹${formatInr(netPrice)}</span> <span class="mrp">₹${formatInr(p.mrp)}</span> <span class="save-tag">${discountPct}% off</span></p>
          ${bankSave > 0 ? `<p class="muted">Includes ₹${formatInr(bankSave)} card or UPI discount</p>` : ""}
          ${storeSwitcherHtml}
          ${variantHtml}

          <dl class="facts">
            <div><dt>Rating</dt><dd>★ ${p.rating} from ${p.reviewCount.toLocaleString("en-IN")} reviews</dd></div>
            <div><dt>Arrives</dt><dd>${formatDeliveryDate(p.deliveryDays)}</dd></div>
            <div><dt>Returns</dt><dd>${returnText(p)}</dd></div>
            <div><dt>Colour</dt><dd>${escapeHtml(p.color || "Standard")}</dd></div>
            <div><dt>Details</dt><dd>${escapeHtml(p.fabric || "Standard")}</dd></div>
            <div><dt>Reviews say</dt><dd>${escapeHtml(p.reviewSummary)}</dd></div>
          </dl>

          <h4>${p.isSponsored ? "Sponsored sample" : `${p.matchScore}% match`}${p.isParetoOptimal ? ` <span class="pareto-tag">Best Value</span>` : ""}</h4>
          ${scoreBars(sb)}

          <div class="qv-actions">
            <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}">Buy on ${p.platform}</a>
            <button type="button" class="btn-ghost js-qv-cart ${inCart ? "selected" : ""}" data-id="${p.id}">${inCart ? "In cart" : "Add to cart"}</button>
            <button type="button" class="btn-ghost js-qv-compare ${isCompared ? "selected" : ""}" data-id="${p.id}">${isCompared ? "In compare" : "Compare"}</button>
            <button type="button" class="btn-ghost js-qv-heart ${isSaved ? "selected" : ""}" data-id="${p.id}">${isSaved ? "Saved" : "Save"}</button>
            <button type="button" class="btn-ghost js-qv-alert ${isAlerted ? "selected" : ""}" data-id="${p.id}">${isAlerted ? "Alert on" : "Price alert"}</button>
            <button type="button" class="btn-ghost js-qv-forecast" data-id="${p.id}">Price history</button>
            <button type="button" class="btn-ghost js-qv-vault" data-id="${p.id}">Track return date</button>
          </div>
        </div>
      </div>
    `;
    modal.classList.add("open");
  }

  function setCustomAlert(product, targetPrice) {
    const eff = getNetPrice(product);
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
    renderResults();
    showToast(`Alert set for ${product.brand} at ₹${formatInr(targetPrice)}`);
  }

  // Unified Multi-Store Budget Cart
  function toggleCart(productId) {
    if (state.cart.includes(productId)) {
      state.cart = state.cart.filter((id) => id !== productId);
      showToast("Removed from cart", () => {
        if (!state.cart.includes(productId)) state.cart.unshift(productId);
        persistState();
        renderResults();
        showToast("Back in your cart");
      });
    } else {
      state.cart.unshift(productId);
      showToast("Added to cart");
    }
    persistState();
    renderResults();
  }

  function renderCartModal() {
    const box = document.getElementById("cartContent");
    const items = state.cart.map((id) => catalog.find((p) => p.id === id)).filter(Boolean);
    const totalNet = items.reduce((sum, p) => sum + getNetPrice(p), 0);
    const totalMrp = items.reduce((sum, p) => sum + p.mrp, 0);
    const totalSave = Math.max(0, totalMrp - totalNet);
    const fillPct = () => Math.min(100, Math.round((totalNet / Math.max(500, state.cartBudget)) * 100));

    box.innerHTML = `
      <label class="weight-item">
        <span>Your budget <strong id="cartBudgetVal">₹${formatInr(state.cartBudget)}</strong></span>
        <input type="range" id="cartBudgetSlider" min="1000" max="65000" step="250" value="${state.cartBudget}" />
      </label>
      ${items.length ? `
      <div class="cart-total">
        <strong>Total ₹${formatInr(totalNet)}</strong>
        <span id="cartBudgetStatus" class="${totalNet > state.cartBudget ? "over" : ""}">${cartStatusText(totalNet, totalSave)}</span>
      </div>
      <div class="bar"><div id="cartBudgetFill" class="${totalNet > state.cartBudget ? "over" : ""}" style="width:${fillPct()}%;"></div></div>
      ${items.map((p) => `
        <div class="list-item">
          <div class="list-item-main">
            <div class="thumb">${renderPhoto(p.category)}</div>
            <div>
              <button type="button" class="link-title js-quickview-btn" data-id="${p.id}">${escapeHtml(p.title)}</button>
              <p class="muted">₹${formatInr(getNetPrice(p))} on ${p.platform}, ${returnText(p)}</p>
            </div>
          </div>
          <div class="item-actions">
            <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-ghost js-buy-link" data-id="${p.id}" data-platform="${p.platform}">Buy</a>
            <button type="button" class="btn-ghost danger js-del-cart" data-id="${p.id}">Remove</button>
          </div>
        </div>
      `).join("")}` : `
      <p class="empty">Aapka cart abhi khaali hai. Kisi product par <strong>Add to cart</strong> dabaiye, ya neeche wale button se budget ke hisaab se cart banwa lijiye.</p>`}
      <div class="modal-foot">
        <button type="button" class="btn-primary" id="btnAutoKnapsackCart">Build a cart for ₹${formatInr(state.cartBudget)}</button>
        ${items.length >= 2 ? `<button type="button" class="btn-ghost" id="btnCompareCartItems">Compare these</button>` : ""}
        ${items.length ? `<button type="button" class="btn-ghost" id="btnShareCartWa">Copy for WhatsApp</button>` : ""}
      </div>
    `;

    const autoBtn = document.getElementById("btnAutoKnapsackCart");
    autoBtn.addEventListener("click", applyKnapsackToCart);
    const budgetSliderEl = document.getElementById("cartBudgetSlider");
    budgetSliderEl.addEventListener("input", (e) => {
      state.cartBudget = parseInt(e.target.value, 10);
      knapsackBudget = state.cartBudget;
      document.getElementById("cartBudgetVal").textContent = `₹${formatInr(state.cartBudget)}`;
      autoBtn.textContent = `Build a cart for ₹${formatInr(state.cartBudget)}`;
      const statusEl = document.getElementById("cartBudgetStatus");
      const fillEl = document.getElementById("cartBudgetFill");
      const isOver = totalNet > state.cartBudget;
      if (statusEl) {
        statusEl.classList.toggle("over", isOver);
        statusEl.textContent = cartStatusText(totalNet, totalSave);
      }
      if (fillEl) {
        fillEl.style.width = `${fillPct()}%`;
        fillEl.classList.toggle("over", isOver);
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
    const shareBtn = document.getElementById("btnShareCartWa");
    if (shareBtn) {
      shareBtn.addEventListener("click", () => {
        const txt = `*My ShopSathi cart* (budget ₹${formatInr(state.cartBudget)})\n` +
          items.map((p, i) => `${i + 1}. ${p.brand} (${p.platform}): ₹${formatInr(getNetPrice(p))}`).join("\n") +
          `\n\n*Total: ₹${formatInr(totalNet)}*, saving ₹${formatInr(totalSave)} against MRP`;
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
        showToast("Cart copied for WhatsApp");
      });
    }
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
      showToast("This budget is too low. Try ₹1,250 or more.");
      return;
    }
    state.cart = opt.items.map((p) => p.id);
    persistState();
    renderResults();
    renderCartModal();
    showToast(`Cart ready: ${opt.items.length} products for ₹${formatInr(opt.totalCost)}`);
  }

  function renderQuickRecentChips() {
    const container = document.getElementById("quickPrompts");
    if (!container || !state.recentSearches.length) return;
    container.innerHTML = `<span class="muted">Recent</span>` + state.recentSearches.slice(0, 3).map((q) => {
      const label = q.length > 30 ? q.slice(0, 30) + "…" : q;
      return `<button type="button" class="chip" data-query="${escapeHtml(q)}">${escapeHtml(label)}</button>`;
    }).join("");
  }

  // Photo search: finds the main colour only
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
          <div class="list-item">
            <div class="list-item-main">
              <div class="thumb"><img class="photo" src="${ev.target.result}" alt="Your photo" /></div>
              <p>Main colour: <strong>${detectedColor}</strong><br/><span class="muted">${CATEGORY_NAMES[cat]}</span></p>
            </div>
            <button type="button" class="btn-primary" id="btnApplyVisualSearch">Find matches</button>
          </div>
        `;
        document.getElementById("btnApplyVisualSearch").addEventListener("click", () => {
          document.getElementById("visualModal").classList.remove("open");
          handleUserQuery(`Photo match: ${query}`);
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
    if (cat) chips.push({ key: "category", label: CATEGORY_NAMES[cat] || cat });
    const maxSlider = parseInt(filterBudget.value, 10);
    const maxBudget = maxSlider < 60000 ? maxSlider : currentSlots.maxPrice;
    if (maxBudget) chips.push({ key: "budget", label: `Up to ₹${formatInr(maxBudget)}` });
    if (currentSlots.size) chips.push({ key: "size", label: `Size ${currentSlots.size}` });
    if (currentSlots.colors && currentSlots.colors.length) chips.push({ key: "colors", label: currentSlots.colors.join(", ") });
    if (parseInt(filterMaxDays.value, 10) > 0 || currentSlots.maxDeliveryDays) {
      const d = parseInt(filterMaxDays.value, 10) || currentSlots.maxDeliveryDays;
      chips.push({ key: "delivery", label: `Within ${d} days` });
    }
    if (filterEasyReturn.checked || currentSlots.easyReturnOnly) chips.push({ key: "return", label: "Free returns" });
    if (dealRadarOnly) chips.push({ key: "dealRadar", label: "Near 60-day low" });
    if (savedOnly) chips.push({ key: "saved", label: "Saved" });
    if (selectedBankCard !== "none") chips.push({ key: "bank", label: `${selectedBankCard.toUpperCase()} offer` });
    if (quickSearchInput && quickSearchInput.value.trim()) chips.push({ key: "search", label: `"${quickSearchInput.value.trim()}"` });
    if (activePlatforms.length < 6) chips.push({ key: "platforms", label: `${activePlatforms.length} of 6 stores` });
    if (customWeights) chips.push({ key: "weights", label: "Your own weights" });

    if (!chips.length) {
      activeFiltersBar.style.display = "none";
      activeFiltersBar.innerHTML = "";
      return;
    }

    activeFiltersBar.style.display = "flex";
    activeFiltersBar.innerHTML = `
      <span class="muted">Filters</span>
      ${chips.map((c) => `<button type="button" class="active-filter-chip" data-clear="${c.key}" aria-label="Remove filter: ${escapeHtml(c.label)}">${escapeHtml(c.label)} <span aria-hidden="true">×</span></button>`).join("")}
      <button type="button" class="link-subtle" id="btnClearAllActiveFilters">Clear all</button>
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
    const insight = p.priceInsight || Engine.getPriceInsight(p);
    const sb = p.scoreBreakdown || { preference: 75, price: 75, quality: 75, delivery: 75, trust: 75 };
    const belowAvg = insight.avgPrice - netPrice;

    let siblingHtml = "";
    if (p.siblings && p.siblings.length > 0) {
      const sibIds = [p.id, ...p.siblings.map((s) => s.id)].slice(0, 3).join(",");
      siblingHtml = `
        <p class="sibling-note">Also ${p.siblings.map((s) => `₹${formatInr(s.effectivePrice)} on ${s.platform}`).join(", ")}. <button type="button" class="link-subtle js-compare-bundle" data-ids="${sibIds}">Compare stores</button></p>
      `;
    }

    const priceNote = bankOff > 0
      ? `Includes ₹${formatInr(bankOff)} ${selectedBankCard.toUpperCase()} offer`
      : p.shippingFee > 0
        ? `Includes ₹${p.shippingFee} delivery charge`
        : belowAvg >= 80
          ? `₹${formatInr(belowAvg)} below the 60-day average`
          : insight.tone === "wait"
            ? `Was ₹${formatInr(insight.minPrice)} in the last 60 days`
            : `7-day estimate ₹${formatInr(insight.predicted7d)}`;

    const variantPillsHtml = (p.sizes && p.sizes.length && !p.sizes.includes("Free Size"))
      ? `<div class="variant-pills">${p.sizes.slice(0, 4).map((s) => {
          const isSizeActive = currentSlots.size && s.toUpperCase() === currentSlots.size;
          return `<button type="button" class="variant-chip js-size-chip ${isSizeActive ? "active" : ""}" data-size="${escapeHtml(s)}" aria-label="Show size ${escapeHtml(s)} only">${escapeHtml(s)}</button>`;
        }).join("")}${p.sizes.length > 4 ? `<span class="muted">and ${p.sizes.length - 4} more</span>` : ""}</div>`
      : "";

    const rankHtml = isSponsoredCard
      ? `<span class="sponsored-tag">Sponsored</span>`
      : `<span class="rank-num">${rankIdx === 0 ? "Best pick" : `No. ${rankIdx + 1}`}</span>${p.isParetoOptimal ? `<span class="pareto-tag">Best Value</span>` : ""}
         <button type="button" class="match-btn js-xray-toggle"><span class="match-ring">${p.matchScore}%</span> match</button>`;

    return `
      <article class="product-card ${isSponsoredCard ? "sponsored" : ""} ${!isSponsoredCard && rankIdx === 0 ? "rank-top" : ""}">
        <div class="card-visual js-studio-stage" data-id="${p.id}">${renderPhoto(p.category)}</div>
        <div class="card-body">
          <div class="rank-ribbon">${rankHtml}</div>
          <h3 class="product-title"><button type="button" class="link-title js-quickview-btn" data-id="${p.id}">${escapeHtml(p.title)}</button></h3>
          <p class="product-sub">${escapeHtml(p.brand)}, ${escapeHtml(p.color || p.fabric)}</p>
          ${variantPillsHtml}

          <div class="price-row">
            <span class="eff-price">₹${formatInr(netPrice)}</span>
            <span class="mrp">₹${formatInr(p.mrp)}</span>
            <span class="save-tag">${discountPct}% off</span>
          </div>
          <div class="deal-row">
            <div>
              <span class="deal-gauge-pill ${insight.tone}">${insight.badgeLabel}</span>
              <p class="muted">${priceNote}</p>
            </div>
            <button type="button" class="spark-btn js-history-btn" data-id="${p.id}" aria-label="Price history of ${escapeHtml(p.title)}">${renderPriceSparkline(p.priceHistory60d, 72, 28)}</button>
          </div>

          <dl class="facts">
            <div><dt>Rating</dt><dd>★ ${p.rating} <span class="muted">(${p.reviewCount.toLocaleString("en-IN")})</span></dd></div>
            <div><dt>Arrives</dt><dd>${formatDeliveryDate(p.deliveryDays)}</dd></div>
            <div><dt>Returns</dt><dd>${returnText(p)}</dd></div>
          </dl>
          ${!isSponsoredCard ? `
          <div class="xray-panel">
            <p>Why it is ${rankIdx === 0 ? "first" : `number ${rankIdx + 1}`}: ${escapeHtml(p.rationale)}.</p>
            ${scoreBars(sb)}
            <p class="muted">TOPSIS score ${p.topsisCloseness}, out of 1</p>
          </div>` : ""}
          ${siblingHtml}

          <div class="card-actions">
            <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}">Buy on ${p.platform}</a>
            <button type="button" class="btn-ghost js-cart-btn ${inCart ? "selected" : ""}" data-id="${p.id}">${inCart ? "In cart" : "Add to cart"}</button>
            <button type="button" class="btn-ghost js-compare-btn ${isCompared ? "selected" : ""}" data-id="${p.id}">${isCompared ? "In compare" : "Compare"}</button>
          </div>
          <div class="card-micro-links">
            ${!isSponsoredCard ? `<button type="button" class="link-subtle js-xray-toggle">Why this rank?</button>` : ""}
            <button type="button" class="link-subtle js-heart-btn ${isSaved ? "saved" : ""}" data-id="${p.id}" aria-pressed="${isSaved}">${isSaved ? "Saved" : "Save"}</button>
            <button type="button" class="link-subtle js-quick-alert ${isAlerted ? "alerted" : ""}" data-id="${p.id}" aria-pressed="${isAlerted}">${isAlerted ? "Alert on" : "Price alert"}</button>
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
        <p><strong>Goes well together:</strong> ${escapeHtml(primary.brand)} ${CATEGORY_ONE[primary.category]} (${primary.platform}) and ${escapeHtml(complement.brand)} ${CATEGORY_ONE[complement.category]} (${complement.platform}), ₹${formatInr(bundleTotal)} for both.</p>
        <div class="item-actions">
          <button type="button" class="btn-ghost js-compare-bundle" data-ids="${primary.id},${complement.id}">Compare the two</button>
          <button type="button" class="btn-ghost js-open-knapsack-lab">Plan a budget cart</button>
        </div>
      </div>
    `;
  }


  function syncBudgetBarUI(maxVal) {
    if (!quickBudgetBar) return;
    const cap = !maxVal || maxVal >= 60000 ? 60000 : maxVal;
    quickBudgetBar.querySelectorAll(".budget-qchip").forEach((chip) => {
      const target = parseInt(chip.dataset.budget, 10);
      chip.classList.toggle("active", target === cap);
    });
  }


  function renderResults() {
    const filters = getActiveFilters();
    syncCategoryPills(filters.category);
    syncBudgetBarUI(filters.maxPrice || currentSlots.maxPrice);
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
    if (paretoCountLabel) paretoCountLabel.textContent = `${paretoCount} Best Value`;

    const what = savedOnly ? "saved product" : dealRadarOnly ? "product near the 60-day low" : "product";
    const many = savedOnly ? "saved products" : dealRadarOnly ? "products near the 60-day low" : "products";
    resultsSummary.textContent = `${organic.length} ${organic.length === 1 ? what : many} for ${currentSlots.location}`;
    rankingModeBadge.textContent = selectedBankCard !== "none" ? `${weights.modeLabel}, with ${selectedBankCard.toUpperCase()} offer` : weights.modeLabel;

    if (organic.length === 0) {
      cardsGrid.innerHTML = `
        <div class="empty-state-card">
          <p><strong>${savedOnly ? "Nothing saved yet." : "Nothing matches these filters."}</strong></p>
          <p>${savedOnly ? "Choose Save on any product and it will show up here." : "Remove a filter above, raise the budget, or start again."}</p>
          <button type="button" class="btn-primary js-reset-filters-inline">Clear all filters</button>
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
    setToggle(btnDealRadar, false);
    savedOnly = false;
    setToggle(btnSavedOnly, false);
    customWeights = null;
    syncSlidersToWeights(Engine.DEFAULT_WEIGHTS);
    document.querySelectorAll("#priorityPresets .plat-chip").forEach((c) => c.classList.toggle("active", c.dataset.preset === "balanced"));
    activePlatforms = ["myntra", "flipkart", "amazon", "ajio", "shopsy", "ondc"];
    document.querySelectorAll("#platformToggles .plat-chip").forEach((c) => c.classList.add("active"));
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
      appendMessage("bot", "Sab filters hata diye. Ab saare products dikh rahe hain.");
      return;
    }
    if (/\bcompare\b/.test(lower) && /\b(top|3|them|these|results)\b/.test(lower)) {
      appendMessage("user", escapeHtml(trimmed));
      document.getElementById("btnCompareTop3").click();
      appendMessage("bot", "Top 3 products ka comparison khol diya hai.");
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

    const thinkingBubble = appendMessage("bot", "6 stores ke products compare ho rahe hain...");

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
      setToggle(btnDealRadar, false);

      if (currentSlots.location) {
        state.location = currentSlots.location;
        filterLocation.value = state.location;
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

      if (organic.length > 0) {
        const top = organic[0];
        const cheapestSib = top.siblings && top.siblings.length
          ? top.siblings.find((s) => s.effectivePrice < getNetPrice(top))
          : null;

        const count = organic.length;
        let reply = `<strong>${count} match${count === 1 ? "" : "es"}.</strong> Sabse upar ${escapeHtml(top.brand)} hai: ${escapeHtml(top.rationale)}.`;
        if (cheapestSib) reply += ` Wahi product ${cheapestSib.platform} par ₹${formatInr(cheapestSib.effectivePrice)} mein hai.`;
        const miniCards = organic.slice(0, 2).map((item) => `
          <button type="button" class="chat-mini-card js-quickview-btn" data-id="${item.id}">
            <span class="thumb">${renderPhoto(item.category)}</span>
            <span><strong>${escapeHtml(item.brand)}, ₹${formatInr(getNetPrice(item))}</strong><br/>
            ${item.platform}, ${item.matchScore}% match, ${deliveryText(item.deliveryDays)}</span>
          </button>
        `).join("");
        reply += `<div class="chat-mini-cards">${miniCards}</div>`;
        reply += formatSlotPills(currentSlots);
        reply += `
          <div class="chip-row">
            ${count >= 2 ? `<button type="button" class="chip js-chat-compare">Compare top ${Math.min(3, count)}</button>` : ""}
            <button type="button" class="chip js-chat-lows">Near 60-day low</button>
            <button type="button" class="chip js-chat-knapsack">Build a budget cart</button>
          </div>
        `;
        appendMessage("bot", reply);
      } else {
        appendMessage("bot", `Isme kuch nahi mila. Budget thoda badha kar dekhiye ya koi filter hata dijiye.${formatSlotPills(currentSlots)}`);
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

  // WhatsApp chat demo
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
    waEconPill.textContent = `Replies: ${waReplyCount}`;

    const slots = Engine.parseUserQuery(trimmed, { location: state.location });
    const { organic } = Engine.rankProducts(catalog, slots, { bankCard: selectedBankCard });
    const top3 = organic.slice(0, 3);
    if (!top3.length) {
      appendWaBubble("in", "Koi match nahi mila. Thoda aasaan likhiye, jaise \"pastel kurta 1200\" ya \"5g phone 18k\".");
      return;
    }

    const lines = top3.map((p, i) =>
      `${i + 1}. <strong>${escapeHtml(p.brand)} (${p.platform})</strong>, ₹${formatInr(getNetPrice(p))}, ★ ${p.rating}, ${deliveryText(p.deliveryDays)}`
    ).join("<br/>");
    const topIds = top3.map((p) => p.id).join(",");

    appendWaBubble("in", `Top ${top3.length}:<br/>${lines}<br/><button type="button" class="link-subtle js-wa-handoff" data-query="${escapeHtml(trimmed)}" data-compare="${topIds}">Compare these in ShopSathi</button>`);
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
      <table class="comp-table">
        <thead><tr><th>Store</th><th>Your size</th></tr></thead>
        <tbody>
          <tr><th>Usual Indian size</th><td><strong>${row.standard}</strong></td></tr>
          <tr><th>Myntra</th><td>${row.myntra}</td></tr>
          <tr><th>Flipkart and Shopsy</th><td>${row.flipkart}</td></tr>
          <tr><th>Ajio and ONDC</th><td>${row.ajio}</td></tr>
        </tbody>
      </table>
      <p>${row.fitTip}</p>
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
        showToast("Listening. Speak in Hinglish or English.");
      } catch (e) { btnVoiceInput.classList.remove("listening"); }
    });
    recognition.onresult = (event) => {
      btnVoiceInput.classList.remove("listening");
      handleUserQuery(event.results[0][0].transcript);
    };
    recognition.onerror = () => btnVoiceInput.classList.remove("listening");
    recognition.onend = () => btnVoiceInput.classList.remove("listening");
  } else {
    btnVoiceInput.addEventListener("click", () => showToast("Voice input works in Chrome and Safari"));
  }

  function updateCompareBar() {
    compareCount.textContent = compareIds.length;
    const miniChips = document.getElementById("compareMiniChips");
    if (miniChips) {
      miniChips.innerHTML = compareIds
        .map((id) => catalog.find((p) => p.id === id))
        .filter(Boolean)
        .map((p) => `<button type="button" class="active-filter-chip js-remove-compare" data-id="${p.id}" aria-label="Remove ${escapeHtml(p.brand)} from compare">${escapeHtml(p.brand)} <span aria-hidden="true">×</span></button>`)
        .join("");
    }
    compareBar.classList.toggle("visible", compareIds.length > 0);
    document.body.classList.toggle("comparing", compareIds.length > 0);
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

    const rows = [
      { label: "Price", win: (p) => getNetPrice(p) === minPrice, fn: (p) => `<strong>₹${formatInr(getNetPrice(p))}</strong> <span class="mrp">₹${formatInr(p.mrp)}</span>` },
      { label: "Match", win: (p) => p.matchScore === maxScore, fn: (p) => `<strong>${p.matchScore}%</strong><br/><span class="muted">${escapeHtml(p.rationale)}</span>` },
      { label: "Rating", win: (p) => (p.bayesianRating || p.rating) === maxRating, fn: (p) => `★ ${p.rating} from ${p.reviewCount.toLocaleString("en-IN")} reviews<br/><span class="muted">${escapeHtml(p.reviewSummary)}</span>` },
      { label: "Arrives", win: (p) => p.deliveryDays === minDays, fn: (p) => `${formatDeliveryDate(p.deliveryDays)} (${deliveryText(p.deliveryDays)})` },
      { label: "Returns", win: (p) => p.returnDays === maxReturn && p.returnType === "Easy Free Return", fn: returnText },
      { label: "Seller", win: () => false, fn: (p) => escapeHtml(p.sellerBadge) },
      { label: "60-day price", win: () => false, fn: (p) => `${renderPriceSparkline(p.priceHistory60d, 150, 40)}<span class="muted">${p.priceInsight.badgeLabel}, 7-day estimate ₹${formatInr(p.priceInsight.predicted7d)}</span>` },
      { label: "Buy", win: () => false, fn: (p) => `<a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}">Buy on ${p.platform}</a>` }
    ];

    document.getElementById("compareContent").innerHTML = `
      <dl class="verdict-strip">
        <div><dt>Best match</dt><dd><strong>${escapeHtml(bestOverall.brand)} (${bestOverall.platform})</strong> ${bestOverall.matchScore}%</dd></div>
        <div><dt>Lowest price</dt><dd><strong>${escapeHtml(bestBudget.brand)} (${bestBudget.platform})</strong> ₹${formatInr(getNetPrice(bestBudget))}</dd></div>
        <div><dt>Fastest delivery</dt><dd><strong>${escapeHtml(fastest.brand)} (${fastest.platform})</strong> ${deliveryText(fastest.deliveryDays)}</dd></div>
      </dl>
      <div class="table-scroll-wrap">
        <table class="comp-table">
          <thead><tr><th><span class="visually-hidden">Product</span></th>${items.map((p) => `
            <td>
              <div class="thumb">${renderPhoto(p.category)}</div>
              <strong>${escapeHtml(p.brand)} on ${p.platform}</strong><br/>
              <span class="muted">${escapeHtml(p.title)}</span>
            </td>`).join("")}</tr></thead>
          <tbody>${rows.map((r) => `<tr><th>${r.label}</th>${items.map((p) => `<td class="${r.win(p) ? "comp-win" : ""}">${r.fn(p)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
      <p class="muted">Green cells are the best in that row.</p>
      ${renderComparisonRadar(items)}
    `;
    document.getElementById("compareModal").classList.add("open");
  }

  function renderAlertsModal() {
    const box = document.getElementById("alertsList");
    if (!state.alerts.length) {
      box.innerHTML = `<p class="empty">No price alerts yet. Choose <strong>Price alert</strong> on any product to add one.</p>`;
      return;
    }
    box.innerHTML = state.alerts.map((a) => {
      const matched = catalog.find((p) => p.id === a.productId);
      return `
        <div class="list-item">
          <div class="list-item-main">
            ${matched ? `<div class="thumb">${renderPhoto(matched.category)}</div>` : ""}
            <div>
              <strong>${escapeHtml(a.title)}</strong>
              <p class="muted">${escapeHtml(a.platform)}. Now ₹${formatInr(a.currentPrice)}, alert at ₹${formatInr(a.targetPrice)}</p>
            </div>
          </div>
          <div class="item-actions">
            <button type="button" class="btn-ghost js-sim-drop" data-id="${a.id}">Test alert</button>
            <button type="button" class="btn-ghost danger js-del-alert" data-id="${a.id}">Remove</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderMemorySummary() {
    const rows = [
      ["Delivery city", escapeHtml(state.location)],
      ["Card or UPI offer", selectedBankCard === "none" ? "None" : escapeHtml(selectedBankCard.toUpperCase())],
      ["Cart", `${state.cart.length} products, budget ₹${formatInr(state.cartBudget)}`],
      ["Saved", `${state.wishlist.length} products`],
      ["Price alerts", String(state.alerts.length)],
      ["Recent searches", state.recentSearches.map((q) => escapeHtml(q.slice(0, 40))).join("; ") || "None"]
    ];
    document.getElementById("memorySummaryBox").innerHTML = `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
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
      else if (key === "dealRadar") { dealRadarOnly = false; setToggle(btnDealRadar, false); }
      else if (key === "saved") { savedOnly = false; setToggle(btnSavedOnly, false); }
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

  // How ranking works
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
        showToast("Back to balanced ranking");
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
    setToggle(btnDealRadar, dealRadarOnly);
    renderResults();
  });

  if (btnSavedOnly) {
    btnSavedOnly.addEventListener("click", () => {
      savedOnly = !savedOnly;
      setToggle(btnSavedOnly, savedOnly);
      renderResults();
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
    showToast(selectedBankCard === "none" ? "Card offer removed" : `${selectedBankCard.toUpperCase()} offer added to the prices`);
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
    const summary = "*ShopSathi comparison*\n" + lastCompareItems.map((p, i) =>
      `${i + 1}. *${p.brand} (${p.platform})*: ₹${formatInr(getNetPrice(p))}, ${p.matchScore}% match, ★ ${p.rating}, ${deliveryText(p.deliveryDays)}`
    ).join("\n") + "\n\nKaunsa lena chahiye?";
    if (navigator.clipboard) navigator.clipboard.writeText(summary).catch(() => {});
    showToast("Comparison copied for WhatsApp");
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
    if (!lastOrganicResults.length) { showToast("Nothing to compare"); return; }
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
    persistState();
    renderResults();
    showToast(`Delivery city: ${resolved.label}`);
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
    showToast(`Ranking for: ${chip.textContent.trim().toLowerCase()}`);
  });

  function renderWelcomeBubble() {
    appendMessage("bot", `
      Namaste! Jo chahiye woh Hinglish ya English mein likhiye. Spelling galat ho to bhi chalega.
      <div class="chat-starter-grid">
        <button type="button" class="chip js-starter-query" data-query="₹1,200 ke andar pastel green pure cotton kurta chahiye, size M, easy return">Cotton kurta under ₹1,200</button>
        <button type="button" class="chip js-starter-query" data-query="Best 5G mobile phone under 18k">5G phone under 18k</button>
        <button type="button" class="chip js-starter-query" data-query="Student coding laptop 16GB RAM under 50k">Coding laptop under 50k</button>
        <button type="button" class="chip js-starter-query" data-query="White sneekrs under 2000 size 8 college wear">White sneekrs under 2000</button>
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
      appendWaBubble("in", "Namaste! Jo chahiye woh likhiye, ya product ka link bhejiye. Top 3 options yahin milenge.");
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
      box.innerHTML = `<p class="empty">Nothing found. Try words like "cotton kurta" or "white sneakers".</p>`;
      return;
    }
    box.innerHTML = res.alternatives.map((p) => `
      <div class="list-item">
        <div class="list-item-main">
          <div class="thumb">${renderPhoto(p.category)}</div>
          <div>
            <strong>${escapeHtml(p.title)}</strong>
            <p class="muted">₹${formatInr(getNetPrice(p))} on ${p.platform}, ${p.matchScore}% match, ${deliveryText(p.deliveryDays)}</p>
          </div>
        </div>
        <a href="${buildPlatformUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn-primary js-buy-link" data-id="${p.id}" data-platform="${p.platform}">Buy</a>
      </div>
    `).join("");
  });

  document.getElementById("btnAlerts").addEventListener("click", () => {
    const waInput = document.getElementById("alertWaPhoneInput");
    if (waInput) waInput.value = state.waPhone || "";
    renderAlertsModal();
    document.getElementById("alertsModal").classList.add("open");
  });

  const btnSaveAlertWaPhone = document.getElementById("btnSaveAlertWaPhone");
  if (btnSaveAlertWaPhone) {
    btnSaveAlertWaPhone.addEventListener("click", () => {
      const waInput = document.getElementById("alertWaPhoneInput");
      const raw = waInput ? waInput.value.replace(/[^\d]/g, "") : "";
      if (raw && (raw.length < 10 || raw.length > 15)) {
        showToast("Please enter a number with 10 to 15 digits");
        return;
      }
      state.waPhone = raw;
      persistState();
      showToast(raw ? "Number saved in this browser" : "Number removed");
    });
  }

  document.getElementById("alertsList").addEventListener("click", (e) => {
    const del = e.target.closest(".js-del-alert");
    if (del) {
      state.alerts = state.alerts.filter((a) => a.id !== del.dataset.id);
      persistState();
      renderAlertsModal();
      renderResults();
    }
    const sim = e.target.closest(".js-sim-drop");
    if (sim) {
      const a = state.alerts.find((x) => x.id === sim.dataset.id);
      if (a) showToast(`[DEMO] Price drop: ${a.title.slice(0, 26)}... now ₹${formatInr(a.targetPrice)} on ${a.platform}`);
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
    appendMessage("bot", "Aapka saara data delete ho gaya hai.");
    persistState();
    updateCompareBar();
    resetAllFilters(false);
    document.getElementById("privacyModal").classList.remove("open");
    showToast("All your data is deleted");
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
      showToast(`Copied ${code}`);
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
      else { showToast("You can compare up to 3 products"); return; }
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
      showToast("Comparison opened");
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
      else { showToast("You can compare up to 3 products"); return; }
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
      if (p) trackReturn(p);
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
      showToast(currentSlots.size ? `Showing ${currentSlots.size} only` : "Size filter removed");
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

  // Show or hide the chat
  function toggleFocusGrid(forceState) {
    if (!workspaceEl) return;
    const isCollapsed = typeof forceState === "boolean"
      ? forceState
      : !workspaceEl.classList.contains("chat-collapsed");
    workspaceEl.classList.toggle("chat-collapsed", isCollapsed);
    if (btnFocusGrid) btnFocusGrid.textContent = isCollapsed ? "Show chat" : "Hide chat";
  }
  if (btnFocusGrid) btnFocusGrid.addEventListener("click", () => toggleFocusGrid());

  // Quick budget buttons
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
          });
  }

  // Quick search (Ctrl or Cmd + K)
  let cmdActiveIndex = 0;
  let cmdCurrentItems = [];

  function buildCommandItems(rawQuery) {
    const q = (rawQuery || "").trim().toLowerCase();
    const list = [
      { group: "Actions", label: "Open cart", sub: `${state.cart.length} products`, run: () => { renderCartModal(); document.getElementById("cartModal").classList.add("open"); } },
      { group: "Actions", label: "Show saved products", sub: `${state.wishlist.length} saved`, run: () => btnSavedOnly && btnSavedOnly.click() },
      { group: "Actions", label: "Compare top 3 products", sub: "", run: () => document.getElementById("btnCompareTop3").click() },
      { group: "Actions", label: "See how ranking works", sub: "", run: () => openAlgoLab("pareto") },
      { group: "Actions", label: "Show or hide the chat", sub: "", run: () => toggleFocusGrid() },
      { group: "Actions", label: "Open Phase 2", sub: "", run: () => { const b = document.getElementById("btnPhase2Mode"); if (b) b.click(); } },
      { group: "Actions", label: "Clear all filters", sub: "", run: () => resetAllFilters(true) }
    ];

    Object.entries(CATEGORY_NAMES).forEach(([c, label]) => {
      list.push({
        group: "Categories",
        label,
        sub: "",
        run: () => {
          filterCategory.value = c;
          currentSlots.category = c;
          renderResults();
        }
      });
    });

    catalog.filter((p) => !p.isSponsored).forEach((p) => {
      list.push({
        group: "Products",
        label: p.title,
        sub: `₹${formatInr(getNetPrice(p))} on ${p.platform}`,
        searchBlob: `${p.title} ${p.brand} ${p.category} ${p.color} ${p.platform} ${p.fabric}`.toLowerCase(),
        run: () => openQuickViewModal(p.id)
      });
    });

    const filtered = q
      ? list.filter((item) => (item.searchBlob || `${item.label} ${item.sub} ${item.group}`).toLowerCase().includes(q))
      : list.slice(0, 16);
    return filtered.slice(0, 18);
  }

  function renderCommandPalette(query = "") {
    if (!cmdPaletteList) return;
    cmdCurrentItems = buildCommandItems(query);
    if (!cmdCurrentItems.length) {
      cmdPaletteList.innerHTML = `<div class="empty">Nothing found for "${escapeHtml(query)}".</div>`;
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

  // Bottom bar on phones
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
      pill.querySelector(".cat-pill-count").textContent = cnt;
    });
  }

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
