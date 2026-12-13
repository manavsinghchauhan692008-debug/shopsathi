// ShopSathi Phase 2: card and EMI cost, group order split, return tracker

(function () {
  const VAULT_KEY = "shopsathi_phase2_vault_v1";
  const GROUP_KEY = "shopsathi_phase2_groupbuy_v1";

  const CARD_RULES = [
    { id: "hdfc", name: "HDFC card", storeBonus: ["Flipkart", "Myntra", "Ajio"], pct: 0.10, maxOff: 1500, minSpend: 1500 },
    { id: "icici_apay", name: "Amazon Pay ICICI card", storeBonus: ["Amazon"], pct: 0.05, maxOff: 2500, minSpend: 0 },
    { id: "axis_fk", name: "Flipkart Axis card", storeBonus: ["Flipkart", "Myntra", "Shopsy"], pct: 0.05, maxOff: 2500, minSpend: 0 },
    { id: "sbi", name: "SBI card", storeBonus: ["Amazon", "Flipkart"], pct: 0.10, maxOff: 1250, minSpend: 2000 },
    { id: "upi", name: "UPI", storeBonus: ["Amazon", "Flipkart", "Myntra", "Ajio", "Shopsy", "ONDC"], pct: 0.05, maxOff: 150, minSpend: 500 }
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

  function parseLocalDateMs(dateStr) {
    const parts = String(dateStr || "").split("-").map((n) => parseInt(n, 10));
    if (parts.length === 3 && !parts.some(isNaN)) {
      return new Date(parts[0], parts[1] - 1, parts[2]).getTime();
    }
    return Date.now();
  }

  // Card and EMI cost
  function renderCardEmiPanel() {
    const catalog = (window.SHOPSATHI_CATALOG || []).filter((p) => !p.isSponsored);
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>Which card costs least?</h3>
          <p>Product chuniye ya price likhiye. ShopSathi sabse sasta card batayega, aur "no-cost EMI" mein chhupe hue charge bhi dikhayega.</p>
          <div class="p2-form-row">
            <label for="p2OptCatalogPick">Fill the price from a product</label>
            <select id="p2OptCatalogPick" class="select-input">
              <option value="">I will type the price</option>
              ${catalog.map((p) => `<option value="${p.basePrice}">${escapeHtml(p.title.slice(0, 44))}, ₹${p.basePrice.toLocaleString("en-IN")}</option>`).join("")}
            </select>
          </div>
          <div class="p2-fields">
            <div class="p2-form-row">
              <label for="p2OptPrice">Price (₹)</label>
              <input type="number" id="p2OptPrice" class="text-input" value="16499" min="200" max="200000" step="100" />
            </div>
            <div class="p2-form-row">
              <label for="p2OptTenure">Pay in</label>
              <select id="p2OptTenure" class="select-input">
                <option value="0">Full payment</option>
                <option value="3" selected>3-month EMI</option>
                <option value="6">6-month EMI</option>
                <option value="9">9-month EMI</option>
              </select>
            </div>
          </div>
          <div class="p2-form-row">
            <div class="p2-field-label">Cards you have</div>
            <div class="p2-checks" id="p2CardCheckboxes">
              ${CARD_RULES.map((c, idx) => `<label><input type="checkbox" value="${c.id}" ${idx < 3 || c.id === "upi" ? "checked" : ""} /> ${c.name}</label>`).join("")}
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnRunCardOpt">Compare cards</button>
        </div>
        <div class="p2-card">
          <h3>Result</h3>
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
      out.innerHTML = `<p class="empty">Kam se kam ek card ya UPI chuniye.</p>`;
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
        note: eligible ? `${Math.round(rule.pct * 100)}% off, up to ₹${rule.maxOff.toLocaleString("en-IN")}` : `needs ₹${rule.minSpend.toLocaleString("en-IN")} or more`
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
        <div class="p2-note warn">
          <strong>The EMI is not really free.</strong>
          <p>Processing fee with GST ₹${procFeeWithGst}, and GST on the interest about ₹${gstOnInterest.toLocaleString("en-IN")}. That is <strong>₹${hiddenTotal.toLocaleString("en-IN")} extra</strong>, so you pay about ₹${monthlyEmi.toLocaleString("en-IN")} a month for ${months} months (₹${(best.net + hiddenTotal).toLocaleString("en-IN")} in all).</p>
        </div>
      `;
    }

    out.innerHTML = `
      <div class="p2-note good">
        <strong>${best.card}: ₹${best.net.toLocaleString("en-IN")}</strong>
        <p>Saves ₹${best.discount.toLocaleString("en-IN")} on ${best.stores}.</p>
      </div>
      ${emiHtml}
      ${combos.map((c) => `
        <div class="list-item">
          <div><strong>${c.card}</strong><p class="muted">${c.stores}. ${c.note}</p></div>
          <div class="p2-amount"><strong>₹${c.net.toLocaleString("en-IN")}</strong><p class="muted">₹${c.discount.toLocaleString("en-IN")} off</p></div>
        </div>
      `).join("")}
    `;
  }

  // Group order split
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
          <h3>Order together with friends</h3>
          <p>Hostel ke dost apne chhote order ek saath karein to ₹2,500 par 10% card discount mil sakta hai. ShopSathi har ek ka hissa nikaal deta hai.</p>
          <div class="p2-fields">
            <div class="p2-form-row"><label for="p2GrpMember">Name</label><input type="text" id="p2GrpMember" class="text-input" placeholder="Kabir" /></div>
            <div class="p2-form-row"><label for="p2GrpItem">Product</label><input type="text" id="p2GrpItem" class="text-input" placeholder="Polo T-shirt" /></div>
            <div class="p2-form-row"><label for="p2GrpPrice">Price (₹)</label><input type="number" id="p2GrpPrice" class="text-input" placeholder="499" min="50" /></div>
          </div>
          <div class="item-actions">
            <button type="button" class="btn-primary" id="btnAddGroupItem">Add</button>
            <button type="button" class="btn-ghost" id="btnResetGroup">Back to the sample</button>
          </div>
          <div id="p2GroupList"></div>
        </div>
        <div class="p2-card">
          <h3>Who pays how much</h3>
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
        <div><strong>${escapeHtml(x.member)}</strong><p class="muted">${escapeHtml(x.item)}, ₹${(x.price || 0).toLocaleString("en-IN")}</p></div>
        <button type="button" class="btn-ghost danger js-del-grp" data-id="${escapeHtml(x.id)}">Remove</button>
      </div>
    `).join("");

    const splits = items.map((x) => {
      const shareRatio = subtotal > 0 ? x.price / subtotal : 0;
      const memberDisc = Math.round(bankDiscount * shareRatio);
      const memberPay = Math.max(0, x.price - memberDisc);
      return Object.assign({}, x, { memberDisc, memberPay });
    });

    sumBox.innerHTML = `
      <div class="p2-note ${unlockedBankOffer ? "good" : ""}">
        ${unlockedBankOffer
          ? `<strong>10% card discount applies: ₹${bankDiscount.toLocaleString("en-IN")} off.</strong> One delivery also saves about ₹${shippingSaved}.`
          : `<strong>Add ₹${Math.max(0, 2500 - subtotal).toLocaleString("en-IN")} more</strong> to get the 10% card discount. Free delivery ${unlockedFreeShip ? "already applies" : "starts at ₹500"}.`}
        <div class="bar"><div style="width:${progressPct}%;"></div></div>
      </div>
      <p>₹${subtotal.toLocaleString("en-IN")} minus ₹${bankDiscount.toLocaleString("en-IN")} discount. <strong>Total to pay: ₹${finalTotal.toLocaleString("en-IN")}</strong></p>
      ${splits.map((s) => `
        <div class="list-item">
          <div><strong>${escapeHtml(s.member)}</strong><p class="muted">${escapeHtml(s.item)}</p></div>
          <div class="p2-amount"><strong>₹${s.memberPay.toLocaleString("en-IN")}</strong><p class="muted">₹${s.memberDisc.toLocaleString("en-IN")} off</p></div>
        </div>
      `).join("")}
      <div class="modal-foot"><button type="button" class="btn-ghost" id="btnCopyGroupWa">Copy for WhatsApp</button></div>
    `;

    const copyBtn = root.querySelector("#btnCopyGroupWa");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        const txt = "*ShopSathi group order*, total ₹" + finalTotal + " (saved ₹" + bankDiscount + ")\n" +
          splits.map((s) => `${s.member}: ₹${s.memberPay} (was ₹${s.price})`).join("\n") +
          "\n\nApna hissa UPI kar dena.";
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
        toast("Split copied for WhatsApp");
      });
    }
  }

  // Return tracker
  function getDefaultVault() {
    const today = new Date();
    const d5Ago = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 5).toLocaleDateString("en-CA");
    const d2Ago = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2).toLocaleDateString("en-CA");
    return [
      { id: "v1", title: "Puma Smashic White Sneakers", platform: "Flipkart", price: 1499, buyDate: d5Ago, returnDays: 7, warrantyMonths: 3, status: "active" },
      { id: "v2", title: "House of Pataudi Cotton Kurta", platform: "Myntra", price: 999, buyDate: d2Ago, returnDays: 14, warrantyMonths: 0, status: "active" }
    ];
  }

  function renderVaultPanel() {
    return `
      <div class="p2-grid-2">
        <div class="p2-card">
          <h3>Add something you bought</h3>
          <p>Return ki aakhri tareekh aur warranty yahan yaad rahegi. Sab isi browser mein save hota hai.</p>
          <div class="p2-form-row">
            <label for="p2VaultTitle">Product</label>
            <input type="text" id="p2VaultTitle" class="text-input" placeholder="Running shoes" />
          </div>
          <div class="p2-fields">
            <div class="p2-form-row">
              <label for="p2VaultPlatform">Store</label>
              <select id="p2VaultPlatform" class="select-input">
                ${["Amazon", "Flipkart", "Myntra", "Ajio", "Shopsy", "ONDC", "Other"].map((x) => `<option>${x}</option>`).join("")}
              </select>
            </div>
            <div class="p2-form-row">
              <label for="p2VaultPrice">Price (₹)</label>
              <input type="number" id="p2VaultPrice" class="text-input" value="1299" min="50" />
            </div>
            <div class="p2-form-row">
              <label for="p2VaultDate">Delivered on</label>
              <input type="date" id="p2VaultDate" class="text-input" value="${new Date().toLocaleDateString("en-CA")}" />
            </div>
            <div class="p2-form-row">
              <label for="p2VaultRet">Return within</label>
              <select id="p2VaultRet" class="select-input">
                <option value="7" selected>7 days</option>
                <option value="10">10 days</option>
                <option value="14">14 days</option>
                <option value="30">30 days</option>
              </select>
            </div>
            <div class="p2-form-row">
              <label for="p2VaultWar">Warranty</label>
              <select id="p2VaultWar" class="select-input">
                <option value="0">None</option>
                <option value="6">6 months</option>
                <option value="12" selected>12 months</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary" id="btnAddVaultOrder">Add</button>
        </div>
        <div class="p2-card">
          <h3>Your returns and warranties</h3>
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
      listBox.innerHTML = `<p class="empty">Abhi kuch nahi hai. Form se koi product add kijiye.</p>`;
      return;
    }

    listBox.innerHTML = orders.map((o) => {
      const startMs = parseLocalDateMs(o.buyDate);
      const deadlineMs = startMs + o.returnDays * 86400000;
      const daysLeft = Math.round((deadlineMs - todayStartMs) / 86400000);
      const pillClass = o.status === "kept" ? "p2-pill-green" : daysLeft <= 2 ? "p2-pill-rose" : daysLeft <= 5 ? "p2-pill-amber" : "p2-pill-green";
      const badgeTxt = o.status === "kept"
        ? "Kept"
        : daysLeft < 0
          ? "Return date is over"
          : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left to return`;
      const warText = o.warrantyMonths > 0
        ? `, ${o.warrantyMonths}-month warranty`
        : "";
      return `
        <div class="list-item">
          <div>
            <strong>${escapeHtml(o.title)}</strong> <span class="${pillClass}">${badgeTxt}</span>
            <p class="muted">₹${(o.price || 0).toLocaleString("en-IN")} from ${escapeHtml(o.platform)}, delivered ${escapeHtml(o.buyDate)}${warText}</p>
          </div>
          <div class="item-actions">
            ${o.status !== "kept" ? `<button type="button" class="btn-ghost js-keep-order" data-id="${escapeHtml(o.id)}">Keeping it</button>` : ""}
            <button type="button" class="btn-ghost danger js-del-vault" data-id="${escapeHtml(o.id)}">Remove</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function logOrder(order) {
    const list = loadJson(VAULT_KEY, getDefaultVault());
    const todayStr = new Date().toLocaleDateString("en-CA");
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
      <button type="button" class="p2-subtab ${activeSubTab === "cardemi" ? "active" : ""}" data-tab="cardemi">Card and EMI</button>
      <button type="button" class="p2-subtab ${activeSubTab === "groupbuy" ? "active" : ""}" data-tab="groupbuy">Group order</button>
      <button type="button" class="p2-subtab ${activeSubTab === "vault" ? "active" : ""}" data-tab="vault">Return tracker</button>
    `);

    root.insertAdjacentHTML("beforeend", `
      <div class="p2-panel ${activeSubTab === "cardemi" ? "active" : ""}" data-panel="cardemi">${renderCardEmiPanel()}</div>
      <div class="p2-panel ${activeSubTab === "groupbuy" ? "active" : ""}" data-panel="groupbuy">${renderGroupBuyPanel()}</div>
      <div class="p2-panel ${activeSubTab === "vault" ? "active" : ""}" data-panel="vault">${renderVaultPanel()}</div>
    `);

    // card and EMI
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

    // group order
    refreshGroupBuy(root);
    root.querySelector("#btnAddGroupItem").addEventListener("click", () => {
      const member = root.querySelector("#p2GrpMember").value.trim();
      const item = root.querySelector("#p2GrpItem").value.trim();
      const price = parseInt(root.querySelector("#p2GrpPrice").value, 10);
      if (!member || !item || !price) { toast("Please fill in name, product and price"); return; }
      const list = loadJson(GROUP_KEY, getDefaultGroupItems());
      list.push({ id: "g_" + Date.now(), member, item, price });
      saveJson(GROUP_KEY, list);
      root.querySelector("#p2GrpMember").value = "";
      root.querySelector("#p2GrpItem").value = "";
      root.querySelector("#p2GrpPrice").value = "";
      refreshGroupBuy(root);
      toast("Added for " + member);
    });
    root.querySelector("#btnResetGroup").addEventListener("click", () => {
      saveJson(GROUP_KEY, getDefaultGroupItems());
      refreshGroupBuy(root);
      toast("Sample is back");
    });
    root.querySelector("#p2GroupList").addEventListener("click", (e) => {
      const del = e.target.closest(".js-del-grp");
      if (!del) return;
      const list = loadJson(GROUP_KEY, getDefaultGroupItems()).filter((x) => x.id !== del.dataset.id);
      saveJson(GROUP_KEY, list);
      refreshGroupBuy(root);
    });

    // return tracker
    refreshVault(root);
    root.querySelector("#btnAddVaultOrder").addEventListener("click", () => {
      const title = root.querySelector("#p2VaultTitle").value.trim();
      const platform = root.querySelector("#p2VaultPlatform").value;
      const price = parseInt(root.querySelector("#p2VaultPrice").value, 10) || 999;
      const buyDate = root.querySelector("#p2VaultDate").value || new Date().toLocaleDateString("en-CA");
      const returnDays = parseInt(root.querySelector("#p2VaultRet").value, 10) || 7;
      const warrantyMonths = parseInt(root.querySelector("#p2VaultWar").value, 10) || 0;
      if (!title) { toast("Please type the product name"); return; }
      logOrder({ title, platform, price, buyDate, returnDays, warrantyMonths });
      root.querySelector("#p2VaultTitle").value = "";
      refreshVault(root);
      toast("Added to the return tracker");
    });
    root.querySelector("#p2VaultList").addEventListener("click", (e) => {
      const keep = e.target.closest(".js-keep-order");
      const del = e.target.closest(".js-del-vault");
      let list = loadJson(VAULT_KEY, getDefaultVault());
      if (keep) {
        list = list.map((x) => x.id === keep.dataset.id ? Object.assign({}, x, { status: "kept" }) : x);
        saveJson(VAULT_KEY, list);
        refreshVault(root);
        toast("Marked as kept");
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
