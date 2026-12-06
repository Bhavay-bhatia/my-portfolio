document.addEventListener("DOMContentLoaded", () => {
  // Defer Video Studio DOM rendering when embedded in hidden tab of index.html
  const videoPanel = document.getElementById("workspace-video");
  if (videoPanel && videoPanel.hasAttribute("hidden")) {
    return;
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  initYear();
  initMobileNav();
  initReveals(prefersReducedMotion);
  renderFilmStrip();
  renderFeaturedEdit();
  renderWorkflow();
  initComparisonSlider();
  initVideoModal();
});

window.initVideoStudioOnce = function() {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  renderFilmStrip();
  renderFeaturedEdit();
  renderWorkflow();
  initComparisonSlider();
  initVideoModal();
  initReveals(prefersReducedMotion);
};

function initYear() {
  const el = document.getElementById("studio-year");
  if (el) el.textContent = String(new Date().getFullYear());
}

function initMobileNav() {
  const toggle = document.querySelector(".mobile-toggle");
  const nav = document.getElementById("studio-nav");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

function initReveals(prefersReducedMotion) {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in-view"));
    return;
  }
  const obs = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );
  items.forEach((el) => obs.observe(el));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderFilmStrip() {
  const track = document.getElementById("filmstrip-track");
  const prevBtn = document.getElementById("strip-prev");
  const nextBtn = document.getElementById("strip-next");
  const data = window.VIDEO_EDITS_DATA || {};
  const edits = data.edits || [];
  if (!track || !edits.length) return;

  track.innerHTML = edits
    .map(
      (edit) => `
      <article class="film-card" data-edit-id="${escapeHtml(edit.id)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(edit.title)}">
        <div class="film-thumb">
          <img src="${escapeHtml(edit.thumbnail)}" alt="${escapeHtml(edit.title)}" loading="lazy" width="960" height="540" />
          <div class="film-play-overlay" aria-hidden="true">
            <span class="film-play-circle">▶</span>
          </div>
        </div>
        <div class="film-meta-body">
          <div class="film-top-row">
            <span>${escapeHtml(edit.code)} · ${escapeHtml(edit.tool)}</span>
            <span>${escapeHtml(edit.duration)}</span>
          </div>
          <h3>${escapeHtml(edit.title)}</h3>
          <p>${escapeHtml(edit.description)}</p>
        </div>
      </article>
    `
    )
    .join("");

  track.querySelectorAll(".film-card").forEach((card) => {
    const id = card.getAttribute("data-edit-id");
    const open = () => {
      const edit = edits.find((e) => e.id === id);
      if (edit) openVideoPlayer(edit, card);
    };
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      track.scrollBy({ left: -360, behavior: "smooth" });
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      track.scrollBy({ left: 360, behavior: "smooth" });
    });
  }
}

function renderFeaturedEdit() {
  const container = document.getElementById("featured-edit-root");
  const featured = (window.VIDEO_EDITS_DATA || {}).featuredEdit;
  if (!container || !featured) return;

  let mediaMarkup = `
    <img src="${escapeHtml(featured.thumbnail)}" alt="${escapeHtml(featured.title)}" width="960" height="540" />
    <div class="film-play-overlay" aria-hidden="true">
      <span class="film-play-circle">▶</span>
    </div>
  `;

  if (featured.videoSrc) {
    mediaMarkup = `<video src="${escapeHtml(featured.videoSrc)}" poster="${escapeHtml(featured.thumbnail)}" controls preload="metadata"></video>`;
  } else if (featured.embedUrl) {
    mediaMarkup = `<iframe src="${escapeHtml(featured.embedUrl)}" title="${escapeHtml(featured.title)}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  }

  container.innerHTML = `
    <div class="featured-player-box" id="featured-player-trigger" role="button" tabindex="0" aria-label="Open featured video player">
      ${mediaMarkup}
    </div>
    <div class="featured-details">
      <span class="cinema-kicker">${escapeHtml(featured.badge)}</span>
      <h3>${escapeHtml(featured.title)}</h3>
      <p>${escapeHtml(featured.description)}</p>
      <div class="detail-list">
        ${featured.details
          .map(
            (row) => `
            <div class="detail-row">
              <span>${escapeHtml(row.label)}</span>
              <strong>${escapeHtml(row.value)}</strong>
            </div>
          `
          )
          .join("")}
      </div>
      <div>
        <button type="button" id="open-featured-player-btn" class="btn-cinema">Open Player Overlay ▶</button>
      </div>
    </div>
  `;

  const openFeatured = () => openVideoPlayer(featured, document.getElementById("open-featured-player-btn"));
  const triggerBtn = document.getElementById("open-featured-player-btn");
  const playerBox = document.getElementById("featured-player-trigger");
  if (triggerBtn) triggerBtn.addEventListener("click", openFeatured);
  if (playerBox && !featured.videoSrc && !featured.embedUrl) {
    playerBox.addEventListener("click", openFeatured);
    playerBox.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openFeatured();
      }
    });
  }
}

function renderWorkflow() {
  const grid = document.getElementById("workflow-grid");
  const steps = (window.VIDEO_EDITS_DATA || {}).workflowSteps || [];
  if (!grid || !steps.length) return;

  grid.innerHTML = steps
    .map(
      (item, idx) => `
      <article class="workflow-step-card ${idx === 0 ? "active" : ""}" tabindex="0">
        <span class="workflow-step-num">${escapeHtml(item.step)}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary)}</p>
      </article>
    `
    )
    .join("");

  const cards = Array.from(grid.querySelectorAll(".workflow-step-card"));
  cards.forEach((card) => {
    const activate = () => {
      cards.forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
    };
    card.addEventListener("click", activate);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });
}

function initComparisonSlider() {
  const stage = document.getElementById("compare-stage");
  const afterLayer = document.getElementById("compare-after");
  const handle = document.getElementById("compare-handle");
  const range = document.getElementById("compare-range");
  const beforeImg = document.getElementById("compare-before-img");
  const afterImg = document.getElementById("compare-after-img");
  const noteEl = document.getElementById("compare-note");

  const comp = (window.VIDEO_EDITS_DATA || {}).comparison;
  if (comp && beforeImg && afterImg) {
    beforeImg.src = comp.beforeImage;
    beforeImg.alt = comp.beforeLabel;
    afterImg.src = comp.afterImage;
    afterImg.alt = comp.afterLabel;
    if (noteEl) noteEl.textContent = comp.note;
  }

  if (!stage || !afterLayer || !handle || !range) return;

  let dragging = false;

  function setPosition(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    afterLayer.style.clipPath = `inset(0 0 0 ${clamped}%)`;
    handle.style.left = `${clamped}%`;
    range.value = String(Math.round(clamped));
  }

  function updateFromClientX(clientX) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(pct);
  }

  stage.addEventListener("pointerdown", (e) => {
    dragging = true;
    updateFromClientX(e.clientX);
  });
  window.addEventListener("pointermove", (e) => {
    if (dragging) updateFromClientX(e.clientX);
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
  });

  range.addEventListener("input", () => {
    setPosition(Number(range.value));
  });

  setPosition(50);
}

let lastVideoTrigger = null;

function openVideoPlayer(item, triggerEl) {
  lastVideoTrigger = triggerEl || null;
  const modal = document.getElementById("video-modal");
  const titleEl = document.getElementById("video-modal-title");
  const kickerEl = document.getElementById("video-modal-kicker");
  const stageEl = document.getElementById("video-modal-stage");
  const descEl = document.getElementById("video-modal-desc");
  const noteEl = document.getElementById("video-modal-note");
  if (!modal || !titleEl || !stageEl) return;

  if (kickerEl) kickerEl.textContent = `${item.category || "Video Edit"} · ${item.tool || "CapCut"}`;
  titleEl.textContent = item.title;
  if (descEl) descEl.textContent = item.description || "";

  if (item.videoSrc) {
    stageEl.innerHTML = `<video src="${escapeHtml(item.videoSrc)}" poster="${escapeHtml(item.thumbnail || "")}" controls autoplay playsinline></video>`;
    if (noteEl) noteEl.style.display = "none";
  } else if (item.embedUrl) {
    stageEl.innerHTML = `<iframe src="${escapeHtml(item.embedUrl)}" title="${escapeHtml(item.title)}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
    if (noteEl) noteEl.style.display = "none";
  } else {
    stageEl.innerHTML = `<img src="${escapeHtml(item.thumbnail)}" alt="${escapeHtml(item.title)}" />`;
    if (noteEl) {
      noteEl.style.display = "block";
      noteEl.innerHTML =
        "<strong>Editable Video Slot:</strong> No video file is attached yet. Save an MP4 in <code>assets/videos/</code> and set <code>videoSrc</code> (or <code>embedUrl</code>) in <code>js/video-edits-data.js</code>.";
    }
  }

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function initVideoModal() {
  const modal = document.getElementById("video-modal");
  const stageEl = document.getElementById("video-modal-stage");
  if (!modal) return;

  function close() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (stageEl) stageEl.innerHTML = "";
    lastVideoTrigger?.focus?.();
    lastVideoTrigger = null;
  }

  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.closest("[data-close-video-modal]")) {
      close();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      close();
    }
  });
}
