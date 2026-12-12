// ShopSathi Phase 2+ — Imperative Scale & Retention Modules (public/phase2/phase2_plus.js)
// Adds 3 high-impact Indian shopping modules cleanly separated from Phase 1:
// 5. Smart Card & No-Cost EMI Reality Optimizer (Catalog-connected)
// 6. Campus & Family Group-Buy + Fair UPI Split Calculator
// 7. Post-Purchase Return Countdown & Warranty Vault (saved in this browser)

(function () {
  const VAULT_KEY = "shopsathi_phase2_vault_v1";
  const GROUP_KEY = "shopsathi_phase2_groupbuy_v1";

  const CARD_RULES = [
    { id: "hdfc", name: "HDFC Credit/Debit Card", storeBonus: ["Flipkart", "Myntra", "Ajio"], pct: 0.10, maxOff: 1500, minSpend: 1500 },
    { id: "icici_apay", name: "Amazon Pay ICICI Card", storeBonus: ["Amazon"], pct: 0.05, maxOff: 2500, minSpend: 0 },
    { id: "axis_fk", name: "Flipkart Axis Bank Card", storeBonus: ["Flipkart", "Myntra", "Shopsy"], pct: 0.05, maxOff: 2500, minSpend: 0 },
    { id: "sbi", name: "SBI Credit Card (Festive)", storeBonus: ["Amazon", "Flipkart"], pct: 0.10, maxOff: 1250, minSpend: 2000 },
    { id: "upi", name: "BHIM / RuPay UPI Instant", storeBonus: ["Amazon", "Flipkart", "Myntra", "Ajio", "Shopsy", "ONDC"], pct: 0.05, maxOff: 150, minSpend: 500 }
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

  function parseLocalDateMs(dateStr) {
    const parts = String(dateStr || "").split("-").map((n) => parseInt(n, 10));
    if (parts.length === 3 && !parts.some(isNaN)) {
      return new Date(parts[0], parts[1] - 1, parts[2]).getTime();
    }
    return Date.now();
  }

  // =========================================================
  // MODULE 5: SMART CARD & NO-COST EMI REALITY OPTIMIZER
  // =========================================================
  function renderCardEmiPanel() {
    const catalog = (window.SHOPSATHI_CATALOG || []).filter((p) => !p.isSponsored);
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>💳 Smart Card &amp; No-Cost EMI Optimizer <span class="p2-pill-green">Zero Hidden Math</span></h3>
          <p style="font-size:0.79rem; color:var(--text-secondary);">Catalog se koi bhi phone/laptop/product chuno ya custom price daalo — ShopSathi best card combo aur No-Cost EMI ke hidden processing fee + 18% GST calculate karega.</p>
          <div class="p2-form-row">
            <label for="p2OptCatalogPick">Quick-Fill from ShopSathi Catalog (Optional)</label>
            <select id="p2OptCatalogPick" class="select-input">
              <option value="">-- Enter Custom Price Below --</option>
              ${catalog.map((p) => `<option value="${p.basePrice}">${escapeHtml(p.brand)} — ${escapeHtml(p.title.slice(0, 40))} (₹${p.basePrice.toLocaleString("en-IN")})</option>`).join("")}
            </select>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="p2-form-row">
              <label for="p2OptPrice">Product Price (₹)</label>
              <input type="number" id="p2OptPrice" class="text-input" value="16499" min="200" max="200000" step="100" />
            </div>
            <div class="p2-form-row">
              <label for="p2OptTenure">No-Cost EMI Tenure</label>
              <select id="p2OptTenure" class="select-input">
                <option value="0">Full Payment (No EMI)</option>
                <option value="3" selected>3 Months No-Cost EMI</option>
                <option value="6">6 Months No-Cost EMI</option>
                <option value="9">9 Months No-Cost EMI</option>
              </select>
            </div>
          </div>
          <div class="p2-form-row">
            <label>Select Cards / UPI You Own:</label>
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:4px;" id="p2CardCheckboxes">
              ${CARD_RULES.map((c, idx) => `
                <label style="font-size:0.75rem; background:var(--surface-soft); padding:6px 10px; border-radius:8px; border:1px solid var(--border); display:inline-flex; align-items:center; gap:6px; cursor:pointer; color:var(--navy);">
                  <input type="checkbox" value="${c.id}" ${idx < 3 || c.id === "upi" ? "checked" : ""} /> ${c.name}
                </label>
              `).join("")}
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnRunCardOpt">Calculate Winning Card &amp; True EMI Cost</button>
        </div>

        <div class="p2-card">
          <h3>🏆 Ranked Payment Verdict &amp; EMI Reality Check</h3>
          <div id="p2CardOptResult"></div>
        </div>
      </div>
    `;
  }

  function computeCardEmiResults(root) {
    const price = Math.max(100, parseInt(root.querySelector("#p2OptPrice").value, 10) || 16499);
    const months = parseInt(root.querySelector("#p2OptTenure").value, 10) || 0;
    const selectedIds = Array.from(root.querySelectorAll("#p2CardCheckboxes input:checked")).map((i) => i.value);
    const out = root.querySelector("#p2CardOptResult");

    if (!selectedIds.length) {
      out.innerHTML = `<p style="font-size:0.82rem; color:var(--text-muted);">Kam se kam ek card ya UPI select karo.</p>`;
      return;
    }

    const combos = [];
    selectedIds.forEach((cid) => {
      const rule = CARD_RULES.find((r) => r.id === cid);
      if (!rule) return;
      const eligible = price >= rule.minSpend;
      const discount = eligible ? Math.min(rule.maxOff, Math.round(price * rule.pct)) : 0;
      const net = price - discount;
      combos.push({
        card: rule.name,
        stores: rule.storeBonus.join(", "),
        discount,
        net,
        note: eligible ? `${Math.round(rule.pct * 100)}% off (cap ₹${rule.maxOff.toLocaleString("en-IN")})` : `Needs min ₹${rule.minSpend.toLocaleString("en-IN")} cart`
      });
    });

    combos.sort((a, b) => a.net - b.net);
    const best = combos[0];

    let emiHtml = "";
    if (months > 0) {
      const procFeeWithGst = Math.round(199 * 1.18);
      const approxInterest = Math.round(best.net * (0.16 / 12) * ((months + 1) / 2));
      const gstOnInterest = Math.round(approxInterest * 0.18);
      const hiddenTotal = procFeeWithGst + gstOnInterest;
      const monthlyEmi = Math.round((best.net + hiddenTotal) / months);
      emiHtml = `
        <div class="info-box" style="margin-top:10px; background:var(--amber-soft); border-color:rgba(217,119,6,0.35); font-size:0.78rem;">
          <strong style="color:var(--amber);">⚠️ No-Cost EMI Reality Check (${months} Months):</strong><br/>
          Bank Processing Fee + 18% GST: <strong>₹${procFeeWithGst}</strong> · 18% GST on Interest: <strong>~₹${gstOnInterest.toLocaleString("en-IN")}</strong><br/>
          <strong>Hidden Extra Cost: ₹${hiddenTotal.toLocaleString("en-IN")}</strong> · Effective Monthly Outflow: <strong>~₹${monthlyEmi.toLocaleString("en-IN")}/mo</strong> (Total ₹${(best.net + hiddenTotal).toLocaleString("en-IN")})
        </div>
      `;
    }

    out.innerHTML = `
      <div class="info-box" style="background:var(--trust-soft); border-color:rgba(5,150,105,0.35); margin-bottom:10px; font-size:0.81rem;">
        <strong style="color:var(--trust);">🥇 Winner: ${best.card}</strong><br/>
        Best Net Price: <strong>₹${best.net.toLocaleString("en-IN")}</strong> (Saves <strong>₹${best.discount.toLocaleString("en-IN")}</strong> on ${best.stores})
      </div>
      ${combos.map((c, idx) => `
        <div class="list-item">
          <div>
            <strong>${idx === 0 ? "🏆 " : ""}${c.card}</strong>
            <div style="font-size:0.73rem; color:var(--text-muted);">${c.stores} · ${c.note}</div>
          </div>
          <div style="text-align:right;">
            <strong style="color:${idx === 0 ? "var(--trust)" : "var(--navy)"};">₹${c.net.toLocaleString("en-IN")}</strong>
            <div style="font-size:0.7rem; color:var(--trust);">-₹${c.discount.toLocaleString("en-IN")}</div>
          </div>
        </div>
      `).join("")}
      ${emiHtml}
    `;
  }

  // =========================================================
  // MODULE 6: CAMPUS & FAMILY GROUP-BUY + FAIR UPI SPLITTER
  // =========================================================
  function getDefaultGroupItems() {
    return [
      { id: "g1", member: "Manav", item: "White Sneakers (Flipkart)", price: 1199 },
      { id: "g2", member: "Rohan", item: "Cotton Kurta (Flipkart)", price: 899 },
      { id: "g3", member: "Aman", item: "College Backpack (Flipkart)", price: 799 }
    ];
  }

  function renderGroupBuyPanel() {
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>🤝 Campus Hostel / Family Group-Buy Pool <span class="p2-pill-green">Viral Campus Loop</span></h3>
          <p style="font-size:0.79rem; color:var(--text-secondary);">Hostel friends ke chhote orders club karke <strong>₹2,500+ HDFC 10% Card Discount</strong> aur <strong>Free Shipping</strong> unlock karo — ShopSathi har member ka fair UPI split calculate kar dega.</p>
          <div style="display:grid; grid-template-columns:1fr 1.4fr 0.9fr; gap:8px;">
            <input type="text" id="p2GrpMember" class="text-input" placeholder="Friend Name (e.g. Kabir)" />
            <input type="text" id="p2GrpItem" class="text-input" placeholder="Item (e.g. Polo T-Shirt)" />
            <input type="number" id="p2GrpPrice" class="text-input" placeholder="₹ Price" min="50" />
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn-primary" id="btnAddGroupItem">+ Add Friend's Item</button>
            <button type="button" class="btn-ghost" id="btnResetGroup">Reset Sample</button>
          </div>
          <div id="p2GroupList" style="margin-top:6px;"></div>
        </div>

        <div class="p2-card">
          <h3>💸 Fair Proportional UPI Split Summary</h3>
          <div id="p2GroupSummary"></div>
        </div>
      </div>
    `;
  }

  function refreshGroupBuy(root) {
    const items = loadJson(GROUP_KEY, getDefaultGroupItems());
    const listBox = root.querySelector("#p2GroupList");
    const sumBox = root.querySelector("#p2GroupSummary");

    const subtotal = items.reduce((s, x) => s + (x.price || 0), 0);
    const unlockedFreeShip = subtotal >= 500;
    const unlockedBankOffer = subtotal >= 2500;
    const bankDiscount = unlockedBankOffer ? Math.min(1000, Math.round(subtotal * 0.10)) : 0;
    const shippingSaved = items.length > 1 ? (items.length - 1) * 40 : 0;
    const finalTotal = subtotal - bankDiscount;
    const progressPct = Math.min(100, Math.round((subtotal / 2500) * 100));

    listBox.innerHTML = items.map((x) => `
      <div class="list-item">
        <div>
          <strong>${escapeHtml(x.member)}</strong> — ${escapeHtml(x.item)}
          <div style="font-size:0.73rem; color:var(--text-muted);">Base Price: ₹${(x.price || 0).toLocaleString("en-IN")}</div>
        </div>
        <button type="button" class="btn-ghost js-del-grp" data-id="${escapeHtml(x.id)}" style="color:var(--rose); padding:4px 9px;">Remove</button>
      </div>
    `).join("");

    const splits = items.map((x) => {
      const shareRatio = subtotal > 0 ? x.price / subtotal : 0;
      const memberDisc = Math.round(bankDiscount * shareRatio);
      const memberPay = Math.max(0, x.price - memberDisc);
      return Object.assign({}, x, { memberDisc, memberPay });
    });

    sumBox.innerHTML = `
      <div class="info-box" style="background:${unlockedBankOffer ? "var(--trust-soft)" : "var(--amber-soft)"}; border-color:${unlockedBankOffer ? "rgba(5,150,105,0.35)" : "rgba(217,119,6,0.35)"}; margin-bottom:10px; font-size:0.8rem;">
        ${unlockedBankOffer
          ? `<strong style="color:var(--trust);">🎉 ₹2,500+ Bank Offer Unlocked!</strong> Saving <strong>₹${bankDiscount.toLocaleString("en-IN")}</strong> (10% card off) + ~₹${shippingSaved} shipping saved.`
          : `<strong style="color:var(--amber);">Add ₹${Math.max(0, 2500 - subtotal).toLocaleString("en-IN")} more</strong> to unlock 10% HDFC Bank Group Discount (Free Shipping ${unlockedFreeShip ? "already unlocked ✓" : "at ₹500"}).`}
        <div style="height:7px; background:var(--border); border-radius:999px; overflow:hidden; margin-top:8px;">
          <div style="width:${progressPct}%; height:100%; background:${unlockedBankOffer ? "var(--trust)" : "var(--amber)"}; transition:width 0.25s ease;"></div>
        </div>
      </div>
      <div style="font-size:0.82rem; margin-bottom:10px;">
        Pool Subtotal: <strong>₹${subtotal.toLocaleString("en-IN")}</strong> · Group Discount: <strong style="color:var(--trust);">-₹${bankDiscount.toLocaleString("en-IN")}</strong> · <strong>Net Payable: ₹${finalTotal.toLocaleString("en-IN")}</strong>
      </div>
      ${splits.map((s) => `
        <div class="list-item">
          <div><strong>${escapeHtml(s.member)}</strong> <span style="font-size:0.74rem; color:var(--text-muted);">(${escapeHtml(s.item)})</span></div>
          <div style="text-align:right;">
            <strong style="color:var(--navy);">Pay ₹${s.memberPay.toLocaleString("en-IN")}</strong>
            <div style="font-size:0.7rem; color:var(--trust);">Saved ₹${s.memberDisc.toLocaleString("en-IN")}</div>
          </div>
        </div>
      `).join("")}
      <button type="button" class="nav-btn wa-accent" id="btnCopyGroupWa" style="width:100%; justify-content:center; margin-top:8px;">
        📤 Copy Fair UPI Split Bill for Hostel WhatsApp Group
      </button>
    `;

    const copyBtn = root.querySelector("#btnCopyGroupWa");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        const txt = "🤝 *ShopSathi Group-Buy UPI Split* (Total ₹" + finalTotal + ", Saved ₹" + bankDiscount + "):\n" +
          splits.map((s) => `• ${s.member}: ₹${s.memberPay} (was ₹${s.price}, saved ₹${s.memberDisc})`).join("\n") +
          "\n\nPlease UPI kar dena checkout ke liye!";
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
        toast("📤 Group-Buy UPI split copied for WhatsApp!");
      });
    }
  }

  // =========================================================
  // MODULE 7: POST-PURCHASE RETURN COUNTDOWN & WARRANTY VAULT
  // =========================================================
  function getDefaultVault() {
    const today = new Date();
    const d5Ago = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 5).toISOString().slice(0, 10);
    const d2Ago = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2).toISOString().slice(0, 10);
    return [
      { id: "v1", title: "Puma Smashic White Sneakers", platform: "Flipkart", price: 1499, buyDate: d5Ago, returnDays: 7, warrantyMonths: 3, status: "active" },
      { id: "v2", title: "House of Pataudi Cotton Kurta", platform: "Myntra", price: 999, buyDate: d2Ago, returnDays: 14, warrantyMonths: 0, status: "active" }
    ];
  }

  function renderVaultPanel() {
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>🧾 Log Purchase for Return &amp; Warranty Shield <span class="p2-pill-green">Saved in this browser</span></h3>
          <p style="font-size:0.79rem; color:var(--text-secondary);">Order place karne ke baad yahan (ya Phase 1 Forecast modal se) log karo — ShopSathi return deadline &amp; warranty expiry track rakhega.</p>
          <div class="p2-form-row">
            <label for="p2VaultTitle">Product Name</label>
            <input type="text" id="p2VaultTitle" class="text-input" placeholder="e.g. Boat Airdopes / Nike Shoes" />
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div class="p2-form-row">
              <label for="p2VaultPlatform">Store</label>
              <select id="p2VaultPlatform" class="select-input">
                <option value="Amazon">Amazon</option>
                <option value="Flipkart">Flipkart</option>
                <option value="Myntra">Myntra</option>
                <option value="Ajio">Ajio</option>
                <option value="Meesho">Meesho</option>
                <option value="ONDC">ONDC</option>
              </select>
            </div>
            <div class="p2-form-row">
              <label for="p2VaultPrice">Paid Price (₹)</label>
              <input type="number" id="p2VaultPrice" class="text-input" value="1299" min="50" />
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
            <div class="p2-form-row">
              <label for="p2VaultDate">Delivery Date</label>
              <input type="date" id="p2VaultDate" class="text-input" value="${new Date().toISOString().slice(0, 10)}" />
            </div>
            <div class="p2-form-row">
              <label for="p2VaultRet">Return Window</label>
              <select id="p2VaultRet" class="select-input">
                <option value="7" selected>7 Days</option>
                <option value="10">10 Days</option>
                <option value="14">14 Days</option>
                <option value="30">30 Days</option>
              </select>
            </div>
            <div class="p2-form-row">
              <label for="p2VaultWar">Warranty</label>
              <select id="p2VaultWar" class="select-input">
                <option value="0">None</option>
                <option value="6">6 Months</option>
                <option value="12" selected>12 Months</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnAddVaultOrder">+ Add to Return &amp; Warranty Vault</button>
        </div>

        <div class="p2-card">
          <h3>⏳ Active Return Countdowns &amp; Warranties</h3>
          <div id="p2VaultList"></div>
        </div>
      </div>
    `;
  }

  function refreshVault(root) {
    const orders = loadJson(VAULT_KEY, getDefaultVault());
    const listBox = root.querySelector("#p2VaultList");
    const today = new Date();
    const todayStartMs = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

    if (!orders.length) {
      listBox.innerHTML = `<p style="font-size:0.82rem; color:var(--text-muted);">No tracked orders yet. Left side se koi bhi purchase add karo.</p>`;
      return;
    }

    listBox.innerHTML = orders.map((o) => {
      const startMs = parseLocalDateMs(o.buyDate);
      const deadlineMs = startMs + o.returnDays * 86400000;
      const daysLeft = Math.round((deadlineMs - todayStartMs) / 86400000);
      const pillClass = o.status === "kept" ? "p2-pill-green" : daysLeft <= 2 ? "p2-pill-rose" : daysLeft <= 5 ? "p2-pill-amber" : "p2-pill-green";
      const badgeTxt = o.status === "kept"
        ? "✓ Kept"
        : daysLeft < 0
          ? "Return Expired"
          : daysLeft <= 2
            ? `⚠️ ${daysLeft}d left to return!`
            : `${daysLeft}d left to return`;
      const warText = o.warrantyMonths > 0
        ? ` · 🛡️ ${o.warrantyMonths}m Warranty`
        : "";
      return `
        <div class="list-item" style="flex-direction:column; align-items:stretch; gap:6px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>${escapeHtml(o.title)}</strong>
            <span class="${pillClass}">${badgeTxt}</span>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.74rem; color:var(--text-muted);">
            <span>${escapeHtml(o.platform)} · ₹${(o.price || 0).toLocaleString("en-IN")} · Delivered ${escapeHtml(o.buyDate)}${warText}</span>
            <div style="display:flex; gap:6px;">
              ${o.status !== "kept" ? `<button type="button" class="btn-ghost js-keep-order" data-id="${escapeHtml(o.id)}" style="padding:3px 8px; font-size:0.71rem;">Mark Kept</button>` : ""}
              <button type="button" class="btn-ghost js-del-vault" data-id="${escapeHtml(o.id)}" style="padding:3px 8px; font-size:0.71rem; color:var(--rose);">Delete</button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  function logOrder(order) {
    const list = loadJson(VAULT_KEY, getDefaultVault());
    const todayStr = new Date().toISOString().slice(0, 10);
    list.unshift({
      id: "v_" + Date.now(),
      title: order.title || "ShopSathi Item",
      platform: order.platform || "Amazon",
      price: order.price || 999,
      buyDate: order.buyDate || todayStr,
      returnDays: order.returnDays || 7,
      warrantyMonths: order.warrantyMonths || 0,
      status: "active"
    });
    saveJson(VAULT_KEY, list);
  }

  function attachPlusModules(root, activeSubTab) {
    const subnav = root.querySelector("#p2Subnav");
    if (!subnav || root.querySelector('[data-tab="cardemi"]')) return;

    subnav.insertAdjacentHTML("beforeend", `
      <button type="button" class="p2-subtab ${activeSubTab === "cardemi" ? "active" : ""}" data-tab="cardemi">💳 5. Card &amp; EMI Optimizer</button>
      <button type="button" class="p2-subtab ${activeSubTab === "groupbuy" ? "active" : ""}" data-tab="groupbuy">🤝 6. Group-Buy UPI Split</button>
      <button type="button" class="p2-subtab ${activeSubTab === "vault" ? "active" : ""}" data-tab="vault">🧾 7. Return &amp; Warranty Vault</button>
    `);

    root.insertAdjacentHTML("beforeend", `
      <div class="p2-panel ${activeSubTab === "cardemi" ? "active" : ""}" data-panel="cardemi">${renderCardEmiPanel()}</div>
      <div class="p2-panel ${activeSubTab === "groupbuy" ? "active" : ""}" data-panel="groupbuy">${renderGroupBuyPanel()}</div>
      <div class="p2-panel ${activeSubTab === "vault" ? "active" : ""}" data-panel="vault">${renderVaultPanel()}</div>
    `);

    // Init Module 5
    computeCardEmiResults(root);
    const catPick = root.querySelector("#p2OptCatalogPick");
    if (catPick) {
      catPick.addEventListener("change", () => {
        if (catPick.value) {
          root.querySelector("#p2OptPrice").value = catPick.value;
          computeCardEmiResults(root);
        }
      });
    }
    root.querySelector("#btnRunCardOpt").addEventListener("click", () => computeCardEmiResults(root));
    root.querySelector("#p2OptTenure").addEventListener("change", () => computeCardEmiResults(root));

    // Init Module 6
    refreshGroupBuy(root);
    root.querySelector("#btnAddGroupItem").addEventListener("click", () => {
      const member = root.querySelector("#p2GrpMember").value.trim();
      const item = root.querySelector("#p2GrpItem").value.trim();
      const price = parseInt(root.querySelector("#p2GrpPrice").value, 10);
      if (!member || !item || !price) { toast("Enter friend name, item & price"); return; }
      const list = loadJson(GROUP_KEY, getDefaultGroupItems());
      list.push({ id: "g_" + Date.now(), member, item, price });
      saveJson(GROUP_KEY, list);
      root.querySelector("#p2GrpMember").value = "";
      root.querySelector("#p2GrpItem").value = "";
      root.querySelector("#p2GrpPrice").value = "";
      refreshGroupBuy(root);
      toast("Added " + member + "'s item to Group-Buy pool");
    });
    root.querySelector("#btnResetGroup").addEventListener("click", () => {
      saveJson(GROUP_KEY, getDefaultGroupItems());
      refreshGroupBuy(root);
      toast("Sample hostel group-buy restored");
    });
    root.querySelector("#p2GroupList").addEventListener("click", (e) => {
      const del = e.target.closest(".js-del-grp");
      if (!del) return;
      const list = loadJson(GROUP_KEY, getDefaultGroupItems()).filter((x) => x.id !== del.dataset.id);
      saveJson(GROUP_KEY, list);
      refreshGroupBuy(root);
    });

    // Init Module 7
    refreshVault(root);
    root.querySelector("#btnAddVaultOrder").addEventListener("click", () => {
      const title = root.querySelector("#p2VaultTitle").value.trim();
      const platform = root.querySelector("#p2VaultPlatform").value;
      const price = parseInt(root.querySelector("#p2VaultPrice").value, 10) || 999;
      const buyDate = root.querySelector("#p2VaultDate").value || new Date().toISOString().slice(0, 10);
      const returnDays = parseInt(root.querySelector("#p2VaultRet").value, 10) || 7;
      const warrantyMonths = parseInt(root.querySelector("#p2VaultWar").value, 10) || 0;
      if (!title) { toast("Enter product name first"); return; }
      logOrder({ title, platform, price, buyDate, returnDays, warrantyMonths });
      root.querySelector("#p2VaultTitle").value = "";
      refreshVault(root);
      toast("🧾 Order added to Return & Warranty Vault");
    });
    root.querySelector("#p2VaultList").addEventListener("click", (e) => {
      const keep = e.target.closest(".js-keep-order");
      const del = e.target.closest(".js-del-vault");
      let list = loadJson(VAULT_KEY, getDefaultVault());
      if (keep) {
        list = list.map((x) => x.id === keep.dataset.id ? Object.assign({}, x, { status: "kept" }) : x);
        saveJson(VAULT_KEY, list);
        refreshVault(root);
        toast("Marked order as Kept ✓");
      } else if (del) {
        list = list.filter((x) => x.id !== del.dataset.id);
        saveJson(VAULT_KEY, list);
        refreshVault(root);
      }
    });
  }

  window.ShopSathiPhase2Plus = {
    attach: attachPlusModules,
    logOrder
  };
})();
