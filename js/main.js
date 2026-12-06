document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  initFooterYear();
  initNeuralCanvas(prefersReducedMotion);
  initWorkspaceSwitcher();
  initNavigationAndIndicator();
  initScrollReveals(prefersReducedMotion);
  initSkills3DShowcase(prefersReducedMotion);
  initLearningCards();
  initProjectCoverflow(prefersReducedMotion);
  initModals();
  initCopyButtons();
});

function initFooterYear() {
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

function initNeuralCanvas(prefersReducedMotion) {
  const canvas = document.getElementById("neural-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let particles = [];
  let rafId = null;
  let isVisible = true;
  const pointer = { x: null, y: null };

  const palette = [
    "rgba(255, 210, 31, 0.9)",
    "rgba(255, 138, 0, 0.85)",
    "rgba(255, 59, 10, 0.85)"
  ];

  function populate() {
    const area = width * height;
    const count = Math.min(60, Math.max(24, Math.floor(area / 23000)));
    particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: 1.4 + Math.random() * 1.5,
      color: palette[idx % palette.length]
    }));
  }

  function resize() {
    const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    populate();
    render(false);
  }

  function render(step = true) {
    ctx.clearRect(0, 0, width, height);
    const maxDist = width < 640 ? 105 : 145;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (step) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x <= 0 || p.x >= width) p.vx *= -1;
        if (p.y <= 0 || p.y >= height) p.vy *= -1;

        if (pointer.x !== null && pointer.y !== null) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d > 0 && d < 120) {
            p.x += (dx / d) * 0.35;
            p.y += (dy / d) * 0.35;
          }
        }
      }

      for (let j = i + 1; j < particles.length; j += 1) {
        const q = particles[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < maxDist) {
          const alpha = (1 - d / maxDist) * 0.24;
          ctx.strokeStyle = `rgba(255, 138, 0, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function isIntroActive() {
    return document.documentElement.classList.contains("car-intro-locked");
  }

  function tick() {
    if (!isVisible || prefersReducedMotion || isIntroActive()) {
      rafId = null;
      return;
    }
    render(true);
    rafId = window.requestAnimationFrame(tick);
  }

  resize();
  window.addEventListener("resize", resize);

  const hero = canvas.closest("section");
  if (hero && !prefersReducedMotion) {
    hero.addEventListener("mousemove", (event) => {
      const rect = hero.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    });
    hero.addEventListener("mouseleave", () => {
      pointer.x = null;
      pointer.y = null;
    });

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
          if (isVisible && !isIntroActive() && rafId === null) tick();
        },
        { threshold: 0.05 }
      );
      observer.observe(hero);
    }

    if ("MutationObserver" in window) {
      const introObs = new MutationObserver(() => {
        if (!isIntroActive() && isVisible && rafId === null) {
          tick();
        }
      });
      introObs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    }

    if (!isIntroActive()) {
      tick();
    }
  }
}

function initWorkspaceSwitcher() {
  const tabs = document.querySelectorAll(".workspace-tab[data-workspace]");
  const panelAiml = document.getElementById("workspace-aiml");
  const panelVideo = document.getElementById("workspace-video");
  const navAiml = document.querySelector('[data-nav-group="aiml"]');
  const navVideo = document.querySelector('[data-nav-group="video"]');
  const switchBtns = document.querySelectorAll("[data-switch-workspace]");
  if (!tabs.length || !panelAiml || !panelVideo) return;

  let activeWorkspace = "aiml";
  let videoInitialized = false;
  const scrollMemory = { aiml: 0, video: 0 };

  function switchWorkspace(target, restoreScroll = true) {
    if (target !== "aiml" && target !== "video") return;
    if (target === activeWorkspace) return;

    // Save current studio's scroll position before switching
    scrollMemory[activeWorkspace] = window.scrollY || 0;
    activeWorkspace = target;

    // Immediately pause AI/ML 3D experience when leaving for Video Studio
    if (target === "video") {
      if (typeof window.setCarStudioActive === "function") {
        window.setCarStudioActive(false);
      } else {
        document.documentElement.setAttribute("data-active-studio", "video");
        document.body.setAttribute("data-active-studio", "video");
      }
    }

    tabs.forEach((tab) => {
      const isTarget = tab.dataset.workspace === target;
      tab.classList.toggle("active", isTarget);
      tab.setAttribute("aria-selected", isTarget ? "true" : "false");
    });

    const switchers = document.querySelectorAll(".workspace-switcher");
    switchers.forEach((s) => s.classList.toggle("is-video-theme", target === "video"));

    const outPanel = target === "video" ? panelAiml : panelVideo;
    const inPanel = target === "video" ? panelVideo : panelAiml;

    outPanel.classList.add("is-transitioning-out");

    setTimeout(() => {
      outPanel.hidden = true;
      outPanel.classList.remove("is-transitioning-out", "is-active");

      inPanel.hidden = false;
      inPanel.classList.add("is-active", "is-transitioning-in");

      requestAnimationFrame(() => {
        inPanel.classList.remove("is-transitioning-in");
      });

      if (navAiml && navVideo) {
        navAiml.hidden = target === "video";
        navVideo.hidden = target !== "video";
      }

      if (window.refreshNavIndicator) {
        window.refreshNavIndicator();
      }

      const navWrap = document.getElementById("primary-nav");
      const navToggle = document.querySelector(".nav-toggle");
      if (navWrap && navWrap.classList.contains("open")) {
        navWrap.classList.remove("open");
        if (navToggle) navToggle.setAttribute("aria-expanded", "false");
      }

      if (target === "video" && !videoInitialized && typeof window.initVideoStudioOnce === "function") {
        videoInitialized = true;
        window.initVideoStudioOnce();
      }

      const newHash = target === "video" ? "#video-studio" : "#aiml-studio";
      try {
        history.replaceState(null, "", newHash);
      } catch (e) {}

      if (restoreScroll) {
        const targetY = scrollMemory[target] || 0;
        window.scrollTo({ top: targetY, behavior: "instant" });
      }

      // Restore AI/ML 3D experience ONLY AFTER panelAiml is visible (hidden = false) and scrollY is restored
      if (target === "aiml") {
        if (typeof window.setCarStudioActive === "function") {
          window.setCarStudioActive(true);
        } else {
          document.documentElement.setAttribute("data-active-studio", "aiml");
          document.body.setAttribute("data-active-studio", "aiml");
        }
      }
    }, 140);
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      switchWorkspace(tab.dataset.workspace, true);
    });
  });

  switchBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.switchWorkspace;
      switchWorkspace(target, true);
    });
  });

  const hash = window.location.hash.toLowerCase();
  if (hash.includes("video") || hash.includes("studio") || hash.includes("edit")) {
    switchWorkspace("video", false);
    const carTrack = document.getElementById("car-scroll-track");
    if (carTrack) {
      setTimeout(() => {
        const videoWorkspace = document.getElementById("workspace-video");
        if (videoWorkspace) videoWorkspace.scrollIntoView();
      }, 60);
    }
  }
}

function initNavigationAndIndicator() {
  const toggle = document.querySelector(".nav-toggle");
  const navWrap = document.getElementById("primary-nav");
  const links = Array.from(document.querySelectorAll(".nav-link"));
  const sections = Array.from(document.querySelectorAll("main section[id]"));

  function moveIndicator(targetLink) {
    if (!targetLink || window.innerWidth <= 840) return;
    const parentList = targetLink.closest(".nav-list");
    if (!parentList || parentList.hidden) return;
    const indicator = parentList.querySelector(".nav-indicator");
    if (!indicator) return;

    const listRect = parentList.getBoundingClientRect();
    const linkRect = targetLink.getBoundingClientRect();
    indicator.style.width = `${linkRect.width}px`;
    indicator.style.transform = `translateX(${linkRect.left - listRect.left}px)`;
    indicator.style.opacity = "1";
  }

  function setActive(id) {
    let matched = null;
    links.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", isActive);
      if (isActive && !link.closest(".nav-list[hidden]")) matched = link;
    });
    if (matched) moveIndicator(matched);
  }

  if (toggle && navWrap) {
    toggle.addEventListener("click", () => {
      const open = navWrap.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  links.forEach((link) => {
    link.addEventListener("click", () => {
      const href = link.getAttribute("href");
      if (href && href.startsWith("#")) setActive(href.slice(1));
      if (navWrap && toggle) {
        navWrap.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  });

  if (sections.length && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-35% 0px -50% 0px" }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  window.addEventListener("resize", () => {
    const active = links.find((l) => l.classList.contains("active") && !l.closest(".nav-list[hidden]"));
    if (active) moveIndicator(active);
  });

  window.refreshNavIndicator = function() {
    setTimeout(() => {
      const visibleList = document.querySelector(".nav-list:not([hidden])");
      if (visibleList) {
        const active = visibleList.querySelector(".nav-link.active") || visibleList.querySelector(".nav-link");
        if (active) {
          active.classList.add("active");
          moveIndicator(active);
        }
      }
    }, 50);
  };

  window.requestAnimationFrame(() => {
    if (window.refreshNavIndicator) window.refreshNavIndicator();
  });
}

function initScrollReveals(prefersReducedMotion) {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in-view"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
  );

  items.forEach((el) => observer.observe(el));
}

function initSkills3DShowcase(prefersReducedMotion) {
  const stage = document.getElementById("skills-3d-stage");
  const field = document.getElementById("skills-3d-field");
  const canvas = document.getElementById("skills-ambient-canvas");
  const tabs = Array.from(document.querySelectorAll(".skill-tab"));
  const skills = window.PORTFOLIO_SKILLS || [];
  if (!stage || !field || !skills.length) return;

  const inspectorIcon = document.getElementById("inspector-icon");
  const inspectorCat = document.getElementById("inspector-category");
  const inspectorName = document.getElementById("inspector-name");
  const inspectorDesc = document.getElementById("inspector-desc");

  // Render floating 3D extruded SVG technology emblems
  field.innerHTML = skills
    .map((skill, idx) => {
      const dur = (5.8 + (idx % 5) * 0.65).toFixed(2);
      const delay = (-1.1 * (idx % 6)).toFixed(2);
      return `
        <button
          type="button"
          class="logo-3d-unit ${idx === 0 ? "is-selected" : ""}"
          data-skill-id="${escapeHtml(skill.id)}"
          data-skill-category="${escapeHtml(skill.category)}"
          data-parallax="${skill.parallax}"
          style="--z-depth: ${skill.depth}px; --y-bias: ${skill.yBias}px; --float-dur: ${dur}s; --float-delay: ${delay}s;"
          aria-label="${escapeHtml(skill.name)} (${escapeHtml(skill.categoryLabel)})"
        >
          <span class="logo-3d-parallax">
            <span class="logo-3d-body">
              <img class="logo-3d-layer logo-3d-layer--d5" src="${escapeHtml(skill.icon)}" alt="" loading="lazy" aria-hidden="true" />
              <img class="logo-3d-layer logo-3d-layer--d4" src="${escapeHtml(skill.icon)}" alt="" loading="lazy" aria-hidden="true" />
              <img class="logo-3d-layer logo-3d-layer--d3" src="${escapeHtml(skill.icon)}" alt="" loading="lazy" aria-hidden="true" />
              <img class="logo-3d-layer logo-3d-layer--d2" src="${escapeHtml(skill.icon)}" alt="" loading="lazy" aria-hidden="true" />
              <img class="logo-3d-layer logo-3d-layer--d1" src="${escapeHtml(skill.icon)}" alt="" loading="lazy" aria-hidden="true" />
              <img class="logo-3d-face" src="${escapeHtml(skill.icon)}" alt="${escapeHtml(skill.name)} logo" loading="lazy" width="78" height="78" />
              <span class="logo-3d-sheen" aria-hidden="true"></span>
            </span>
            <span class="logo-3d-shadow" aria-hidden="true"></span>
            <span class="logo-3d-caption">${escapeHtml(skill.name)}</span>
          </span>
        </button>
      `;
    })
    .join("");

  const units = Array.from(field.querySelectorAll(".logo-3d-unit"));

  function selectSkill(skill) {
    if (!skill) return;
    units.forEach((u) => {
      u.classList.toggle("is-selected", u.getAttribute("data-skill-id") === skill.id);
    });
    if (inspectorIcon) {
      inspectorIcon.src = skill.icon;
      inspectorIcon.alt = `${skill.name} logo`;
    }
    if (inspectorCat) inspectorCat.textContent = skill.categoryLabel;
    if (inspectorName) inspectorName.textContent = skill.name;
    if (inspectorDesc) inspectorDesc.textContent = skill.description;
  }

  units.forEach((unit) => {
    const id = unit.getAttribute("data-skill-id");
    const skill = skills.find((s) => s.id === id);
    if (!skill) return;

    unit.addEventListener("click", () => selectSkill(skill));
    unit.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectSkill(skill);
      }
    });
  });

  // Preserve category filter tabs & auto-select first visible skill if active one is hidden
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const filter = tab.getAttribute("data-skill-filter");

      tabs.forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");

      let firstVisibleSkill = null;
      let selectedStillVisible = false;

      units.forEach((unit) => {
        const cat = unit.getAttribute("data-skill-category");
        const visible = filter === "all" || cat === filter;
        unit.classList.toggle("is-hidden", !visible);
        if (visible) {
          const s = skills.find((item) => item.id === unit.getAttribute("data-skill-id"));
          if (!firstVisibleSkill && s) firstVisibleSkill = s;
          if (unit.classList.contains("is-selected")) selectedStillVisible = true;
        }
      });

      if (!selectedStillVisible && firstVisibleSkill) {
        selectSkill(firstVisibleSkill);
      }
    });
  });

  // Gentle mouse-move 3D depth parallax
  if (!prefersReducedMotion) {
    stage.addEventListener("mousemove", (event) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;

      units.forEach((unit) => {
        if (unit.classList.contains("is-hidden")) return;
        const p = Number(unit.getAttribute("data-parallax")) || 1;
        unit.style.setProperty("--px", `${(nx * 22 * p).toFixed(1)}px`);
        unit.style.setProperty("--py", `${(ny * 16 * p).toFixed(1)}px`);
      });
    });

    stage.addEventListener("mouseleave", () => {
      units.forEach((unit) => {
        unit.style.setProperty("--px", "0px");
        unit.style.setProperty("--py", "0px");
      });
    });
  }

  // Subtle ambient amber/gold floating motes behind the 3D logos
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext("2d");
    if (ctx) {
      let cw = 0;
      let ch = 0;
      let motes = [];
      let raf = null;
      let visible = false;

      const initMotes = () => {
        const count = cw < 600 ? 18 : 34;
        motes = Array.from({ length: count }, (_, i) => ({
          x: Math.random() * cw,
          y: Math.random() * ch,
          vy: -(0.14 + Math.random() * 0.25),
          vx: (Math.random() - 0.5) * 0.16,
          r: 1 + Math.random() * 1.8,
          color: i % 2 === 0 ? "rgba(255, 210, 31, 0.42)" : "rgba(255, 107, 26, 0.36)"
        }));
      };

      const resizeCanvas = () => {
        const rect = stage.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        cw = rect.width;
        ch = rect.height;
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        initMotes();
      };

      const drawMotes = () => {
        if (!visible) {
          raf = null;
          return;
        }
        ctx.clearRect(0, 0, cw, ch);
        motes.forEach((m) => {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < -4) m.y = ch + 4;
          if (m.x < 0) m.x = cw;
          if (m.x > cw) m.x = 0;
          ctx.fillStyle = m.color;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        });
        raf = window.requestAnimationFrame(drawMotes);
      };

      resizeCanvas();
      window.addEventListener("resize", resizeCanvas);

      if ("IntersectionObserver" in window) {
        const stageObs = new IntersectionObserver(
          (entries) => {
            visible = entries[0]?.isIntersecting ?? false;
            if (visible && raf === null) drawMotes();
          },
          { threshold: 0.05 }
        );
        stageObs.observe(stage);
      } else {
        visible = true;
        drawMotes();
      }
    }
  }
}

function initLearningCards() {
  const cards = Array.from(document.querySelectorAll(".learning-card"));
  cards.forEach((card) => {
    card.addEventListener("click", () => {
      cards.forEach((c) => c.classList.remove("is-focused"));
      card.classList.add("is-focused");
    });
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderProjectPresentation(projectId) {
  const projects = window.PORTFOLIO_PROJECTS || {};
  const project = projects[projectId];
  const kickerEl = document.getElementById("project-modal-kicker");
  const titleEl = document.getElementById("project-modal-title");
  const bodyEl = document.getElementById("project-modal-body");
  if (!project || !titleEl || !bodyEl) return;

  if (kickerEl) {
    kickerEl.textContent = `${project.number} · ${project.category}`;
  }
  titleEl.textContent = project.title;

  const gallery = project.gallery && project.gallery.length
    ? project.gallery
    : [{ src: project.image, caption: project.imageAlt }];

  const galleryHtml = `
    <div class="modal-gallery">
      <div class="gallery-stage">
        <img id="modal-gallery-img" src="${escapeHtml(gallery[0].src)}" alt="${escapeHtml(gallery[0].caption)}" />
        <p id="modal-gallery-caption" class="gallery-caption">${escapeHtml(gallery[0].caption)}</p>
      </div>
      ${
        gallery.length > 1
          ? `<div class="gallery-thumbs">
              ${gallery
                .map(
                  (item, idx) => `
                  <button type="button" class="gallery-thumb ${idx === 0 ? "active" : ""}" data-gallery-idx="${idx}" aria-label="View image ${idx + 1}">
                    <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" loading="lazy" />
                  </button>
                `
                )
                .join("")}
            </div>`
          : ""
      }
    </div>
  `;

  let detailsHtml = "";
  if (project.problemStatement && project.proposedSolution) {
    detailsHtml += `
      <div class="case-narrative-grid" style="margin: 1rem 0;">
        <div class="editable-field-item"><span class="field-label">Problem Statement</span><p>${escapeHtml(project.problemStatement)}</p></div>
        <div class="editable-field-item"><span class="field-label">Proposed Solution</span><p>${escapeHtml(project.proposedSolution)}</p></div>
      </div>
    `;
  }

  if (project.gridMechanism && project.gridMechanism.length) {
    detailsHtml += `
      <div class="grid-steps-box" style="margin-bottom: 1rem;">
        <span class="field-label">How the 1 km Grid System Works</span>
        <ol class="grid-steps-list">${project.gridMechanism.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
      </div>
    `;
  }

  if (project.features) {
    detailsHtml += `
      <ul class="project-features" style="margin-top: 1rem;">
        ${project.features.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    `;
  } else if (project.featureGroups) {
    detailsHtml += `
      <div class="heritage-features-grid" style="margin: 1rem 0;">
        ${project.featureGroups
          .map(
            (grp) => `
            <div class="heritage-feature-box">
              <h4>${escapeHtml(grp.title)}</h4>
              <ul>${grp.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
            </div>
          `
          )
          .join("")}
      </div>
    `;
  }

  if (project.indiaInnovates) {
    detailsHtml += `
      <div class="editable-field-item" style="margin-bottom: 1rem;">
        <span class="field-label">India Innovates Participation</span>
        <p>${escapeHtml(project.indiaInnovates)}</p>
      </div>
    `;
  }

  const isNagar = project.id === "nagar-darpan";
  const liveLabel = isNagar ? "Explore Live Project ↗" : "Live Demo ↗";
  const repoLabel = isNagar ? "View Source Code ↗" : "GitHub Repository ↗";

  const actions = [
    project.liveUrl
      ? `<a href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary">${liveLabel}</a>`
      : "",
    project.githubUrl
      ? `<a href="${escapeHtml(project.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn-secondary">${repoLabel}</a>`
      : "",
    `<a href="case-study.html?project=${encodeURIComponent(project.id)}" class="btn-secondary">Open Case Study →</a>`,
    `<button type="button" class="btn-secondary" data-close-modal>Close</button>`
  ]
    .filter(Boolean)
    .join("");

  bodyEl.innerHTML = `
    ${galleryHtml}
    <p>${escapeHtml(project.overview)}</p>
    ${project.disclaimer ? `<p class="prototype-disclaimer">${escapeHtml(project.disclaimer)}</p>` : ""}
    ${detailsHtml}
    ${project.contribution ? `<div class="contribution-box" style="margin-bottom: 1rem;"><strong>My Contribution:</strong> <span>${escapeHtml(project.contribution)}</span></div>` : ""}
    <p><strong>Tech Stack:</strong> ${project.techStack.map(escapeHtml).join(", ")}</p>
    <div class="project-cta">${actions}</div>
  `;

  bodyEl.querySelectorAll("[data-gallery-idx]").forEach((thumb) => {
    thumb.addEventListener("click", () => {
      const idx = Number(thumb.getAttribute("data-gallery-idx"));
      const item = gallery[idx];
      if (!item) return;
      const stageImg = document.getElementById("modal-gallery-img");
      const stageCap = document.getElementById("modal-gallery-caption");
      if (stageImg) {
        stageImg.src = item.src;
        stageImg.alt = item.caption;
      }
      if (stageCap) stageCap.textContent = item.caption;
      bodyEl.querySelectorAll("[data-gallery-idx]").forEach((t) => t.classList.remove("active"));
      thumb.classList.add("active");
    });
  });
}

function initProjectCoverflow(prefersReducedMotion) {
  const stage = document.getElementById("coverflow-stage");
  const spotlight = document.getElementById("cf-spotlight");
  const items = Array.from(document.querySelectorAll(".cf-item"));
  const indicatorDots = Array.from(document.querySelectorAll("[data-cf-indicator]"));
  const prevBtn = document.getElementById("cf-prev-btn");
  const nextBtn = document.getElementById("cf-next-btn");
  const counterEl = document.getElementById("cf-counter");
  if (!stage || !items.length) return;

  const total = items.length;
  let currentPos = 1; // Continuous unbounded float position (1 = Heritage XR centered)
  let targetPos = 1;
  let springVel = 0;
  let activeIndex = 1;
  let rafId = null;

  let isPointerDown = false;
  let horizontalLocked = false;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastTime = 0;
  let dragVelocity = 0;
  let wheelSnapTimer = null;
  let wheelVelocity = 0;
  let suppressClick = false;
  let lastTriggerEl = null;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function normalizeIndex(pos) {
    return ((Math.round(pos) % total) + total) % total;
  }

  function getDimensions() {
    const w = stage.clientWidth || 1000;
    if (w <= 600) {
      return {
        cardW: clamp(w * 0.84, 260, 390),
        stepX: clamp(w * 0.62, 195, 290),
        dragScale: Math.max(200, w * 0.62),
        mobile: true
      };
    }
    if (w <= 1020) {
      const cardW = clamp(w * 0.52, 310, 460);
      return {
        cardW,
        stepX: cardW * 0.72,
        dragScale: 300,
        mobile: false
      };
    }
    const cardW = clamp(w * 0.48, 360, 560);
    return {
      cardW,
      stepX: cardW * 0.74,
      dragScale: 340,
      mobile: false
    };
  }

  function openSelectedModal(projectId, cardEl) {
    lastTriggerEl = cardEl;
    const modal = document.getElementById("project-modal");
    if (!modal) return;
    renderProjectPresentation(projectId);

    const launch = () => {
      cardEl.classList.remove("is-expanding");
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    };

    if (!prefersReducedMotion) {
      cardEl.classList.add("is-expanding");
      cardEl.style.transform = "translate3d(-50%, -50%, 175px) rotateY(0deg) scale(1.06)";
      window.setTimeout(() => {
        applyTransforms();
        launch();
      }, 170);
    } else {
      launch();
    }
  }

  function renderSpotlight(projectId) {
    if (!spotlight) return;
    const project = (window.PORTFOLIO_PROJECTS || {})[projectId];
    if (!project) return;

    const highlights = project.features
      ? project.features.slice(0, 4)
      : project.featureGroups
        ? project.featureGroups.map((g) => g.title)
        : [];

    const isNagar = project.id === "nagar-darpan";
    const liveLabel = isNagar ? "Explore Live Project ↗" : "Live Demo ↗";
    const repoLabel = isNagar ? "View Source Code ↗" : "GitHub Repository";

    const links = [
      project.liveUrl
        ? `<a href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary">${liveLabel}</a>`
        : "",
      project.githubUrl
        ? `<a href="${escapeHtml(project.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn-secondary">${repoLabel}</a>`
        : "",
      `<button type="button" class="btn-secondary" data-spotlight-expand="${escapeHtml(project.id)}">View Details ↗</button>`,
      `<a href="case-study.html?project=${encodeURIComponent(project.id)}" class="btn-secondary">Case Study →</a>`
    ]
      .filter(Boolean)
      .join("");

    spotlight.innerHTML = `
      <div class="cf-spotlight-left">
        <div class="project-meta">
          <span class="project-num">${escapeHtml(project.number)}</span>
          <span class="project-type">${escapeHtml(project.category)}</span>
        </div>
        <h3 class="cf-spotlight-title">${escapeHtml(project.title)}</h3>
        <p class="project-summary">${escapeHtml(project.overview)}</p>
        ${project.disclaimer ? `<p class="prototype-disclaimer">${escapeHtml(project.disclaimer)}</p>` : ""}

        <div class="cf-spotlight-narrative">
          ${project.problemStatement ? `
            <div class="cf-narrative-item">
              <span class="field-label">Problem Addressed</span>
              <p>${escapeHtml(project.problemStatement)}</p>
            </div>
          ` : ""}
          ${project.proposedSolution ? `
            <div class="cf-narrative-item">
              <span class="field-label">Main Solution</span>
              <p>${escapeHtml(project.proposedSolution)}</p>
            </div>
          ` : ""}
        </div>

        <div class="project-cta">${links}</div>
      </div>

      <div class="cf-spotlight-right">
        <div>
          <span class="field-label">Key Features</span>
          <ul class="project-features" style="margin-bottom: 0.75rem;">
            ${highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </div>
        <div>
          <span class="field-label">Technology Stack</span>
          <div class="tech-list" style="margin-bottom: 0;">
            ${project.techStack.map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
          </div>
        </div>
      </div>
    `;

    const expandBtn = spotlight.querySelector("[data-spotlight-expand]");
    if (expandBtn) {
      expandBtn.addEventListener("click", () => {
        const activeCard = items[activeIndex];
        openSelectedModal(project.id, activeCard || expandBtn);
      });
    }
  }

  function applyTransforms() {
    const { cardW, stepX, mobile } = getDimensions();

    items.forEach((item, idx) => {
      const mod = (((idx - currentPos) % total) + total) % total;
      const diff = mod > total / 2 ? mod - total : mod;
      const absDiff = Math.abs(diff);

      // Continuous 3D Wave Ribbon Cover Flow matching reference reel:
      // Center frame largest & closest; sides smaller, flowing along undulating wave curve
      const tx = diff * stepX;
      const ty = Math.sin(diff * 1.15) * 32; // Vertical sinusoidal wave displacement
      const rz = -diff * 3.2; // Bank angle roll following wave slope
      const tz = 85 - Math.min(1.25, absDiff) * 215; // +85px center -> -130px sides
      const ry = -diff * 30; // 0deg center -> +30deg left, -30deg right
      const scale = 1 - Math.min(1.2, absDiff) * 0.22; // 1.0 center -> 0.78 sides
      const opacity = mobile
        ? Math.max(0.38, 1 - absDiff * 0.52)
        : Math.max(0.72, 1 - absDiff * 0.18);
      const brightness = Math.max(0.76, 1 - absDiff * 0.20);

      const pos = absDiff < 0.45 ? "center" : diff < 0 ? "left" : "right";
      item.setAttribute("data-pos", pos);
      item.style.width = `${cardW.toFixed(1)}px`;
      item.style.transform = `translate3d(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(1)}px), ${tz.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      item.style.zIndex = String(Math.round(50 - absDiff * 20));
      item.style.opacity = opacity.toFixed(3);
      item.style.filter = `brightness(${brightness.toFixed(3)})`;
    });
  }

  function syncActiveUI(newActive) {
    activeIndex = newActive;
    indicatorDots.forEach((dot, idx) => {
      const isAct = idx === activeIndex;
      dot.classList.toggle("active", isAct);
      dot.setAttribute("aria-selected", isAct ? "true" : "false");
    });
    if (counterEl) {
      const cur = String(activeIndex + 1).padStart(2, "0");
      const tot = String(total).padStart(2, "0");
      counterEl.textContent = `${cur} / ${tot}`;
    }
    const activeId = items[activeIndex]?.getAttribute("data-project-id");
    if (activeId) renderSpotlight(activeId);
  }

  function startSpringLoop() {
    if (prefersReducedMotion) {
      currentPos = targetPos;
      applyTransforms();
      syncActiveUI(normalizeIndex(currentPos));
      return;
    }
    if (rafId !== null) return;

    const step = () => {
      if (!isPointerDown && wheelSnapTimer === null) {
        const force = (targetPos - currentPos) * 0.14;
        springVel = (springVel + force) * 0.72;
        currentPos += springVel;
      }

      applyTransforms();
      const nearest = normalizeIndex(isPointerDown || wheelSnapTimer !== null ? currentPos : targetPos);
      if (nearest !== activeIndex) {
        syncActiveUI(nearest);
      }

      const settled =
        !isPointerDown &&
        wheelSnapTimer === null &&
        Math.abs(targetPos - currentPos) < 0.0008 &&
        Math.abs(springVel) < 0.0008;

      if (settled) {
        currentPos = targetPos;
        springVel = 0;
        applyTransforms();
        rafId = null;
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
  }

  function goToStep(newTarget) {
    targetPos = newTarget;
    syncActiveUI(normalizeIndex(targetPos));
    startSpringLoop();
  }

  function bringIndexToCenter(idx) {
    const base = Math.round(targetPos);
    const currentNorm = normalizeIndex(base);
    let diff = idx - currentNorm;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    goToStep(base + diff);
  }

  items.forEach((item, idx) => {
    item.addEventListener("click", () => {
      if (suppressClick) return;
      if (idx !== activeIndex) {
        bringIndexToCenter(idx);
      } else {
        const projectId = item.getAttribute("data-project-id");
        if (projectId) openSelectedModal(projectId, item);
      }
    });

    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (idx !== activeIndex) {
          bringIndexToCenter(idx);
        } else {
          const projectId = item.getAttribute("data-project-id");
          if (projectId) openSelectedModal(projectId, item);
        }
      }
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      goToStep(Math.round(targetPos) - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      goToStep(Math.round(targetPos) + 1);
    });
  }

  indicatorDots.forEach((dot, idx) => {
    dot.addEventListener("click", () => {
      bringIndexToCenter(idx);
    });
  });

  stage.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToStep(Math.round(targetPos) - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToStep(Math.round(targetPos) + 1);
    }
  });

  // Two-finger touchpad / horizontal wheel swiping (right-to-left & left-to-right)
  stage.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 1) {
        return;
      }
      event.preventDefault();
      const { dragScale } = getDimensions();
      const deltaPos = event.deltaX / dragScale;
      currentPos += deltaPos;
      targetPos = currentPos;
      wheelVelocity = deltaPos;
      springVel = 0;

      window.clearTimeout(wheelSnapTimer);
      wheelSnapTimer = window.setTimeout(() => {
        wheelSnapTimer = null;
        const momentum = clamp(wheelVelocity * 2.5, -0.5, 0.5);
        goToStep(Math.round(currentPos + momentum));
      }, 115);

      startSpringLoop();
    },
    { passive: false }
  );

  // Continuous Mouse Drag & Touch Swipe with Inertial Snap
  function beginDrag(clientX, clientY) {
    window.clearTimeout(wheelSnapTimer);
    wheelSnapTimer = null;
    isPointerDown = true;
    horizontalLocked = false;
    startX = clientX;
    startY = clientY;
    lastX = clientX;
    lastTime = performance.now();
    dragVelocity = 0;
    springVel = 0;
    suppressClick = false;
    stage.classList.add("is-dragging");
  }

  function moveDrag(clientX, clientY, nativeEvent) {
    if (!isPointerDown) return;
    const totalDx = clientX - startX;
    const totalDy = clientY - startY;

    if (!horizontalLocked) {
      if (Math.abs(totalDx) < 7 && Math.abs(totalDy) < 7) return;
      if (Math.abs(totalDy) > Math.abs(totalDx)) {
        isPointerDown = false;
        stage.classList.remove("is-dragging");
        return;
      }
      horizontalLocked = true;
    }

    if (nativeEvent && nativeEvent.cancelable) {
      nativeEvent.preventDefault();
    }

    const now = performance.now();
    const dt = Math.max(8, now - lastTime);
    const dx = clientX - lastX;
    const { dragScale } = getDimensions();

    const deltaPos = -dx / dragScale;
    currentPos += deltaPos;
    targetPos = currentPos;
    const instantVel = deltaPos / dt;
    dragVelocity = dragVelocity * 0.6 + instantVel * 0.4;
    lastX = clientX;
    lastTime = now;

    if (Math.abs(totalDx) > 10) {
      suppressClick = true;
    }
    startSpringLoop();
  }

  function endDrag() {
    if (!isPointerDown) return;
    isPointerDown = false;
    stage.classList.remove("is-dragging");

    const momentumOffset = clamp(dragVelocity * 110, -0.38, 0.38);
    const snapped = Math.round(currentPos + momentumOffset);
    goToStep(snapped);

    if (suppressClick) {
      window.setTimeout(() => {
        suppressClick = false;
      }, 70);
    }
  }

  stage.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    beginDrag(e.clientX, e.clientY);
  });
  window.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY, e));
  window.addEventListener("mouseup", endDrag);

  stage.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length === 1) {
        beginDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    { passive: true }
  );
  stage.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length === 1) {
        moveDrag(e.touches[0].clientX, e.touches[0].clientY, e);
      }
    },
    { passive: false }
  );
  stage.addEventListener("touchend", endDrag, { passive: true });
  stage.addEventListener("touchcancel", endDrag, { passive: true });

  window.addEventListener("resize", () => applyTransforms());

  // Restore exact carousel position & focus when project overlay closes
  const projectModal = document.getElementById("project-modal");
  if (projectModal) {
    const observer = new MutationObserver(() => {
      if (!projectModal.classList.contains("open") && lastTriggerEl) {
        applyTransforms();
        syncActiveUI(activeIndex);
        lastTriggerEl.focus?.();
        lastTriggerEl = null;
      }
    });
    observer.observe(projectModal, { attributes: true, attributeFilter: ["class"] });
  }

  applyTransforms();
  syncActiveUI(activeIndex);
}

function initModals() {
  const triggers = document.querySelectorAll("[data-open-modal]");
  const modals = document.querySelectorAll(".modal");

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const id = trigger.getAttribute("data-open-modal");
      const projectId = trigger.getAttribute("data-project-id");
      if (id === "project-modal" && projectId) {
        renderProjectPresentation(projectId);
      }
      if (id) openModal(id);
    });
  });

  modals.forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal || event.target.closest("[data-close-modal]")) {
        closeModal(modal);
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      modals.forEach((modal) => {
        if (modal.classList.contains("open")) closeModal(modal);
      });
    }
  });

  const printBtn = document.getElementById("print-resume-btn");
  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  const form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = form.querySelector("#sender-name")?.value.trim() || "Visitor";
      const email = form.querySelector("#sender-email")?.value.trim() || "";
      const message = form.querySelector("#sender-message")?.value.trim() || "";
      const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
      const body = encodeURIComponent(`From: ${name} (${email})\n\n${message}`);
      window.location.href = `mailto:bhavaybhatia1153@gmail.com?subject=${subject}&body=${body}`;
      showToast("Opening your email client with the message.");
      form.reset();
      closeModal(document.getElementById("contact-modal"));
    });
  }
}

function initCopyButtons() {
  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy-text");
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Copied "${text}" to clipboard.`);
      } catch {
        showToast(`Email: ${text}`);
      }
    });
  });
}

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("visible");
  }, 3000);
}
