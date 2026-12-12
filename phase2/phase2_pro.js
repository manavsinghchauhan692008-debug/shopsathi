// ShopSathi Phase 2 Pro — Deep Trust, Recurring Retention & Sale Timing Modules
// Strictly isolated module (public/phase2/phase2_pro.js):
// 8. Fake Review & Seller Trust Forensics Lab (All 9 Categories + 5-Signal Audit)
// 9. Monthly Essentials & Unit-Price Refill Auto-Pilot
// 10. India Festive Sale Calendar & Buy-vs-Wait Predictor

(function () {
  const ESSENTIALS_KEY = "shopsathi_phase2_essentials_v1";

  const INDIA_SALES = [
    { name: "Republic Day Sales (Great Republic Day / Big Saving Days)", month: 1, day: 15, bestCats: ["electronics", "appliances", "fashion"], typicalDrop: "15%–35%" },
    { name: "Holi & Summer Fashion Refresh", month: 3, day: 10, bestCats: ["fashion", "footwear", "essentials"], typicalDrop: "10%–25%" },
    { name: "End of Reason Sale (Myntra EORS) & Summer Prime", month: 6, day: 5, bestCats: ["fashion", "footwear"], typicalDrop: "25%–50%" },
    { name: "Prime Day / Flipkart GOAT Sale", month: 7, day: 15, bestCats: ["electronics", "fashion", "essentials"], typicalDrop: "15%–35%" },
    { name: "Independence Day Freedom Sales", month: 8, day: 8, bestCats: ["electronics", "appliances", "fashion"], typicalDrop: "15%–30%" },
    { name: "Big Billion Days & Great Indian Festival (Peak Year Low)", month: 10, day: 1, bestCats: ["electronics", "appliances", "fashion", "footwear"], typicalDrop: "25%–55%" },
    { name: "Diwali Dhamaka & Year-End Winter Clearance", month: 11, day: 1, bestCats: ["fashion", "footwear", "electronics"], typicalDrop: "20%–40%" }
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return fallback;
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // =========================================================
  // MODULE 8: FAKE REVIEW & SELLER TRUST FORENSICS
  // =========================================================
  function renderTrustLabPanel() {
    const catalog = (window.SHOPSATHI_CATALOG || []).filter((p) => !p.isSponsored);
    const byCat = {};
    catalog.forEach((p) => {
      if (!byCat[p.category]) byCat[p.category] = [];
      byCat[p.category].push(p);
    });

    const groupedOptions = Object.entries(byCat).map(([cat, items]) => `
      <optgroup label="${cat.toUpperCase()}">
        ${items.map((p) => `<option value="${p.id}">${escapeHtml(p.brand)} — ${escapeHtml(p.title.slice(0, 42))} (${p.platform})</option>`).join("")}
      </optgroup>
    `).join("");

    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>🛡️ Fake Review &amp; Seller Trust Forensics <span class="p2-pill-green">5-Signal Audit</span></h3>
          <p style="font-size:0.79rem; color:var(--text-secondary);">Catalog ke kisi bhi product ko chuno ya custom listing metrics daalo — ShopSathi review volume, rating realism, seller tier, return safety aur MRP inflation audit karke <strong>Adjusted Real Rating</strong> nikalega.</p>
          <div class="p2-form-row">
            <label for="p2TrustProduct">Pick Product from ShopSathi Catalog (${catalog.length} SKUs)</label>
            <select id="p2TrustProduct" class="select-input">
              ${groupedOptions}
            </select>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="p2-form-row">
              <label for="p2TrustRating">Listed Rating (★)</label>
              <input type="number" id="p2TrustRating" class="text-input" value="4.4" min="1" max="5" step="0.1" />
            </div>
            <div class="p2-form-row">
              <label for="p2TrustReviews">Total Reviews</label>
              <input type="number" id="p2TrustReviews" class="text-input" value="1840" min="1" />
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="p2-form-row">
              <label for="p2TrustSeller">Seller Verification Tier</label>
              <select id="p2TrustSeller" class="select-input">
                <option value="official">Official Brand / Assured Seller</option>
                <option value="verified">Established 3P Seller (1+ yr)</option>
                <option value="new">New / Unverified 3P Seller</option>
              </select>
            </div>
            <div class="p2-form-row">
              <label for="p2TrustReturn">Return Policy</label>
              <select id="p2TrustReturn" class="select-input">
                <option value="easy">Easy Free Return (Refund)</option>
                <option value="replace">Replacement Only</option>
                <option value="none">Non-Returnable</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnRunTrustAudit">Run 5-Signal Trust Forensics</button>
        </div>

        <div class="p2-card">
          <h3>🔬 Forensics Report &amp; Adjusted Real Rating</h3>
          <div id="p2TrustReport"></div>
        </div>
      </div>
    `;
  }

  function runTrustAudit(root) {
    const prodSelect = root.querySelector("#p2TrustProduct");
    const selectedProd = prodSelect && (window.SHOPSATHI_CATALOG || []).find((x) => x.id === prodSelect.value);
    const Engine = window.ShopSathiEngine;
    const rating = Math.min(5, Math.max(1, parseFloat(root.querySelector("#p2TrustRating").value) || 4.2));
    const reviews = Math.max(1, parseInt(root.querySelector("#p2TrustReviews").value, 10) || 100);
    const seller = root.querySelector("#p2TrustSeller").value;
    const ret = root.querySelector("#p2TrustReturn").value;

    let score = 46;
    const signals = [];

    // 1. Sample size confidence
    if (reviews >= 1000) { score += 18; signals.push({ ok: true, txt: "Strong review volume (" + reviews.toLocaleString("en-IN") + " ratings) — harder to manipulate." }); }
    else if (reviews >= 250) { score += 10; signals.push({ ok: true, txt: "Moderate review volume (" + reviews + " ratings) — check recent photo reviews." }); }
    else { score -= 8; signals.push({ ok: false, txt: "Low sample size (" + reviews + " ratings) — high susceptibility to paid 5★ bursts." }); }

    // 2. Rating realism + Bayesian check
    if (rating >= 4.9 && reviews < 150) { score -= 12; signals.push({ ok: false, txt: "Suspiciously near-perfect " + rating + "★ on low count — possible incentivized reviews." }); }
    else if (rating >= 4.1) { score += 10; signals.push({ ok: true, txt: "Healthy organic rating band (" + rating + "★)." }); }
    else { score -= 5; signals.push({ ok: false, txt: "Below-average " + rating + "★ rating — inspect 1★/2★ durability complaints." }); }

    // 3. Seller tier
    if (seller === "official") { score += 14; signals.push({ ok: true, txt: "Official Brand / Platform-Assured seller — low counterfeit risk." }); }
    else if (seller === "verified") { score += 6; signals.push({ ok: true, txt: "Verified 3P seller — check seller feedback above 85%." }); }
    else { score -= 18; signals.push({ ok: false, txt: "Unverified/New 3P seller — high risk of wrong/duplicate item dispatch." }); }

    // 4. Return safety
    if (ret === "easy") { score += 10; signals.push({ ok: true, txt: "Safe Refund Shield active — free doorstep return reduces buyer risk." }); }
    else if (ret === "replace") { score += 2; signals.push({ ok: false, txt: "Replacement-only policy — no cash refund if quality disappoints." }); }
    else { score -= 15; signals.push({ ok: false, txt: "Non-returnable listing — avoid unless buying from official brand." }); }

    // 5. MRP Inflation & Price Anomaly Signal
    if (selectedProd && Engine) {
      const insight = Engine.getPriceInsight(selectedProd);
      if (insight.isInflatedMrp) {
        score -= 6;
        signals.push({ ok: false, txt: `MRP Inflated by ${insight.mrpInflationPct}% above 60d avg (₹${insight.avgPrice.toLocaleString("en-IN")}) — don't trust advertised % off.` });
      } else {
        score += 8;
        signals.push({ ok: true, txt: `Genuine MRP-to-60d-average ratio (60d avg ₹${insight.avgPrice.toLocaleString("en-IN")}).` });
      }
    }

    score = Math.max(15, Math.min(98, score));
    const bayes = Engine ? Engine.computeBayesianQuality(rating, reviews) : { bayesianRating: rating, wilsonScore: 80 };
    const penalty = score >= 80 ? 0.1 : score >= 60 ? 0.3 : 0.6;
    const adjusted = Math.max(1.0, Math.min(bayes.bayesianRating, rating - penalty)).toFixed(1);
    const verdict = score >= 78 ? "SAFE TO BUY" : score >= 55 ? "VERIFY PHOTO REVIEWS FIRST" : "HIGH RISK — AVOID / SWITCH SELLER";
    const pillCls = score >= 78 ? "p2-pill-green" : score >= 55 ? "p2-pill-amber" : "p2-pill-rose";

    root.querySelector("#p2TrustReport").innerHTML = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
        <div class="stat-pill"><span>Trust Forensics Score</span><strong style="color:${score >= 78 ? "var(--trust)" : score >= 55 ? "var(--amber)" : "var(--rose)"};">${score} / 100</strong></div>
        <div class="stat-pill"><span>Adjusted Real Rating</span><strong>★ ${adjusted} <span style="font-size:0.72rem; color:var(--text-muted);">(review confidence ${bayes.wilsonScore}%)</span></strong></div>
      </div>
      <div style="margin-bottom:10px;"><span class="${pillCls}">Verdict: ${verdict}</span></div>
      ${signals.map((s) => `
        <div class="list-item" style="padding:8px 11px;">
          <span style="font-size:0.78rem; color:${s.ok ? "var(--navy)" : "var(--rose)"};">${s.ok ? "✅" : "⚠️"} ${escapeHtml(s.txt)}</span>
        </div>
      `).join("")}
    `;
  }

  // =========================================================
  // MODULE 9: MONTHLY ESSENTIALS & UNIT-PRICE REFILL AUTO-PILOT
  // =========================================================
  function getDefaultEssentials() {
    return [
      { id: "e1", name: "Sunscreen SPF 50 (Pack of 2)", store: "Amazon", price: 549, qtyUnits: 100, unitLabel: "ml", cycleDays: 45, daysLeft: 6, singleUnitPrice: 6.8 },
      { id: "e2", name: "Rolled Oats 1.5kg Hostel Pack", store: "Flipkart", price: 279, qtyUnits: 1500, unitLabel: "g", cycleDays: 30, daysLeft: 3, singleUnitPrice: 0.25 },
      { id: "e3", name: "Cotton Ankle Socks (Pack of 6)", store: "Myntra", price: 399, qtyUnits: 6, unitLabel: "pairs", cycleDays: 60, daysLeft: 24, singleUnitPrice: 95 }
    ];
  }

  function renderEssentialsPanel() {
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>🔁 Monthly Essentials &amp; Refill Auto-Pilot <span class="p2-pill-green">Habit Retention</span></h3>
          <p style="font-size:0.79rem; color:var(--text-secondary);">Hostel/home ke recurring items track karo — ShopSathi refill date se pehle remind karega aur <strong>Bulk vs. Single Pack per-unit cost</strong> compare karega.</p>
          <div style="display:grid; grid-template-columns:1.4fr 1fr; gap:8px;">
            <input type="text" id="p2EssName" class="text-input" placeholder="Item (e.g. Face Wash 200ml)" />
            <select id="p2EssStore" class="select-input">
              <option value="Amazon">Amazon</option>
              <option value="Flipkart">Flipkart</option>
              <option value="ONDC">ONDC Local</option>
              <option value="Myntra">Myntra</option>
            </select>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
            <input type="number" id="p2EssPrice" class="text-input" placeholder="Pack ₹ Price" min="20" />
            <input type="number" id="p2EssQty" class="text-input" placeholder="Qty (e.g. 200)" min="1" />
            <select id="p2EssCycle" class="select-input">
              <option value="15">Every 15d</option>
              <option value="30" selected>Every 30d</option>
              <option value="45">Every 45d</option>
              <option value="60">Every 60d</option>
            </select>
          </div>
          <button type="button" class="btn-primary" id="btnAddEssential">+ Add to Monthly Refill Basket</button>
        </div>

        <div class="p2-card">
          <h3>📦 Upcoming Refills &amp; Unit-Cost Savings</h3>
          <div id="p2EssentialsList"></div>
        </div>
      </div>
    `;
  }

  function refreshEssentials(root) {
    const items = loadJson(ESSENTIALS_KEY, getDefaultEssentials());
    const box = root.querySelector("#p2EssentialsList");
    const monthlySpend = items.reduce((sum, x) => sum + Math.round((x.price / Math.max(15, x.cycleDays)) * 30), 0);

    box.innerHTML = `
      <div class="info-box" style="background:var(--trust-soft); border-color:rgba(5,150,105,0.35); margin-bottom:10px; font-size:0.8rem;">
        Estimated Monthly Essentials Spend: <strong>₹${monthlySpend.toLocaleString("en-IN")}/mo</strong> · Bulk/Multi-pack optimization saves ~<strong>₹${Math.round(monthlySpend * 0.16).toLocaleString("en-IN")}/mo</strong>.
      </div>
      ${items.map((x) => {
        const perUnit = (x.price / Math.max(1, x.qtyUnits)).toFixed(2);
        const urgent = x.daysLeft <= 7;
        return `
          <div class="list-item" style="flex-direction:column; align-items:stretch; gap:5px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <strong>${escapeHtml(x.name)}</strong>
              <span class="${urgent ? "p2-pill-rose" : "p2-pill-green"}">${urgent ? "🔔 Refill in " + x.daysLeft + "d" : "In " + x.daysLeft + "d"}</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.74rem; color:var(--text-muted); flex-wrap:wrap; gap:6px;">
              <span>${escapeHtml(x.store)} · ₹${x.price} (₹${perUnit}/${escapeHtml(x.unitLabel || "unit")}) · Cycle: ${x.cycleDays}d</span>
              <div style="display:flex; gap:6px;">
                ${urgent ? `<button type="button" class="btn-ghost js-reset-ess" data-id="${escapeHtml(x.id)}" style="padding:3px 8px; font-size:0.71rem; color:var(--trust);">✓ Refilled</button>` : ""}
                <button type="button" class="btn-ghost js-del-ess" data-id="${escapeHtml(x.id)}" style="padding:3px 8px; font-size:0.71rem; color:var(--rose);">Remove</button>
              </div>
            </div>
          </div>
        `;
      }).join("")}
    `;
  }

  // =========================================================
  // MODULE 10: INDIA FESTIVE SALE CALENDAR & BUY-VS-WAIT PREDICTOR
  // =========================================================
  function getDaysUntilSale(sale, now) {
    let target = new Date(now.getFullYear(), sale.month - 1, sale.day);
    if (target.getTime() < now.getTime() - 5 * 86400000) {
      target = new Date(now.getFullYear() + 1, sale.month - 1, sale.day);
    }
    return Math.max(0, Math.round((target.getTime() - now.getTime()) / 86400000));
  }

  function renderSaleCalendarPanel() {
    const now = new Date();
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>🎯 India Sale Calendar — Buy Now vs. Wait Predictor <span class="p2-pill-green">Smart Timing</span></h3>
          <p style="font-size:0.79rem; color:var(--text-secondary);">Category aur urgency select karo — ShopSathi India ke agle major sale event (Republic Day, EORS, Prime Day, Big Billion Days) ke hisaab se exact Buy vs. Wait advice dega.</p>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="p2-form-row">
              <label for="p2SaleCat">Product Category</label>
              <select id="p2SaleCat" class="select-input">
                <option value="electronics">Electronics / Phones / Laptops</option>
                <option value="fashion" selected>Fashion / Kurtas / Apparel</option>
                <option value="footwear">Sneakers &amp; Footwear</option>
                <option value="essentials">Everyday Hostel / Home Essentials</option>
              </select>
            </div>
            <div class="p2-form-row">
              <label for="p2SaleUrgency">How Soon Do You Need It?</label>
              <select id="p2SaleUrgency" class="select-input">
                <option value="now">Need Within 5 Days</option>
                <option value="2w" selected>Can Wait 2–4 Weeks</option>
                <option value="2m">No Rush (Can Wait for Mega Sale)</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnCheckSaleTiming">Check Buy-vs-Wait Verdict</button>
          <div id="p2SaleVerdictBox" style="margin-top:6px;"></div>
        </div>

        <div class="p2-card">
          <h3>📅 Major Indian E-Commerce Sale Calendar</h3>
          ${INDIA_SALES.map((s) => {
            const daysAway = getDaysUntilSale(s, now);
            return `
              <div class="list-item" style="padding:8px 11px;">
                <div>
                  <strong style="font-size:0.8rem;">${s.name}</strong>
                  <div style="font-size:0.72rem; color:var(--text-muted);">Best for: ${s.bestCats.join(", ")} · ~${daysAway}d away</div>
                </div>
                <span class="p2-pill-green">${s.typicalDrop}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function computeSaleVerdict(root) {
    const cat = root.querySelector("#p2SaleCat").value;
    const urg = root.querySelector("#p2SaleUrgency").value;
    const now = new Date();

    const matching = INDIA_SALES.filter((s) => s.bestCats.includes(cat))
      .map((s) => ({ sale: s, daysAway: getDaysUntilSale(s, now) }))
      .sort((a, b) => a.daysAway - b.daysAway);
    const next = matching[0] || { sale: INDIA_SALES[0], daysAway: 40 };
    const nextSale = next.sale;
    const daysAway = next.daysAway;

    let headline = "";
    let detail = "";
    let bg = "var(--trust-soft)";
    let border = "rgba(5,150,105,0.35)";

    if (urg === "now" || cat === "essentials") {
      headline = "✅ BUY NOW (Use Bank/UPI + 60-Day Low)";
      detail = "Urgent need ya daily essentials ke liye mega sale ka wait karne se zyada fayda abhi 60-day true low + UPI/card discount stack karne mein hai.";
    } else if (daysAway <= 30) {
      headline = `⏳ WAIT ${daysAway} DAYS FOR ${nextSale.name.toUpperCase()}`;
      detail = `Agla relevant sale sirf ~${daysAway} din door hai (${nextSale.typicalDrop} expected drop). Abhi Price Alert set karo!`;
      bg = "var(--amber-soft)";
      border = "rgba(217,119,6,0.35)";
    } else if (urg === "2m") {
      headline = `🎯 SET TARGET ALERT & WAIT (${daysAway} Days to Next Drop)`;
      detail = `Next big window for ${cat}: ${nextSale.name} (${nextSale.typicalDrop}). ShopSathi alert tabhi ping karega jab 60d low tootega.`;
      bg = "var(--amber-soft)";
      border = "rgba(217,119,6,0.35)";
    } else {
      headline = "✅ BUY IF AT 60-DAY TRUE LOW";
      detail = `Next major ${cat} sale (${nextSale.name}) ${daysAway} din door hai. Phase 1 Deal Radar par Verified Low mile toh abhi le lena smart rahega.`;
    }

    root.querySelector("#p2SaleVerdictBox").innerHTML = `
      <div class="info-box" style="background:${bg}; border-color:${border}; font-size:0.8rem;">
        <strong>${headline}</strong><br/>
        <span style="color:var(--text-secondary);">${detail}</span>
      </div>
    `;
  }

  function attachProModules(root, activeSubTab) {
    const subnav = root.querySelector("#p2Subnav");
    if (!subnav || root.querySelector('[data-tab="trustlab"]')) return;

    subnav.insertAdjacentHTML("beforeend", `
      <button type="button" class="p2-subtab ${activeSubTab === "trustlab" ? "active" : ""}" data-tab="trustlab">🛡️ 8. Review Forensics</button>
      <button type="button" class="p2-subtab ${activeSubTab === "essentials" ? "active" : ""}" data-tab="essentials">🔁 9. Essentials Auto-Pilot</button>
      <button type="button" class="p2-subtab ${activeSubTab === "salecal" ? "active" : ""}" data-tab="salecal">🎯 10. Sale Timing Predictor</button>
    `);

    root.insertAdjacentHTML("beforeend", `
      <div class="p2-panel ${activeSubTab === "trustlab" ? "active" : ""}" data-panel="trustlab">${renderTrustLabPanel()}</div>
      <div class="p2-panel ${activeSubTab === "essentials" ? "active" : ""}" data-panel="essentials">${renderEssentialsPanel()}</div>
      <div class="p2-panel ${activeSubTab === "salecal" ? "active" : ""}" data-panel="salecal">${renderSaleCalendarPanel()}</div>
    `);

    // Module 8 wiring
    const prodSelect = root.querySelector("#p2TrustProduct");
    if (prodSelect) {
      prodSelect.addEventListener("change", () => {
        const p = (window.SHOPSATHI_CATALOG || []).find((x) => x.id === prodSelect.value);
        if (!p) return;
        root.querySelector("#p2TrustRating").value = p.rating;
        root.querySelector("#p2TrustReviews").value = p.reviewCount;
        root.querySelector("#p2TrustSeller").value = p.trustLevel === "High" ? "official" : "verified";
        root.querySelector("#p2TrustReturn").value = p.returnType === "Easy Free Return" ? "easy" : "replace";
        runTrustAudit(root);
      });
    }
    root.querySelector("#btnRunTrustAudit").addEventListener("click", () => runTrustAudit(root));
    runTrustAudit(root);

    // Module 9 wiring
    refreshEssentials(root);
    root.querySelector("#btnAddEssential").addEventListener("click", () => {
      const name = root.querySelector("#p2EssName").value.trim();
      const store = root.querySelector("#p2EssStore").value;
      const price = parseInt(root.querySelector("#p2EssPrice").value, 10) || 299;
      const qtyUnits = parseInt(root.querySelector("#p2EssQty").value, 10) || 1;
      const cycleDays = parseInt(root.querySelector("#p2EssCycle").value, 10) || 30;
      if (!name) { toast("Enter essential item name"); return; }
      const list = loadJson(ESSENTIALS_KEY, getDefaultEssentials());
      list.unshift({ id: "e_" + Date.now(), name, store, price, qtyUnits, unitLabel: "unit", cycleDays, daysLeft: cycleDays });
      saveJson(ESSENTIALS_KEY, list);
      root.querySelector("#p2EssName").value = "";
      root.querySelector("#p2EssPrice").value = "";
      root.querySelector("#p2EssQty").value = "";
      refreshEssentials(root);
      toast("🔁 Added to Monthly Essentials Auto-Pilot");
    });
    root.querySelector("#p2EssentialsList").addEventListener("click", (e) => {
      const resetBtn = e.target.closest(".js-reset-ess");
      const del = e.target.closest(".js-del-ess");
      if (resetBtn) {
        const list = loadJson(ESSENTIALS_KEY, getDefaultEssentials()).map((x) =>
          x.id === resetBtn.dataset.id ? Object.assign({}, x, { daysLeft: x.cycleDays }) : x
        );
        saveJson(ESSENTIALS_KEY, list);
        refreshEssentials(root);
        toast("✓ Refill logged — timer reset!");
      } else if (del) {
        const list = loadJson(ESSENTIALS_KEY, getDefaultEssentials()).filter((x) => x.id !== del.dataset.id);
        saveJson(ESSENTIALS_KEY, list);
        refreshEssentials(root);
      }
    });

    // Module 10 wiring
    root.querySelector("#btnCheckSaleTiming").addEventListener("click", () => computeSaleVerdict(root));
    computeSaleVerdict(root);
  }

  window.ShopSathiPhase2Pro = { attach: attachProModules };
})();
