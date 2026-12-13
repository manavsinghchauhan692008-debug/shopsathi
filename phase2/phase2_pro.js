// ShopSathi Phase 2: review check, monthly refills, sale calendar

(function () {
  const ESSENTIALS_KEY = "shopsathi_phase2_essentials_v1";

  const INDIA_SALES = [
    { name: "Republic Day sales", month: 1, day: 15, bestCats: ["electronics", "appliances", "fashion"], typicalDrop: "15 to 35%" },
    { name: "Holi and summer sales", month: 3, day: 10, bestCats: ["fashion", "footwear", "essentials"], typicalDrop: "10 to 25%" },
    { name: "Myntra End of Reason Sale", month: 6, day: 5, bestCats: ["fashion", "footwear"], typicalDrop: "25 to 50%" },
    { name: "Prime Day and Flipkart GOAT sale", month: 7, day: 15, bestCats: ["electronics", "fashion", "essentials"], typicalDrop: "15 to 35%" },
    { name: "Independence Day sales", month: 8, day: 8, bestCats: ["electronics", "appliances", "fashion"], typicalDrop: "15 to 30%" },
    { name: "Big Billion Days and Great Indian Festival", month: 10, day: 1, bestCats: ["electronics", "appliances", "fashion", "footwear"], typicalDrop: "25 to 55%" },
    { name: "Diwali and winter sales", month: 11, day: 1, bestCats: ["fashion", "footwear", "electronics"], typicalDrop: "20 to 40%" }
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
    const msgEl = document.getElementById("toastMsg");
    if (!el || !msgEl) return;
    msgEl.textContent = msg;
    document.getElementById("toastUndoBtn").style.display = "none";
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // Review check
  function renderTrustLabPanel() {
    const catalog = (window.SHOPSATHI_CATALOG || []).filter((p) => !p.isSponsored);
    const byCat = {};
    catalog.forEach((p) => {
      if (!byCat[p.category]) byCat[p.category] = [];
      byCat[p.category].push(p);
    });

    const groupedOptions = Object.entries(byCat).map(([cat, items]) => `
      <optgroup label="${cat[0].toUpperCase() + cat.slice(1)}">
        ${items.map((p) => `<option value="${p.id}">${escapeHtml(p.title.slice(0, 44))} (${p.platform})</option>`).join("")}
      </optgroup>
    `).join("");

    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>Can you trust this rating?</h3>
          <p>Product chuniye ya details khud bhariye. ShopSathi reviews ki ginti, rating, seller, return policy aur MRP dekh kar score deta hai.</p>
          <div class="p2-form-row">
            <label for="p2TrustProduct">Product</label>
            <select id="p2TrustProduct" class="select-input">${groupedOptions}</select>
          </div>
          <div class="p2-fields">
            <div class="p2-form-row">
              <label for="p2TrustRating">Rating shown</label>
              <input type="number" id="p2TrustRating" class="text-input" value="4.4" min="1" max="5" step="0.1" />
            </div>
            <div class="p2-form-row">
              <label for="p2TrustReviews">Number of reviews</label>
              <input type="number" id="p2TrustReviews" class="text-input" value="1840" min="1" />
            </div>
          </div>
          <div class="p2-fields">
            <div class="p2-form-row">
              <label for="p2TrustSeller">Seller</label>
              <select id="p2TrustSeller" class="select-input">
                <option value="official">Brand or store itself</option>
                <option value="verified">Seller for over a year</option>
                <option value="new">New seller</option>
              </select>
            </div>
            <div class="p2-form-row">
              <label for="p2TrustReturn">Returns</label>
              <select id="p2TrustReturn" class="select-input">
                <option value="easy">Free return, money back</option>
                <option value="replace">Replacement only</option>
                <option value="none">No returns</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnRunTrustAudit">Check</button>
        </div>
        <div class="p2-card">
          <h3>Result</h3>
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
    if (reviews >= 1000) { score += 18; signals.push({ ok: true, txt: reviews.toLocaleString("en-IN") + " ratings. That many are hard to fake." }); }
    else if (reviews >= 250) { score += 10; signals.push({ ok: true, txt: reviews + " ratings. Look at the recent photo reviews too." }); }
    else { score -= 8; signals.push({ ok: false, txt: "Only " + reviews + " ratings. A few paid reviews could change this." }); }

    // 2. Rating realism + Bayesian check
    if (rating >= 4.9 && reviews < 150) { score -= 12; signals.push({ ok: false, txt: rating + " stars from very few people. Some reviews may be paid." }); }
    else if (rating >= 4.1) { score += 10; signals.push({ ok: true, txt: rating + " stars is a normal, good rating." }); }
    else { score -= 5; signals.push({ ok: false, txt: rating + " stars is below average. Read the 1 and 2 star reviews." }); }

    // 3. Seller tier
    if (seller === "official") { score += 14; signals.push({ ok: true, txt: "Sold by the brand or the store itself, so a fake is unlikely." }); }
    else if (seller === "verified") { score += 6; signals.push({ ok: true, txt: "An established seller. Check that its feedback is above 85%." }); }
    else { score -= 18; signals.push({ ok: false, txt: "A new seller. There is a higher risk of a wrong or fake item." }); }

    // 4. Return safety
    if (ret === "easy") { score += 10; signals.push({ ok: true, txt: "Free return with money back." }); }
    else if (ret === "replace") { score += 2; signals.push({ ok: false, txt: "Replacement only. You cannot get the money back." }); }
    else { score -= 15; signals.push({ ok: false, txt: "No returns. Better to avoid this unless the brand itself sells it." }); }

    // 5. MRP Inflation & Price Anomaly Signal
    if (selectedProd && Engine) {
      const insight = Engine.getPriceInsight(selectedProd);
      if (insight.isInflatedMrp) {
        score -= 6;
        signals.push({ ok: false, txt: `The MRP looks inflated. The 60-day average is ₹${insight.avgPrice.toLocaleString("en-IN")}, so judge by that.` });
      } else {
        score += 8;
        signals.push({ ok: true, txt: `The MRP looks fair. The 60-day average is ₹${insight.avgPrice.toLocaleString("en-IN")}.` });
      }
    }

    score = Math.max(15, Math.min(98, score));
    const bayes = Engine ? Engine.computeBayesianQuality(rating, reviews) : { bayesianRating: rating, wilsonScore: 80 };
    const penalty = score >= 80 ? 0.1 : score >= 60 ? 0.3 : 0.6;
    const adjusted = Math.max(1.0, Math.min(bayes.bayesianRating, rating - penalty)).toFixed(1);
    const verdict = score >= 78 ? "Safe to buy" : score >= 55 ? "Check the photo reviews first" : "Risky, try another seller";
    const pillCls = score >= 78 ? "p2-pill-green" : score >= 55 ? "p2-pill-amber" : "p2-pill-rose";

    root.querySelector("#p2TrustReport").innerHTML = `
      <div class="stat-row">
        <div class="stat-pill"><span>Trust score</span><strong>${score} out of 100</strong></div>
        <div class="stat-pill"><span>Rating after the check</span><strong>★ ${adjusted}</strong></div>
      </div>
      <p><span class="${pillCls}">${verdict}</span></p>
      ${signals.map((s) => `
        <div class="list-item"><span>${escapeHtml(s.txt)}</span><span class="${s.ok ? "p2-pill-green" : "p2-pill-rose"}">${s.ok ? "Good" : "Careful"}</span></div>
      `).join("")}
    `;
  }

  // Monthly refills
  function getDefaultEssentials() {
    return [
      { id: "e1", name: "Sunscreen SPF 50 (Pack of 2)", store: "Amazon", price: 549, qtyUnits: 100, unitLabel: "ml", cycleDays: 45, daysLeft: 6, singleUnitPrice: 6.8 },
      { id: "e2", name: "Rolled Oats 1.5 kg", store: "Flipkart", price: 279, qtyUnits: 1500, unitLabel: "g", cycleDays: 30, daysLeft: 3, singleUnitPrice: 0.25 },
      { id: "e3", name: "Cotton Ankle Socks (Pack of 6)", store: "Myntra", price: 399, qtyUnits: 6, unitLabel: "pairs", cycleDays: 60, daysLeft: 24, singleUnitPrice: 95 }
    ];
  }

  function renderEssentialsPanel() {
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>Things you buy every month</h3>
          <p>Item, price aur kitne din chalta hai likhiye. ShopSathi bataayega kab dobara lena hai aur ek unit kitne ka pada.</p>
          <div class="p2-fields">
            <div class="p2-form-row"><label for="p2EssName">Item</label><input type="text" id="p2EssName" class="text-input" placeholder="Face wash 200 ml" /></div>
            <div class="p2-form-row">
              <label for="p2EssStore">Store</label>
              <select id="p2EssStore" class="select-input">
                <option>Amazon</option>
                <option>Flipkart</option>
                <option>ONDC</option>
                <option>Myntra</option>
              </select>
            </div>
          </div>
          <div class="p2-fields">
            <div class="p2-form-row"><label for="p2EssPrice">Price (₹)</label><input type="number" id="p2EssPrice" class="text-input" placeholder="299" min="20" /></div>
            <div class="p2-form-row"><label for="p2EssQty">Quantity</label><input type="number" id="p2EssQty" class="text-input" placeholder="200" min="1" /></div>
            <div class="p2-form-row">
              <label for="p2EssCycle">Lasts for</label>
              <select id="p2EssCycle" class="select-input">
                <option value="15">15 days</option>
                <option value="30" selected>30 days</option>
                <option value="45">45 days</option>
                <option value="60">60 days</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnAddEssential">Add</button>
        </div>
        <div class="p2-card">
          <h3>Next refills</h3>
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
      <div class="p2-note">These cost about <strong>₹${monthlySpend.toLocaleString("en-IN")} a month</strong>.</div>
      ${items.map((x) => {
        const urgent = x.daysLeft <= 7;
        return `
          <div class="list-item">
            <div>
              <strong>${escapeHtml(x.name)}</strong> <span class="${urgent ? "p2-pill-amber" : "p2-pill-green"}">${x.daysLeft} days left</span>
              <p class="muted">₹${x.price} from ${escapeHtml(x.store)}, ₹${(x.price / Math.max(1, x.qtyUnits)).toFixed(2)} per ${escapeHtml(x.unitLabel || "unit").replace(/s$/, "")}, lasts ${x.cycleDays} days</p>
            </div>
            <div class="item-actions">
              ${urgent ? `<button type="button" class="btn-ghost js-reset-ess" data-id="${escapeHtml(x.id)}">Bought again</button>` : ""}
              <button type="button" class="btn-ghost danger js-del-ess" data-id="${escapeHtml(x.id)}">Remove</button>
            </div>
          </div>
        `;
      }).join("")}
    `;
  }

  // Sale calendar
  function getDaysUntilSale(sale, now) {
    let target = new Date(now.getFullYear(), sale.month - 1, sale.day);
    if (target.getTime() < now.getTime() - 5 * 86400000) {
      target = new Date(now.getFullYear() + 1, sale.month - 1, sale.day);
    }
    return Math.max(0, Math.round((target.getTime() - now.getTime()) / 86400000));
  }

  function renderSaleCalendarPanel() {
    const now = new Date();
    const sales = INDIA_SALES.map((s) => ({ ...s, daysAway: getDaysUntilSale(s, now) })).sort((a, b) => a.daysAway - b.daysAway);
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>Buy now or wait?</h3>
          <p>Product ka type aur jaldi kitni hai, yeh chuniye. Jawab agli badi sale ke hisaab se milega.</p>
          <div class="p2-fields">
            <div class="p2-form-row">
              <label for="p2SaleCat">Product type</label>
              <select id="p2SaleCat" class="select-input">
                <option value="electronics">Phones, laptops, electronics</option>
                <option value="fashion" selected>Clothes</option>
                <option value="footwear">Shoes</option>
                <option value="essentials">Everyday items</option>
              </select>
            </div>
            <div class="p2-form-row">
              <label for="p2SaleUrgency">When do you need it?</label>
              <select id="p2SaleUrgency" class="select-input">
                <option value="now">Within 5 days</option>
                <option value="2w" selected>In 2 to 4 weeks</option>
                <option value="2m">No hurry</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnCheckSaleTiming">Check</button>
          <div id="p2SaleVerdictBox" class="modal-foot"></div>
        </div>
        <div class="p2-card">
          <h3>Sale calendar (rough dates)</h3>
          ${sales.map((s) => `
            <div class="list-item">
              <div><strong>${escapeHtml(s.name)}</strong><p class="muted">Good for ${s.bestCats.join(", ")}. About ${s.daysAway} days away.</p></div>
              <span class="p2-pill-green">${s.typicalDrop} off</span>
            </div>
          `).join("")}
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

    let good = true;
    let headline = "Buy it if the price is near its 60-day low";
    let detail = `Agli badi sale (${nextSale.name}) ${daysAway} din door hai. Shop mein "Near 60-day low" dabaiye, sahi price mile to le lijiye.`;

    if (urg === "now" || cat === "essentials") {
      headline = "Buy now";
      detail = "Jaldi ho ya roz ka saamaan ho to sale ka wait karne se zyada fayda nahi hai. 60-day low aur card offer dekh kar le lijiye.";
    } else if (daysAway <= 30) {
      good = false;
      headline = `Wait ${daysAway} days for ${nextSale.name}`;
      detail = `Sale paas hai aur aam taur par ${nextSale.typicalDrop} off milta hai. Tab tak price alert laga dijiye.`;
    } else if (urg === "2m") {
      good = false;
      headline = `Set a price alert and wait, ${daysAway} days to the next sale`;
      detail = `Agla mauka: ${nextSale.name}, aam taur par ${nextSale.typicalDrop} off.`;
    }

    root.querySelector("#p2SaleVerdictBox").innerHTML = `
      <div class="p2-note ${good ? "good" : "warn"}"><strong>${headline}</strong><p>${detail}</p></div>
    `;
  }

  function attachProModules(root, activeSubTab) {
    const subnav = root.querySelector("#p2Subnav");
    if (!subnav || root.querySelector('[data-tab="trustlab"]')) return;

    subnav.insertAdjacentHTML("beforeend", `
      <button type="button" class="p2-subtab ${activeSubTab === "trustlab" ? "active" : ""}" data-tab="trustlab">Review check</button>
      <button type="button" class="p2-subtab ${activeSubTab === "essentials" ? "active" : ""}" data-tab="essentials">Monthly refills</button>
      <button type="button" class="p2-subtab ${activeSubTab === "salecal" ? "active" : ""}" data-tab="salecal">Sale calendar</button>
    `);

    root.insertAdjacentHTML("beforeend", `
      <div class="p2-panel ${activeSubTab === "trustlab" ? "active" : ""}" data-panel="trustlab">${renderTrustLabPanel()}</div>
      <div class="p2-panel ${activeSubTab === "essentials" ? "active" : ""}" data-panel="essentials">${renderEssentialsPanel()}</div>
      <div class="p2-panel ${activeSubTab === "salecal" ? "active" : ""}" data-panel="salecal">${renderSaleCalendarPanel()}</div>
    `);

    // review check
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

    // monthly refills
    refreshEssentials(root);
    root.querySelector("#btnAddEssential").addEventListener("click", () => {
      const name = root.querySelector("#p2EssName").value.trim();
      const store = root.querySelector("#p2EssStore").value;
      const price = parseInt(root.querySelector("#p2EssPrice").value, 10) || 299;
      const qtyUnits = parseInt(root.querySelector("#p2EssQty").value, 10) || 1;
      const cycleDays = parseInt(root.querySelector("#p2EssCycle").value, 10) || 30;
      if (!name) { toast("Please type the item name"); return; }
      const list = loadJson(ESSENTIALS_KEY, getDefaultEssentials());
      list.unshift({ id: "e_" + Date.now(), name, store, price, qtyUnits, unitLabel: "unit", cycleDays, daysLeft: cycleDays });
      saveJson(ESSENTIALS_KEY, list);
      root.querySelector("#p2EssName").value = "";
      root.querySelector("#p2EssPrice").value = "";
      root.querySelector("#p2EssQty").value = "";
      refreshEssentials(root);
      toast("Added");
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
        toast("Noted, counting again from today");
      } else if (del) {
        const list = loadJson(ESSENTIALS_KEY, getDefaultEssentials()).filter((x) => x.id !== del.dataset.id);
        saveJson(ESSENTIALS_KEY, list);
        refreshEssentials(root);
      }
    });

    // sale calendar
    root.querySelector("#btnCheckSaleTiming").addEventListener("click", () => computeSaleVerdict(root));
    computeSaleVerdict(root);
  }

  window.ShopSathiPhase2Pro = { attach: attachProModules };
})();
