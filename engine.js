// ShopSathi Intelligence Engine v2.6
// Real Algorithmic Stack:
// 1. Damerau-Levenshtein Fuzzy Typo-Tolerant Hinglish/English NLP Slot Parser
// 2. TF-IDF Cosine Similarity Semantic Relevance Scorer
// 3. TOPSIS Multi-Criteria Decision Making (MCDM) Product Ranking Engine
// 4. Bayesian Smoothed Quality + Wilson Confidence Rating Model
// 5. Statistical Z-Score Deal Anomaly + EWMA 7-Day Price Forecast + Buy-vs-Wait Gauge
// 6. Pareto Frontier (Skyline Query) Non-Dominated Deal Detector
// 7. 0/1 Multiple-Choice Knapsack DP Smart Multi-Store Budget Cart Optimizer

(typeof window !== "undefined" ? window : globalThis).ShopSathiEngine = (function () {
  const DEFAULT_WEIGHTS = {
    preference: 30,
    price: 20,
    quality: 20,
    delivery: 15,
    trust: 15
  };

  const CATEGORY_KEYWORDS = {
    backpack: ["laptop bag", "backpack", "bagpack", "college bag", "school bag", "safari", "wildcraft", "rucksack", "basta", "bag"],
    laptop: ["laptop", "notebook", "coding laptop", "lenovo", "ideapad", "asus", "vivobook", "acer", "aspire", "macbook"],
    mobile: ["mobile phone", "smartphone", "5g phone", "mobile", "phone", "5g", "redmi", "xiaomi", "samsung", "nothing", "cmf", "handset"],
    earbuds: ["earbuds", "earbud", "tws", "buds", "airpods", "headphone", "headphones", "headset", "earphone", "earphones", "anc", "oneplus", "realme", "boat"],
    kurta: ["kurta", "kurti", "ethnic", "festive", "anarkali", "traditional", "wedding", "diwali", "holi", "pataudi", "khadi", "shaadi"],
    sneakers: ["sneaker", "sneakers", "shoe", "shoes", "joota", "joote", "running", "jogger", "footwear", "puma", "nike", "campus", "red tape", "asian", "kicks"],
    jeans: ["jeans", "denims", "denim", "pant", "pants", "trouser", "trousers", "levis", "levi's", "roadster", "dnmx", "chinos"],
    tshirt: ["tshirt", "t-shirt", "t shirt", "tee", "tees", "polo", "oversized", "gym wear", "hrx", "bewakoof", "activewear", "hoodie"],
    watch: ["smartwatch", "smart watch", "watch", "ghadi", "analog", "noise", "fastrack", "amoled", "wristwatch"]
  };

  const COLOR_KEYWORDS = ["pastel", "green", "mint", "white", "black", "blue", "navy", "pink", "ivory", "grey", "beige", "sage", "indigo", "purple", "orange", "silver"];
  const BRAND_KEYWORDS = [
    "house of pataudi", "vastraa", "jaipur loom", "avaasa", "manyavar", "kalaniketan",
    "puma", "campus", "red tape", "asian", "nike",
    "roadster", "levi's", "levis", "dnmx",
    "hrx", "bewakoof", "symbol",
    "safari", "wildcraft",
    "noise", "fastrack", "boat",
    "redmi", "samsung", "cmf", "nothing", "oneplus", "realme", "asus", "lenovo", "acer"
  ];
  const PLATFORM_KEYWORDS = ["myntra", "flipkart", "amazon", "ajio", "shopsy", "ondc"];

  const CITY_TIER_MAP = {
    delhi: { tier: "tier1", label: "New Delhi (110001)" },
    mumbai: { tier: "tier1", label: "Mumbai (400001)" },
    bangalore: { tier: "tier1", label: "Bengaluru (560001)" },
    bengaluru: { tier: "tier1", label: "Bengaluru (560001)" },
    hyderabad: { tier: "tier1", label: "Hyderabad (500001)" },
    pune: { tier: "tier1", label: "Pune (411001)" },
    kolkata: { tier: "tier1", label: "Kolkata (700001)" },
    chennai: { tier: "tier1", label: "Chennai (600001)" },
    haridwar: { tier: "tier2", label: "Haridwar (249401)" },
    dehradun: { tier: "tier2", label: "Dehradun (248001)" },
    jaipur: { tier: "tier2", label: "Jaipur (302001)" },
    lucknow: { tier: "tier2", label: "Lucknow (226001)" },
    chandigarh: { tier: "tier2", label: "Chandigarh (160001)" },
    indore: { tier: "tier2", label: "Indore (452001)" },
    roorkee: { tier: "tier2", label: "Roorkee (247667)" },
    rishikesh: { tier: "tier2", label: "Rishikesh (249201)" }
  };

  // --- 1. Damerau-Levenshtein Fuzzy Edit Distance ---
  function editDistance(a, b) {
    const s = (a || "").toLowerCase();
    const t = (b || "").toLowerCase();
    const m = s.length;
    const n = t.length;
    if (!m) return n;
    if (!n) return m;
    const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) d[i][0] = i;
    for (let j = 0; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = s[i - 1] === t[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + cost);
        }
      }
    }
    return d[m][n];
  }

  function tokenize(text) {
    return (text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2);
  }

  function fuzzyContains(tokens, targetWord) {
    if (!targetWord) return false;
    const target = targetWord.toLowerCase();
    if (tokens.includes(target)) return true;
    const maxDist = target.length >= 6 ? 2 : target.length >= 4 ? 1 : 0;
    if (maxDist === 0) return false;
    return tokens.some((tok) => Math.abs(tok.length - target.length) <= maxDist && editDistance(tok, target) <= maxDist);
  }

  function resolvePincodeTier(pincodeOrCity) {
    if (!pincodeOrCity) return { tier: "tier2", label: "Haridwar (249401)" };
    const lower = String(pincodeOrCity).toLowerCase().trim();
    for (const [city, info] of Object.entries(CITY_TIER_MAP)) {
      if (lower.includes(city)) return info;
    }
    const pinMatch = lower.match(/\b(\d{6})\b/);
    if (pinMatch) {
      const pin = pinMatch[1];
      if (/^(11|40|56|50|60|70|41)/.test(pin)) return { tier: "tier1", label: `Metro (${pin})` };
      if (/^(24|30|22|16|45|38)/.test(pin)) return { tier: "tier2", label: `City (${pin})` };
      return { tier: "tier3", label: `Pincode ${pin}` };
    }
    return { tier: "tier2", label: pincodeOrCity };
  }

  // Normalize Indian formatted currency ("1,200" -> "1200", "50k" -> "50000", "1.5k" -> "1500")
  function normalizePriceText(str) {
    return (str || "")
      .replace(/(\d),(\d{2,3})/g, "$1$2")
      .replace(/(\d),(\d{2,3})/g, "$1$2")
      .replace(/\b(\d+(?:\.\d+)?)\s*k\b/gi, (_, num) => String(Math.round(parseFloat(num) * 1000)));
  }

  function parseUserQuery(rawQuery, savedPrefs = {}) {
    const raw = rawQuery || "";
    const q = raw.toLowerCase();
    const qNorm = normalizePriceText(q);
    const tokens = tokenize(q);
    const slots = {
      raw,
      tokens,
      category: null,
      maxPrice: null,
      minPrice: null,
      size: null,
      colors: [],
      brands: [],
      platforms: [],
      fabricHint: null,
      genderHint: null,
      maxDeliveryDays: null,
      easyReturnOnly: false,
      urgentMode: false,
      budgetMode: false,
      fuzzyCorrected: [],
      location: savedPrefs.location || "Haridwar (249401)",
      locationTier: resolvePincodeTier(savedPrefs.location || "Haridwar (249401)").tier
    };

    // 1. Exact + Fuzzy Category Detection
    for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
      if (words.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(q))) {
        slots.category = cat;
        break;
      }
    }
    if (!slots.category) {
      for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
        if (words.some((w) => q.includes(w))) {
          slots.category = cat;
          break;
        }
      }
    }
    if (!slots.category && tokens.length) {
      for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
        const matched = words.find((w) => !w.includes(" ") && fuzzyContains(tokens, w));
        if (matched) {
          slots.category = cat;
          slots.fuzzyCorrected.push(matched);
          break;
        }
      }
    }

    // 2. Budget extraction (Range + Max, Hinglish + English, supports ₹1,200 & 50k)
    const rangeMatch = qNorm.match(/(?:rs\.?|₹)?\s*(\d{3,6})\s*(?:to|se|-)\s*(?:rs\.?|₹)?\s*(\d{3,6})/i);
    if (rangeMatch) {
      slots.minPrice = parseInt(rangeMatch[1], 10);
      slots.maxPrice = parseInt(rangeMatch[2], 10);
    } else {
      const budgetPatterns = [
        /(?:under|below|less than|max|upto|up to|within)\s*(?:rs\.?|₹)?\s*(\d{3,6})\b/i,
        /(?:rs\.?|₹)\s*(\d{3,6})\s*(?:ke andar|se kam|tak|max|budget|under|mein|me)/i,
        /\b(\d{3,6})\s*(?:rs|rupees|inr)?\s*(?:ke andar|se kam|tak|budget)\b/i,
        /budget\s*(?:of|is|hai)?\s*(?:rs\.?|₹)?\s*(\d{3,6})\b/i,
        /(?:rs\.?|₹)\s*(\d{3,6})\b/i
      ];
      for (const regex of budgetPatterns) {
        const m = qNorm.match(regex);
        if (m && m[1]) {
          const val = parseInt(m[1], 10);
          if (val >= 200 && val <= 200000) {
            slots.maxPrice = val;
            break;
          }
        }
      }
      // Fallback: standalone 3-5 digit price token (not a 6-digit pincode, not RAM/Hz/mAh/display spec)
      if (!slots.maxPrice) {
        const bareMatches = [...qNorm.matchAll(/\b(\d{3,5})\b(?!\s*(?:gb|tb|hz|mp|mah|mm|w|db|h|l|d|din|day|days|gen|uk|in|cm))/gi)];
        for (const m of bareMatches) {
          const val = parseInt(m[1], 10);
          if (val >= 350 && val <= 150000) {
            slots.maxPrice = val;
            break;
          }
        }
      }
    }
    if (/(sasta|cheapest|budget|kam daam|lowest price|affordable|steal)/.test(q)) {
      slots.budgetMode = true;
    }

    // 3. Size extraction
    const apparelSize = q.match(/\bsize\s*(xs|s|m|l|xl|xxl|\d{1,2})\b/i) || q.match(/\b(xs|xxl|xl)\b/i) || q.match(/\buk\s*(\d{1,2})\b/i);
    if (apparelSize && apparelSize[1]) {
      slots.size = apparelSize[1].toUpperCase();
    }

    // 4. Colors, Brands & Platforms (with fuzzy color fallback)
    slots.colors = COLOR_KEYWORDS.filter((c) => q.includes(c) || fuzzyContains(tokens, c));
    slots.brands = BRAND_KEYWORDS.filter((b) => q.includes(b) || (!b.includes(" ") && fuzzyContains(tokens, b)));
    slots.platforms = PLATFORM_KEYWORDS.filter((p) => q.includes(p) || fuzzyContains(tokens, p));

    // 5. Fabric & Gender
    if (q.includes("pure cotton")) slots.fabricHint = "pure cotton";
    else if (q.includes("cotton") || fuzzyContains(tokens, "cotton")) slots.fabricHint = "cotton";
    else if (q.includes("mesh") || q.includes("running")) slots.fabricHint = "mesh";

    if (/\b(women|womens|woman|ladies|girl|kurti|anarkali)\b/.test(q)) slots.genderHint = "women";
    else if (/\b(men|mens|man|boys|bhai)\b/.test(q) && !q.includes("women")) slots.genderHint = "men";

    // 6. Delivery urgency & days
    const daysMatch = q.match(/(\d)\s*(?:din|day|days)/i);
    if (daysMatch && daysMatch[1]) {
      slots.maxDeliveryDays = parseInt(daysMatch[1], 10);
      if (slots.maxDeliveryDays <= 3) slots.urgentMode = true;
    }
    if (/(urgent|jaldi|fast|kal tak|tomorrow|friday tak|weekend tak|express)/.test(q)) {
      slots.urgentMode = true;
      if (!slots.maxDeliveryDays) slots.maxDeliveryDays = 3;
    }

    // 7. Return policy
    if (/(easy return|return easy|free return|return policy|returnable|safe refund)/.test(q)) {
      slots.easyReturnOnly = true;
    }

    // 8. Location / Pincode
    const pinMatch = q.match(/\b(\d{6})\b/);
    if (pinMatch) {
      const resolved = resolvePincodeTier(pinMatch[1]);
      slots.location = resolved.label;
      slots.locationTier = resolved.tier;
    } else {
      for (const [city, info] of Object.entries(CITY_TIER_MAP)) {
        if (q.includes(city)) {
          slots.location = info.label;
          slots.locationTier = info.tier;
          break;
        }
      }
    }

    return slots;
  }

  function getBankDiscount(product, bankCard = "none") {
    const baseEff = getEffectivePrice(product);
    if (!bankCard || bankCard === "none") return 0;
    if (bankCard === "upi") return Math.round(baseEff * 0.05);
    if (bankCard === "hdfc" && ["Myntra", "Flipkart", "Ajio"].includes(product.platform)) return Math.min(1500, Math.round(baseEff * 0.10));
    if (bankCard === "axis" && ["Flipkart", "Myntra", "Shopsy"].includes(product.platform)) return Math.round(baseEff * 0.05);
    if (bankCard === "icici" && product.platform === "Amazon") return Math.round(baseEff * 0.05);
    return 0;
  }

  function getEffectivePrice(product, bankCard = "none") {
    const base = Math.max(0, product.basePrice + (product.shippingFee || 0) - (product.couponDiscount || 0));
    if (!bankCard || bankCard === "none") return base;
    if (bankCard === "upi") return Math.max(0, base - Math.round(base * 0.05));
    if (bankCard === "hdfc" && ["Myntra", "Flipkart", "Ajio"].includes(product.platform)) return Math.max(0, base - Math.min(1500, Math.round(base * 0.10)));
    if (bankCard === "axis" && ["Flipkart", "Myntra", "Shopsy"].includes(product.platform)) return Math.max(0, base - Math.round(base * 0.05));
    if (bankCard === "icici" && product.platform === "Amazon") return Math.max(0, base - Math.round(base * 0.05));
    return base;
  }

  function getDeliveryDays(product, tier = "tier2") {
    return (product.deliveryDaysByTier && product.deliveryDaysByTier[tier]) || 3;
  }

  // --- 2. TF-IDF Cosine Similarity ---
  function computeTfIdfMap(catalog, queryTokens) {
    const scores = {};
    if (!queryTokens || !queryTokens.length) return scores;
    const docs = catalog.map((p) => ({
      id: p.id,
      tokens: tokenize(`${p.title} ${p.brand} ${p.category} ${p.subCategory} ${p.fabric} ${p.color} ${(p.styleTags || []).join(" ")} ${p.reviewSummary}`)
    }));
    const N = docs.length || 1;
    const df = {};
    docs.forEach((doc) => {
      new Set(doc.tokens).forEach((t) => { df[t] = (df[t] || 0) + 1; });
    });

    const idf = (t) => Math.log((N + 1) / ((df[t] || 0) + 1)) + 1;
    const qVec = {};
    queryTokens.forEach((t) => { qVec[t] = (qVec[t] || 0) + idf(t); });
    const qNorm = Math.sqrt(Object.values(qVec).reduce((s, v) => s + v * v, 0)) || 1;

    docs.forEach((doc) => {
      const dVec = {};
      doc.tokens.forEach((t) => { dVec[t] = (dVec[t] || 0) + idf(t); });
      const dNorm = Math.sqrt(Object.values(dVec).reduce((s, v) => s + v * v, 0)) || 1;
      let dot = 0;
      for (const [qt, qv] of Object.entries(qVec)) {
        if (dVec[qt]) {
          dot += qv * dVec[qt];
        } else {
          const fuzzyHit = doc.tokens.find((dt) => dt.length >= 4 && Math.abs(dt.length - qt.length) <= 1 && editDistance(dt, qt) === 1);
          if (fuzzyHit && dVec[fuzzyHit]) dot += qv * dVec[fuzzyHit] * 0.72;
        }
      }
      scores[doc.id] = Math.min(1, dot / (qNorm * dNorm));
    });
    return scores;
  }

  // --- 3. Statistical Price Intelligence: Z-Score + EWMA 7-Day Forecast + Buy-vs-Wait Gauge ---
  function getPriceInsight(product) {
    const hist = product.priceHistory60d && product.priceHistory60d.length ? product.priceHistory60d : [product.basePrice];
    const minPrice = Math.min(...hist);
    const maxPrice = Math.max(...hist);
    const mean = hist.reduce((a, b) => a + b, 0) / hist.length;
    const avgPrice = Math.round(mean);
    const variance = hist.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / hist.length;
    const stdDev = Math.sqrt(variance) || 1;
    const current = product.basePrice;
    const zScore = Number(((current - mean) / stdDev).toFixed(2));

    const alpha = 0.45;
    let ewma = hist[0];
    for (let i = 1; i < hist.length; i++) {
      ewma = alpha * hist[i] + (1 - alpha) * ewma;
    }
    const recentSlope = hist.length >= 2 ? (hist[hist.length - 1] - hist[hist.length - 2]) * 0.35 : 0;
    const predicted7d = Math.max(Math.round(minPrice * 0.96), Math.round(ewma + recentSlope));

    const rangePosition = maxPrice > minPrice ? (maxPrice - current) / (maxPrice - minPrice) : 0.7;
    let buyConfidence = Math.round(50 + rangePosition * 38 - zScore * 10 + (predicted7d > current ? 8 : -6));
    buyConfidence = Math.max(18, Math.min(98, buyConfidence));

    const mrpInflationPct = Math.round(((product.mrp - avgPrice) / Math.max(1, product.mrp)) * 100);
    const isInflatedMrp = mrpInflationPct > 45;

    let verdict, tone, badgeLabel;
    if (current <= minPrice * 1.03 || zScore <= -0.8) {
      verdict = "Buy now, the price is near its 60-day low";
      tone = "good";
      badgeLabel = "Buy now";
    } else if (buyConfidence >= 65) {
      verdict = "Fair price, below the 60-day average";
      tone = "neutral";
      badgeLabel = "Good deal";
    } else {
      verdict = `Wait about 7 days or set an alert (60-day low was ₹${minPrice.toLocaleString("en-IN")})`;
      tone = "wait";
      badgeLabel = "Better to wait";
    }

    return {
      verdict,
      tone,
      badgeLabel,
      minPrice,
      maxPrice,
      avgPrice,
      stdDev: Math.round(stdDev),
      zScore,
      ewma: Math.round(ewma),
      predicted7d,
      buyConfidence,
      isInflatedMrp,
      mrpInflationPct
    };
  }

  // --- 4. Bayesian Smoothed Quality + Wilson Lower Bound ---
  function computeBayesianQuality(rating, reviewCount) {
    const C = 180;
    const m = 4.05;
    const bayesian = (reviewCount * rating + C * m) / (reviewCount + C);
    const p = Math.max(0.05, Math.min(0.99, (rating - 1) / 4));
    const n = Math.max(1, reviewCount);
    const z = 1.645;
    const wilson = (p + (z * z) / (2 * n) - z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / (1 + (z * z) / n);
    return {
      bayesianRating: Number(bayesian.toFixed(2)),
      wilsonScore: Math.round(wilson * 100),
      normalized: Math.max(0.2, Math.min(1, (bayesian - 3.2) / 1.5))
    };
  }

  function computeDynamicWeights(slots, customWeights) {
    if (customWeights) {
      const sum = Object.values(customWeights).reduce((a, b) => a + b, 0) || 100;
      return {
        preference: (customWeights.preference / sum) * 100,
        price: (customWeights.price / sum) * 100,
        quality: (customWeights.quality / sum) * 100,
        delivery: (customWeights.delivery / sum) * 100,
        trust: (customWeights.trust / sum) * 100,
        modeLabel: "Ranked by your own weights"
      };
    }
    if (slots.urgentMode) {
      return { preference: 24, price: 14, quality: 16, delivery: 34, trust: 12, modeLabel: "Ranked for fast delivery" };
    }
    if (slots.budgetMode) {
      return { preference: 22, price: 36, quality: 18, delivery: 12, trust: 12, modeLabel: "Ranked for low price" };
    }
    return { ...DEFAULT_WEIGHTS, modeLabel: "Balanced ranking" };
  }

  // --- 5. Pareto Frontier (Skyline Query) Detector ---
  function markParetoFrontier(items) {
    return items.map((a) => {
      const dominated = items.some((b) =>
        b.id !== a.id &&
        b.effectivePrice <= a.effectivePrice &&
        b.bayesianRating >= a.bayesianRating &&
        b.deliveryDays <= a.deliveryDays &&
        (b.effectivePrice < a.effectivePrice || b.bayesianRating > a.bayesianRating || b.deliveryDays < a.deliveryDays)
      );
      return { ...a, isParetoOptimal: !dominated };
    });
  }

  // --- 6. TOPSIS Multi-Criteria Decision Making (MCDM) Ranking ---
  function rankProducts(catalog, slots, activeFilters = {}, customWeights = null) {
    const weights = computeDynamicWeights(slots, customWeights);
    const tier = slots.locationTier || "tier2";
    const bankCard = activeFilters.bankCard || "none";
    const tfidfScores = computeTfIdfMap(catalog, slots.tokens || []);
    const textFilter = (activeFilters.searchText || "").trim().toLowerCase();

    const groupPlatforms = {};
    catalog.forEach((p) => {
      if (!groupPlatforms[p.groupId]) groupPlatforms[p.groupId] = [];
      groupPlatforms[p.groupId].push({
        platform: p.platform,
        effectivePrice: getEffectivePrice(p, bankCard),
        id: p.id
      });
    });

    const filtered = catalog.filter((p) => {
      const targetCat = activeFilters.category && activeFilters.category !== "all" ? activeFilters.category : slots.category;
      if (targetCat && p.category !== targetCat) return false;
      if (p.rating < 3.5 && p.reviewCount >= 20) return false;

      if (textFilter) {
        const hay = `${p.title} ${p.brand} ${p.category} ${p.fabric} ${p.color} ${p.platform} ${(p.styleTags || []).join(" ")}`.toLowerCase();
        const terms = textFilter.split(/\s+/).filter(Boolean);
        if (!terms.every((t) => hay.includes(t))) return false;
      }

      const allowedPlatforms = activeFilters.platforms && activeFilters.platforms.length > 0
        ? activeFilters.platforms
        : (slots.platforms && slots.platforms.length > 0 ? slots.platforms : null);
      if (allowedPlatforms && !allowedPlatforms.includes(p.platform.toLowerCase())) return false;

      if ((activeFilters.easyReturnOnly || slots.easyReturnOnly) && p.returnType !== "Easy Free Return") return false;
      if (activeFilters.pureCottonOnly && !p.fabric.toLowerCase().includes("100%") && !p.fabric.toLowerCase().includes("pure cotton")) return false;

      const eff = getEffectivePrice(p, bankCard);
      const maxBudget = activeFilters.maxPrice || slots.maxPrice;
      if (maxBudget && eff > maxBudget * 1.15 && !p.isSponsored) return false;
      if (slots.minPrice && eff < slots.minPrice * 0.85 && !p.isSponsored) return false;
      if (slots.size && p.sizes && !p.sizes.includes("Free Size") && !p.sizes.some((s) => s.toUpperCase() === slots.size || s.toUpperCase().includes(slots.size))) return false;

      return true;
    });

    const organicPrices = filtered.filter((p) => !p.isSponsored).map((p) => getEffectivePrice(p, bankCard));
    const fallbackPrices = filtered.map((p) => getEffectivePrice(p, bankCard));
    const effectivePrices = organicPrices.length ? organicPrices : fallbackPrices;
    const minEff = effectivePrices.length ? Math.min(...effectivePrices) : 500;
    const maxEff = effectivePrices.length ? Math.max(...effectivePrices) : 3000;

    // Build Raw Feature Matrix for TOPSIS
    const enriched = filtered.map((p) => {
      const eff = getEffectivePrice(p, bankCard);
      const bankDiscount = getBankDiscount(p, bankCard);
      const eta = getDeliveryDays(p, tier);
      const qModel = computeBayesianQuality(p.rating, p.reviewCount);
      const tfidf = tfidfScores[p.id] || 0;

      // 1. Preference Match (TF-IDF + Proportional Slot Match)
      let prefScore = 0.48 + tfidf * 0.28;
      const hay = `${p.title} ${p.brand} ${p.fabric} ${p.color} ${(p.styleTags || []).join(" ")}`.toLowerCase();
      if (slots.colors && slots.colors.length) {
        const matchedColors = slots.colors.filter((c) => hay.includes(c)).length;
        if (matchedColors > 0) prefScore += 0.10 + 0.12 * (matchedColors / slots.colors.length);
        else prefScore -= 0.14;
      }
      if (slots.brands && slots.brands.length) {
        prefScore += slots.brands.some((b) => p.brand.toLowerCase().includes(b)) ? 0.22 : -0.08;
      }
      if (slots.fabricHint) {
        if (hay.includes(slots.fabricHint)) {
          prefScore += 0.12;
          if (slots.fabricHint === "cotton" && (hay.includes("100%") || hay.includes("pure cotton"))) prefScore += 0.08;
        } else {
          prefScore -= 0.12;
        }
      }
      if (slots.genderHint) {
        if ((p.styleTags || []).includes(slots.genderHint) || (p.styleTags || []).includes("unisex")) prefScore += 0.08;
        else prefScore -= 0.16;
      }
      prefScore = Math.max(0.15, Math.min(1, prefScore));

      // 2. Price Efficiency (steeper curve in budgetMode, fair within-budget curve in balanced mode)
      const targetMax = activeFilters.maxPrice || slots.maxPrice;
      const priceSlope = slots.budgetMode ? 0.78 : (targetMax ? 0.45 : 0.65);
      let priceScore = maxEff === minEff ? 0.85 : 1 - ((eff - minEff) / (maxEff - minEff)) * priceSlope;
      if (targetMax && eff <= targetMax) priceScore = Math.min(1, priceScore + 0.08);
      if (targetMax && eff > targetMax) priceScore = Math.max(0.15, priceScore - 0.35);

      // 3. Quality Score (Bayesian + Wilson)
      const qualityScore = qModel.normalized;

      // 4. Delivery Speed Score
      let deliveryScore = Math.max(0.2, 1 - (eta - 1) * 0.16);
      if (slots.maxDeliveryDays && eta <= slots.maxDeliveryDays) deliveryScore = Math.min(1, deliveryScore + 0.15);
      if (slots.maxDeliveryDays && eta > slots.maxDeliveryDays) deliveryScore = Math.max(0.1, deliveryScore - 0.35);

      // 5. Seller & Return Trust Score
      let trustScore = p.trustLevel === "High" ? 0.84 : p.trustLevel === "Medium" ? 0.62 : 0.35;
      if (p.returnType === "Easy Free Return") trustScore += 0.11;
      if (p.returnDays >= 14) trustScore += 0.05;
      trustScore = Math.min(1, trustScore);

      return {
        product: p,
        eff,
        bankDiscount,
        eta,
        qModel,
        tfidf: Math.round(tfidf * 100),
        vec: [prefScore, priceScore, qualityScore, deliveryScore, trustScore]
      };
    });

    const wArr = [
      weights.preference / 100,
      weights.price / 100,
      weights.quality / 100,
      weights.delivery / 100,
      weights.trust / 100
    ];

    const colNorms = [0, 1, 2, 3, 4].map((j) => {
      const sq = enriched.reduce((sum, r) => sum + r.vec[j] * r.vec[j], 0);
      return Math.sqrt(sq) || 1;
    });

    const weightedMatrix = enriched.map((r) => r.vec.map((v, j) => (v / colNorms[j]) * wArr[j]));

    const idealPos = [0, 1, 2, 3, 4].map((j) =>
      weightedMatrix.length > 1
        ? Math.max(...weightedMatrix.map((row) => row[j]))
        : (1 / colNorms[j]) * wArr[j]
    );
    const idealNeg = [0, 1, 2, 3, 4].map((j) =>
      weightedMatrix.length > 1
        ? Math.min(...weightedMatrix.map((row) => row[j]))
        : (0.15 / colNorms[j]) * wArr[j]
    );

    const scored = enriched.map((r, idx) => {
      const row = weightedMatrix[idx];
      let dPos = 0;
      let dNeg = 0;
      for (let j = 0; j < 5; j++) {
        dPos += Math.pow(row[j] - idealPos[j], 2);
        dNeg += Math.pow(row[j] - idealNeg[j], 2);
      }
      dPos = Math.sqrt(dPos);
      dNeg = Math.sqrt(dNeg);
      const topsisCloseness = (dPos + dNeg) > 0 ? dNeg / (dPos + dNeg) : 0.75;

      const linearAbs = r.vec.reduce((s, v, j) => s + v * wArr[j], 0);
      const composite = Math.round((topsisCloseness * 0.55 + linearAbs * 0.45) * 100);

      const p = r.product;
      const reasons = [];
      if (r.vec[0] >= 0.82) reasons.push("close match to your search");
      if (r.eff <= minEff * 1.1) reasons.push("among the lowest prices");
      if (r.eta <= 2) reasons.push(`${r.eta}-day delivery`);
      else if (slots.maxDeliveryDays && r.eta <= slots.maxDeliveryDays) reasons.push(`${r.eta}-day delivery`);
      if (p.returnDays >= 10 && p.returnType === "Easy Free Return") reasons.push(`${p.returnDays}-day free returns`);
      if (p.trustLevel === "High") reasons.push(p.sellerBadge);

      const siblings = (groupPlatforms[p.groupId] || []).filter((s) => s.id !== p.id);

      return {
        ...p,
        effectivePrice: r.eff,
        bankDiscount: r.bankDiscount,
        deliveryDays: r.eta,
        bayesianRating: r.qModel.bayesianRating,
        wilsonConfidence: r.qModel.wilsonScore,
        tfidfScore: r.tfidf,
        topsisCloseness: Number(topsisCloseness.toFixed(3)),
        matchScore: Math.max(45, Math.min(99, composite)),
        scoreBreakdown: {
          preference: Math.round(r.vec[0] * 100),
          price: Math.round(r.vec[1] * 100),
          quality: Math.round(r.vec[2] * 100),
          delivery: Math.round(r.vec[3] * 100),
          trust: Math.round(r.vec[4] * 100)
        },
        rationale: reasons.slice(0, 3).join(", ") || "balanced on all five points",
        priceInsight: getPriceInsight(p),
        siblings
      };
    });

    const organic = markParetoFrontier(scored.filter((p) => !p.isSponsored));
    const sponsored = scored.filter((p) => p.isSponsored).map((p) => ({ ...p, isParetoOptimal: false }));

    const sortBy = activeFilters.sortBy || "match";
    organic.sort((a, b) => {
      if (sortBy === "price_asc") return a.effectivePrice - b.effectivePrice || b.matchScore - a.matchScore;
      if (sortBy === "delivery_asc") return a.deliveryDays - b.deliveryDays || b.matchScore - a.matchScore;
      if (sortBy === "rating_desc") return b.bayesianRating - a.bayesianRating || b.reviewCount - a.reviewCount;
      if (sortBy === "deal_score") return b.priceInsight.buyConfidence - a.priceInsight.buyConfidence || b.matchScore - a.matchScore;
      return b.matchScore - a.matchScore || b.topsisCloseness - a.topsisCloseness;
    });

    return {
      organic,
      sponsored: sponsored.slice(0, 1),
      weights,
      slots,
      paretoCount: organic.filter((p) => p.isParetoOptimal).length
    };
  }

  // --- 7. 0/1 Knapsack Dynamic Programming Smart Budget Cart Optimizer ---
  function optimizeBudgetCart(catalog, budget, options = {}) {
    const step = budget > 15000 ? 250 : 50;
    const cap = Math.max(0, Math.floor(budget / step));
    const neutralSlots = parseUserQuery("", { location: options.location || (options.slots && options.slots.location) || "Haridwar (249401)" });
    const ranked = rankProducts(
      catalog,
      neutralSlots,
      { bankCard: options.bankCard || "none" },
      options.customWeights || null
    ).organic;

    const allowedCats = Array.isArray(options.categories) && options.categories.length ? options.categories : null;

    const byCat = {};
    ranked.forEach((p) => {
      if (allowedCats && !allowedCats.includes(p.category)) return;
      if (!byCat[p.category]) byCat[p.category] = [];
      if (byCat[p.category].length < 3) byCat[p.category].push(p);
    });
    const categories = Object.keys(byCat);
    if (!categories.length || cap <= 0) {
      return { items: [], totalCost: 0, totalMrp: 0, totalSavings: 0, totalScore: 0, remaining: budget };
    }

    let dp = Array.from({ length: cap + 1 }, () => ({ val: 0, picks: [] }));
    for (const cat of categories) {
      const next = dp.map((cell) => ({ val: cell.val, picks: [...cell.picks] }));
      for (const item of byCat[cat]) {
        const cost = options.priceFn ? options.priceFn(item) : item.effectivePrice;
        const w = Math.ceil(cost / step);
        if (w > cap) continue;
        const savingsRatio = (item.mrp - cost) / Math.max(1, item.mrp);
        const itemVal = item.matchScore + Math.round(savingsRatio * 25) + (item.isParetoOptimal ? 8 : 0);
        for (let c = w; c <= cap; c++) {
          const candVal = dp[c - w].val + itemVal;
          if (candVal > next[c].val) {
            next[c] = { val: candVal, picks: [...dp[c - w].picks, item] };
          }
        }
      }
      dp = next;
    }

    const best = dp.reduce((a, b) => (b.val > a.val ? b : a), dp[0]);
    const totalCost = best.picks.reduce((s, p) => s + (options.priceFn ? options.priceFn(p) : p.effectivePrice), 0);
    const totalMrp = best.picks.reduce((s, p) => s + p.mrp, 0);
    return {
      items: best.picks,
      totalCost,
      totalMrp,
      totalSavings: Math.max(0, totalMrp - totalCost),
      totalScore: best.val,
      remaining: Math.max(0, budget - totalCost)
    };
  }

  function matchSharedLink(catalog, rawInput, location = "Haridwar (249401)") {
    const cleaned = (rawInput || "").replace(/https?:\/\/[^/]+/i, " ").replace(/[-_/+?=&]/g, " ");
    const detectedPlatform = PLATFORM_KEYWORDS.find((p) => (rawInput || "").toLowerCase().includes(p)) ||
      ((rawInput || "").toLowerCase().includes("meesho") ? "Meesho" : "External Store");
    const slots = parseUserQuery(cleaned, { location });
    const ranked = rankProducts(catalog, slots);
    return {
      sourcePlatform: detectedPlatform.charAt(0).toUpperCase() + detectedPlatform.slice(1),
      extractedTerms: cleaned.trim().slice(0, 80),
      alternatives: ranked.organic.slice(0, 3),
      slots
    };
  }

  return {
    DEFAULT_WEIGHTS,
    parseUserQuery,
    rankProducts,
    optimizeBudgetCart,
    getEffectivePrice,
    getBankDiscount,
    getDeliveryDays,
    getPriceInsight,
    analyzePriceHistory: getPriceInsight,
    computeBayesianQuality,
    resolvePincodeTier,
    matchSharedLink
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = (typeof window !== "undefined" ? window : globalThis).ShopSathiEngine;
}
