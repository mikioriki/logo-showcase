(() => {
  "use strict";

  const logos = Array.isArray(window.LOGOS) ? window.LOGOS : [];
  const collections = Array.isArray(window.LOGO_COLLECTIONS) ? window.LOGO_COLLECTIONS : [];
  const collectionById = new Map(collections.map((collection) => [collection.id, collection]));
  const logoById = new Map(logos.map((logo) => [logo.id, logo]));

  const grid = document.getElementById("logo-grid");
  const cards = Array.from(document.querySelectorAll(".logo-card"));
  const search = document.getElementById("logo-search");
  const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
  const resultsCount = document.getElementById("results-count");
  const emptyState = document.getElementById("empty-state");
  const resetButton = document.getElementById("reset-filters");

  const modal = document.getElementById("logo-modal");
  const dialog = modal.querySelector(".modal__dialog");
  const modalClose = document.getElementById("modal-close");
  const modalPrev = document.getElementById("modal-prev");
  const modalNext = document.getElementById("modal-next");
  const modalPosition = document.getElementById("modal-position");
  const modalImage = document.getElementById("modal-image");
  const modalCollection = document.getElementById("modal-collection");
  const modalTitle = document.getElementById("modal-title");
  const modalDimensions = document.getElementById("modal-dimensions");
  const modalDescription = document.getElementById("modal-description");
  const modalUsage = document.getElementById("modal-usage");
  const modalSvg = document.getElementById("modal-svg");
  const modalPng = document.getElementById("modal-png");

  const state = { collection: "all", query: "" };
  let visibleLogos = logos.slice();
  let currentIndex = 0;
  let lastTrigger = null;
  let savedBodyPadding = "";
  let savedBodyOverflow = "";

  function normalize(value) {
    return String(value || "").toLocaleLowerCase("ru-RU").trim();
  }

  function searchableText(logo) {
    const collection = collectionById.get(logo.collection);
    return normalize([
      logo.name,
      logo.file,
      logo.summary,
      logo.description,
      logo.usage,
      collection ? collection.name : "",
      collection ? collection.tab : ""
    ].join(" "));
  }

  function updateGallery() {
    const query = normalize(state.query);
    visibleLogos = logos.filter((logo) => {
      const inCollection = state.collection === "all" || logo.collection === state.collection;
      return inCollection && (!query || searchableText(logo).includes(query));
    });

    const visibleIds = new Set(visibleLogos.map((logo) => logo.id));
    cards.forEach((card) => {
      card.hidden = !visibleIds.has(card.dataset.logoId);
    });

    grid.hidden = visibleLogos.length === 0;
    emptyState.hidden = visibleLogos.length !== 0;
    resultsCount.textContent = `Показано ${visibleLogos.length} из ${logos.length}`;

    filterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.filter === state.collection));
    });
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.collection = button.dataset.filter;
      updateGallery();
    });
  });

  search.addEventListener("input", () => {
    state.query = search.value;
    updateGallery();
  });

  search.addEventListener("search", () => {
    state.query = search.value;
    updateGallery();
  });

  resetButton.addEventListener("click", () => {
    state.collection = "all";
    state.query = "";
    search.value = "";
    updateGallery();
    const allButton = filterButtons.find((button) => button.dataset.filter === "all");
    if (allButton) allButton.focus();
  });

  function assetPath(logo, extension) {
    return `assets/${logo.collection}/${logo.file}.${extension}`;
  }

  function populateModal() {
    const logo = visibleLogos[currentIndex];
    if (!logo) return;
    const collection = collectionById.get(logo.collection);
    const isWide = logo.format === "wide";

    modalPosition.textContent = `${currentIndex + 1} из ${visibleLogos.length}`;
    modalCollection.textContent = collection ? collection.name : logo.collection;
    modalTitle.textContent = logo.name;
    modalDimensions.textContent = isWide
      ? "Горизонтальный wordmark · SVG 1200 × 360 · PNG 1200 × 360"
      : "Квадратный знак · SVG 512 × 512 · PNG 512 × 512";
    modalDescription.textContent = logo.description;
    modalUsage.textContent = logo.usage;

    modalImage.classList.toggle("is-wide", isWide);
    modalImage.width = isWide ? 1200 : 512;
    modalImage.height = isWide ? 360 : 512;
    modalImage.alt = `${logo.name} — ${collection ? collection.name : "логотип студии"}`;
    modalImage.src = assetPath(logo, "svg");

    modalSvg.href = assetPath(logo, "svg");
    modalSvg.setAttribute("download", `${logo.file}.svg`);
    modalPng.href = assetPath(logo, "png");
    modalPng.setAttribute("download", `${logo.file}.png`);

    const single = visibleLogos.length <= 1;
    modalPrev.disabled = single;
    modalNext.disabled = single;
  }

  function lockScroll() {
    savedBodyPadding = document.body.style.paddingRight;
    savedBodyOverflow = document.body.style.overflow;
    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    if (scrollbarWidth) document.body.style.paddingRight = `${scrollbarWidth}px`;
    document.body.style.overflow = "hidden";
    document.body.classList.add("modal-open");
  }

  function unlockScroll() {
    document.body.classList.remove("modal-open");
    document.body.style.overflow = savedBodyOverflow;
    document.body.style.paddingRight = savedBodyPadding;
  }

  function openModal(id, trigger) {
    const index = visibleLogos.findIndex((logo) => logo.id === id);
    if (index < 0 || !logoById.has(id)) return;
    currentIndex = index;
    lastTrigger = trigger;
    populateModal();
    lockScroll();
    modal.hidden = false;
    requestAnimationFrame(() => modalClose.focus({ preventScroll: true }));
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    unlockScroll();
    modalImage.removeAttribute("src");
    if (lastTrigger && lastTrigger.isConnected) {
      lastTrigger.focus({ preventScroll: true });
    }
    lastTrigger = null;
  }

  function showPrevious() {
    if (visibleLogos.length <= 1) return;
    currentIndex = (currentIndex - 1 + visibleLogos.length) % visibleLogos.length;
    populateModal();
  }

  function showNext() {
    if (visibleLogos.length <= 1) return;
    currentIndex = (currentIndex + 1) % visibleLogos.length;
    populateModal();
  }

  grid.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-open-logo]");
    if (!trigger) return;
    event.preventDefault();
    openModal(trigger.dataset.openLogo, trigger);
  });

  modalClose.addEventListener("click", closeModal);
  modal.querySelector("[data-close-modal]").addEventListener("click", closeModal);
  modalPrev.addEventListener("click", showPrevious);
  modalNext.addEventListener("click", showNext);

  function focusableElements() {
    return Array.from(dialog.querySelectorAll(
      "a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])"
    )).filter((element) => {
      const style = window.getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    });
  }

  document.addEventListener("keydown", (event) => {
    if (modal.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (!event.altKey && !event.ctrlKey && !event.metaKey) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showPrevious();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        showNext();
        return;
      }
    }

    if (event.key !== "Tab") return;
    const focusable = focusableElements();
    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !dialog.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  updateGallery();
})();
