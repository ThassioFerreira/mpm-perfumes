/**
 * MPN Perfumes — Gerenciamento de Estado, Filtros e Sacola de Consulta
 */
(function (global) {
  const STORAGE_KEY = "mpn_consultation_bag_v1";
  const catalogData = global.MPN_CATALOG || { config: {}, products: [] };
  const products = catalogData.products || [];
  const config = catalogData.config || {};

  const productsBySlug = new Map(products.map((p) => [p.slug, p]));

  const OLFACTORY_FAMILIES = [
    "todas",
    "Amadeirado",
    "Aromático",
    "Cítrico",
    "Floral",
    "Oriental",
    "Doce / Gourmand",
    "Especiado",
    "Fresco",
  ];

  const state = {
    highlightTab: "bestSellers", // bestSellers | newArrivals | recommended
    filters: {
      category: "todos", // todos | perfume | masculino | feminino | unissex | difusor | sabonete
      olfactory: "todas",
      brand: "todas",
      search: "",
      sort: "destaque", // destaque | az | za
    },
    visibleCount: 16,
    bag: loadBag(),
    bagNote: "",
    activeModalSlug: null,
  };

  function loadBag() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && productsBySlug.has(item.slug))
        .map((item) => ({
          slug: item.slug,
          qty: Math.max(1, Math.min(99, Number(item.qty) || 1)),
        }));
    } catch (_) {
      return [];
    }
  }

  function saveBag() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.bag));
    } catch (_) {
      // Ignora caso localStorage esteja bloqueado
    }
  }

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function matchesCategory(product, category) {
    if (category === "todos") return true;
    if (category === "perfume") return product.category === "perfume";
    if (category === "difusor") return product.category === "difusor";
    if (category === "sabonete") return product.category === "sabonete";
    if (category === "masculino" || category === "feminino" || category === "unissex") {
      return (
        product.category === "perfume" &&
        Array.isArray(product.genders) &&
        product.genders.includes(category)
      );
    }
    return true;
  }

  function getCategoryCounts() {
    return {
      todos: products.length,
      perfume: products.filter((p) => p.category === "perfume").length,
      masculino: products.filter((p) => matchesCategory(p, "masculino")).length,
      feminino: products.filter((p) => matchesCategory(p, "feminino")).length,
      unissex: products.filter((p) => matchesCategory(p, "unissex")).length,
      difusor: products.filter((p) => p.category === "difusor").length,
      sabonete: products.filter((p) => p.category === "sabonete").length,
    };
  }

  function getUniqueBrands() {
    const set = new Set();
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  function getFilteredProducts() {
    const { category, olfactory, brand, search, sort } = state.filters;
    const query = normalizeText(search);

    const filtered = products.filter((p) => {
      if (!matchesCategory(p, category)) return false;
      if (olfactory !== "todas" && !(p.olfactoryTags || []).includes(olfactory)) {
        return false;
      }
      if (brand !== "todas" && p.brand !== brand) {
        return false;
      }
      if (query) {
        const haystack = normalizeText(
          [
            p.name,
            p.brand,
            p.subtitle,
            p.categoryLabel,
            p.olfactoryFamily,
            (p.olfactoryTags || []).join(" "),
            (p.description || []).join(" "),
          ].join(" ")
        );
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    if (sort === "az") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    }
    if (sort === "za") {
      return [...filtered].sort((a, b) => b.name.localeCompare(a.name, "pt-BR"));
    }

    // Ordem recomendada: destaques primeiro mantendo ordem original
    return [...filtered].sort((a, b) => {
      const aScore = (a.highlights || []).length > 0 ? 0 : 1;
      const bScore = (b.highlights || []).length > 0 ? 0 : 1;
      return aScore - bScore;
    });
  }

  function getHighlights(tabKey) {
    return products.filter((p) => (p.highlights || []).includes(tabKey));
  }

  function getRelatedProducts(product, limit = 3) {
    if (!product) return [];
    const targetTags = new Set(product.olfactoryTags || []);
    return products
      .filter((p) => p.slug !== product.slug)
      .map((p) => {
        let score = 0;
        if (p.category === product.category) score += 3;
        if (p.gender === product.gender) score += 2;
        if (p.brand === product.brand) score += 2;
        (p.olfactoryTags || []).forEach((tag) => {
          if (targetTags.has(tag)) score += 2;
        });
        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.product);
  }

  function addToBag(slug) {
    if (!productsBySlug.has(slug)) return false;
    const existing = state.bag.find((item) => item.slug === slug);
    if (existing) {
      existing.qty = Math.min(99, existing.qty + 1);
    } else {
      state.bag.push({ slug, qty: 1 });
    }
    saveBag();
    return true;
  }

  function updateBagQty(slug, delta) {
    const idx = state.bag.findIndex((item) => item.slug === slug);
    if (idx === -1) return;
    const nextQty = state.bag[idx].qty + delta;
    if (nextQty <= 0) {
      state.bag.splice(idx, 1);
    } else {
      state.bag[idx].qty = Math.min(99, nextQty);
    }
    saveBag();
  }

  function removeFromBag(slug) {
    state.bag = state.bag.filter((item) => item.slug !== slug);
    saveBag();
  }

  function clearBag() {
    state.bag = [];
    saveBag();
  }

  function getBagDetailedItems() {
    return state.bag
      .map((entry) => {
        const product = productsBySlug.get(entry.slug);
        return product ? { product, qty: entry.qty } : null;
      })
      .filter(Boolean);
  }

  function getBagTotalCount() {
    return state.bag.reduce((sum, item) => sum + item.qty, 0);
  }

  function isInBag(slug) {
    return state.bag.some((item) => item.slug === slug);
  }

  function hasActiveFilters() {
    const f = state.filters;
    return (
      f.category !== "todos" ||
      f.olfactory !== "todas" ||
      f.brand !== "todas" ||
      f.search.trim() !== "" ||
      f.sort !== "destaque"
    );
  }

  function formatCurrencyBRL(value) {
    return Number(value).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function parsePriceValue(priceInput) {
    if (typeof priceInput === "number" && Number.isFinite(priceInput)) {
      return priceInput > 0 ? priceInput : null;
    }
    const raw = String(priceInput || "").trim();
    if (!raw) return null;
    const cleaned = raw.replace(/[^\d.,-]/g, "");
    if (!cleaned) return null;
    let normalized = cleaned;
    if (cleaned.includes(",") && cleaned.includes(".")) {
      normalized = cleaned.replace(/\./g, "").replace(",", ".");
    } else if (cleaned.includes(",")) {
      normalized = cleaned.replace(",", ".");
    }
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  function getProductPrice(product) {
    if (!product) return "";
    const defaultPrices = (config && config.defaultPrices) || {};
    const raw =
      product.price !== undefined && product.price !== null && String(product.price).trim() !== ""
        ? product.price
        : defaultPrices[product.category];
    if (raw === undefined || raw === null) return "";
    const str = String(raw).trim();
    if (!str) return "";
    const numeric = parsePriceValue(raw);
    if (numeric !== null && /^(?:R\$)?\s*[\d.,]+$/i.test(str)) {
      return formatCurrencyBRL(numeric);
    }
    return str;
  }

  function resetFilters() {
    state.filters = {
      category: "todos",
      olfactory: "todas",
      brand: "todas",
      search: "",
      sort: "destaque",
    };
    state.visibleCount = 16;
  }

  global.MPN_STATE = {
    config,
    products,
    productsBySlug,
    OLFACTORY_FAMILIES,
    state,
    getCategoryCounts,
    getUniqueBrands,
    getFilteredProducts,
    getHighlights,
    getRelatedProducts,
    addToBag,
    updateBagQty,
    removeFromBag,
    clearBag,
    getBagDetailedItems,
    getBagTotalCount,
    isInBag,
    hasActiveFilters,
    resetFilters,
    getProductPrice,
    parsePriceValue,
    formatCurrencyBRL,
  };
})(window);
