/**
 * MPN Perfumes — Renderização Pura da Interface
 */
(function (global) {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getHighlightLabel(product) {
    const h = product.highlights || [];
    if (h.includes("bestSellers")) return "Mais Vendido";
    if (h.includes("newArrivals")) return "Novidade";
    if (product.gender === "unissex") return "Unissex";
    if (product.category === "difusor") return "Casa";
    if (product.category === "sabonete") return "Banho";
    return product.gender === "feminino" ? "Feminino" : "Masculino";
  }

  function renderProductCard(product, isAdded) {
    const badgeLabel = getHighlightLabel(product);
    const isHighlightBadge =
      (product.highlights || []).includes("bestSellers") ||
      (product.highlights || []).includes("newArrivals");
    const price = global.MPN_STATE.getProductPrice(product);
    const priceHtml = price
      ? `<div class="product-price">${escapeHtml(price)}</div>`
      : "";

    return `
      <article class="product-card animate-in" data-slug="${escapeHtml(product.slug)}">
        <div class="product-pedestal" role="button" tabindex="0" data-open-modal="${escapeHtml(product.slug)}" aria-label="Ver detalhes de ${escapeHtml(product.name)}">
          <span class="product-badge ${isHighlightBadge ? "" : "product-badge--soft"}">${escapeHtml(badgeLabel)}</span>
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
        </div>
        <div class="product-body">
          <div class="product-meta-top">
            <span class="product-brand">${escapeHtml(product.brand)}</span>
            <span class="product-size">${escapeHtml(product.size)}</span>
          </div>
          <button type="button" class="product-title-btn" data-open-modal="${escapeHtml(product.slug)}">
            ${escapeHtml(product.name)}
          </button>
          <p class="product-family">${escapeHtml(product.olfactoryFamily)}</p>
          ${priceHtml}
          <div class="product-actions">
            <button type="button" class="btn-card-add ${isAdded ? "is-added" : ""}" data-add-bag="${escapeHtml(product.slug)}">
              ${isAdded ? "✓ Na Lista" : "+ Adicionar"}
            </button>
            <button type="button" class="btn-card-detail" data-open-modal="${escapeHtml(product.slug)}">
              Detalhes
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderHighlights() {
    const { state, getHighlights, isInBag } = global.MPN_STATE;
    const grid = document.getElementById("highlightsGrid");
    if (!grid) return;

    const items = getHighlights(state.highlightTab);
    grid.innerHTML = items.map((p) => renderProductCard(p, isInBag(p.slug))).join("");
  }

  function renderCategoryTabs() {
    const { state, getCategoryCounts } = global.MPN_STATE;
    const container = document.getElementById("categoryTabs");
    if (!container) return;

    const counts = getCategoryCounts();
    const tabs = [
      { key: "todos", label: "Tudo", count: counts.todos },
      { key: "masculino", label: "Masculinos", count: counts.masculino },
      { key: "feminino", label: "Femininos", count: counts.feminino },
      { key: "unissex", label: "Unissex", count: counts.unissex },
      { key: "difusor", label: "Difusores", count: counts.difusor },
      { key: "sabonete", label: "Sabonetes", count: counts.sabonete },
    ];

    container.innerHTML = tabs
      .map(
        (t) => `
          <button type="button" class="cat-pill ${state.filters.category === t.key ? "is-active" : ""}" data-filter-category="${t.key}">
            <span>${escapeHtml(t.label)}</span>
            <span class="cat-pill-count">(${t.count})</span>
          </button>
        `
      )
      .join("");
  }

  function renderOlfactoryChips() {
    const { state, OLFACTORY_FAMILIES } = global.MPN_STATE;
    const container = document.getElementById("olfactoryChips");
    if (!container) return;

    const chipsHtml = OLFACTORY_FAMILIES.map((family) => {
      const label = family === "todas" ? "Todas as notas" : family;
      const active = state.filters.olfactory === family ? "is-active" : "";
      return `<button type="button" class="olfactory-chip ${active}" data-filter-olfactory="${escapeHtml(family)}">${escapeHtml(label)}</button>`;
    }).join("");

    container.innerHTML = `<span class="olfactory-label">Família olfativa:</span>${chipsHtml}`;
  }

  function populateBrandSelect() {
    const { getUniqueBrands } = global.MPN_STATE;
    const select = document.getElementById("brandFilterSelect");
    if (!select) return;

    const brands = getUniqueBrands();
    const options = ['<option value="todas">Todas as marcas</option>'].concat(
      brands.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`)
    );
    select.innerHTML = options.join("");
  }

  function renderCatalog() {
    const {
      state,
      getFilteredProducts,
      isInBag,
      hasActiveFilters,
    } = global.MPN_STATE;

    const grid = document.getElementById("catalogGrid");
    const statusEl = document.getElementById("catalogResultStatus");
    const resetBtn = document.getElementById("resetFiltersBtn");
    const emptyState = document.getElementById("catalogEmptyState");
    const emptyWhatsappBtn = document.getElementById("emptyWhatsappBtn");
    const loadMoreWrap = document.getElementById("catalogLoadMoreWrap");
    const loadMoreBtn = document.getElementById("loadMoreBtn");
    const clearSearchBtn = document.getElementById("clearSearchBtn");

    if (!grid) return;

    const filtered = getFilteredProducts();
    const total = filtered.length;
    const visible = filtered.slice(0, state.visibleCount);

    if (clearSearchBtn) {
      clearSearchBtn.hidden = state.filters.search.trim() === "";
    }

    if (resetBtn) {
      resetBtn.hidden = !hasActiveFilters();
    }

    if (total === 0) {
      grid.innerHTML = "";
      if (emptyState) emptyState.hidden = false;
      if (loadMoreWrap) loadMoreWrap.hidden = true;
      if (statusEl) statusEl.textContent = "0 itens encontrados";
      if (emptyWhatsappBtn) {
        const term = state.filters.search.trim();
        const text = term
          ? `Olá! Procurei por "${term}" no catálogo da MPN Perfumes. Vocês trabalham com essa fragrância?`
          : undefined;
        emptyWhatsappBtn.href = global.MPN_WHATSAPP.buildGeneralWhatsAppUrl(text);
      }
      return;
    }

    if (emptyState) emptyState.hidden = true;
    grid.innerHTML = visible.map((p) => renderProductCard(p, isInBag(p.slug))).join("");

    if (statusEl) {
      statusEl.textContent = `Exibindo ${visible.length} de ${total} ${total === 1 ? "item" : "itens"}`;
    }

    if (loadMoreWrap && loadMoreBtn) {
      const remaining = total - visible.length;
      if (remaining > 0) {
        loadMoreWrap.hidden = false;
        loadMoreBtn.textContent = `Ver mais produtos (restam ${remaining})`;
      } else {
        loadMoreWrap.hidden = true;
      }
    }
  }

  function renderProductModal(slug) {
    const { productsBySlug, getRelatedProducts, isInBag } = global.MPN_STATE;
    const product = productsBySlug.get(slug);
    const contentEl = document.getElementById("productModalContent");
    if (!product || !contentEl) return;

    const inBag = isInBag(product.slug);
    const related = getRelatedProducts(product, 3);
    const waUrl = global.MPN_WHATSAPP.buildProductWhatsAppUrl(product);
    const price = global.MPN_STATE.getProductPrice(product);
    const priceHtml = price
      ? `<div class="modal-price">${escapeHtml(price)}</div>`
      : "";

    const tagsHtml = (product.olfactoryTags || [])
      .map((tag) => `<span class="meta-badge meta-badge--gold">${escapeHtml(tag)}</span>`)
      .join("");

    const descHtml = (product.description || [])
      .map((para) => `<p>${escapeHtml(para)}</p>`)
      .join("");

    const relatedHtml = related
      .map(
        (rel) => `
          <button type="button" class="related-card" data-open-modal="${escapeHtml(rel.slug)}">
            <img src="${escapeHtml(rel.image)}" alt="${escapeHtml(rel.name)}">
            <div>
              <div class="related-card-brand">${escapeHtml(rel.brand)}</div>
              <div class="related-card-name">${escapeHtml(rel.name)}</div>
            </div>
          </button>
        `
      )
      .join("");

    contentEl.innerHTML = `
      <div class="modal-body-grid">
        <div class="modal-photo-box">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
        </div>

        <div class="modal-info">
          <span class="modal-breadcrumb">Catálogo MPN / ${escapeHtml(product.categoryLabel)}</span>
          <span class="modal-brand">${escapeHtml(product.brand)}</span>
          <h2 class="modal-title" id="modalTitle">${escapeHtml(product.name)}</h2>
          <p class="modal-subtitle">${escapeHtml(product.subtitle || "")}</p>
          ${priceHtml}

          <div class="modal-meta-pills">
            <span class="meta-badge">Apresentação: ${escapeHtml(product.size)}</span>
            <span class="meta-badge">Família: ${escapeHtml(product.olfactoryFamily)}</span>
            ${tagsHtml}
          </div>

          <div class="modal-cta-row">
            <button type="button" class="btn btn-gold" data-modal-add-bag="${escapeHtml(product.slug)}">
              <span>${inBag ? "✓ Adicionado à Lista (+1)" : "+ Adicionar à Minha Lista"}</span>
            </button>
            <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
              <span>Consultar este item no WhatsApp</span>
            </a>
            <button type="button" class="btn btn-outline-dark btn-sm" data-copy-link="${escapeHtml(product.slug)}">
              <span>Copiar link</span>
            </button>
          </div>

          <div class="modal-description">
            ${descHtml}
          </div>

          <div class="modal-usage-box">
            <strong>Modo de usar</strong>
            <span>${escapeHtml(product.howToUse)}</span>
          </div>
        </div>
      </div>

      <div class="modal-related">
        <h3 class="modal-related-title">Você também pode gostar</h3>
        <div class="related-grid">${relatedHtml}</div>
      </div>
    `;
  }

  function renderBagDrawer() {
    const {
      state,
      getBagDetailedItems,
      getBagTotalCount,
    } = global.MPN_STATE;

    const items = getBagDetailedItems();
    const totalCount = getBagTotalCount();

    const headerCount = document.getElementById("headerBagCount");
    const floatingLabel = document.getElementById("floatingBagLabel");
    const subtitleEl = document.getElementById("bagDrawerSubtitle");
    const bodyEl = document.getElementById("bagDrawerBody");
    const footerEl = document.getElementById("bagDrawerFooter");
    const subtotalBox = document.getElementById("bagSubtotalBox");
    const sendBtn = document.getElementById("sendBagWhatsappBtn");

    if (headerCount) {
      headerCount.textContent = String(totalCount);
      headerCount.classList.toggle("is-empty", totalCount === 0);
    }

    if (floatingLabel) {
      floatingLabel.textContent =
        totalCount > 0 ? `Minha Lista (${totalCount})` : "Consultar Lista";
    }

    if (subtitleEl) {
      subtitleEl.textContent =
        totalCount === 0
          ? "Nenhum item selecionado"
          : `${totalCount} ${totalCount === 1 ? "item selecionado" : "itens selecionados"}`;
    }

    if (!bodyEl || !footerEl) return;

    if (items.length === 0) {
      footerEl.hidden = true;
      if (subtotalBox) subtotalBox.hidden = true;
      bodyEl.innerHTML = `
        <div class="bag-empty">
          <span class="bag-empty-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M6 8h12l-1 12H7L6 8z"/>
              <path d="M9 8V6a3 3 0 0 1 6 0v2"/>
            </svg>
          </span>
          <h3>Sua lista está vazia</h3>
          <p>Explore o catálogo e clique em "+ Adicionar" nas fragrâncias que deseja consultar valores.</p>
          <button type="button" class="btn btn-dark btn-sm" id="bagExploreBtn">Explorar Fragrâncias</button>
        </div>
      `;
      return;
    }

    let subtotal = 0;
    let pricedCount = 0;
    let unpricedCount = 0;

    footerEl.hidden = false;
    bodyEl.innerHTML = `
      <div class="bag-list">
        ${items
          .map(({ product, qty }) => {
            const price = global.MPN_STATE.getProductPrice(product);
            const numericPrice = global.MPN_STATE.parsePriceValue(price);
            if (numericPrice !== null) {
              subtotal += numericPrice * qty;
              pricedCount += 1;
            } else {
              unpricedCount += 1;
            }
            const priceHtml = price
              ? `<div class="bag-item-price">${escapeHtml(price)}</div>`
              : "";
            return `
              <div class="bag-item">
                <div class="bag-item-thumb">
                  <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
                </div>
                <div>
                  <div class="bag-item-brand">${escapeHtml(product.brand)} • ${escapeHtml(product.size)}</div>
                  <div class="bag-item-name">${escapeHtml(product.name)}</div>
                  ${priceHtml}
                  <div class="bag-item-controls">
                    <div class="qty-stepper" aria-label="Quantidade">
                      <button type="button" class="qty-btn" data-bag-dec="${escapeHtml(product.slug)}" aria-label="Diminuir quantidade">−</button>
                      <span class="qty-val">${qty}</span>
                      <button type="button" class="qty-btn" data-bag-inc="${escapeHtml(product.slug)}" aria-label="Aumentar quantidade">+</button>
                    </div>
                    <button type="button" class="bag-remove-btn" data-bag-remove="${escapeHtml(product.slug)}">Remover</button>
                  </div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    if (subtotalBox) {
      if (pricedCount > 0) {
        const label =
          unpricedCount > 0 ? "Subtotal (itens com valor)" : "Total estimado";
        subtotalBox.hidden = false;
        subtotalBox.innerHTML = `
          <span class="bag-subtotal-label">${label}</span>
          <strong class="bag-subtotal-value">${escapeHtml(global.MPN_STATE.formatCurrencyBRL(subtotal))}</strong>
        `;
      } else {
        subtotalBox.hidden = true;
        subtotalBox.innerHTML = "";
      }
    }

    if (sendBtn) {
      sendBtn.href = global.MPN_WHATSAPP.buildBagWhatsAppUrl(items, state.bagNote);
    }
  }

  function renderStaticConfig() {
    const { config, getCategoryCounts } = global.MPN_STATE;
    const counts = getCategoryCounts();

    const legalEl = document.getElementById("footerLegalNotice");
    const copyEl = document.getElementById("footerCopyright");
    if (legalEl && config.legalNotice) legalEl.textContent = config.legalNotice;
    if (copyEl && config.copyright) copyEl.textContent = config.copyright;

    const mapCounts = {
      navCountMasc: counts.masculino,
      navCountFem: counts.feminino,
      navCountUni: counts.unissex,
      navCountPerf: counts.perfume,
      statPerfumes: counts.perfume,
      universePerfCount: `${counts.perfume} fragrâncias`,
      universeDifCount: `${counts.difusor} aromas`,
      universeSabCount: `${counts.sabonete} fragrâncias`,
    };

    Object.entries(mapCounts).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    });

    const generalUrl = global.MPN_WHATSAPP.buildGeneralWhatsAppUrl();
    ["heroWhatsappCta", "essenceWhatsappBtn", "footerWhatsappLink", "mobileWhatsappBtn"].forEach(
      (id) => {
        const el = document.getElementById(id);
        if (el) el.href = generalUrl;
      }
    );
  }

  global.MPN_RENDER = {
    renderStaticConfig,
    renderHighlights,
    renderCategoryTabs,
    renderOlfactoryChips,
    populateBrandSelect,
    renderCatalog,
    renderProductModal,
    renderBagDrawer,
  };
})(window);
