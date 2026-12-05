/* ==========================================================================
   Fate Chronicle — Interactive Controller
   - Interactive Worldline Divergence SVG Map
   - Series-by-Series Chronological Explorer (In-Universe vs Release Sort)
   - Global & Per-Card Spoiler Toggle (核心ネタバレ制御)
   - Personal Watch/Read Progress Tracker (localStorage)
   - Cross-Series Master Chronological Search & Filter
   - Recommended Watch/Play Guide Tabs & Glossary Search
   ========================================================================== */
(function () {
  "use strict";

  const DATA = window.FATE_CHRONICLE_DATA;
  if (!DATA || !Array.isArray(DATA.series)) return;

  const STORAGE_DONE_KEY = "fate_chronicle_completed_entries_v1";

  const state = {
    activeSeriesId: DATA.series[0].id,
    sortMode: "chrono", // "chrono" | "release"
    revealSpoilers: false,
    openSpoilers: new Set(),
    masterFilterSeries: "all",
    masterQuery: "",
    activeGuideId: DATA.guides[0].id,
    glossaryQuery: "",
    completedIds: loadCompletedSet()
  };

  function loadCompletedSet() {
    try {
      const raw = window.localStorage.getItem(STORAGE_DONE_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? new Set(arr) : new Set();
    } catch (_) {
      return new Set();
    }
  }

  function saveCompletedSet() {
    try {
      window.localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(Array.from(state.completedIds)));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getTotalEntryCount() {
    return DATA.series.reduce((sum, s) => sum + s.entries.length, 0);
  }

  function getSeriesById(id) {
    return DATA.series.find((s) => s.id === id) || DATA.series[0];
  }

  function updateProgressDisplay() {
    const total = getTotalEntryCount();
    const done = state.completedIds.size;
    const progressEl = document.getElementById("hero-progress-readout");
    if (progressEl) {
      progressEl.textContent = `履修チェック: ${done} / ${total}`;
    }
  }

  /* ------------------------------------------------------------------------
     1. Interactive Worldline Divergence Map
     ------------------------------------------------------------------------ */
  function syncDivergenceSelection() {
    const activeSeries = getSeriesById(state.activeSeriesId);
    const nodes = document.querySelectorAll(".tree-node[data-series]");
    nodes.forEach((node) => {
      const isMatch = node.getAttribute("data-series") === state.activeSeriesId;
      node.classList.toggle("is-selected", isMatch);
      node.setAttribute("aria-pressed", String(isMatch));
    });

    const detailText = document.getElementById("divergence-detail-text");
    const detailBtn = document.getElementById("divergence-jump-btn");
    if (detailText && activeSeries) {
      detailText.innerHTML = `<strong>${escapeHtml(activeSeries.fullName)}</strong>：${escapeHtml(activeSeries.divergence)}`;
    }
    if (detailBtn && activeSeries) {
      detailBtn.textContent = `「${activeSeries.shortName}」の時系列解説を読む ↓`;
    }
  }

  function bindDivergenceMap() {
    const nodes = document.querySelectorAll(".tree-node[data-series]");
    nodes.forEach((node) => {
      const activate = (shouldScroll) => {
        const sid = node.getAttribute("data-series");
        if (!sid) return;
        selectSeries(sid, shouldScroll);
      };
      node.addEventListener("click", () => activate(true));
      node.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate(true);
        }
      });
    });

    const jumpBtn = document.getElementById("divergence-jump-btn");
    if (jumpBtn) {
      jumpBtn.addEventListener("click", () => {
        const target = document.getElementById("series");
        if (target) target.scrollIntoView({ behavior: "smooth" });
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Series Tabs & Chronological Story Spine
     ------------------------------------------------------------------------ */
  function renderSeriesTabs() {
    const container = document.getElementById("series-tabs");
    if (!container) return;

    container.innerHTML = DATA.series
      .map((s) => {
        const isActive = s.id === state.activeSeriesId;
        return `
          <button
            type="button"
            class="series-tab ${isActive ? "is-active" : ""}"
            role="tab"
            id="tab-series-${escapeHtml(s.id)}"
            aria-selected="${isActive}"
            data-series-tab="${escapeHtml(s.id)}"
          >
            <span class="series-tab-top">
              <span>CHRONICLE ${escapeHtml(s.roman)}</span>
              <span>${s.entries.length} 章</span>
            </span>
            <span class="series-tab-name">${escapeHtml(s.shortName)}</span>
            <span class="series-tab-era">${escapeHtml(s.eraSpan)}</span>
          </button>
        `;
      })
      .join("");

    container.querySelectorAll("[data-series-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-series-tab");
        if (sid) selectSeries(sid, false);
      });
    });
  }

  function renderSeriesOverview(series) {
    const overviewEl = document.getElementById("series-overview");
    if (!overviewEl) return;

    overviewEl.innerHTML = `
      <div class="series-overview-head">
        <div>
          <p class="series-overview-code">WORLDLINE ${escapeHtml(series.roman)} · ${escapeHtml(series.eraSpan)}</p>
          <h3 class="series-overview-title">${escapeHtml(series.fullName)}</h3>
          <p class="series-overview-subtitle">${escapeHtml(series.subtitle)}</p>
        </div>
        <div class="series-controls">
          <div class="sort-pill-group" role="group" aria-label="並び順の切り替え">
            <button
              type="button"
              id="sort-chrono-btn"
              class="sort-pill ${state.sortMode === "chrono" ? "is-active" : ""}"
              aria-pressed="${state.sortMode === "chrono"}"
            >作中時系列順</button>
            <button
              type="button"
              id="sort-release-btn"
              class="sort-pill ${state.sortMode === "release" ? "is-active" : ""}"
              aria-pressed="${state.sortMode === "release"}"
            >発表・公開順</button>
          </div>
        </div>
      </div>

      <div class="series-meta-grid">
        <div class="series-meta-item">
          <div class="series-meta-label">世界線の分岐点</div>
          <div class="series-meta-val">${escapeHtml(series.divergence)}</div>
        </div>
        <div class="series-meta-item">
          <div class="series-meta-label">主な舞台・時代</div>
          <div class="series-meta-val">${escapeHtml(series.stage)}</div>
        </div>
        <div class="series-meta-item">
          <div class="series-meta-label">この系統の楽しみ方</div>
          <div class="series-meta-val">${escapeHtml(series.beginnerNote)}</div>
        </div>
      </div>
    `;

    const chronoBtn = document.getElementById("sort-chrono-btn");
    const releaseBtn = document.getElementById("sort-release-btn");
    if (chronoBtn) {
      chronoBtn.addEventListener("click", () => {
        if (state.sortMode !== "chrono") {
          state.sortMode = "chrono";
          renderActiveSeries();
        }
      });
    }
    if (releaseBtn) {
      releaseBtn.addEventListener("click", () => {
        if (state.sortMode !== "release") {
          state.sortMode = "release";
          renderActiveSeries();
        }
      });
    }
  }

  function renderChronicleSpine(series) {
    const spineEl = document.getElementById("chronicle-spine");
    if (!spineEl) return;

    const sortedEntries = [...series.entries].sort((a, b) => {
      if (state.sortMode === "release") {
        return a.releaseYear - b.releaseYear || a.order - b.order;
      }
      return a.order - b.order;
    });

    spineEl.innerHTML = sortedEntries
      .map((entry, idx) => {
        const isDone = state.completedIds.has(entry.id);
        const stepNum = String(idx + 1).padStart(2, "0");
        const isSpoilerOpen = state.revealSpoilers || state.openSpoilers.has(entry.id);

        return `
          <article
            class="story-entry ${isDone ? "is-completed" : ""}"
            id="entry-${escapeHtml(entry.id)}"
            data-entry-id="${escapeHtml(entry.id)}"
          >
            <div class="story-node" aria-hidden="true">${isDone ? "✓" : stepNum}</div>

            <div class="story-top-row">
              <div class="story-era-badges">
                <span class="era-stamp">${escapeHtml(entry.eraLabel)}</span>
                <span class="media-tag">${escapeHtml(entry.phaseLabel)}</span>
                <span class="release-tag">${escapeHtml(entry.releaseLabel)}</span>
              </div>
              <button
                type="button"
                class="check-done-btn"
                data-toggle-done="${escapeHtml(entry.id)}"
                aria-pressed="${isDone}"
              >
                <span>${isDone ? "✓ 視聴・読了済" : "＋ 履修チェック"}</span>
              </button>
            </div>

            <h4 class="story-title">${escapeHtml(entry.title)}</h4>
            <p class="story-subtitle">${escapeHtml(entry.subtitle)}</p>

            <div class="story-cast">
              <span><strong>主要メディア：</strong>${escapeHtml(entry.media)}</span>
              <span><strong>主な登場人物・英霊：</strong>${escapeHtml(entry.cast)}</span>
            </div>

            <p class="story-synopsis">${escapeHtml(entry.synopsis)}</p>

            <div class="spoiler-box">
              <button
                type="button"
                class="spoiler-trigger"
                aria-expanded="${isSpoilerOpen}"
                aria-controls="spoiler-body-${escapeHtml(entry.id)}"
                data-spoiler-trigger="${escapeHtml(entry.id)}"
              >
                <span class="spoiler-trigger-left">
                  <span class="wax-dot" aria-hidden="true"></span>
                  <span>物語の核心・結末・ネタバレ解説を${isSpoilerOpen ? "閉じる" : "開く"}</span>
                </span>
                <span class="spoiler-chevron">${isSpoilerOpen ? "▲ OPEN" : "▼ SEALED"}</span>
              </button>
              <div
                class="spoiler-body"
                id="spoiler-body-${escapeHtml(entry.id)}"
                ${isSpoilerOpen ? "" : "hidden"}
              >
                <p>${escapeHtml(entry.spoiler)}</p>
              </div>
            </div>

            <div class="story-connection">
              <span class="story-connection-label">TIMELINE LINK</span>
              <span>${escapeHtml(entry.connection)}</span>
            </div>
          </article>
        `;
      })
      .join("");

    // Bind per-card spoiler toggles
    spineEl.querySelectorAll("[data-spoiler-trigger]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entryId = btn.getAttribute("data-spoiler-trigger");
        const body = document.getElementById(`spoiler-body-${entryId}`);
        if (!body || !entryId) return;
        const willOpen = body.hasAttribute("hidden");
        if (willOpen) {
          body.removeAttribute("hidden");
          state.openSpoilers.add(entryId);
        } else {
          body.setAttribute("hidden", "");
          state.openSpoilers.delete(entryId);
        }
        btn.setAttribute("aria-expanded", String(willOpen));
        const labelSpan = btn.querySelector(".spoiler-trigger-left span:last-child");
        const chev = btn.querySelector(".spoiler-chevron");
        if (labelSpan) {
          labelSpan.textContent = `物語の核心・結末・ネタバレ解説を${willOpen ? "閉じる" : "開く"}`;
        }
        if (chev) {
          chev.textContent = willOpen ? "▲ OPEN" : "▼ SEALED";
        }
      });
    });

    // Bind watch/read checkmarks
    spineEl.querySelectorAll("[data-toggle-done]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entryId = btn.getAttribute("data-toggle-done");
        if (!entryId) return;
        if (state.completedIds.has(entryId)) {
          state.completedIds.delete(entryId);
        } else {
          state.completedIds.add(entryId);
        }
        saveCompletedSet();
        updateProgressDisplay();
        renderChronicleSpine(series);
      });
    });
  }

  function renderActiveSeries() {
    const series = getSeriesById(state.activeSeriesId);
    renderSeriesTabs();
    renderSeriesOverview(series);
    renderChronicleSpine(series);
    syncDivergenceSelection();
  }

  function selectSeries(seriesId, scrollToSection, highlightEntryId) {
    state.activeSeriesId = seriesId;
    renderActiveSeries();

    if (highlightEntryId) {
      window.requestAnimationFrame(() => {
        const card = document.getElementById(`entry-${highlightEntryId}`);
        if (card) {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    } else if (scrollToSection) {
      const target = document.getElementById("series");
      if (target) target.scrollIntoView({ behavior: "smooth" });
    }
  }

  /* ------------------------------------------------------------------------
     3. Global Spoiler Toggle
     ------------------------------------------------------------------------ */
  function bindGlobalSpoilerToggle() {
    const btn = document.getElementById("global-spoiler-toggle");
    if (!btn) return;

    function syncBtn() {
      btn.setAttribute("aria-pressed", String(state.revealSpoilers));
      btn.innerHTML = state.revealSpoilers
        ? '<span aria-hidden="true">🔓</span><span class="toggle-text-full">ネタバレ全表示中</span>'
        : '<span aria-hidden="true">🔒</span><span class="toggle-text-full">核心ネタバレ保護中</span>';
    }

    syncBtn();
    btn.addEventListener("click", () => {
      state.revealSpoilers = !state.revealSpoilers;
      if (!state.revealSpoilers) {
        state.openSpoilers.clear();
      }
      syncBtn();
      renderChronicleSpine(getSeriesById(state.activeSeriesId));
    });
  }

  /* ------------------------------------------------------------------------
     4. Cross-Series Master Chronological Table (全シリーズ横断年表)
     ------------------------------------------------------------------------ */
  function getAllEntriesSortedByEra() {
    const flattened = [];
    DATA.series.forEach((s) => {
      s.entries.forEach((entry) => {
        flattened.push({
          ...entry,
          seriesId: s.id,
          seriesShortName: s.shortName,
          seriesRoman: s.roman
        });
      });
    });
    return flattened.sort((a, b) => a.sortYear - b.sortYear || a.order - b.order);
  }

  function renderMasterFilterPills() {
    const container = document.getElementById("master-filter-pills");
    if (!container) return;

    const pills = [
      { id: "all", label: `全シリーズ (${getTotalEntryCount()})` },
      ...DATA.series.map((s) => ({
        id: s.id,
        label: `${s.roman}. ${s.shortName}`
      }))
    ];

    container.innerHTML = pills
      .map(
        (p) => `
          <button
            type="button"
            class="filter-pill ${state.masterFilterSeries === p.id ? "is-active" : ""}"
            data-master-series="${escapeHtml(p.id)}"
            aria-pressed="${state.masterFilterSeries === p.id}"
          >${escapeHtml(p.label)}</button>
        `
      )
      .join("");

    container.querySelectorAll("[data-master-series]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.masterFilterSeries = btn.getAttribute("data-master-series") || "all";
        renderMasterFilterPills();
        renderMasterTimeline();
      });
    });
  }

  function renderMasterTimeline() {
    const tbody = document.getElementById("master-timeline-body");
    const countLabel = document.getElementById("master-count-label");
    if (!tbody) return;

    const q = state.masterQuery.trim().toLowerCase();
    const all = getAllEntriesSortedByEra();
    const filtered = all.filter((item) => {
      if (state.masterFilterSeries !== "all" && item.seriesId !== state.masterFilterSeries) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.eraLabel,
        item.title,
        item.subtitle,
        item.seriesShortName,
        item.cast,
        item.media,
        item.synopsis
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    if (countLabel) {
      countLabel.textContent = `${filtered.length} / ${all.length} 項目表示中`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="empty-state">
            該当する作品・時代が見つかりませんでした。検索語やシリーズ絞り込みを変更してください。
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (item) => `
          <tr>
            <td class="master-era-cell">${escapeHtml(item.eraLabel)}</td>
            <td><span class="master-series-chip">${escapeHtml(item.seriesRoman)} · ${escapeHtml(item.seriesShortName)}</span></td>
            <td>
              <strong>${escapeHtml(item.title)}</strong>
              <div style="font-size:0.79rem;color:var(--ink-muted);margin-top:2px;">${escapeHtml(item.subtitle)}</div>
            </td>
            <td style="font-size:0.81rem;color:var(--ink-secondary);">${escapeHtml(item.cast)}</td>
            <td>
              <button
                type="button"
                class="master-jump-btn"
                data-jump-series="${escapeHtml(item.seriesId)}"
                data-jump-entry="${escapeHtml(item.id)}"
              >解説へ →</button>
            </td>
          </tr>
        `
      )
      .join("");

    tbody.querySelectorAll("[data-jump-entry]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-jump-series");
        const eid = btn.getAttribute("data-jump-entry");
        if (sid && eid) {
          state.sortMode = "chrono";
          selectSeries(sid, false, eid);
        }
      });
    });
  }

  function bindMasterSearch() {
    const input = document.getElementById("master-search-input");
    if (!input) return;
    input.addEventListener("input", () => {
      state.masterQuery = input.value;
      renderMasterTimeline();
    });
  }

  /* ------------------------------------------------------------------------
     5. Recommended Watch/Play Guides
     ------------------------------------------------------------------------ */
  function renderGuides() {
    const tabsEl = document.getElementById("guide-tabs");
    const panelEl = document.getElementById("guide-panel");
    if (!tabsEl || !panelEl) return;

    tabsEl.innerHTML = DATA.guides
      .map((g) => {
        const isActive = g.id === state.activeGuideId;
        return `
          <button
            type="button"
            class="guide-tab ${isActive ? "is-active" : ""}"
            role="tab"
            aria-selected="${isActive}"
            data-guide-tab="${escapeHtml(g.id)}"
          >
            <span class="guide-tab-tag">${escapeHtml(g.tag)}</span>
            <span class="guide-tab-title">${escapeHtml(g.title)}</span>
          </button>
        `;
      })
      .join("");

    tabsEl.querySelectorAll("[data-guide-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = btn.getAttribute("data-guide-tab");
        if (gid) {
          state.activeGuideId = gid;
          renderGuides();
        }
      });
    });

    const active = DATA.guides.find((g) => g.id === state.activeGuideId) || DATA.guides[0];
    panelEl.innerHTML = `
      <div class="guide-card">
        <div class="guide-card-head">
          <h3>${escapeHtml(active.title)}</h3>
          <p>${escapeHtml(active.desc)}</p>
        </div>
        <ol class="guide-steps">
          ${active.steps
            .map(
              (st, idx) => `
              <li class="guide-step">
                <div class="guide-step-num">${idx + 1}</div>
                <div>
                  <h4 class="guide-step-title">${escapeHtml(st.title)}</h4>
                  <p class="guide-step-meta">${escapeHtml(st.meta)}</p>
                  <p class="guide-step-desc">${escapeHtml(st.desc)}</p>
                </div>
              </li>
            `
            )
            .join("")}
        </ol>
        <div class="guide-note">${escapeHtml(active.note)}</div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. Fate Essential Glossary
     ------------------------------------------------------------------------ */
  function renderGlossary() {
    const gridEl = document.getElementById("glossary-grid");
    const countEl = document.getElementById("glossary-count-label");
    if (!gridEl) return;

    const q = state.glossaryQuery.trim().toLowerCase();
    const list = DATA.glossary.filter((g) => {
      if (!q) return true;
      return `${g.term} ${g.reading} ${g.def}`.toLowerCase().includes(q);
    });

    if (countEl) {
      countEl.textContent = `${list.length} / ${DATA.glossary.length} 語`;
    }

    if (list.length === 0) {
      gridEl.innerHTML = `<div class="empty-state" style="grid-column:1 / -1;">該当する用語が見つかりませんでした。</div>`;
      return;
    }

    gridEl.innerHTML = list
      .map(
        (g) => `
          <article class="glossary-card">
            <div class="glossary-card-top">
              <h3 class="glossary-term">${escapeHtml(g.term)}</h3>
              <span class="glossary-reading">${escapeHtml(g.reading)}</span>
            </div>
            <p class="glossary-def">${escapeHtml(g.def)}</p>
          </article>
        `
      )
      .join("");
  }

  function bindGlossarySearch() {
    const input = document.getElementById("glossary-search-input");
    if (!input) return;
    input.addEventListener("input", () => {
      state.glossaryQuery = input.value;
      renderGlossary();
    });
  }

  /* ------------------------------------------------------------------------
     7. Mobile Drawer Navigation
     ------------------------------------------------------------------------ */
  function bindMobileNav() {
    const btn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (!btn || !drawer) return;

    btn.addEventListener("click", () => {
      const willOpen = !drawer.classList.contains("is-open");
      drawer.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        drawer.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    const totalCountEl = document.getElementById("hero-total-chapters");
    if (totalCountEl) {
      totalCountEl.textContent = `${getTotalEntryCount()} 章`;
    }

    updateProgressDisplay();
    bindDivergenceMap();
    bindGlobalSpoilerToggle();
    renderActiveSeries();
    renderMasterFilterPills();
    renderMasterTimeline();
    bindMasterSearch();
    renderGuides();
    renderGlossary();
    bindGlossarySearch();
    bindMobileNav();

    if (typeof window.initFateVisitorCounter === "function") {
      window.initFateVisitorCounter();
    }
  });
})();
