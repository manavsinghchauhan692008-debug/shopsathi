// ShopSathi Phase 2: store links, sale check, sample ONDC messages and session numbers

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
      title: "Handloom Khadi Cotton Kurta, Pastel Mint",
      seller: "Devbhoomi Handloom Co-op (Haridwar, UK)",
      category: "kurta",
      price: 799,
      mrp: 1299,
      eta: "same day or next day",
      rating: 4.6,
      returnPolicy: "7-day return, pickup",
      becknBppId: "bpp.devbhoomi-ondc.in",
      finderFeePct: 3.0
    },
    {
      id: "ondc_d2c_02",
      title: "Mesh Running Sneakers, White",
      seller: "BharatStride Footwear D2C (Delhi NCR)",
      category: "sneakers",
      price: 1249,
      mrp: 2199,
      eta: "2 days",
      rating: 4.5,
      returnPolicy: "10-day return or exchange",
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
      eta: "1 day",
      rating: 4.7,
      returnPolicy: "7-day return",
      becknBppId: "bpp.shivalik-ondc.in",
      finderFeePct: 3.5
    },
    {
      id: "ondc_d2c_04",
      title: "Analog Watch, Steel Mesh",
      seller: "Jaipur Horology Crafts (Jaipur)",
      category: "watch",
      price: 1149,
      mrp: 2499,
      eta: "3 days",
      rating: 4.4,
      returnPolicy: "7-day return or replacement",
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
    const msgEl = document.getElementById("toastMsg");
    if (!toastEl || !msgEl) return;
    msgEl.textContent = msg;
    document.getElementById("toastUndoBtn").style.display = "none";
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

      if (p1Main) p1Main.style.display = isP2 ? "none" : "";
      if (p1ValueStrip) p1ValueStrip.style.display = isP2 ? "none" : "";
      p2Root.classList.toggle("active", isP2);
      document.body.classList.toggle("in-phase2", isP2);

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

      const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
      const tab = (id, label) => `<button type="button" class="p2-subtab ${cfg.activeSubTab === id ? "active" : ""}" data-tab="${id}">${label}</button>`;
      const panel = (id) => `class="p2-panel ${cfg.activeSubTab === id ? "active" : ""}" data-panel="${id}"`;
      const kpi = (label, val, note) => `<div class="p2-kpi"><div class="p2-kpi-label">${label}</div><div class="p2-kpi-val">${val}</div><div class="muted">${note}</div></div>`;

      p2Root.innerHTML = `
        <div class="p2-hero">
          <h1>Phase 2 ideas</h1>
          <p>Yeh woh cheezein hain jo ShopSathi mein aage jud sakti hain. Sab sample data par chalta hai.</p>
          <button type="button" class="link-subtle" id="btnBackToP1">Back to the shop</button>
        </div>

        <div class="p2-subnav" id="p2Subnav">
          ${tab("affiliate", "Store links")}
          ${tab("festive", "Sale check")}
          ${tab("ondc", "ONDC sample")}
          ${tab("telemetry", "Session numbers")}
        </div>

        <div ${panel("affiliate")}>
          <div class="p2-grid-2">
            <div class="p2-card">
              <h3>Partner IDs for Buy links</h3>
              <p>Abhi koi ID nahi lagi hai, isliye Buy buttons normal store search kholte hain. Apni ID save karenge to woh Buy links mein jud jaayegi.</p>
              <div class="p2-form-row">
                <label for="p2CuelinksId">Cuelinks ID (Myntra, Ajio, Shopsy)</label>
                <input type="text" id="p2CuelinksId" class="text-input" placeholder="Empty means a normal link" value="${escapeHtml(cfg.cuelinksId)}" />
              </div>
              <div class="p2-form-row">
                <label for="p2AmazonTag">Amazon tag</label>
                <input type="text" id="p2AmazonTag" class="text-input" placeholder="Empty means a normal link" value="${escapeHtml(cfg.amazonTag)}" />
              </div>
              <div class="p2-form-row">
                <label for="p2FlipkartId">Flipkart ID</label>
                <input type="text" id="p2FlipkartId" class="text-input" placeholder="Empty means a normal link" value="${escapeHtml(cfg.flipkartAffId)}" />
              </div>
              <div class="item-actions">
                <button type="button" class="btn-primary" id="btnSaveAffConfig">Save IDs</button>
                <button type="button" class="btn-ghost" id="btnTestAffLink">Check which IDs are set</button>
              </div>
            </div>

            <div class="p2-card">
              <h3>How the links look</h3>
              <p>Sample products ke Buy links, aur sample commission rate par hisaab.</p>
              ${[catalog[0], catalog[1], catalog[3], catalog[25]].filter(Boolean).map((p) => {
                const rate = COMMISSION_RATES[p.platform] || 0.05;
                return `
                  <div class="list-item">
                    <div>
                      <strong>${escapeHtml(p.brand)} on ${p.platform}, ${inr(p.basePrice)}</strong>
                      <p class="p2-url">${escapeHtml(buildAffiliateUrl(p, cfg))}</p>
                    </div>
                    <div class="p2-amount"><strong>${inr(p.basePrice * rate)}</strong><p class="muted">${(rate * 100).toFixed(1)}%</p></div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>

        <div ${panel("festive")}>
          <div class="p2-grid-4">
            ${kpi("Products checked", analyzed.length, "From 6 stores")}
            ${kpi("Near their 60-day low", trueLows.length, "A good time to buy")}
            ${kpi("MRP looks inflated", fakeMrps.length, "The usual price is far below the MRP")}
            ${kpi("Best card offer", "10%", "HDFC card, sample offer")}
          </div>
          <div class="p2-grid-2">
            <div class="p2-card">
              <h3>Near their 60-day low</h3>
              ${trueLows.slice(0, 6).map((p) => `
                <div class="list-item">
                  <div>
                    <strong>${escapeHtml(p.title)}</strong>
                    <p class="muted">${inr(p.eff)} on ${p.platform}${p.couponDiscount ? " with coupon" : ""}, 60-day low ${inr(p.insight.minPrice)}, real discount ${p.realDiscPct}%</p>
                  </div>
                  <a href="${buildAffiliateUrl(p, cfg)}" target="_blank" rel="noopener noreferrer" class="btn-ghost">Open</a>
                </div>
              `).join("")}
            </div>
            <div class="p2-card">
              <h3>MRP looks inflated</h3>
              ${fakeMrps.length ? fakeMrps.slice(0, 6).map((p) => `
                <div class="list-item">
                  <div>
                    <strong>${escapeHtml(p.title)}</strong>
                    <p class="muted">${p.platform} shows MRP ${inr(p.mrp)}. Judge it by the 60-day average instead.</p>
                  </div>
                  <div class="p2-amount"><strong>${inr(p.insight.avgPrice)}</strong><p class="muted">average</p></div>
                </div>
              `).join("") : `<p class="empty">No inflated MRP found.</p>`}
            </div>
          </div>
        </div>

        <div ${panel("ondc")}>
          <div class="p2-grid-2">
            <div class="p2-card">
              <h3>Local sellers (made-up examples)</h3>
              <p>Yeh asli ONDC listings nahi hain. City: ${escapeHtml(p1State.location || "Haridwar (249401)")}.</p>
              ${ONDC_SELLERS.map((s) => `
                <div class="list-item">
                  <div>
                    <strong>${escapeHtml(s.title)}, ${inr(s.price)}</strong>
                    <p class="muted">${escapeHtml(s.seller)}. ★ ${s.rating}, delivery ${s.eta}, ${s.returnPolicy}. App fee ${s.finderFeePct}%.</p>
                  </div>
                  <button type="button" class="btn-ghost js-ondc-inspect" data-id="${s.id}">See message</button>
                </div>
              `).join("")}
            </div>
            <div class="p2-card">
              <h3>Sample ONDC message</h3>
              <p>Kisi seller par <strong>See message</strong> dabaiye. Yeh sirf format dikhata hai, ONDC network se juda nahi hai.</p>
              <pre class="p2-code-box" id="p2BecknJson" tabindex="0"></pre>
            </div>
          </div>
        </div>

        <div ${panel("telemetry")}>
          <div class="p2-grid-4">
            ${kpi("Buy clicks", clicks.length, "From the shop screen")}
            ${kpi("Price alerts", (p1State.alerts || []).length, "Set right now")}
            ${kpi("Products in cart", (p1State.cart || []).length, "In this browser")}
            ${kpi("Commission, sample estimate", inr(estRevenue), `If 15% of clicks buy (about ${estConversions} orders)`)}
          </div>
          <div class="p2-grid-2">
            <div class="p2-card">
              <h3>Clicks by store</h3>
              ${Object.keys(clicksByPlatform).length
                ? Object.entries(clicksByPlatform).map(([plat, cnt]) => `
                    <div class="list-item"><strong>${escapeHtml(plat)}</strong><span>${cnt} click${cnt === 1 ? "" : "s"}</span></div>
                  `).join("")
                : `<p class="empty">No clicks yet. Choose a Buy button in the shop and it will be counted here.</p>`}
            </div>
            <div class="p2-card">
              <h3>Summary of this browser</h3>
              <p>Clicks, cart aur alerts ka chhota summary.</p>
              <div class="item-actions">
                <button type="button" class="btn-primary" id="btnCopyTelemetry">Copy for WhatsApp</button>
                <button type="button" class="btn-ghost" id="btnShowTelemetryJson">Show or hide JSON</button>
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
          showP2Toast("Saved. Buy links update ho gaye.");
        });
      }

      const testBtn = document.getElementById("btnTestAffLink");
      if (testBtn) {
        testBtn.addEventListener("click", () => {
          const saved = [["Amazon", cfg.amazonTag], ["Flipkart", cfg.flipkartAffId], ["Cuelinks", cfg.cuelinksId]]
            .filter(([, id]) => id)
            .map(([name]) => name);
          showP2Toast(saved.length ? "ID lagi hai: " + saved.join(", ") : "Koi ID save nahi hai. Buy links normal hain.");
        });
      }

      const showOndcMessage = (s) => {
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
      };
      showOndcMessage(ONDC_SELLERS[0]);
      p2Root.querySelectorAll(".js-ondc-inspect").forEach((btn) => {
        btn.addEventListener("click", () => {
          const s = ONDC_SELLERS.find((x) => x.id === btn.dataset.id);
          if (s) showOndcMessage(s);
        });
      });

      const showJsonBtn = document.getElementById("btnShowTelemetryJson");
      if (showJsonBtn) {
        showJsonBtn.addEventListener("click", () => {
          const box = document.getElementById("p2TelemetryJson");
          const snapshot = {
            app: "ShopSathi",
            phase: "Phase 2 summary",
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
          const txt = "*ShopSathi demo summary* (" + p1State.location + ")\nBuy clicks: " + clicks.length + "\nPrice alerts: " + (p1State.alerts || []).length + "\nProducts in cart: " + (p1State.cart || []).length + "\nSample commission: " + inr(estRevenue);
          if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
          showP2Toast("Summary copied for WhatsApp");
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
