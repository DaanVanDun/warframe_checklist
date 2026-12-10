/**
 * Warframe Daily & Weekly Task Checklist
 * Plain vanilla JS implementation with localStorage persistence and UTC auto-reset.
 */
(() => {
  "use strict";

  const STORAGE_KEY = "warframe_checklist_state_v1";
  const AUTO_RESET_INTERVAL_MS = 60_000; // Background check every 60 seconds
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const MS_PER_WEEK = 7 * MS_PER_DAY;

  /**
   * Complete section and task definitions.
   */
  const SECTIONS = [
    {
      id: "daily",
      title: "Daily Tasks",
      accent: "gold",
      cadence: "Resets 00:00 UTC",
      tasks: [
        {
          id: "daily-login",
          title: "Daily Login Reward",
          note: "Claim tribute"
        },
        {
          id: "foundry-forma",
          title: "Foundry: Craft Forma",
          note: "Collect finished & start a new one"
        },
        {
          id: "foundry-reusable",
          title: "Foundry: Daily Reusable Blueprints",
          note: "Fieldron, Mutagen Mass, Detonite Injector, etc."
        },
        {
          id: "sortie",
          title: "Sortie",
          note: "3 daily missions — note: resets daily at 16:00/17:00 UTC"
        },
        {
          id: "steel-path-incursions",
          title: "Steel Path Incursions",
          note: "5 daily alerts for Steel Essence"
        },
        {
          id: "focus-cap",
          title: "Focus Cap",
          note: "Max daily Focus standing"
        },
        {
          id: "faction-syndicate",
          title: "Faction Syndicate Standing",
          note: "Pledged Orbiter Syndicates"
        },
        {
          id: "world-syndicate",
          title: "World Syndicate Standing",
          note: "Daily standing caps across open worlds & hubs",
          subtasks: [
            { id: "ws-ostron", title: "Ostron / Cetus" },
            { id: "ws-quills", title: "The Quills" },
            { id: "ws-solaris-united", title: "Solaris United / Fortuna" },
            { id: "ws-vox-solaris", title: "Vox Solaris" },
            { id: "ws-ventkids", title: "Ventkids" },
            { id: "ws-entrati", title: "Entrati / Deimos" },
            { id: "ws-necraloid", title: "Necraloid" },
            { id: "ws-holdfasts", title: "The Holdfasts / Zariman" },
            { id: "ws-cavia", title: "Cavia / Sanctum Anatomica" },
            { id: "ws-hex", title: "The Hex / 1999" }
          ]
        },
        {
          id: "nightwave-daily",
          title: "Nightwave Daily Acts"
        },
        {
          id: "simaris-synthesis",
          title: "Simaris Daily Synthesis Target"
        }
      ]
    },
    {
      id: "weekly",
      title: "Weekly Tasks",
      accent: "cyan",
      cadence: "Resets Monday 00:00 UTC",
      tasks: [
        {
          id: "archon-hunt",
          title: "Archon Hunt",
          note: "Guaranteed Archon Shard"
        },
        {
          id: "netracells-archimedea",
          title: "Netracells / Deep Archimedea / Temporal Archimedea",
          note: "Use all 5 weekly Search Pulses"
        },
        {
          id: "circuit-normal",
          title: "The Circuit – Normal",
          note: "Warframe path"
        },
        {
          id: "circuit-steel-path",
          title: "The Circuit – Steel Path",
          note: "Incarnon Genesis Adapters"
        },
        {
          id: "1999-calendar",
          title: "1999 Calendar Tasks",
          note: "POM-2 terminal weekly tasks"
        },
        {
          id: "descendia-tower",
          title: "The Descendia Tower",
          note: "Normal & Steel Path"
        },
        {
          id: "nightwave-weekly",
          title: "Nightwave Weekly & Elite Weekly Acts"
        },
        {
          id: "kahls-garrison",
          title: "Kahl's Garrison: Break Narmer",
          note: "Weekly mission for Stock"
        },
        {
          id: "maroos-bazaar",
          title: "Maroo's Bazaar: Ayatan Treasure Hunt"
        },
        {
          id: "help-clem",
          title: "Help Clem",
          note: "Weekly Survival mission from Darvo"
        },
        {
          id: "teshin-honors",
          title: "Teshin's Steel Path Honors",
          note: "Check rotating weekly offer: Umbra Forma, 3x Forma, Riven, etc."
        },
        {
          id: "bird-3-shop",
          title: "Bird 3's Shop",
          note: "Weekly rotating Archon Shard for Cavia standing"
        },
        {
          id: "iron-wake-palladino",
          title: "Iron Wake – Palladino",
          note: "Trade Riven Slivers for 2x Riven Mods, Kuva, Credits"
        },
        {
          id: "archimedean-yonta",
          title: "Archimedean Yonta",
          note: "Trade 5 Voidplume Pinions for 35,000 Kuva"
        },
        {
          id: "acrithis-wares",
          title: "Acrithis' Weekly Wares",
          note: "Check Duviri rotating shop for Catalysts, Reactors, Kuva, etc."
        },
        {
          id: "nightwave-cred",
          title: "Nightwave Cred Offerings",
          note: "Check weekly rotating Aura mods & items"
        }
      ]
    },
    {
      id: "rotating",
      title: "Other / Rotating Tasks",
      accent: "slate",
      cadence: "Manual / Custom Tracking",
      tasks: [
        {
          id: "baro-kiteer",
          title: "Baro Ki'Teer",
          note: "Bi-weekly Void Trader — arrives every other Friday"
        },
        {
          id: "eight-hour-vendors",
          title: "8-Hour Rotating Vendors",
          note: "Grandmother Family Tokens, Yonta Voidplumes, Loid Voca"
        }
      ]
    }
  ];

  // =========================================================================
  // UTC Reset Boundary Calculations
  // =========================================================================

  /**
   * Returns the timestamp (ms) for today's 00:00:00.000 UTC.
   */
  function getMostRecentDailyResetUTC(nowMs = Date.now()) {
    const d = new Date(nowMs);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
  }

  /**
   * Returns the timestamp (ms) for the upcoming 00:00:00.000 UTC.
   */
  function getNextDailyResetUTC(nowMs = Date.now()) {
    return getMostRecentDailyResetUTC(nowMs) + MS_PER_DAY;
  }

  /**
   * Returns the timestamp (ms) for the most recent Monday 00:00:00.000 UTC.
   */
  function getMostRecentWeeklyResetUTC(nowMs = Date.now()) {
    const d = new Date(nowMs);
    // Convert Sunday=0..Saturday=6 into days elapsed since Monday (Mon=0..Sun=6)
    const daysSinceMonday = (d.getUTCDay() + 6) % 7;
    return Date.UTC(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate() - daysSinceMonday,
      0,
      0,
      0,
      0
    );
  }

  /**
   * Returns the timestamp (ms) for the upcoming Monday 00:00:00.000 UTC.
   */
  function getNextWeeklyResetUTC(nowMs = Date.now()) {
    return getMostRecentWeeklyResetUTC(nowMs) + MS_PER_WEEK;
  }

  // =========================================================================
  // State Management & localStorage Persistence
  // =========================================================================

  function createDefaultState() {
    const now = Date.now();
    return {
      checked: {},
      hidden: {},
      collapsedSections: {},
      collapsedSubtasks: {},
      showHidden: false,
      // Initialize to most recent reset boundaries so fresh visits start clean
      lastDailyReset: getMostRecentDailyResetUTC(now),
      lastWeeklyReset: getMostRecentWeeklyResetUTC(now)
    };
  }

  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;

      const parsed = JSON.parse(raw);
      return {
        checked: parsed.checked && typeof parsed.checked === "object" ? parsed.checked : {},
        hidden: parsed.hidden && typeof parsed.hidden === "object" ? parsed.hidden : {},
        collapsedSections:
          parsed.collapsedSections && typeof parsed.collapsedSections === "object"
            ? parsed.collapsedSections
            : {},
        collapsedSubtasks:
          parsed.collapsedSubtasks && typeof parsed.collapsedSubtasks === "object"
            ? parsed.collapsedSubtasks
            : {},
        showHidden: Boolean(parsed.showHidden),
        lastDailyReset:
          typeof parsed.lastDailyReset === "number"
            ? parsed.lastDailyReset
            : fallback.lastDailyReset,
        lastWeeklyReset:
          typeof parsed.lastWeeklyReset === "number"
            ? parsed.lastWeeklyReset
            : fallback.lastWeeklyReset
      };
    } catch (err) {
      console.warn("Failed to read saved checklist state:", err);
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("Failed to persist checklist state:", err);
    }
  }

  let state = loadState();
  let pendingResetAction = null;

  // =========================================================================
  // Reset Logic (Automatic UTC & Manual)
  // =========================================================================

  function clearSectionChecks(sectionId) {
    const section = SECTIONS.find((s) => s.id === sectionId);
    if (!section) return;

    for (const task of section.tasks) {
      delete state.checked[task.id];
      if (Array.isArray(task.subtasks)) {
        for (const sub of task.subtasks) {
          delete state.checked[sub.id];
        }
      }
    }
  }

  /**
   * Compares current UTC time against stored last-reset timestamps.
   * Automatically clears Daily and/or Weekly tasks when a UTC reset boundary has passed.
   */
  function checkAutoResets(announce = true) {
    const now = Date.now();
    const dailyBoundary = getMostRecentDailyResetUTC(now);
    const weeklyBoundary = getMostRecentWeeklyResetUTC(now);
    const resetMessages = [];

    if (state.lastDailyReset < dailyBoundary) {
      clearSectionChecks("daily");
      state.lastDailyReset = now;
      resetMessages.push("Daily tasks auto-reset for the new UTC day.");
    }

    if (state.lastWeeklyReset < weeklyBoundary) {
      clearSectionChecks("weekly");
      state.lastWeeklyReset = now;
      resetMessages.push("Weekly tasks auto-reset for the new UTC week.");
    }

    if (resetMessages.length > 0) {
      saveState();
      renderChecklist();
      if (announce) {
        resetMessages.forEach((msg) => showToast(msg));
      }
    }
  }

  function performManualReset(sectionId) {
    const now = Date.now();
    clearSectionChecks(sectionId);

    if (sectionId === "daily") {
      state.lastDailyReset = now;
      showToast("Daily tasks have been reset.");
    } else if (sectionId === "weekly") {
      state.lastWeeklyReset = now;
      showToast("Weekly tasks have been reset.");
    }

    saveState();
    renderChecklist();
  }

  // =========================================================================
  // Task Completion & Hidden Helpers
  // =========================================================================

  function getSubtaskStats(task) {
    const subtasks = task.subtasks || [];
    const activeSubtasks = subtasks.filter((st) => !state.hidden[st.id]);

    if (activeSubtasks.length === 0) {
      return {
        hasSubtasks: subtasks.length > 0,
        activeCount: 0,
        completedCount: 0,
        isComplete: Boolean(state.checked[task.id]),
        isIndeterminate: false
      };
    }

    const completedCount = activeSubtasks.filter((st) => Boolean(state.checked[st.id])).length;
    return {
      hasSubtasks: true,
      activeCount: activeSubtasks.length,
      completedCount,
      isComplete: completedCount === activeSubtasks.length,
      isIndeterminate: completedCount > 0 && completedCount < activeSubtasks.length
    };
  }

  function isTaskCompleted(task) {
    if (Array.isArray(task.subtasks) && task.subtasks.length > 0) {
      return getSubtaskStats(task).isComplete;
    }
    return Boolean(state.checked[task.id]);
  }

  function countAllHiddenItems() {
    let count = 0;
    for (const section of SECTIONS) {
      for (const task of section.tasks) {
        if (state.hidden[task.id]) count += 1;
        if (Array.isArray(task.subtasks)) {
          for (const sub of task.subtasks) {
            if (state.hidden[sub.id]) count += 1;
          }
        }
      }
    }
    return count;
  }

  // =========================================================================
  // SVG Icon Factories
  // =========================================================================

  function createCheckSvg() {
    return `<svg class="checkbox-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.2 8.2L6.4 11.4L12.8 4.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>`;
  }

  function createEyeSvg(isHidden) {
    if (isHidden) {
      // Eye-off icon (click to unhide)
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>`;
    }

    // Eye icon (click to hide)
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>`;
  }

  function createChevronSvg(extraClass = "") {
    return `<svg class="${extraClass}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 7.5L10 12.5L15 7.5" />
    </svg>`;
  }

  // =========================================================================
  // Rendering
  // =========================================================================

  const checklistContainer = document.getElementById("checklist-container");
  const toggleShowHidden = document.getElementById("toggle-show-hidden");
  const hiddenCountBadge = document.getElementById("hidden-count-badge");
  const utcClockEl = document.getElementById("utc-clock");
  const dailyCountdownEl = document.getElementById("daily-countdown");
  const weeklyCountdownEl = document.getElementById("weekly-countdown");

  const confirmModal = document.getElementById("confirm-modal");
  const modalTitleEl = document.getElementById("modal-title");
  const modalDescEl = document.getElementById("modal-desc");
  const modalConfirmBtn = document.getElementById("modal-confirm");
  const modalCancelBtn = document.getElementById("modal-cancel");
  const toastContainer = document.getElementById("toast-container");

  function renderChecklist() {
    toggleShowHidden.checked = state.showHidden;
    hiddenCountBadge.textContent = String(countAllHiddenItems());

    checklistContainer.innerHTML = "";

    for (const section of SECTIONS) {
      const sectionEl = document.createElement("section");
      sectionEl.className = "checklist-section";
      sectionEl.dataset.sectionId = section.id;
      sectionEl.dataset.accent = section.accent;

      if (state.collapsedSections[section.id]) {
        sectionEl.classList.add("is-collapsed");
      }

      // Compute progress using non-hidden tasks
      const activeTasks = section.tasks.filter((task) => !state.hidden[task.id]);
      const completedCount = activeTasks.filter((task) => isTaskCompleted(task)).length;
      const totalCount = activeTasks.length;
      const pct = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
      const isSectionDone = totalCount > 0 && completedCount === totalCount;

      // Section Header
      const headerEl = document.createElement("div");
      headerEl.className = "section-header";

      const headerTopEl = document.createElement("div");
      headerTopEl.className = "section-header-top";

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "section-toggle-btn";
      toggleBtn.setAttribute("aria-expanded", String(!state.collapsedSections[section.id]));
      toggleBtn.innerHTML = `
        ${createChevronSvg("section-chevron")}
        <div class="section-title-group">
          <h2 class="section-title">${section.title}</h2>
          <span class="section-cadence">${section.cadence}</span>
        </div>
      `;
      toggleBtn.addEventListener("click", () => {
        state.collapsedSections[section.id] = !state.collapsedSections[section.id];
        saveState();
        renderChecklist();
      });

      const headerRightEl = document.createElement("div");
      headerRightEl.className = "section-header-right";

      if (section.id === "daily" || section.id === "weekly") {
        const timerBadge = document.createElement("span");
        timerBadge.className = "section-timer-badge mono";
        timerBadge.innerHTML = `Resets in <strong data-section-timer="${section.id}">--:--:--</strong>`;
        headerRightEl.appendChild(timerBadge);
      }

      const counterEl = document.createElement("span");
      counterEl.className = `completion-counter${isSectionDone ? " is-complete" : ""}`;
      counterEl.textContent = `${completedCount} / ${totalCount} completed`;
      headerRightEl.appendChild(counterEl);

      headerTopEl.appendChild(toggleBtn);
      headerTopEl.appendChild(headerRightEl);

      const progressTrack = document.createElement("div");
      progressTrack.className = "progress-track";
      progressTrack.setAttribute("role", "progressbar");
      progressTrack.setAttribute("aria-valuemin", "0");
      progressTrack.setAttribute("aria-valuemax", String(totalCount));
      progressTrack.setAttribute("aria-valuenow", String(completedCount));

      const progressFill = document.createElement("div");
      progressFill.className = `progress-fill${isSectionDone ? " is-complete" : ""}`;
      progressFill.style.width = `${pct}%`;
      progressTrack.appendChild(progressFill);

      headerEl.appendChild(headerTopEl);
      headerEl.appendChild(progressTrack);
      sectionEl.appendChild(headerEl);

      // Section Body & Task List
      const bodyEl = document.createElement("div");
      bodyEl.className = "section-body";

      const visibleTasks = section.tasks.filter(
        (task) => state.showHidden || !state.hidden[task.id]
      );

      if (visibleTasks.length === 0) {
        const emptyEl = document.createElement("div");
        emptyEl.className = "empty-state";
        emptyEl.textContent =
          'All tasks in this section are hidden. Enable "Show Hidden Tasks" above to manage them.';
        bodyEl.appendChild(emptyEl);
      } else {
        const listEl = document.createElement("ul");
        listEl.className = "task-list";

        for (const task of visibleTasks) {
          listEl.appendChild(renderTaskItem(task));
        }

        bodyEl.appendChild(listEl);
      }

      sectionEl.appendChild(bodyEl);
      checklistContainer.appendChild(sectionEl);
    }

    // Refresh section countdown text immediately after re-render
    updateTimers();
  }

  function renderTaskItem(task) {
    const isHidden = Boolean(state.hidden[task.id]);
    const hasSubtasks = Array.isArray(task.subtasks) && task.subtasks.length > 0;
    const stats = hasSubtasks ? getSubtaskStats(task) : null;
    const completed = hasSubtasks ? stats.isComplete : Boolean(state.checked[task.id]);
    const isSubtasksCollapsed = Boolean(state.collapsedSubtasks[task.id]);

    const li = document.createElement("li");
    li.className = "task-item";
    if (completed) li.classList.add("is-completed");
    if (isHidden) li.classList.add("is-hidden-task");
    if (hasSubtasks && isSubtasksCollapsed) li.classList.add("subtasks-collapsed");

    const row = document.createElement("div");
    row.className = "task-row";

    const label = document.createElement("label");
    label.className = "task-main";

    const checkboxWrap = document.createElement("span");
    checkboxWrap.className = "task-checkbox-wrap";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = completed;
    if (hasSubtasks && stats.isIndeterminate) {
      checkbox.indeterminate = true;
    }

    checkbox.addEventListener("change", () => {
      if (hasSubtasks) {
        const activeSubtasks = task.subtasks.filter((st) => !state.hidden[st.id]);
        if (activeSubtasks.length > 0) {
          const nextChecked = !stats.isComplete;
          for (const sub of activeSubtasks) {
            state.checked[sub.id] = nextChecked;
          }
          state.checked[task.id] = nextChecked;
        } else {
          state.checked[task.id] = checkbox.checked;
        }
      } else {
        state.checked[task.id] = checkbox.checked;
      }
      saveState();
      renderChecklist();
    });

    checkboxWrap.innerHTML = `${createCheckSvg()}<span class="checkbox-dash" aria-hidden="true"></span>`;
    checkboxWrap.prepend(checkbox);

    const textWrap = document.createElement("span");
    textWrap.className = "task-text";

    const titleLine = document.createElement("span");
    titleLine.className = "task-title-line";

    const titleSpan = document.createElement("span");
    titleSpan.className = "task-title";
    titleSpan.textContent = task.title;
    titleLine.appendChild(titleSpan);

    if (hasSubtasks && stats.activeCount > 0) {
      const subPill = document.createElement("span");
      subPill.className = "subtask-pill";
      subPill.textContent = `${stats.completedCount} / ${stats.activeCount}`;
      titleLine.appendChild(subPill);
    }

    if (isHidden) {
      const hiddenBadge = document.createElement("span");
      hiddenBadge.className = "hidden-badge";
      hiddenBadge.textContent = "Hidden";
      titleLine.appendChild(hiddenBadge);
    }

    textWrap.appendChild(titleLine);

    if (task.note) {
      const noteSpan = document.createElement("span");
      noteSpan.className = "task-note";
      noteSpan.textContent = task.note;
      textWrap.appendChild(noteSpan);
    }

    label.appendChild(checkboxWrap);
    label.appendChild(textWrap);

    // Action buttons (collapse subtasks + hide/unhide eye icon)
    const actions = document.createElement("div");
    actions.className = "task-actions";

    if (hasSubtasks) {
      const subToggleBtn = document.createElement("button");
      subToggleBtn.type = "button";
      subToggleBtn.className = "icon-btn subtask-toggle-btn";
      subToggleBtn.title = isSubtasksCollapsed ? "Expand syndicates" : "Collapse syndicates";
      subToggleBtn.setAttribute("aria-label", subToggleBtn.title);
      subToggleBtn.setAttribute("aria-expanded", String(!isSubtasksCollapsed));
      subToggleBtn.innerHTML = createChevronSvg();
      subToggleBtn.addEventListener("click", () => {
        state.collapsedSubtasks[task.id] = !state.collapsedSubtasks[task.id];
        saveState();
        renderChecklist();
      });
      actions.appendChild(subToggleBtn);
    }

    const eyeBtn = document.createElement("button");
    eyeBtn.type = "button";
    eyeBtn.className = `icon-btn${isHidden ? " is-active" : ""}`;
    eyeBtn.title = isHidden ? `Unhide "${task.title}"` : `Hide "${task.title}"`;
    eyeBtn.setAttribute("aria-label", eyeBtn.title);
    eyeBtn.setAttribute("aria-pressed", String(isHidden));
    eyeBtn.innerHTML = createEyeSvg(isHidden);
    eyeBtn.addEventListener("click", () => {
      if (state.hidden[task.id]) {
        delete state.hidden[task.id];
      } else {
        state.hidden[task.id] = true;
      }
      saveState();
      renderChecklist();
    });
    actions.appendChild(eyeBtn);

    row.appendChild(label);
    row.appendChild(actions);
    li.appendChild(row);

    // Render Subtasks if applicable (World Syndicate Standing)
    if (hasSubtasks) {
      const visibleSubtasks = task.subtasks.filter(
        (sub) => state.showHidden || !state.hidden[sub.id]
      );

      if (visibleSubtasks.length > 0) {
        const subList = document.createElement("ul");
        subList.className = "subtask-list";

        for (const sub of visibleSubtasks) {
          const subHidden = Boolean(state.hidden[sub.id]);
          const subChecked = Boolean(state.checked[sub.id]);

          const subLi = document.createElement("li");
          subLi.className = "subtask-item";
          if (subChecked) subLi.classList.add("is-completed");
          if (subHidden) subLi.classList.add("is-hidden-task");

          const subLabel = document.createElement("label");
          subLabel.className = "subtask-label";

          const subCbWrap = document.createElement("span");
          subCbWrap.className = "task-checkbox-wrap";

          const subCb = document.createElement("input");
          subCb.type = "checkbox";
          subCb.className = "task-checkbox";
          subCb.checked = subChecked;
          subCb.addEventListener("change", () => {
            state.checked[sub.id] = subCb.checked;
            saveState();
            renderChecklist();
          });

          subCbWrap.innerHTML = createCheckSvg();
          subCbWrap.prepend(subCb);

          const subTitle = document.createElement("span");
          subTitle.className = "subtask-title";
          subTitle.textContent = sub.title;

          subLabel.appendChild(subCbWrap);
          subLabel.appendChild(subTitle);

          const subEyeBtn = document.createElement("button");
          subEyeBtn.type = "button";
          subEyeBtn.className = `icon-btn${subHidden ? " is-active" : ""}`;
          subEyeBtn.title = subHidden ? `Unhide "${sub.title}"` : `Hide "${sub.title}"`;
          subEyeBtn.setAttribute("aria-label", subEyeBtn.title);
          subEyeBtn.setAttribute("aria-pressed", String(subHidden));
          subEyeBtn.innerHTML = createEyeSvg(subHidden);
          subEyeBtn.addEventListener("click", () => {
            if (state.hidden[sub.id]) {
              delete state.hidden[sub.id];
            } else {
              state.hidden[sub.id] = true;
            }
            saveState();
            renderChecklist();
          });

          subLi.appendChild(subLabel);
          subLi.appendChild(subEyeBtn);
          subList.appendChild(subLi);
        }

        li.appendChild(subList);
      }
    }

    return li;
  }

  // =========================================================================
  // Live UTC Clock & Countdown Timers
  // =========================================================================

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatDuration(ms, includeDays = false) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (includeDays) {
      return `${days}d ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
    }
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }

  function updateTimers() {
    const now = Date.now();
    const d = new Date(now);

    utcClockEl.textContent = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(
      d.getUTCSeconds()
    )} UTC`;

    // Trigger auto-reset right on boundary rollover if tab is open
    const dailyBoundary = getMostRecentDailyResetUTC(now);
    const weeklyBoundary = getMostRecentWeeklyResetUTC(now);
    if (state.lastDailyReset < dailyBoundary || state.lastWeeklyReset < weeklyBoundary) {
      checkAutoResets(true);
    }

    const dailyRemaining = getNextDailyResetUTC(now) - now;
    const weeklyRemaining = getNextWeeklyResetUTC(now) - now;

    const dailyText = formatDuration(dailyRemaining, false);
    const weeklyText = formatDuration(weeklyRemaining, true);

    dailyCountdownEl.textContent = dailyText;
    weeklyCountdownEl.textContent = weeklyText;

    const sectionDailyTimer = document.querySelector('[data-section-timer="daily"]');
    if (sectionDailyTimer) sectionDailyTimer.textContent = dailyText;

    const sectionWeeklyTimer = document.querySelector('[data-section-timer="weekly"]');
    if (sectionWeeklyTimer) sectionWeeklyTimer.textContent = weeklyText;
  }

  // =========================================================================
  // Confirmation Modal & Toast Feedback
  // =========================================================================

  function openConfirmModal({ title, description, onConfirm }) {
    modalTitleEl.textContent = title;
    modalDescEl.textContent = description;
    pendingResetAction = onConfirm;
    confirmModal.hidden = false;
    modalConfirmBtn.focus();
  }

  function closeConfirmModal() {
    confirmModal.hidden = true;
    pendingResetAction = null;
  }

  function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 4000);
  }

  // =========================================================================
  // Event Listeners & Initialization
  // =========================================================================

  toggleShowHidden.addEventListener("change", () => {
    state.showHidden = toggleShowHidden.checked;
    saveState();
    renderChecklist();
  });

  document.getElementById("btn-reset-daily").addEventListener("click", () => {
    openConfirmModal({
      title: "Reset Daily Tasks?",
      description:
        "This will uncheck all Daily Tasks (including World Syndicate subtasks) and update your daily reset timestamp.",
      onConfirm: () => performManualReset("daily")
    });
  });

  document.getElementById("btn-reset-weekly").addEventListener("click", () => {
    openConfirmModal({
      title: "Reset Weekly Tasks?",
      description:
        "This will uncheck all Weekly Tasks and update your weekly reset timestamp.",
      onConfirm: () => performManualReset("weekly")
    });
  });

  modalConfirmBtn.addEventListener("click", () => {
    const action = pendingResetAction;
    closeConfirmModal();
    if (typeof action === "function") action();
  });

  modalCancelBtn.addEventListener("click", closeConfirmModal);

  confirmModal.addEventListener("click", (event) => {
    if (event.target === confirmModal) {
      closeConfirmModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !confirmModal.hidden) {
      closeConfirmModal();
    }
  });

  // Check auto-resets immediately on load, every 60s, and when tab returns to focus
  checkAutoResets(false);
  renderChecklist();
  updateTimers();

  setInterval(updateTimers, 1000);
  setInterval(() => checkAutoResets(true), AUTO_RESET_INTERVAL_MS);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkAutoResets(true);
      updateTimers();
    }
  });
})();
