/**
 * Guia Visual de Treinos 2.0 — Scripts otimizados (Low Ticket / Mobile-First)
 *
 * Configure abaixo os links reais do seu checkout (Kiwify, Hotmart, Eduzz, Stripe, etc.).
 */
const CHECKOUT_URLS = {
  essencial: "https://pay.cakto.com.br/59fpda9?utm_source=FB&utm_campaign={{campaign.name}}|{{campaign.id}}&utm_medium={{adset.name}}|{{adset.id}}&utm_content={{ad.name}}|{{ad.id}}&utm_term={{placement}}",
  premium: "https://pay.cakto.com.br/tjufypn?utm_source=FB&utm_campaign={{campaign.name}}|{{campaign.id}}&utm_medium={{adset.name}}|{{adset.id}}&utm_content={{ad.name}}|{{ad.id}}&utm_term={{placement}}",
  premiumDesconto: "https://pay.cakto.com.br/3446rhk?utm_source=FB&utm_campaign={{campaign.name}}|{{campaign.id}}&utm_medium={{adset.name}}|{{adset.id}}&utm_content={{ad.name}}|{{ad.id}}&utm_term={{placement}}"
};

/**
 * Repassa os parâmetros reais da URL atual (window.location.search) para os links da Cakto.
 * Quando já existem UTMs reais vindas do anúncio, substitui e remove chaves literais {{...}}.
 */
function buildCheckoutUrl(baseUrl) {
  if (!baseUrl) return "";
  try {
    const target = new URL(baseUrl);
    const incoming = new URLSearchParams(window.location.search);

    if (!incoming.toString()) {
      return target.toString();
    }

    let hasRealUtm = false;
    incoming.forEach((value, key) => {
      if (value && !/\{\{.*\}\}/.test(value)) {
        target.searchParams.set(key, value);
        if (key.toLowerCase().startsWith("utm_")) {
          hasRealUtm = true;
        }
      }
    });

    if (hasRealUtm) {
      Array.from(target.searchParams.keys()).forEach((key) => {
        const val = target.searchParams.get(key) || "";
        if (/\{\{.*\}\}/.test(val)) {
          target.searchParams.delete(key);
        }
      });
    }

    return target.toString();
  } catch {
    return baseUrl;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // 1. Ano dinâmico no rodapé
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // 2. Cronômetro Regressivo sincronizado com o fuso de Brasília (America/Sao_Paulo)
  // Conta até 23:59:59 do dia atual em Brasília e reinicia automaticamente à meia-noite.
  const timerEl = document.getElementById("brasilia-timer");
  if (timerEl) {
    const brTimeFormatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Sao_Paulo",
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    const pad = (n) => String(n).padStart(2, "0");

    const updateBrasiliaTimer = () => {
      const parts = brTimeFormatter.formatToParts(new Date());
      const hours = Number(parts.find((p) => p.type === "hour")?.value || 0) % 24;
      const minutes = Number(parts.find((p) => p.type === "minute")?.value || 0);
      const seconds = Number(parts.find((p) => p.type === "second")?.value || 0);

      const secondsElapsedToday = hours * 3600 + minutes * 60 + seconds;
      const totalDaySeconds = 24 * 3600 - 1; // 23:59:59
      let remaining = totalDaySeconds - secondsElapsedToday;
      if (remaining < 0) remaining = totalDaySeconds;

      const remH = Math.floor(remaining / 3600);
      const remM = Math.floor((remaining % 3600) / 60);
      const remS = remaining % 60;

      timerEl.textContent = `${pad(remH)}:${pad(remM)}:${pad(remS)}`;
    };

    updateBrasiliaTimer();
    setInterval(updateBrasiliaTimer, 1000);
  }

  // 3. Scroll Reveal leve via IntersectionObserver (Hero já inicia visível)
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-revealed"));
  }

  // 4. FAQ em Acordeão Exclusivo (apenas 1 resposta aberta por vez)
  const faqTriggers = document.querySelectorAll("#faq-accordion .faq-trigger");
  faqTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const wasOpen = trigger.getAttribute("aria-expanded") === "true";

      faqTriggers.forEach((btn) => {
        btn.setAttribute("aria-expanded", "false");
        const panel = document.getElementById(btn.getAttribute("aria-controls"));
        if (panel) panel.classList.remove("is-open");
      });

      if (!wasOpen) {
        trigger.setAttribute("aria-expanded", "true");
        const panel = document.getElementById(trigger.getAttribute("aria-controls"));
        if (panel) panel.classList.add("is-open");
      }
    });
  });

  // 5. Barra fixa mobile após rolar o Hero (esconde quando a seção de Planos está visível)
  const stickyBar = document.getElementById("mobile-sticky-cta");
  const heroSection = document.querySelector(".hero");
  const pricingSection = document.getElementById("planos");

  if (stickyBar && heroSection) {
    let ticking = false;
    const updateStickyBar = () => {
      const heroBottom = heroSection.getBoundingClientRect().bottom;
      const pricingRect = pricingSection ? pricingSection.getBoundingClientRect() : null;
      const inPricingView =
        pricingRect && pricingRect.top < window.innerHeight * 0.8 && pricingRect.bottom > 100;

      const show = heroBottom < 60 && !inPricingView;
      stickyBar.classList.toggle("is-visible", show);
      stickyBar.setAttribute("aria-hidden", String(!show));
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(updateStickyBar);
          ticking = true;
        }
      },
      { passive: true }
    );
    updateStickyBar();
  }

  // 6. Popup de Downgrade / Upsell acionado EXCLUSIVAMENTE no clique do Plano Básico
  const btnPlanoBasico = document.getElementById("btn-plano-basico");
  const upsellModal = document.getElementById("upsell-modal");
  const upsellClose = document.getElementById("upsell-close");

  const openUpsellModal = () => {
    if (!upsellModal) return;
    upsellModal.hidden = false;
    document.body.style.overflow = "hidden";
  };

  const closeUpsellModal = () => {
    if (!upsellModal) return;
    upsellModal.hidden = true;
    document.body.style.overflow = "";
  };

  if (btnPlanoBasico) {
    btnPlanoBasico.addEventListener("click", (event) => {
      event.preventDefault();
      openUpsellModal();
    });
  }

  if (upsellClose) {
    upsellClose.addEventListener("click", closeUpsellModal);
  }

  if (upsellModal) {
    upsellModal.addEventListener("click", (event) => {
      if (event.target === upsellModal) closeUpsellModal();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && upsellModal && !upsellModal.hidden) {
      closeUpsellModal();
    }
  });

  // 7. Tratamento dos links de checkout
  const toastEl = document.getElementById("checkout-toast");
  let toastTimeout;

  const checkoutLabels = {
    essencial: "Checkout do Plano Essencial (R$ 14,90)",
    premium: "Checkout do Plano Completo (R$ 27,90)",
    premiumDesconto: "Checkout do Plano Completo com Desconto (R$ 20,90)"
  };

  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.hidden = true;
    }, 4500);
  };

  document.querySelectorAll("[data-checkout]").forEach((link) => {
    const key = link.getAttribute("data-checkout");
    const baseUrl = CHECKOUT_URLS[key];

    if (baseUrl) {
      link.setAttribute("href", buildCheckoutUrl(baseUrl));
    }

    link.addEventListener("click", (event) => {
      const url = CHECKOUT_URLS[key];

      if (url) {
        link.setAttribute("href", buildCheckoutUrl(url));
        return; // Redireciona normalmente para o checkout real da Cakto
      }

      event.preventDefault();
      closeUpsellModal();
      showToast(
        `${checkoutLabels[key] || "Checkout"} pronto! Configure sua URL real em script.js (CHECKOUT_URLS.${key}).`
      );
    });
  });

  // 8. Mini-jogo das 3 Portas (Pré-landing interativa)
  const doorOverlay = document.getElementById("door-game-overlay");
  const doorsGrid = document.getElementById("doors-grid");
  const doorCards = Array.from(document.querySelectorAll("#doors-grid .door-card"));
  const doorResult = document.getElementById("door-result");
  const doorEnterBtn = document.getElementById("door-enter-btn");

  if (doorOverlay && doorsGrid && doorCards.length === 3) {
    let doorChosen = false;

    doorCards.forEach((card) => {
      card.addEventListener("click", () => {
        if (doorChosen) return;
        doorChosen = true;

        doorsGrid.classList.add("is-locked");

        const losingDiscounts = ["40% OFF", "55% OFF"];
        let loseIndex = 0;

        doorCards.forEach((other) => {
          const rewardEl = other.querySelector(".door-card__reward");
          other.disabled = true;

          if (other === card) {
            other.classList.add("is-winner");
            if (rewardEl) rewardEl.textContent = "85% OFF";
          } else {
            other.classList.add("is-loser");
            if (rewardEl) rewardEl.textContent = losingDiscounts[loseIndex++] || "40% OFF";
          }
        });

        if (doorResult) {
          doorResult.hidden = false;
        }
      });
    });

    if (doorEnterBtn) {
      doorEnterBtn.addEventListener("click", () => {
        doorOverlay.classList.add("is-closing");
        doorOverlay.style.pointerEvents = "none";
        document.body.classList.remove("door-game-open");
        document.body.style.overflowY = "auto";
        document.body.style.overflowX = "hidden";
        document.body.style.height = "auto";
        window.scrollTo(0, 0);

        setTimeout(() => {
          doorOverlay.classList.add("is-hidden");
          doorOverlay.remove();
        }, 420);
      });
    }
  }

  // 9. Rolagem suave direta para #planos (botões sem href para nunca recarregar ou alterar hash)
  document.querySelectorAll("[data-scroll-planos]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const planos = document.getElementById("planos");
      if (planos) {
        planos.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
});


