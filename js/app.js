/**
 * MPN Perfumes — Orquestração de Eventos, Modais, Drawers e Deep-Linking
 */
(function (global) {
  const { state } = global.MPN_STATE;
  const R = global.MPN_RENDER;

  let toastTimer = null;
  let searchTimer = null;

  function showToast(message) {
    const toast = document.getElementById("uiToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  function syncBackdrop() {
    const backdrop = document.getElementById("uiBackdrop");
    const modalOpen = document.getElementById("productModal")?.classList.contains("is-open");
    const bagOpen = document.getElementById("bagDrawer")?.classList.contains("is-open");
    const mobileOpen = document.getElementById("mobileDrawer")?.classList.contains("is-open");
    const anyOpen = Boolean(modalOpen || bagOpen || mobileOpen);
    if (backdrop) {
      backdrop.classList.toggle("is-open", anyOpen);
      backdrop.setAttribute("aria-hidden", String(!anyOpen));
    }
    document.body.classList.toggle("no-scroll", anyOpen);
  }

  function openModal(slug) {
    if (!global.MPN_STATE.productsBySlug.has(slug)) return;
    closeMobileMenu();
    closeBagDrawer();
    state.activeModalSlug = slug;
    R.renderProductModal(slug);

    const modal = document.getElementById("productModal");
    const panel = document.getElementById("productModalPanel");
    if (modal) {
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
    }
    if (panel) panel.scrollTop = 0;
    syncBackdrop();
  }

  function closeModal() {
    const modal = document.getElementById("productModal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    state.activeModalSlug = null;
    syncBackdrop();
  }

  function openBagDrawer() {
    closeMobileMenu();
    closeModal();
    R.renderBagDrawer();
    const drawer = document.getElementById("bagDrawer");
    if (drawer) {
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
    }
    syncBackdrop();
  }

  function closeBagDrawer() {
    const drawer = document.getElementById("bagDrawer");
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    syncBackdrop();
  }

  function openMobileMenu() {
    closeModal();
    closeBagDrawer();
    const drawer = document.getElementById("mobileDrawer");
    const btn = document.getElementById("openMobileMenuBtn");
    if (drawer) {
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
    }
    if (btn) btn.setAttribute("aria-expanded", "true");
    syncBackdrop();
  }

  function closeMobileMenu() {
    const drawer = document.getElementById("mobileDrawer");
    const btn = document.getElementById("openMobileMenuBtn");
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    if (btn) btn.setAttribute("aria-expanded", "false");
    syncBackdrop();
  }

  function jumpToCategory(category) {
    state.filters.category = category;
    state.visibleCount = 16;
    R.renderCategoryTabs();
    R.renderCatalog();
    const section = document.getElementById("catalogo");
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function refreshAllProductViews() {
    R.renderHighlights();
    R.renderCatalog();
    R.renderBagDrawer();
    if (state.activeModalSlug) {
      R.renderProductModal(state.activeModalSlug);
    }
  }

  function handleResetAllFilters() {
    global.MPN_STATE.resetFilters();
    const searchInput = document.getElementById("catalogSearchInput");
    const brandSelect = document.getElementById("brandFilterSelect");
    const sortSelect = document.getElementById("sortSelect");
    if (searchInput) searchInput.value = "";
    if (brandSelect) brandSelect.value = "todas";
    if (sortSelect) sortSelect.value = "destaque";
    R.renderCategoryTabs();
    R.renderOlfactoryChips();
    R.renderCatalog();
  }

  function bindGlobalClicks() {
    document.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      // Fechar mobile se marcado
      if (target.closest("[data-close-mobile]")) {
        closeMobileMenu();
      }

      // Abrir modal de produto
      const modalTrigger = target.closest("[data-open-modal]");
      if (modalTrigger) {
        const slug = modalTrigger.getAttribute("data-open-modal");
        if (slug) openModal(slug);
        return;
      }

      // Adicionar à sacola (card ou modal)
      const addTrigger = target.closest("[data-add-bag], [data-modal-add-bag]");
      if (addTrigger) {
        const slug =
          addTrigger.getAttribute("data-add-bag") ||
          addTrigger.getAttribute("data-modal-add-bag");
        if (slug && global.MPN_STATE.addToBag(slug)) {
          const prod = global.MPN_STATE.productsBySlug.get(slug);
          refreshAllProductViews();
          showToast(`"${prod ? prod.name : "Item"}" adicionado à sua lista.`);
        }
        return;
      }

      // Copiar link direto do produto
      const copyBtn = target.closest("[data-copy-link]");
      if (copyBtn) {
        const slug = copyBtn.getAttribute("data-copy-link");
        const url = `${global.location.origin}${global.location.pathname}?produto=${encodeURIComponent(slug)}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(
            () => showToast("Link do produto copiado!"),
            () => showToast("Não foi possível copiar automaticamente.")
          );
        } else {
          showToast("Copie o endereço da barra do navegador.");
        }
        return;
      }

      // Saltar para categoria (header dropdown, categorias, footer, menu mobile)
      const jumpBtn = target.closest("[data-jump-category]");
      if (jumpBtn) {
        const cat = jumpBtn.getAttribute("data-jump-category");
        if (cat) jumpToCategory(cat);
        return;
      }

      // Abas de Destaques
      const highlightTabBtn = target.closest("[data-highlight-tab]");
      if (highlightTabBtn) {
        const tabKey = highlightTabBtn.getAttribute("data-highlight-tab");
        if (tabKey) {
          state.highlightTab = tabKey;
          document.querySelectorAll("[data-highlight-tab]").forEach((btn) => {
            const active = btn.getAttribute("data-highlight-tab") === tabKey;
            btn.classList.toggle("is-active", active);
            btn.setAttribute("aria-selected", String(active));
          });
          R.renderHighlights();
        }
        return;
      }

      // Filtros de Categoria
      const catBtn = target.closest("[data-filter-category]");
      if (catBtn) {
        const cat = catBtn.getAttribute("data-filter-category");
        if (cat) {
          state.filters.category = cat;
          state.visibleCount = 16;
          R.renderCategoryTabs();
          R.renderCatalog();
        }
        return;
      }

      // Chips de Família Olfativa
      const olfBtn = target.closest("[data-filter-olfactory]");
      if (olfBtn) {
        const fam = olfBtn.getAttribute("data-filter-olfactory");
        if (fam) {
          state.filters.olfactory = fam;
          state.visibleCount = 16;
          R.renderOlfactoryChips();
          R.renderCatalog();
        }
        return;
      }

      // Controles da Sacola
      const incBtn = target.closest("[data-bag-inc]");
      if (incBtn) {
        global.MPN_STATE.updateBagQty(incBtn.getAttribute("data-bag-inc"), 1);
        refreshAllProductViews();
        return;
      }

      const decBtn = target.closest("[data-bag-dec]");
      if (decBtn) {
        global.MPN_STATE.updateBagQty(decBtn.getAttribute("data-bag-dec"), -1);
        refreshAllProductViews();
        return;
      }

      const remBtn = target.closest("[data-bag-remove]");
      if (remBtn) {
        global.MPN_STATE.removeFromBag(remBtn.getAttribute("data-bag-remove"));
        refreshAllProductViews();
        return;
      }

      if (target.closest("#bagExploreBtn")) {
        closeBagDrawer();
        document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
      }
    });

    // Teclado no pedestal do card
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeModal();
        closeBagDrawer();
        closeMobileMenu();
        return;
      }
      if (
        (event.key === "Enter" || event.key === " ") &&
        event.target instanceof Element &&
        event.target.matches(".product-pedestal[data-open-modal]")
      ) {
        event.preventDefault();
        openModal(event.target.getAttribute("data-open-modal"));
      }
    });
  }

  function bindControls() {
    document.getElementById("openBagBtn")?.addEventListener("click", openBagDrawer);
    document.getElementById("floatingBagBtn")?.addEventListener("click", openBagDrawer);
    document.getElementById("essenceOpenBagBtn")?.addEventListener("click", openBagDrawer);
    document.getElementById("footerOpenBagBtn")?.addEventListener("click", openBagDrawer);
    document.getElementById("closeBagBtn")?.addEventListener("click", closeBagDrawer);

    document.getElementById("closeModalBtn")?.addEventListener("click", closeModal);
    document.getElementById("productModal")?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) closeModal();
    });

    document.getElementById("openMobileMenuBtn")?.addEventListener("click", openMobileMenu);
    document.getElementById("closeMobileMenuBtn")?.addEventListener("click", closeMobileMenu);

    document.getElementById("uiBackdrop")?.addEventListener("click", () => {
      closeModal();
      closeBagDrawer();
      closeMobileMenu();
    });

    // Accordion mobile
    const mobToggle = document.getElementById("mobilePerfumesToggle");
    const mobSub = document.getElementById("mobilePerfumesSub");
    mobToggle?.addEventListener("click", () => {
      const expanded = mobToggle.getAttribute("aria-expanded") === "true";
      mobToggle.setAttribute("aria-expanded", String(!expanded));
      if (mobSub) mobSub.hidden = expanded;
    });

    // Buscar
    document.getElementById("focusSearchBtn")?.addEventListener("click", () => {
      const input = document.getElementById("catalogSearchInput");
      document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
      if (input) {
        global.setTimeout(() => input.focus(), 320);
      }
    });

    const searchInput = document.getElementById("catalogSearchInput");
    searchInput?.addEventListener("input", () => {
      global.clearTimeout(searchTimer);
      searchTimer = global.setTimeout(() => {
        state.filters.search = searchInput.value;
        state.visibleCount = 16;
        R.renderCatalog();
      }, 140);
    });

    document.getElementById("clearSearchBtn")?.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      state.filters.search = "";
      state.visibleCount = 16;
      R.renderCatalog();
      searchInput?.focus();
    });

    document.getElementById("brandFilterSelect")?.addEventListener("change", (e) => {
      state.filters.brand = e.target.value;
      state.visibleCount = 16;
      R.renderCatalog();
    });

    document.getElementById("sortSelect")?.addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      R.renderCatalog();
    });

    document.getElementById("resetFiltersBtn")?.addEventListener("click", handleResetAllFilters);
    document.getElementById("emptyResetBtn")?.addEventListener("click", handleResetAllFilters);

    document.getElementById("loadMoreBtn")?.addEventListener("click", () => {
      state.visibleCount += 16;
      R.renderCatalog();
    });

    document.getElementById("bagNoteInput")?.addEventListener("input", (e) => {
      state.bagNote = e.target.value;
      const sendBtn = document.getElementById("sendBagWhatsappBtn");
      if (sendBtn) {
        sendBtn.href = global.MPN_WHATSAPP.buildBagWhatsAppUrl(
          global.MPN_STATE.getBagDetailedItems(),
          state.bagNote
        );
      }
    });

    document.getElementById("clearBagBtn")?.addEventListener("click", () => {
      global.MPN_STATE.clearBag();
      refreshAllProductViews();
      showToast("Lista de consulta limpa.");
    });
  }

  function applyInitialDeepLink() {
    const params = new URLSearchParams(global.location.search);
    const produto = params.get("produto");
    const categoria = params.get("categoria");

    if (categoria) {
      jumpToCategory(categoria);
    }
    if (produto && global.MPN_STATE.productsBySlug.has(produto)) {
      openModal(produto);
    } else if (global.location.hash.startsWith("#produto=")) {
      const slug = decodeURIComponent(global.location.hash.replace("#produto=", ""));
      if (global.MPN_STATE.productsBySlug.has(slug)) {
        openModal(slug);
      }
    }
  }

  function init() {
    R.renderStaticConfig();
    R.populateBrandSelect();
    R.renderCategoryTabs();
    R.renderOlfactoryChips();
    R.renderHighlights();
    R.renderCatalog();
    R.renderBagDrawer();
    bindGlobalClicks();
    bindControls();
    applyInitialDeepLink();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
