/**
 * MPN Perfumes — Gerador de Links e Mensagens Pré-preenchidas para WhatsApp
 */
(function (global) {
  function getNumber() {
    const cfg = (global.MPN_STATE && global.MPN_STATE.config) || {};
    return cfg.whatsappNumber || "5521964259508";
  }

  function buildUrl(message) {
    const base = `https://wa.me/${getNumber()}`;
    if (!message) return base;
    return `${base}?text=${encodeURIComponent(message)}`;
  }

  function buildGeneralWhatsAppUrl(customText) {
    const msg =
      customText ||
      "Olá! Visitei o catálogo da MPN Perfumes e gostaria de conhecer os valores e receber uma recomendação de fragrância.";
    return buildUrl(msg);
  }

  function buildProductWhatsAppUrl(product) {
    if (!product) return buildGeneralWhatsAppUrl();
    const lines = [
      "Olá! Tenho interesse neste item do catálogo da MPN Perfumes:",
      "",
      `• *${product.name}* (${product.size})`,
      `• Categoria: ${product.categoryLabel}`,
      `• Referência: ${product.brand}`,
      "",
      "Poderia me informar os valores e a disponibilidade?",
    ];
    return buildUrl(lines.join("\n"));
  }

  function buildBagWhatsAppUrl(bagItems, note) {
    if (!bagItems || bagItems.length === 0) {
      return buildGeneralWhatsAppUrl();
    }

    const lines = [
      "Olá! Montei esta lista no catálogo da *MPN Perfumes* e gostaria de consultar valores e disponibilidade:",
      "",
    ];

    bagItems.forEach(({ product, qty }, index) => {
      lines.push(
        `${index + 1}. *${qty}x ${product.name}* (${product.size}) — ${product.brand}`
      );
    });

    const trimmedNote = String(note || "").trim();
    if (trimmedNote) {
      lines.push("", `Observação: ${trimmedNote}`);
    }

    lines.push("", "Aguardo seu retorno. Obrigado!");
    return buildUrl(lines.join("\n"));
  }

  global.MPN_WHATSAPP = {
    buildGeneralWhatsAppUrl,
    buildProductWhatsAppUrl,
    buildBagWhatsAppUrl,
  };
})(window);
