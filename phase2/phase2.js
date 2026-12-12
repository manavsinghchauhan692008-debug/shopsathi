// ShopSathi Phase 2 — Affiliate links, Festive War-Room, ONDC Beckn & Telemetry
// Strictly isolated module (public/phase2/phase2.js) so Phase 1 app.js stays 100% clean.

(function () {
  const P1_STORAGE_KEY = "shopsathi_mvp_state_v1";
  const P2_STORAGE_KEY = "shopsathi_phase2_config_v1";

  const COMMISSION_RATES = {
    Flipkart: 0.12,
    Ajio: 0.108,
    Shopsy: 0.108,
    Myntra: 0.09,
    ONDC: 0.04,
    Amazon: 0.038
  };

  const ONDC_SELLERS = [
    {
      id: "ondc_hwd_01",
      title: "Pure Handloom Khadi Cotton Kurta — Pastel Mint",
      seller: "Devbhoomi Handloom Co-op (Haridwar, UK)",
      category: "kurta",
      price: 799,
      mrp: 1299,
      eta: "Same Day / 1 Day (Hyperlocal)",
      rating: 4.6,
      returnPolicy: "7-Day Easy Local Pickup",
      becknBppId: "bpp.devbhoomi-ondc.in",
      finderFeePct: 3.0
    },
    {
      id: "ondc_d2c_02",
      title: "Lightweight Breathable Mesh Running Sneakers — White",
      seller: "BharatStride Footwear D2C (Delhi NCR)",
      category: "sneakers",
      price: 1249,
      mrp: 2199,
      eta: "2 Days via ONDC Logistics",
      rating: 4.5,
      returnPolicy: "10-Day Free Exchange & Refund",
      becknBppId: "bpp.bharatstride-ondc.in",
      finderFeePct: 4.0
    },
    {
      id: "ondc_hwd_03",
      title: "Water-Resistant College Laptop Backpack 28L (USB Port)",
      seller: "Shivalik Bags & Gear (Roorkee / Haridwar)",
      category: "backpack",
      price: 899,
      mrp: 1699,
      eta: "1 Day (Hyperlocal)",
      rating: 4.7,
      returnPolicy: "7-Day Easy Refund",
      becknBppId: "bpp.shivalik-ondc.in",
      finderFeePct: 3.5
    },
    {
      id: "ondc_d2c_04",
      title: "Minimalist Analog Quartz Gift Watch — Steel Mesh",
      seller: "Jaipur Horology Crafts (Jaipur)",
      category: "watch",
      price: 1149,
      mrp: 2499,
      eta: "3 Days Pan-India",
      rating: 4.4,
      returnPolicy: "7-Day Easy Replacement/Refund",
      becknBppId: "bpp.jaipurhorology-ondc.in",
      finderFeePct: 4.0
    }
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Earlier versions saved these made-up IDs. They are not real accounts, so drop them.
  const OLD_SAMPLE_IDS = ["shopsathi_cid_demo", "shopsathi-21", "shopsathi_fk"];

  // Affiliate IDs start empty: Buy links stay plain until someone saves their own ID.
  function loadP2Config() {
    const cfg = {
      cuelinksId: "",
      amazonTag: "",
      flipkartAffId: "",
      activeMode: "phase1",
      activeSubTab: "affiliate"
    };
    try {
      Object.assign(cfg, JSON.parse(localStorage.getItem(P2_STORAGE_KEY)) || {});
    } catch (e) {}
    ["cuelinksId", "amazonTag", "flipkartAffId"].forEach((key) => {
      if (OLD_SAMPLE_IDS.includes(cfg[key])) cfg[key] = "";
    });
    return cfg;
  }

  function saveP2Config(cfg) {
    try { localStorage.setItem(P2_STORAGE_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function readP1State() {
    try {
      const raw = localStorage.getItem(P1_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { location: "Haridwar (249401)", alerts: [], cart: [], recentSearches: [], clicks: [] };
  }

  function showP2Toast(msg) {
    const toastEl = document.getElementById("toast");
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function buildAffiliateUrl(product, cfg) {
    const baseUrls = window.SHOPSATHI_PLATFORM_BASE || {};
    const rawBase = baseUrls[product.platform] || "https://www.google.com/search?q=";
    const target = product.platform === "ONDC"
      ? rawBase
      : rawBase + encodeURIComponent(product.searchSlug || product.title);

    const sep = target.includes("?") ? "&" : "?";
    if (product.platform === "Amazon" && cfg.amazonTag) {
      return target + sep + "tag=" + encodeURIComponent(cfg.amazonTag);
    }
    if (product.platform === "Flipkart" && cfg.flipkartAffId) {
      return target + sep + "affid=" + encodeURIComponent(cfg.flipkartAffId);
    }
    if (["Myntra", "Ajio", "Shopsy"].includes(product.platform) && cfg.cuelinksId) {
      return target + sep + "utm_source=shopsathi&cid=" + encodeURIComponent(cfg.cuelinksId);
    }
    return target;
  }

  function mountPhase2() {
    const cfg = loadP2Config();
    const p1Main = document.querySelector("main.workspace");
    const p1ValueStrip = document.querySelector(".value-strip");
    const p2Root = document.getElementById("phase2Workspace");
    const btnPhase1 = document.getElementById("btnPhase1Mode");
    const btnPhase2 = document.getElementById("btnPhase2Mode");

    if (!p2Root || !btnPhase1 || !btnPhase2) return;

    function setPhaseMode(mode) {
      cfg.activeMode = mode;
      saveP2Config(cfg);
      const isP2 = mode === "phase2";

      btnPhase1.classList.toggle("active", !isP2);
      btnPhase2.classList.toggle("active", isP2);
      btnPhase2.classList.toggle("p2-active", isP2);

      if (p1Main) p1Main.style.display = isP2 ? "none" : "";
      if (p1ValueStrip) p1ValueStrip.style.display = isP2 ? "none" : "";
      p2Root.classList.toggle("active", isP2);

      if (isP2) renderPhase2Workspace();
    }

    function renderPhase2Workspace() {
      const catalog = window.SHOPSATHI_CATALOG || [];
      const Engine = window.ShopSathiEngine;
      const p1State = readP1State();

      const analyzed = catalog.filter((p) => !p.isSponsored).map((p) => {
        const insight = Engine ? Engine.getPriceInsight(p) : { minPrice: p.basePrice, avgPrice: p.basePrice };
        const eff = Engine ? Engine.getEffectivePrice(p) : p.basePrice;
        const mrpInflation = (p.mrp - insight.avgPrice) / Math.max(1, p.mrp);
        const isFakeMrp = mrpInflation > 0.45;
        const isTrueLow = p.basePrice <= insight.minPrice * 1.05;
        const realDiscPct = Math.max(0, Math.round(((insight.avgPrice - eff) / Math.max(1, insight.avgPrice)) * 100));
        return Object.assign({}, p, { eff, insight, isFakeMrp, isTrueLow, realDiscPct });
      });

      const trueLows = analyzed.filter((x) => x.isTrueLow);
      const fakeMrps = analyzed.filter((x) => x.isFakeMrp);

      const clicks = p1State.clicks || [];
      const clicksByPlatform = {};
      clicks.forEach((c) => { clicksByPlatform[c.platform] = (clicksByPlatform[c.platform] || 0) + 1; });

      const estConversions = Math.max(clicks.length > 0 ? 1 : 0, Math.round(clicks.length * 0.15));
      const estRevenue = clicks.reduce((acc, c) => {
        const item = catalog.find((p) => p.id === c.id);
        const price = item ? item.basePrice : 1200;
        const rate = COMMISSION_RATES[c.platform] || 0.05;
        return acc + price * rate * 0.15;
      }, 0);

      p2Root.innerHTML = `
        <div class="p2-hero">
          <div>
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
              <span class="p2-badge" style="background:var(--cta); color:#fff; border:none;">Phase 2 · Scale &amp; Monetization</span>
              <span style="font-size:0.74rem; color:#cbd5e1;">10 modules · Demo on sample data</span>
            </div>
            <h1>ShopSathi Phase 2 — Scale, Monetization, Trust &amp; Retention Suite</h1>
            <p>Affiliate links for the Phase 1 Buy buttons, fake-MRP check, sample ONDC messages, card/EMI comparison, group-buy UPI splitter, return vault, review check, and sale timing. Sab sample data par chalta hai.</p>
          </div>
          <button type="button" class="nav-btn" id="btnBackToP1" style="background:rgba(255,255,255,0.14); color:#ffffff; border-color:rgba(255,255,255,0.30);">
            ← Back to Phase 1 Shopper App
          </button>
        </div>

        <div class="p2-subnav" id="p2Subnav">
          <button type="button" class="p2-subtab ${cfg.activeSubTab === "affiliate" ? "active" : ""}" data-tab="affiliate">💸 1. Affiliate Routing</button>
          <button type="button" class="p2-subtab ${cfg.activeSubTab === "festive" ? "active" : ""}" data-tab="festive">🔥 2. Festive War-Room</button>
          <button type="button" class="p2-subtab ${cfg.activeSubTab === "ondc" ? "active" : ""}" data-tab="ondc">🌐 3. ONDC Sample</button>
          <button type="button" class="p2-subtab ${cfg.activeSubTab === "telemetry" ? "active" : ""}" data-tab="telemetry">📊 4. Session Stats</button>
        </div>

        <div class="p2-panel ${cfg.activeSubTab === "affiliate" ? "active" : ""}" data-panel="affiliate">
          <div class="p2-grid-2">
            <div class="p2-card">
              <h3>🔗 Affiliate Tag Settings <span class="p2-pill-green">Synced to Phase 1</span></h3>
              <p style="font-size:0.79rem; color:var(--text-secondary);">Abhi koi affiliate ID nahi lagi hai, isliye Buy buttons normal store search kholte hain. Apni ID save karoge to woh Phase 1 ke Buy links mein jud jaayegi.</p>
              <div class="p2-form-row">
                <label for="p2CuelinksId">Cuelinks Publisher CID (Myntra, Ajio, Shopsy)</label>
                <input type="text" id="p2CuelinksId" class="text-input" placeholder="Khaali = normal link" value="${escapeHtml(cfg.cuelinksId)}" />
              </div>
              <div class="p2-form-row">
                <label for="p2AmazonTag">Amazon.in Associates Tag</label>
                <input type="text" id="p2AmazonTag" class="text-input" placeholder="Khaali = normal link" value="${escapeHtml(cfg.amazonTag)}" />
              </div>
              <div class="p2-form-row">
                <label for="p2FlipkartId">Flipkart Affiliate ID</label>
                <input type="text" id="p2FlipkartId" class="text-input" placeholder="Khaali = normal link" value="${escapeHtml(cfg.flipkartAffId)}" />
              </div>
              <div style="display:flex; gap:8px; margin-top:4px;">
                <button type="button" class="btn-primary" id="btnSaveAffConfig">Save Affiliate Tags</button>
                <button type="button" class="btn-ghost" id="btnTestAffLink">Verify Routing</button>
              </div>
            </div>

            <div class="p2-card">
              <h3>📈 Affiliate Link Preview</h3>
              <p style="font-size:0.79rem; color:var(--text-secondary);">Phase 1 ke sample products ke Buy links, aur sample commission rate par hisaab:</p>
              <div>
                ${[catalog[0], catalog[1], catalog[3], catalog[25]].filter(Boolean).map((p) => {
                  const url = buildAffiliateUrl(p, cfg);
                  const rate = COMMISSION_RATES[p.platform] || 0.05;
                  const estComm = Math.round(p.basePrice * rate);
                  return `
                    <div class="list-item" style="flex-direction:column; align-items:stretch; gap:6px;">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <strong>${p.icon} ${escapeHtml(p.brand)} (${p.platform}) — ₹${p.basePrice.toLocaleString("en-IN")}</strong>
                        <span class="p2-pill-green">Est. ₹${estComm.toLocaleString("en-IN")} (${(rate * 100).toFixed(1)}%)</span>
                      </div>
                      <div style="font-size:0.7rem; font-family:monospace; color:var(--text-muted); word-break:break-all;">${escapeHtml(url)}</div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          </div>
        </div>

        <div class="p2-panel ${cfg.activeSubTab === "festive" ? "active" : ""}" data-panel="festive">
          <div class="p2-grid-4">
            <div class="p2-kpi">
              <div class="p2-kpi-label">Catalog Scanned</div>
              <div class="p2-kpi-val">${analyzed.length} SKUs</div>
              <div class="p2-kpi-sub">Across 6 Indian marketplaces</div>
            </div>
            <div class="p2-kpi">
              <div class="p2-kpi-label">60-Day Lows</div>
              <div class="p2-kpi-val" style="color:var(--trust);">${trueLows.length} Deals</div>
              <div class="p2-kpi-sub">Safe to buy right now</div>
            </div>
            <div class="p2-kpi">
              <div class="p2-kpi-label">Inflated MRP Warnings</div>
              <div class="p2-kpi-val" style="color:var(--rose);">${fakeMrps.length} Flagged</div>
              <div class="p2-kpi-sub">MRP &gt;45% above 60d average</div>
            </div>
            <div class="p2-kpi">
              <div class="p2-kpi-label">Peak Festive Card Boost</div>
              <div class="p2-kpi-val" style="color:var(--cta);">10% Extra</div>
              <div class="p2-kpi-sub">HDFC / ICICI / Axis / UPI stack</div>
            </div>
          </div>

          <div class="p2-grid-2">
            <div class="p2-card">
              <h3>✅ Products Near Their 60-Day Low <span class="p2-pill-green">Buy Now</span></h3>
              ${trueLows.slice(0, 6).map((p) => `
                <div class="list-item">
                  <div>
                    <strong>${p.icon} ${escapeHtml(p.title)}</strong>
                    <div style="font-size:0.74rem; color:var(--text-muted);">${p.platform} · Net ₹${p.eff.toLocaleString("en-IN")} (60d Low ₹${p.insight.minPrice.toLocaleString("en-IN")}) · Real Save ${p.realDiscPct}%</div>
                  </div>
                  <a href="${buildAffiliateUrl(p, cfg)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="flex:none; padding:6px 11px;">Open Deal ↗</a>
                </div>
              `).join("")}
            </div>

            <div class="p2-card">
              <h3>🚨 Fake-Sale / Inflated MRP Alerts <span class="p2-pill-rose">High MRP</span></h3>
              ${fakeMrps.length ? fakeMrps.slice(0, 6).map((p) => `
                <div class="list-item">
                  <div>
                    <strong>${p.icon} ${escapeHtml(p.title)}</strong>
                    <div style="font-size:0.74rem; color:var(--text-muted);">Advertised MRP ₹${p.mrp.toLocaleString("en-IN")} vs 60d Avg ₹${p.insight.avgPrice.toLocaleString("en-IN")} (${p.platform})</div>
                  </div>
                  <span class="p2-pill-amber">Judge by Avg ₹${p.insight.avgPrice.toLocaleString("en-IN")}</span>
                </div>
              `).join("") : `<p style="font-size:0.82rem; color:var(--text-muted);">No severely inflated MRPs detected in current catalog.</p>`}
            </div>
          </div>
        </div>

        <div class="p2-panel ${cfg.activeSubTab === "ondc" ? "active" : ""}" data-panel="ondc">
          <div class="p2-grid-2">
            <div class="p2-card">
              <h3>🌐 ONDC Hyperlocal &amp; D2C Discovery</h3>
              <p style="font-size:0.79rem; color:var(--text-secondary);">Sample sellers (not real ONDC listings) for <strong>${escapeHtml(p1State.location || "Haridwar (249401)")}</strong> — direct local delivery &amp; transparent buyer-app finder fees.</p>
              ${ONDC_SELLERS.map((s) => `
                <div class="list-item" style="flex-direction:column; align-items:stretch; gap:6px;">
                  <div style="display:flex; justify-content:space-between; gap:8px;">
                    <div>
                      <strong>${escapeHtml(s.title)}</strong>
                      <div style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(s.seller)} · ★ ${s.rating} · 🚚 ${s.eta}</div>
                    </div>
                    <div style="text-align:right;">
                      <strong style="color:var(--navy); font-size:0.95rem;">₹${s.price.toLocaleString("en-IN")}</strong>
                      <div style="font-size:0.69rem; color:var(--trust);">Finder Fee: ${s.finderFeePct}%</div>
                    </div>
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span style="font-size:0.72rem; color:var(--text-secondary);">↩️ ${s.returnPolicy} · BPP: <code>${s.becknBppId}</code></span>
                    <button type="button" class="btn-navy js-ondc-inspect" data-id="${s.id}" style="padding:5px 10px; font-size:0.72rem;">Inspect Beckn JSON</button>
                  </div>
                </div>
              `).join("")}
            </div>

            <div class="p2-card">
              <h3>⚡ Sample ONDC Message Viewer</h3>
              <p style="font-size:0.79rem; color:var(--text-secondary);">Kisi bhi seller par <strong>Inspect Beckn JSON</strong> dabao aur dekho ki <code>/on_search</code> message kaisa dikhta hai. Yeh sample hai, ONDC network se connected nahi.</p>
              <pre class="p2-code-box" id="p2BecknJson">{
  "context": {
    "domain": "ONDC:RET12",
    "country": "IND",
    "city": "std:01334",
    "action": "on_search",
    "core_version": "1.2.0",
    "bap_id": "shopsathi.in",
    "bpp_id": "bpp.devbhoomi-ondc.in"
  },
  "message": {
    "catalog": {
      "bpp/descriptor": { "name": "Devbhoomi Handloom Co-op (Haridwar)" },
      "finder_fee_type": "percent",
      "finder_fee_amount": "3.0"
    }
  }
}</pre>
            </div>
          </div>
        </div>

        <div class="p2-panel ${cfg.activeSubTab === "telemetry" ? "active" : ""}" data-panel="telemetry">
          <div class="p2-grid-4">
            <div class="p2-kpi">
              <div class="p2-kpi-label">Phase 1 Store Clicks</div>
              <div class="p2-kpi-val">${clicks.length}</div>
              <div class="p2-kpi-sub">Counted from Phase 1 Buy buttons</div>
            </div>
            <div class="p2-kpi">
              <div class="p2-kpi-label">Active Price Alerts</div>
              <div class="p2-kpi-val">${(p1State.alerts || []).length}</div>
              <div class="p2-kpi-sub">WhatsApp utility cost: ₹0 (Free 1K tier)</div>
            </div>
            <div class="p2-kpi">
              <div class="p2-kpi-label">Budget Cart Items</div>
              <div class="p2-kpi-val">${(p1State.cart || []).length}</div>
              <div class="p2-kpi-sub">Multi-store checkout intent</div>
            </div>
            <div class="p2-kpi">
              <div class="p2-kpi-label">Est. Session Commission</div>
              <div class="p2-kpi-val" style="color:var(--trust);">₹${Math.round(estRevenue).toLocaleString("en-IN")}</div>
              <div class="p2-kpi-sub">At 15% conversion (~${estConversions} orders)</div>
            </div>
          </div>

          <div class="p2-grid-2">
            <div class="p2-card">
              <h3>🏪 Outbound Clicks by Marketplace</h3>
              ${Object.keys(clicksByPlatform).length
                ? Object.entries(clicksByPlatform).map(([plat, cnt]) => `
                    <div class="list-item">
                      <strong>${escapeHtml(plat)}</strong>
                      <span class="p2-pill-green">${cnt} click${cnt === 1 ? "" : "s"} (${((COMMISSION_RATES[plat] || 0.05) * 100).toFixed(1)}% rate)</span>
                    </div>
                  `).join("")
                : `<p style="font-size:0.82rem; color:var(--text-muted);">No outbound Buy clicks recorded yet in this session. Click any <strong>Buy on Store ↗</strong> button in Phase 1 to see it counted here.</p>`}
            </div>

            <div class="p2-card">
              <h3>📤 Session Summary</h3>
              <p style="font-size:0.8rem; color:var(--text-secondary);">Is browser ke searches, clicks, cart aur alerts ka summary:</p>
              <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <button type="button" class="btn-primary" id="btnCopyTelemetry" style="flex:none;">📋 Copy Summary for WhatsApp</button>
                <button type="button" class="btn-ghost" id="btnShowTelemetryJson">🔍 View JSON Snapshot</button>
              </div>
              <pre class="p2-code-box" id="p2TelemetryJson" style="display:none;"></pre>
            </div>
          </div>
        </div>
      `;

      if (window.ShopSathiPhase2Plus && typeof window.ShopSathiPhase2Plus.attach === "function") {
        window.ShopSathiPhase2Plus.attach(p2Root, cfg.activeSubTab);
      }
      if (window.ShopSathiPhase2Pro && typeof window.ShopSathiPhase2Pro.attach === "function") {
        window.ShopSathiPhase2Pro.attach(p2Root, cfg.activeSubTab);
      }

      document.getElementById("btnBackToP1").addEventListener("click", () => setPhaseMode("phase1"));

      document.getElementById("p2Subnav").addEventListener("click", (e) => {
        const btn = e.target.closest(".p2-subtab");
        if (!btn) return;
        cfg.activeSubTab = btn.dataset.tab;
        saveP2Config(cfg);
        document.querySelectorAll(".p2-subtab").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".p2-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        const target = p2Root.querySelector('.p2-panel[data-panel="' + cfg.activeSubTab + '"]');
        if (target) target.classList.add("active");
      });

      const saveBtn = document.getElementById("btnSaveAffConfig");
      if (saveBtn) {
        saveBtn.addEventListener("click", () => {
          cfg.cuelinksId = document.getElementById("p2CuelinksId").value.trim();
          cfg.amazonTag = document.getElementById("p2AmazonTag").value.trim();
          cfg.flipkartAffId = document.getElementById("p2FlipkartId").value.trim();
          saveP2Config(cfg);
          renderPhase2Workspace();
          showP2Toast("✓ Saved. Phase 1 ke Buy links update ho gaye.");
        });
      }

      const testBtn = document.getElementById("btnTestAffLink");
      if (testBtn) {
        testBtn.addEventListener("click", () => {
          const saved = [["Amazon", cfg.amazonTag], ["Flipkart", cfg.flipkartAffId], ["Cuelinks", cfg.cuelinksId]]
            .filter(([, id]) => id)
            .map(([name]) => name);
          showP2Toast(saved.length ? "✓ ID lagi hai: " + saved.join(", ") : "Koi ID save nahi hai. Buy links normal hain.");
        });
      }

      p2Root.querySelectorAll(".js-ondc-inspect").forEach((btn) => {
        btn.addEventListener("click", () => {
          const s = ONDC_SELLERS.find((x) => x.id === btn.dataset.id);
          if (!s) return;
          const payload = {
            context: {
              domain: "ONDC:RET12",
              country: "IND",
              city: "std:01334",
              action: "on_search",
              core_version: "1.2.0",
              bap_id: "shopsathi.in",
              bpp_id: s.becknBppId,
              timestamp: new Date().toISOString()
            },
            message: {
              item: {
                id: s.id,
                name: s.title,
                seller: s.seller,
                price_inr: s.price,
                mrp_inr: s.mrp,
                eta: s.eta,
                return_policy: s.returnPolicy
              },
              settlement_terms: {
                buyer_app_finder_fee_type: "percent",
                buyer_app_finder_fee_amount: String(s.finderFeePct)
              }
            }
          };
          document.getElementById("p2BecknJson").textContent = JSON.stringify(payload, null, 2);
          showP2Toast("Loaded Beckn /on_search payload for " + s.seller.split("(")[0].trim());
        });
      });

      const showJsonBtn = document.getElementById("btnShowTelemetryJson");
      if (showJsonBtn) {
        showJsonBtn.addEventListener("click", () => {
          const box = document.getElementById("p2TelemetryJson");
          const snapshot = {
            app: "ShopSathi",
            phase: "Phase 2 Session Summary",
            generatedAt: new Date().toISOString(),
            location: p1State.location,
            metrics: {
              outboundClicks: clicks.length,
              clicksByPlatform,
              activeAlerts: (p1State.alerts || []).length,
              budgetCartItems: (p1State.cart || []).length,
              recentSearches: (p1State.recentSearches || []).length,
              estimatedCommissionINR: Math.round(estRevenue)
            }
          };
          box.textContent = JSON.stringify(snapshot, null, 2);
          box.style.display = box.style.display === "none" ? "block" : "none";
        });
      }

      const copyTelBtn = document.getElementById("btnCopyTelemetry");
      if (copyTelBtn) {
        copyTelBtn.addEventListener("click", () => {
          const txt = "📊 *ShopSathi Demo Summary* (" + p1State.location + ")\n• Outbound Store Clicks: " + clicks.length + "\n• Active Price Alerts: " + (p1State.alerts || []).length + "\n• Multi-Store Cart Items: " + (p1State.cart || []).length + "\n• Est. Session Commission: ₹" + Math.round(estRevenue);
          if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
          showP2Toast("📋 Summary copied for WhatsApp!");
        });
      }
    }

    btnPhase1.addEventListener("click", () => setPhaseMode("phase1"));
    btnPhase2.addEventListener("click", () => setPhaseMode("phase2"));

    window.ShopSathiPhase2 = {
      setMode: setPhaseMode,
      buildAffiliateUrl: (product) => buildAffiliateUrl(product, loadP2Config())
    };

    setPhaseMode(cfg.activeMode === "phase2" ? "phase2" : "phase1");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountPhase2);
  } else {
    mountPhase2();
  }
})();
