(function () {
  const { icon, escapeHtml, toast, showModal, speakCue, renderWeeklyBarChart, renderBorgTrendChart } = window.BW_UI;
  const API = window.BW_API;
  const DATA = window.BW_DATA;

  const state = {
    lang: localStorage.getItem("bw_lang") || "en",
    authTab: "login", // "login" | "register"
    route: "home",    // "home" | "checkin" | "exercise" | "learn" | "progress" | "profile"
    dashboard: null,
    selectedCategory: "all",
    activeExerciseId: null,
    activeTimer: null,
    player: {
      running: false,
      paused: false,
      elapsedSec: 0,
      targetSec: 300,
      phaseLabel: "Ready",
      phaseKind: "hold", // "inhale" | "exhale" | "hold"
      phaseCue: "Press Start exercise when you are seated comfortably.",
      acbtCycle: 1,
      acbtPhaseIdx: 0,
      acbtPhaseRemaining: 45,
      currentSet: 1,
      currentRep: 0,
      restRemaining: 0,
      walkingFeeling: "comfortable",
      intraBorg: 3
    },
    checkinForm: {
      breathing_status: "usual",
      borg_score: 3,
      fatigue: "mild",
      cough_sputum: ["No significant change"],
      ready_to_exercise: "yes",
      notes: ""
    },
    expandedModuleId: "understanding_copd"
  };

  function tr(key) {
    return window.t(key, state.lang);
  }

  function clearActiveTimer() {
    if (state.activeTimer) {
      clearInterval(state.activeTimer);
      state.activeTimer = null;
    }
  }

  function applyPatientSettings(patient) {
    if (!patient) return;
    if (patient.preferred_language) {
      state.lang = patient.preferred_language;
      localStorage.setItem("bw_lang", state.lang);
    }
    const scale = patient.font_scale || "standard";
    document.documentElement.setAttribute("data-font-scale", scale);
  }

  function getInitials(name) {
    const parts = String(name || "BW").trim().split(/\s+/);
    return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || "").join("") || "BW";
  }

  function getTimeGreeting() {
    const h = new Date().getHours();
    if (h < 12) return tr("greetingMorning");
    if (h < 17) return tr("greetingAfternoon");
    return tr("greetingEvening");
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function findExercise(exId) {
    for (const cat of DATA.categories) {
      const found = cat.exercises.find((e) => e.id === exId);
      if (found) return found;
    }
    return null;
  }

  async function loadDashboard() {
    const data = await API.getDashboard();
    state.dashboard = data;
    applyPatientSettings(data.patient);
  }

  function openEmergencyModal() {
    showModal(
      "Emergency Red-Flag Action Plan",
      `
        <div class="alert-box alert-danger" style="margin-bottom:16px;">
          <div>${icon("alert")}</div>
          <div>
            <strong>Seek urgent medical care immediately</strong> if you experience any of the symptoms below:
          </div>
        </div>
        <ul class="red-flag-list">
          ${DATA.redFlags.map((item) => `<li><span>•</span><span>${escapeHtml(item)}</span></li>`).join("")}
        </ul>
        <div class="card card-compact" style="background:var(--bg-canvas);">
          <strong>Immediate steps while waiting for help:</strong>
          <ol class="step-list" style="margin-top:8px;">
            <li>Stop all physical activity and sit upright leaning slightly forward on your forearms.</li>
            <li>Use your prescribed quick-relief (rescue) inhaler as directed by your doctor.</li>
            <li>Practice slow nose-in, pursed-lip-out breathing if you can do so comfortably.</li>
            <li>Call local emergency services (e.g., <strong>911 / 112 / 108</strong>) or alert a caregiver nearby.</li>
          </ol>
        </div>
        <p class="card-subtitle" style="margin-top:12px;">
          Clinical note: Emergency contacts and action thresholds should always follow your treating pulmonologist's written COPD Action Plan.
        </p>
      `,
      `<button class="btn btn-primary" onclick="document.getElementById('bw-modal-close').click()">Close</button>`
    );
  }

  function openLegalModal(kind) {
    const titles = {
      terms: "Terms of Use",
      privacy: "Privacy & Health Data Protection",
      consent: "Telerehabilitation Informed Consent"
    };
    const bodies = {
      terms: "BreatheWell supports home-based pulmonary rehabilitation prescribed by your physiotherapy team. Always exercise within your prescribed Borg breathlessness target (typically 3–4) and stop immediately if you experience red-flag symptoms.",
      privacy: "Your profile, symptom check-ins, and exercise logs are stored securely in your local clinical database to track rehabilitation progress and share summaries with your physiotherapist.",
      consent: "By participating in home pulmonary telerehabilitation, you confirm you have been medically cleared for light-to-moderate exercise and understand when to pause activity and contact your care team."
    };
    showModal(
      titles[kind] || "Information",
      `<p style="color:var(--ink-secondary); line-height:1.65;">${bodies[kind] || ""}</p>`,
      `<button class="btn btn-primary" onclick="document.getElementById('bw-modal-close').click()">Understood</button>`
    );
  }

  /* ========================================================================
     RENDER: AUTHENTICATION / ONBOARDING VIEW
     ======================================================================== */
  function renderAuthView() {
    const app = document.getElementById("app");
    app.innerHTML = `
      <div class="auth-shell">
        <section class="auth-hero">
          <div class="auth-hero-inner">
            <div class="brand-mark">
              <div class="brand-icon-box">${icon("lungs")}</div>
              <div>
                <div class="brand-name">${tr("brand")}</div>
                <div class="brand-sub">${tr("subtitle")}</div>
              </div>
            </div>

            <h1>${tr("tagline")}</h1>
            <p class="lead">${tr("welcomeDesc")} Track daily symptoms, follow guided breathing & airway clearance sessions, and stay connected with your physiotherapy team.</p>

            <div class="auth-illustration-card">
              <div style="width:58px;height:58px;border-radius:16px;background:rgba(255,255,255,0.18);display:grid;place-items:center;flex-shrink:0;">
                ${icon("wind")}
              </div>
              <ul class="auth-feature-list">
                <li>${icon("check")} Daily Borg breathlessness & symptom triage</li>
                <li>${icon("check")} Guided Pursed-Lip Breathing, ACBT & Walking timer</li>
                <li>${icon("check")} Weekly adherence analytics & physiotherapist messaging</li>
              </ul>
            </div>
          </div>

          <div class="auth-hero-footer">
            <span>${tr("poweredBy")}</span>
            <span>English · தமிழ்</span>
          </div>
        </section>

        <section class="auth-panel">
          <div class="auth-topbar">
            <span class="badge badge-teal">Home Pulmonary Rehab</span>
            <div class="lang-pill" role="group" aria-label="Language switcher">
              <button class="${state.lang === "en" ? "active" : ""}" data-set-lang="en">English</button>
              <button class="${state.lang === "ta" ? "active" : ""}" data-set-lang="ta">தமிழ்</button>
            </div>
          </div>

          <div class="auth-card">
            <div style="margin-bottom:18px;">
              <h2 style="font-size:1.35rem; font-weight:800;">${tr("welcomeTitle")}</h2>
              <p class="card-subtitle">${state.authTab === "login" ? "Sign in to continue your rehabilitation programme." : "Create your patient profile to get started."}</p>
            </div>

            <div class="auth-tabs">
              <button class="${state.authTab === "login" ? "active" : ""}" data-auth-tab="login">${tr("alreadyRegistered").includes("?") ? "Log in" : tr("alreadyRegistered")}</button>
              <button class="${state.authTab === "register" ? "active" : ""}" data-auth-tab="register">${tr("getStarted")}</button>
            </div>

            ${state.authTab === "login" ? `
              <form id="login-form">
                <div class="field">
                  <label for="login-email">Email address</label>
                  <input class="input" id="login-email" type="email" required placeholder="ravi.kumar@breathewell.demo" value="ravi.kumar@breathewell.demo" />
                </div>
                <div class="field">
                  <label for="login-password">Password / PIN</label>
                  <input class="input" id="login-password" type="password" required placeholder="Enter password" value="breathewell" />
                </div>
                <button class="btn btn-primary btn-block btn-lg" type="submit">Log in to BreatheWell</button>
              </form>
            ` : `
              <form id="register-form">
                <div class="field">
                  <label for="reg-name">Full Name</label>
                  <input class="input" id="reg-name" type="text" required placeholder="e.g., Ravi Kumar" />
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label for="reg-email">Email</label>
                    <input class="input" id="reg-email" type="email" required placeholder="patient@example.com" />
                  </div>
                  <div class="field">
                    <label for="reg-pass">Password / PIN</label>
                    <input class="input" id="reg-pass" type="password" required minlength="4" placeholder="Min 4 chars" />
                  </div>
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label for="reg-age">Age</label>
                    <input class="input" id="reg-age" type="number" min="18" max="110" value="62" required />
                  </div>
                  <div class="field">
                    <label for="reg-lang">Preferred Language</label>
                    <select class="select" id="reg-lang">
                      <option value="en" ${state.lang === "en" ? "selected" : ""}>English</option>
                      <option value="ta" ${state.lang === "ta" ? "selected" : ""}>தமிழ் (Tamil)</option>
                    </select>
                  </div>
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label for="reg-height">Height (cm)</label>
                    <input class="input" id="reg-height" type="number" min="100" max="240" value="168" required />
                  </div>
                  <div class="field">
                    <label for="reg-weight">Weight (kg)</label>
                    <input class="input" id="reg-weight" type="number" min="25" max="250" step="0.5" value="68" required />
                  </div>
                </div>
                <div class="field">
                  <label for="reg-diagnosis">Diagnosis</label>
                  <select class="select" id="reg-diagnosis">
                    <option value="COPD">COPD</option>
                    <option value="COPD (Moderate - GOLD II)">COPD (Moderate - GOLD II)</option>
                    <option value="COPD (Severe - GOLD III)">COPD (Severe - GOLD III)</option>
                    <option value="Asthma-COPD Overlap">Asthma-COPD Overlap</option>
                    <option value="Bronchiectasis">Bronchiectasis</option>
                  </select>
                </div>
                <label style="display:flex;align-items:flex-start;gap:10px;font-size:0.84rem;color:var(--ink-secondary);margin-bottom:16px;cursor:pointer;">
                  <input type="checkbox" id="reg-consent" checked style="margin-top:3px;" />
                  <span>I consent to home-based telerehabilitation tracking and acknowledge the exercise safety guidelines.</span>
                </label>
                <button class="btn btn-primary btn-block btn-lg" type="submit">Create Profile & Continue</button>
              </form>
            `}

            <div class="demo-callout">
              <div>
                <div style="font-weight:700;font-size:0.9rem;">Quick Preview</div>
                <div style="font-size:0.8rem;color:var(--ink-secondary);">Explore pre-seeded patient Ravi Kumar</div>
              </div>
              <button class="btn btn-secondary btn-sm" id="btn-demo-login">Demo Sign In</button>
            </div>

            <div class="auth-legal">
              <button type="button" data-legal="terms">Terms</button>
              <button type="button" data-legal="privacy">Privacy</button>
              <button type="button" data-legal="consent">Consent</button>
            </div>
          </div>
        </section>
      </div>
    `;

    app.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.onclick = () => {
        state.lang = btn.dataset.setLang;
        localStorage.setItem("bw_lang", state.lang);
        render();
      };
    });
    app.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.onclick = () => {
        state.authTab = btn.dataset.authTab;
        render();
      };
    });
    app.querySelectorAll("[data-legal]").forEach((btn) => {
      btn.onclick = () => openLegalModal(btn.dataset.legal);
    });

    const loginForm = document.getElementById("login-form");
    if (loginForm) {
      loginForm.onsubmit = async (e) => {
        e.preventDefault();
        try {
          const email = document.getElementById("login-email").value;
          const password = document.getElementById("login-password").value;
          const res = await API.login(email, password);
          API.setToken(res.token);
          await loadDashboard();
          state.route = "home";
          toast(`Welcome back, ${res.patient.name}`, "success");
          render();
        } catch (err) {
          toast(err.message, "danger");
        }
      };
    }

    const regForm = document.getElementById("register-form");
    if (regForm) {
      regForm.onsubmit = async (e) => {
        e.preventDefault();
        try {
          const res = await API.register({
            name: document.getElementById("reg-name").value,
            email: document.getElementById("reg-email").value,
            password: document.getElementById("reg-pass").value,
            age: Number(document.getElementById("reg-age").value),
            height_cm: Number(document.getElementById("reg-height").value),
            weight_kg: Number(document.getElementById("reg-weight").value),
            diagnosis: document.getElementById("reg-diagnosis").value,
            preferred_language: document.getElementById("reg-lang").value,
            consent_accepted: document.getElementById("reg-consent").checked
          });
          API.setToken(res.token);
          await loadDashboard();
          state.route = "home";
          toast("Profile created! Welcome to BreatheWell.", "success");
          render();
        } catch (err) {
          toast(err.message, "danger");
        }
      };
    }

    document.getElementById("btn-demo-login").onclick = async () => {
      try {
        const res = await API.demoLogin();
        API.setToken(res.token);
        await loadDashboard();
        state.route = "home";
        toast("Signed in as Ravi Kumar", "success");
        render();
      } catch (err) {
        toast(err.message, "danger");
      }
    };
  }

  /* ========================================================================
     RENDER: AUTHENTICATED SHELL + SUBVIEWS
     ======================================================================== */
  function renderWorkspace() {
    const d = state.dashboard;
    const p = d.patient;
    const app = document.getElementById("app");

    const navItems = [
      { id: "home", label: tr("navHome"), iconName: "home" },
      { id: "checkin", label: tr("navCheckin"), iconName: "checkin", pill: d.today_checkin ? "Done" : "Due" },
      { id: "exercise", label: tr("navExercise"), iconName: "exercise" },
      { id: "learn", label: tr("navLearn"), iconName: "learn" },
      { id: "progress", label: tr("navProgress"), iconName: "progress" },
      { id: "profile", label: tr("navProfile"), iconName: "profile" }
    ];

    const pageTitles = {
      home: `${getTimeGreeting()}, ${p.name}`,
      checkin: tr("dailyCheckinTitle"),
      exercise: state.activeExerciseId ? (findExercise(state.activeExerciseId)?.title || tr("exerciseProgramme")) : tr("exerciseProgramme"),
      learn: tr("learnTitle"),
      progress: tr("progressTitle"),
      profile: tr("profileTitle")
    };

    app.innerHTML = `
      <div class="workspace-shell">
        <aside class="sidebar">
          <div>
            <div class="sidebar-brand">
              <div class="sidebar-logo">${icon("lungs")}</div>
              <div>
                <div class="sidebar-brand-title">${tr("brand")}</div>
                <div class="sidebar-brand-sub">Pulmonary Rehab</div>
              </div>
            </div>

            <nav class="nav-list" aria-label="Main navigation">
              ${navItems.map((n) => `
                <button class="nav-item ${state.route === n.id ? "active" : ""}" data-nav="${n.id}">
                  ${icon(n.iconName)}
                  <span>${escapeHtml(n.label)}</span>
                  ${n.pill ? `<span class="nav-pill">${escapeHtml(n.pill)}</span>` : ""}
                </button>
              `).join("")}
            </nav>
          </div>

          <div class="sidebar-footer">
            <button class="btn btn-danger btn-sm btn-block" id="sidebar-emergency">
              ${icon("alert")} ${tr("emergencyBtn")}
            </button>
            <button class="btn btn-ghost btn-sm btn-block" id="btn-logout">
              ${tr("signOut")}
            </button>
          </div>
        </aside>

        <div class="main-area">
          <header class="topbar">
            <div class="topbar-left">
              <h1 class="topbar-title">${escapeHtml(pageTitles[state.route] || tr("brand"))}</h1>
            </div>
            <div class="topbar-right">
              <div class="lang-pill" title="Switch language">
                <button class="${state.lang === "en" ? "active" : ""}" data-quick-lang="en">EN</button>
                <button class="${state.lang === "ta" ? "active" : ""}" data-quick-lang="ta">தமிழ்</button>
              </div>
              <button class="btn btn-danger btn-sm" id="topbar-emergency">${icon("alert")} <span class="hide-sm">${tr("emergencyBtn")}</span></button>
              <button class="avatar-chip" data-nav="profile" title="Profile & Settings">
                <span class="avatar-circle">${escapeHtml(getInitials(p.name))}</span>
                <span style="font-size:0.86rem;font-weight:600;">${escapeHtml(p.name.split(" ")[0])}</span>
              </button>
            </div>
          </header>

          <main class="page-content" id="page-content"></main>
        </div>
      </div>

      <nav class="mobile-nav" aria-label="Mobile navigation">
        ${navItems.map((n) => `
          <button class="${state.route === n.id ? "active" : ""}" data-nav="${n.id}">
            ${icon(n.iconName)}
            <span>${escapeHtml(n.label)}</span>
          </button>
        `).join("")}
      </nav>
    `;

    app.querySelectorAll("[data-nav]").forEach((el) => {
      el.onclick = () => {
        const next = el.dataset.nav;
        if (next !== "exercise") {
          clearActiveTimer();
          state.activeExerciseId = null;
          state.player.running = false;
        }
        state.route = next;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    });

    app.querySelectorAll("[data-quick-lang]").forEach((btn) => {
      btn.onclick = async () => {
        const nextLang = btn.dataset.quickLang;
        state.lang = nextLang;
        localStorage.setItem("bw_lang", nextLang);
        try {
          const res = await API.updateProfile({ preferred_language: nextLang });
          state.dashboard.patient = res.patient;
        } catch (_) {}
        render();
      };
    });

    document.getElementById("sidebar-emergency").onclick = openEmergencyModal;
    document.getElementById("topbar-emergency").onclick = openEmergencyModal;
    document.getElementById("btn-logout").onclick = async () => {
      clearActiveTimer();
      try { await API.logout(); } catch (_) {}
      API.setToken(null);
      state.dashboard = null;
      render();
    };

    const container = document.getElementById("page-content");
    if (state.route === "home") renderHomePage(container);
    else if (state.route === "checkin") renderCheckinPage(container);
    else if (state.route === "exercise") {
      if (state.activeExerciseId) renderExercisePlayer(container, findExercise(state.activeExerciseId));
      else renderExerciseHub(container);
    }
    else if (state.route === "learn") renderLearnPage(container);
    else if (state.route === "progress") renderProgressPage(container);
    else if (state.route === "profile") renderProfilePage(container);
  }

  /* ------------------------------------------------------------------------
     PAGE 1: HOME DASHBOARD
     ------------------------------------------------------------------------ */
  function renderHomePage(container) {
    const d = state.dashboard;
    const pct = Math.min(100, Math.round((d.weekly_sessions / Math.max(1, d.weekly_goal)) * 100));
    const todayCount = d.today_exercises.length;
    const latestCheckin = d.today_checkin;

    container.innerHTML = `
      <div class="dashboard-grid">
        <div>
          <div class="hero-rehab-card">
            <div class="hero-rehab-meta">${icon("clock")} 20 minutes · Prescribed Daily Plan</div>
            <h2>${tr("todayRehab")}</h2>
            <p>${tr("todayRehabDesc")}</p>
            <div class="hero-actions">
              <button class="btn btn-hero-white btn-lg" id="home-start-session">
                ${tr("startSession")}
              </button>
              <button class="btn" style="background:rgba(255,255,255,0.16); color:#fff; border-color:rgba(255,255,255,0.28);" id="home-goto-checkin">
                ${latestCheckin ? "Check-in Logged ✓" : tr("dailyCheckinPrompt")}
              </button>
            </div>
          </div>

          <div style="margin-top:24px;">
            <div class="card-header" style="margin-bottom:12px;">
              <h3 class="card-title">${tr("quickAccess")}</h3>
              <span class="badge badge-teal">${escapeHtml(d.patient.diagnosis)}</span>
            </div>
            <div class="quick-access-grid">
              <button class="quick-tile" data-quick-cat="breathing">
                <div class="quick-icon">${icon("wind")}</div>
                <div>
                  <h4>Breathing</h4>
                  <p>Learn PLB & control techniques</p>
                </div>
              </button>
              <button class="quick-tile" data-quick-cat="all">
                <div class="quick-icon">${icon("exercise")}</div>
                <div>
                  <h4>Exercise</h4>
                  <p>ACBT, walking & strength</p>
                </div>
              </button>
              <button class="quick-tile" id="tile-checkin">
                <div class="quick-icon">${icon("checkin")}</div>
                <div>
                  <h4>Daily check-in</h4>
                  <p>Report Borg & symptoms</p>
                </div>
              </button>
              <button class="quick-tile" id="tile-learn">
                <div class="quick-icon">${icon("learn")}</div>
                <div>
                  <h4>Learn</h4>
                  <p>COPD education & safety plan</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">${tr("weeklyProgress")}</h3>
                <p class="card-subtitle">${d.weekly_sessions} ${tr("sessionsOf")} ${d.weekly_goal} ${tr("sessionsLabel")}</p>
              </div>
              <span class="badge ${pct >= 100 ? "badge-success" : "badge-teal"} tabular">${pct}%</span>
            </div>
            <div class="progress-bar-track">
              <div class="progress-bar-fill" style="width:${pct}%"></div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:16px; text-align:center;">
              <div style="background:var(--bg-canvas); padding:10px; border-radius:12px;">
                <div style="font-size:1.2rem; font-weight:800;" class="tabular">${todayCount}</div>
                <div style="font-size:0.75rem; color:var(--ink-muted);">Today</div>
              </div>
              <div style="background:var(--bg-canvas); padding:10px; border-radius:12px;">
                <div style="font-size:1.2rem; font-weight:800;" class="tabular">${d.streak_days}d</div>
                <div style="font-size:0.75rem; color:var(--ink-muted);">Streak</div>
              </div>
              <div style="background:var(--bg-canvas); padding:10px; border-radius:12px;">
                <div style="font-size:1.2rem; font-weight:800;" class="tabular">${d.avg_borg ?? "—"}</div>
                <div style="font-size:0.75rem; color:var(--ink-muted);">Avg Borg</div>
              </div>
            </div>
            <button class="btn btn-soft btn-sm btn-block" style="margin-top:14px;" id="home-view-progress">
              View detailed progress
            </button>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Today's Clinical Status</h3>
              <span class="badge ${latestCheckin ? (latestCheckin.breathing_status === "usual" ? "badge-success" : latestCheckin.breathing_status === "worse" ? "badge-warn" : "badge-danger") : "badge-neutral"}">
                ${latestCheckin ? latestCheckin.breathing_status.toUpperCase() : "PENDING"}
              </span>
            </div>
            ${latestCheckin ? `
              <p style="font-size:0.9rem; color:var(--ink-secondary);">
                Borg Score: <strong>${latestCheckin.borg_score}/10</strong> · Fatigue: <strong style="text-transform:capitalize;">${escapeHtml(latestCheckin.fatigue)}</strong><br/>
                Readiness: <strong style="text-transform:capitalize;">${escapeHtml(latestCheckin.ready_to_exercise)}</strong>
              </p>
            ` : `
              <p style="font-size:0.9rem; color:var(--ink-secondary); margin-bottom:12px;">
                Complete your 30-second symptom check-in before starting today's exercises.
              </p>
              <button class="btn btn-secondary btn-sm btn-block" id="home-checkin-cta">Log Daily Check-in</button>
            `}
          </div>
        </div>
      </div>
    `;

    document.getElementById("home-start-session").onclick = () => {
      state.route = "exercise";
      state.selectedCategory = "all";
      state.activeExerciseId = "pursed_lip";
      resetPlayerForExercise(findExercise("pursed_lip"));
      render();
    };
    document.getElementById("home-goto-checkin").onclick = () => { state.route = "checkin"; render(); };
    document.getElementById("tile-checkin").onclick = () => { state.route = "checkin"; render(); };
    document.getElementById("tile-learn").onclick = () => { state.route = "learn"; render(); };
    document.getElementById("home-view-progress").onclick = () => { state.route = "progress"; render(); };
    const cta = document.getElementById("home-checkin-cta");
    if (cta) cta.onclick = () => { state.route = "checkin"; render(); };

    container.querySelectorAll("[data-quick-cat]").forEach((btn) => {
      btn.onclick = () => {
        state.route = "exercise";
        state.selectedCategory = btn.dataset.quickCat;
        state.activeExerciseId = null;
        render();
      };
    });
  }

  /* ------------------------------------------------------------------------
     PAGE 2: DAILY SYMPTOM CHECK-IN
     ------------------------------------------------------------------------ */
  function renderCheckinPage(container) {
    const f = state.checkinForm;
    const history = state.dashboard.checkins || [];
    const needsCaution = f.breathing_status === "severe" || f.borg_score >= 7 || f.ready_to_exercise === "no";

    container.innerHTML = `
      <div class="checkin-layout">
        <form class="card" id="checkin-form">
          <div class="card-header">
            <div>
              <h2 class="card-title">${tr("dailyCheckinTitle")}</h2>
              <p class="card-subtitle">Monitor daily COPD symptoms before starting rehabilitation.</p>
            </div>
            <span class="badge badge-teal tabular">${escapeHtml(state.dashboard.today)}</span>
          </div>

          <div class="field">
            <label>${tr("howBreathing")}</label>
            <div class="status-choice-grid">
              ${[
                { id: "usual", label: tr("usual"), sub: "Baseline comfort", emoji: "🙂" },
                { id: "worse", label: tr("worse"), sub: "Slightly harder", emoji: "😐" },
                { id: "severe", label: tr("severe"), sub: "Very difficult", emoji: "😟" }
              ].map((opt) => `
                <button type="button" class="choice-card ${f.breathing_status === opt.id ? `selected-${opt.id}` : ""}" data-breathing="${opt.id}">
                  <span style="font-size:1.45rem;">${opt.emoji}</span>
                  <strong>${escapeHtml(opt.label)}</strong>
                  <span style="font-size:0.76rem;opacity:0.85;">${escapeHtml(opt.sub)}</span>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="field">
            <label>${tr("breathlessnessTitle")}: <strong class="tabular">${escapeHtml(DATA.borgDescriptions[f.borg_score])}</strong></label>
            <div class="borg-scale">
              ${Array.from({ length: 11 }, (_, n) => {
                const cls = f.borg_score === n ? (n <= 3 ? "active-low" : n <= 6 ? "active-mid" : "active-high") : "";
                return `<button type="button" class="borg-btn tabular ${cls}" data-borg="${n}">${n}</button>`;
              }).join("")}
            </div>
          </div>

          <div class="field">
            <label>${tr("fatigueTitle")}</label>
            <div class="chip-group">
              ${["none", "mild", "moderate", "severe"].map((lvl) => `
                <button type="button" class="chip-btn ${f.fatigue === lvl ? "active" : ""}" data-fatigue="${lvl}" style="text-transform:capitalize;">${lvl}</button>
              `).join("")}
            </div>
          </div>

          <div class="field">
            <label>${tr("coughTitle")}</label>
            <div class="chip-group">
              ${DATA.coughOptions.map((cOpt) => `
                <button type="button" class="chip-btn ${f.cough_sputum.includes(cOpt) ? "active" : ""}" data-cough="${escapeHtml(cOpt)}">${escapeHtml(cOpt)}</button>
              `).join("")}
            </div>
          </div>

          <div class="field">
            <label>${tr("readyTitle")}</label>
            <div class="status-choice-grid">
              ${[
                { id: "yes", label: "Yes, ready" },
                { id: "modified", label: "Light pacing only" },
                { id: "no", label: "No / Need assistance" }
              ].map((r) => `
                <button type="button" class="choice-card ${f.ready_to_exercise === r.id ? "selected-teal" : ""}" data-ready="${r.id}">
                  <strong>${escapeHtml(r.label)}</strong>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="field">
            <label for="checkin-notes">Optional notes for your physiotherapist</label>
            <textarea class="textarea" id="checkin-notes" placeholder="e.g., Slept well, used reliever inhaler at 8am...">${escapeHtml(f.notes)}</textarea>
          </div>

          ${needsCaution ? `
            <div class="alert-box alert-danger" style="margin-bottom:16px;">
              <div>${icon("alert")}</div>
              <div>
                <strong>Clinical Safety Notice:</strong> Your symptom rating suggests resting today. Avoid strenuous training, practice gentle breathing control, and contact your physiotherapist or doctor if symptoms worsen.
              </div>
            </div>
          ` : ""}

          <button class="btn btn-primary btn-lg btn-block" type="submit">${tr("submitCheckin")}</button>
        </form>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Recent Symptom Check-ins</h3>
            <span class="badge badge-neutral">${history.length}</span>
          </div>
          ${history.length === 0 ? `<p class="card-subtitle">No check-ins logged yet.</p>` : `
            <div style="display:flex; flex-direction:column; gap:12px;">
              ${history.slice(0, 6).map((c) => `
                <div class="card card-compact" style="background:var(--bg-canvas);">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <strong class="tabular">${escapeHtml(c.checkin_date)}</strong>
                    <span class="badge ${c.breathing_status === "usual" ? "badge-success" : c.breathing_status === "worse" ? "badge-warn" : "badge-danger"}">
                      ${escapeHtml(c.breathing_status)} · Borg ${c.borg_score}/10
                    </span>
                  </div>
                  <div style="font-size:0.83rem;color:var(--ink-secondary);margin-top:6px;">
                    Fatigue: <strong style="text-transform:capitalize;">${escapeHtml(c.fatigue)}</strong> ·
                    Cough: ${escapeHtml((c.cough_sputum || []).join(", "))}
                  </div>
                  ${c.notes ? `<div style="font-size:0.82rem;color:var(--ink-muted);margin-top:4px;">"${escapeHtml(c.notes)}"</div>` : ""}
                </div>
              `).join("")}
            </div>
          `}
        </div>
      </div>
    `;

    container.querySelectorAll("[data-breathing]").forEach((btn) => {
      btn.onclick = () => { f.breathing_status = btn.dataset.breathing; renderCheckinPage(container); };
    });
    container.querySelectorAll("[data-borg]").forEach((btn) => {
      btn.onclick = () => { f.borg_score = Number(btn.dataset.borg); renderCheckinPage(container); };
    });
    container.querySelectorAll("[data-fatigue]").forEach((btn) => {
      btn.onclick = () => { f.fatigue = btn.dataset.fatigue; renderCheckinPage(container); };
    });
    container.querySelectorAll("[data-ready]").forEach((btn) => {
      btn.onclick = () => { f.ready_to_exercise = btn.dataset.ready; renderCheckinPage(container); };
    });
    container.querySelectorAll("[data-cough]").forEach((btn) => {
      btn.onclick = () => {
        const val = btn.dataset.cough;
        if (val === "No significant change") {
          f.cough_sputum = ["No significant change"];
        } else {
          f.cough_sputum = f.cough_sputum.filter((x) => x !== "No significant change");
          if (f.cough_sputum.includes(val)) f.cough_sputum = f.cough_sputum.filter((x) => x !== val);
          else f.cough_sputum.push(val);
          if (f.cough_sputum.length === 0) f.cough_sputum = ["No significant change"];
        }
        renderCheckinPage(container);
      };
    });
    document.getElementById("checkin-notes").oninput = (e) => { f.notes = e.target.value; };

    document.getElementById("checkin-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await API.createCheckin(f);
        await loadDashboard();
        toast("Daily symptom check-in saved!", "success");
        if (needsCaution) {
          showModal(
            "Rest & Contact Guidance",
            `<p style="color:var(--ink-secondary);line-height:1.6;">Your check-in was saved. Because you reported elevated symptoms, we recommend resting today or using only gentle Pursed-Lip Breathing. You can message your physiotherapist anytime from Profile & Settings.</p>`,
            `<button class="btn btn-secondary" onclick="document.getElementById('bw-modal-close').click()">Stay Here</button>
             <button class="btn btn-primary" id="modal-msg-physio">Message Physiotherapist</button>`
          );
          document.getElementById("modal-msg-physio").onclick = () => {
            document.getElementById("bw-modal-close").click();
            state.route = "profile";
            render();
          };
        }
        render();
      } catch (err) {
        toast(err.message, "danger");
      }
    };
  }

  /* ------------------------------------------------------------------------
     PAGE 3: EXERCISE PROGRAMME HUB & GUIDED PLAYERS
     ------------------------------------------------------------------------ */
  function renderExerciseHub(container) {
    const todayDoneIds = new Set((state.dashboard.today_exercises || []).map((l) => l.exercise_id));
    const cats = DATA.categories;
    const filtered = state.selectedCategory === "all" ? cats : cats.filter((c) => c.id === state.selectedCategory);

    container.innerHTML = `
      <div class="card-header" style="margin-bottom:18px; flex-wrap:wrap;">
        <div>
          <h2 style="font-size:1.3rem;font-weight:800;">${tr("exerciseProgramme")}</h2>
          <p class="card-subtitle">${tr("chooseCategory")}</p>
        </div>
        <div class="chip-group">
          <button class="chip-btn ${state.selectedCategory === "all" ? "active" : ""}" data-filter-cat="all">All (5)</button>
          ${cats.map((c) => `
            <button class="chip-btn ${state.selectedCategory === c.id ? "active" : ""}" data-filter-cat="${c.id}">${escapeHtml(c.title)}</button>
          `).join("")}
        </div>
      </div>

      <div class="exercise-cat-grid">
        ${filtered.flatMap((cat) => cat.exercises.map((ex) => {
          const doneToday = todayDoneIds.has(ex.id);
          return `
            <div class="exercise-card">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
                  <span class="badge badge-teal">${escapeHtml(cat.title)}</span>
                  ${doneToday ? `<span class="badge badge-success">Done today ✓</span>` : `<span class="badge badge-neutral">${escapeHtml(ex.level)}</span>`}
                </div>
                <h3 style="font-size:1.1rem;font-weight:800;">${escapeHtml(ex.title)}</h3>
                <p class="card-subtitle" style="margin-top:6px;">${escapeHtml(ex.subtitle)}</p>
              </div>
              <div>
                <div style="display:flex;align-items:center;gap:8px;font-size:0.84rem;color:var(--ink-secondary);margin-bottom:14px;">
                  ${icon("clock")} <span>${escapeHtml(ex.durationLabel)}</span>
                </div>
                <button class="btn btn-primary btn-block" data-open-ex="${ex.id}">
                  ${doneToday ? "Practice Again" : tr("startExercise")}
                </button>
              </div>
            </div>
          `;
        })).join("")}
      </div>
    `;

    container.querySelectorAll("[data-filter-cat]").forEach((btn) => {
      btn.onclick = () => {
        state.selectedCategory = btn.dataset.filterCat;
        renderExerciseHub(container);
      };
    });

    container.querySelectorAll("[data-open-ex]").forEach((btn) => {
      btn.onclick = () => {
        const ex = findExercise(btn.dataset.openEx);
        if (!ex) return;
        state.activeExerciseId = ex.id;
        resetPlayerForExercise(ex);
        render();
      };
    });
  }

  function resetPlayerForExercise(ex) {
    clearActiveTimer();
    state.player = {
      running: false,
      paused: false,
      elapsedSec: 0,
      targetSec: ex.defaultSeconds || 300,
      phaseLabel: "Ready",
      phaseKind: "hold",
      phaseCue: "Press Start exercise when you are seated or standing safely.",
      acbtCycle: 1,
      acbtPhaseIdx: 0,
      acbtPhaseRemaining: ex.phases ? ex.phases[0].durationSec : 45,
      currentSet: 1,
      currentRep: 0,
      restRemaining: 0,
      walkingFeeling: "comfortable",
      intraBorg: 3
    };
  }

  function renderExercisePlayer(container, ex) {
    if (!ex) {
      state.activeExerciseId = null;
      renderExerciseHub(container);
      return;
    }

    const p = state.player;
    const audioEnabled = state.dashboard.patient.audio_cues;

    let interactiveStageHtml = "";
    if (ex.mode === "breathing_pacer") {
      interactiveStageHtml = `
        <div class="breathing-stage">
          <span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;border-color:rgba(255,255,255,0.28);">
            ${escapeHtml(ex.durationLabel)} · ${escapeHtml(ex.level)}
          </span>
          <div class="pacer-ring ${p.phaseKind}" id="pacer-ring">
            <div style="font-size:1.35rem;font-weight:800;" id="pacer-label">${escapeHtml(p.phaseLabel)}</div>
            <div style="font-size:0.9rem;opacity:0.9;margin-top:4px;" class="tabular" id="pacer-elapsed">${formatMMSS(p.elapsedSec)} / ${formatMMSS(p.targetSec)}</div>
          </div>
          <p id="pacer-cue" style="max-width:340px;font-size:0.95rem;opacity:0.94;">${escapeHtml(p.phaseCue)}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button class="btn btn-hero-white" id="player-toggle-btn">${p.running ? "Pause" : (p.elapsedSec > 0 ? "Resume" : tr("startExercise"))}</button>
            <button class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28);" id="player-complete-btn">${tr("markCompleted")}</button>
          </div>
        </div>
      `;
    } else if (ex.mode === "acbt_cycle") {
      const currentPhase = ex.phases[p.acbtPhaseIdx];
      interactiveStageHtml = `
        <div class="breathing-stage">
          <span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;border-color:rgba(255,255,255,0.28);">
            Cycle ${p.acbtCycle} · Stage ${p.acbtPhaseIdx + 1} of ${ex.phases.length}
          </span>
          <div class="pacer-ring ${p.running ? "inhale" : "hold"}" id="acbt-ring">
            <div style="font-size:1.05rem;font-weight:700;padding:0 16px;" id="acbt-phase-name">${escapeHtml(currentPhase.name)}</div>
            <div style="font-size:1.8rem;font-weight:800;margin-top:6px;" class="tabular" id="acbt-phase-rem">${formatMMSS(p.acbtPhaseRemaining)}</div>
          </div>
          <p id="acbt-cue" style="max-width:360px;font-size:0.95rem;">${escapeHtml(currentPhase.cue)}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button class="btn btn-hero-white" id="player-toggle-btn">${p.running ? "Pause Cycle" : (p.elapsedSec > 0 ? "Resume Cycle" : tr("startExercise"))}</button>
            <button class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28);" id="acbt-next-phase">Next Stage →</button>
            <button class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28);" id="player-complete-btn">${tr("markCompleted")}</button>
          </div>
        </div>
      `;
    } else if (ex.mode === "walking_timer") {
      const remaining = Math.max(0, p.targetSec - p.elapsedSec);
      const pct = Math.min(1, p.elapsedSec / Math.max(1, p.targetSec));
      const r = 92;
      const circ = 2 * Math.PI * r;
      const offset = circ * (1 - pct);
      interactiveStageHtml = `
        <div class="card" style="text-align:center;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
            <span class="badge badge-teal">Your prescribed walking session</span>
            <div class="chip-group">
              ${[300, 600, 900].map((sec) => `
                <button type="button" class="chip-btn ${p.targetSec === sec ? "active" : ""}" data-walk-dur="${sec}">${sec / 60} min</button>
              `).join("")}
            </div>
          </div>
          <div class="walk-ring-wrap" style="margin:12px auto;">
            <svg width="220" height="220" viewBox="0 0 220 220">
              <circle cx="110" cy="110" r="${r}" fill="none" stroke="#e2eeee" stroke-width="14" />
              <circle id="walk-progress-circle" cx="110" cy="110" r="${r}" fill="none" stroke="#0c7b7c" stroke-width="14"
                stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
                transform="rotate(-90 110 110)" />
            </svg>
            <div class="walk-ring-center">
              <div class="walk-time tabular" id="walk-remaining">${formatMMSS(remaining)}</div>
              <div style="font-size:0.8rem;color:var(--ink-muted);margin-top:4px;">Time remaining</div>
            </div>
          </div>

          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:14px 0 18px;">
            <button class="btn btn-primary" id="player-toggle-btn">${p.running ? "Pause" : (p.elapsedSec > 0 ? "Resume" : "Start Walk")}</button>
            <button class="btn btn-secondary" id="walk-stop-btn">Stop & Log</button>
          </div>

          <div style="text-align:left; border-top:1px solid var(--border-subtle); padding-top:16px;">
            <div class="field">
              <label>Intra-session Breathlessness (Borg Score: <strong class="tabular">${p.intraBorg}/10</strong>)</label>
              <div class="borg-scale">
                ${Array.from({ length: 11 }, (_, n) => `
                  <button type="button" class="borg-btn tabular ${p.intraBorg === n ? (n <= 3 ? "active-low" : n <= 6 ? "active-mid" : "active-high") : ""}" data-intra-borg="${n}">${n}</button>
                `).join("")}
              </div>
            </div>
            <div class="field" style="margin-bottom:0;">
              <label>How are you feeling?</label>
              <div class="chip-group">
                ${[
                  { id: "comfortable", label: "Comfortable" },
                  { id: "tired", label: "Tired" },
                  { id: "breathless", label: "Breathless" },
                  { id: "stopped", label: "Need to stop" }
                ].map((fl) => `
                  <button type="button" class="chip-btn ${p.walkingFeeling === fl.id ? "active" : ""}" data-walk-feel="${fl.id}">${fl.label}</button>
                `).join("")}
              </div>
            </div>
          </div>
        </div>
      `;
    } else {
      // Strength / Mobility rep & set tracker
      const targetSets = ex.targetSets || 2;
      const targetReps = ex.targetReps || 10;
      interactiveStageHtml = `
        <div class="breathing-stage">
          <span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;border-color:rgba(255,255,255,0.28);">
            ${targetReps} reps · ${targetSets} sets · ${escapeHtml(ex.level)}
          </span>
          <div class="pacer-ring ${p.restRemaining > 0 ? "exhale" : "inhale"}">
            <div style="font-size:0.88rem;opacity:0.9;">Set ${p.currentSet} of ${targetSets}</div>
            <div style="font-size:2.4rem;font-weight:800;" class="tabular">${p.restRemaining > 0 ? `${p.restRemaining}s` : `${p.currentRep}/${targetReps}`}</div>
            <div style="font-size:0.82rem;opacity:0.85;">${p.restRemaining > 0 ? "Rest & breathe" : "Repetitions"}</div>
          </div>
          <p style="font-size:0.94rem;max-width:340px;">
            ${p.restRemaining > 0 ? "Take calm pursed-lip breaths before your next set." : "Exhale gently on effort, move smoothly without rushing."}
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button class="btn btn-hero-white" id="rep-add-btn" ${p.restRemaining > 0 ? "disabled" : ""}>+1 Rep Completed</button>
            <button class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28);" id="player-complete-btn">${tr("markCompleted")}</button>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <button class="btn btn-ghost btn-sm" id="back-to-programme">← Back to programme</button>
        <span class="badge badge-teal">${escapeHtml(ex.durationLabel)}</span>
      </div>

      <div class="player-grid">
        <div>${interactiveStageHtml}</div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <h3 class="card-title" style="margin-bottom:12px;">Instructions</h3>
            <ol class="step-list">
              ${ex.instructions.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
            </ol>
          </div>

          <div class="alert-box alert-warn">
            <div>${icon("alert")}</div>
            <div>
              <strong>${tr("safetyTitle")}:</strong> ${tr("safetyBody")}
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("back-to-programme").onclick = () => {
      clearActiveTimer();
      state.activeExerciseId = null;
      render();
    };

    const toggleBtn = document.getElementById("player-toggle-btn");
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        if (p.running) {
          p.running = false;
          clearActiveTimer();
          renderExercisePlayer(container, ex);
        } else {
          startExerciseLoop(container, ex, audioEnabled);
        }
      };
    }

    const completeBtn = document.getElementById("player-complete-btn");
    if (completeBtn) {
      completeBtn.onclick = () => finishAndLogExercise(ex, "completed");
    }

    const acbtNextBtn = document.getElementById("acbt-next-phase");
    if (acbtNextBtn) {
      acbtNextBtn.onclick = () => {
        p.acbtPhaseIdx = (p.acbtPhaseIdx + 1) % ex.phases.length;
        if (p.acbtPhaseIdx === 0) p.acbtCycle += 1;
        p.acbtPhaseRemaining = ex.phases[p.acbtPhaseIdx].durationSec;
        speakCue(ex.phases[p.acbtPhaseIdx].name, audioEnabled);
        renderExercisePlayer(container, ex);
      };
    }

    container.querySelectorAll("[data-walk-dur]").forEach((btn) => {
      btn.onclick = () => {
        if (p.running) return;
        p.targetSec = Number(btn.dataset.walkDur);
        p.elapsedSec = 0;
        renderExercisePlayer(container, ex);
      };
    });

    container.querySelectorAll("[data-intra-borg]").forEach((btn) => {
      btn.onclick = () => {
        p.intraBorg = Number(btn.dataset.intraBorg);
        if (p.intraBorg >= 7) {
          toast("High Borg rating (7+). Please slow down or pause to recover.", "danger");
        }
        renderExercisePlayer(container, ex);
      };
    });

    container.querySelectorAll("[data-walk-feel]").forEach((btn) => {
      btn.onclick = () => {
        p.walkingFeeling = btn.dataset.walkFeel;
        if (p.walkingFeeling === "stopped") {
          p.running = false;
          clearActiveTimer();
          finishAndLogExercise(ex, "stopped_early");
          return;
        }
        renderExercisePlayer(container, ex);
      };
    });

    const walkStopBtn = document.getElementById("walk-stop-btn");
    if (walkStopBtn) {
      walkStopBtn.onclick = () => {
        p.running = false;
        clearActiveTimer();
        finishAndLogExercise(ex, p.elapsedSec >= p.targetSec * 0.6 ? "completed" : "stopped_early");
      };
    }

    const repAddBtn = document.getElementById("rep-add-btn");
    if (repAddBtn) {
      repAddBtn.onclick = () => {
        const targetSets = ex.targetSets || 2;
        const targetReps = ex.targetReps || 10;
        p.currentRep += 1;
        p.elapsedSec += 6;
        if (p.currentRep >= targetReps) {
          if (p.currentSet < targetSets) {
            p.restRemaining = 30;
            speakCue("Set complete. Rest for 30 seconds.", audioEnabled);
            clearActiveTimer();
            state.activeTimer = setInterval(() => {
              p.restRemaining -= 1;
              p.elapsedSec += 1;
              if (p.restRemaining <= 0) {
                clearActiveTimer();
                p.currentSet += 1;
                p.currentRep = 0;
                speakCue(`Begin set ${p.currentSet}.`, audioEnabled);
              }
              if (state.route === "exercise" && state.activeExerciseId === ex.id) {
                renderExercisePlayer(container, ex);
              }
            }, 1000);
          } else {
            finishAndLogExercise(ex, "completed");
            return;
          }
        }
        renderExercisePlayer(container, ex);
      };
    }
  }

  function startExerciseLoop(container, ex, audioEnabled) {
    const p = state.player;
    p.running = true;
    clearActiveTimer();

    if (ex.mode === "breathing_pacer") {
      const cycleLen = ex.inhaleSec + (ex.holdSec || 0) + ex.exhaleSec;
      const updateBreathingPhase = () => {
        const pos = p.elapsedSec % cycleLen;
        let nextKind = "inhale";
        let nextLabel = "Inhale";
        let nextCue = `Breathe in gently through your nose (${ex.inhaleSec}s)`;
        if (pos >= ex.inhaleSec && pos < ex.inhaleSec + (ex.holdSec || 0)) {
          nextKind = "hold";
          nextLabel = "Hold";
          nextCue = "Hold softly without straining";
        } else if (pos >= ex.inhaleSec + (ex.holdSec || 0)) {
          nextKind = "exhale";
          nextLabel = "Exhale";
          nextCue = `Blow out slowly through pursed lips (${ex.exhaleSec}s)`;
        }
        if (nextLabel !== p.phaseLabel) speakCue(nextLabel, audioEnabled);
        p.phaseKind = nextKind;
        p.phaseLabel = nextLabel;
        p.phaseCue = nextCue;
      };
      updateBreathingPhase();
      renderExercisePlayer(container, ex);

      state.activeTimer = setInterval(() => {
        p.elapsedSec += 1;
        updateBreathingPhase();
        const ring = document.getElementById("pacer-ring");
        const lbl = document.getElementById("pacer-label");
        const elap = document.getElementById("pacer-elapsed");
        const cue = document.getElementById("pacer-cue");
        if (ring && lbl && elap && cue) {
          ring.className = `pacer-ring ${p.phaseKind}`;
          lbl.textContent = p.phaseLabel;
          elap.textContent = `${formatMMSS(p.elapsedSec)} / ${formatMMSS(p.targetSec)}`;
          cue.textContent = p.phaseCue;
        }
        if (p.elapsedSec >= p.targetSec) {
          clearActiveTimer();
          p.running = false;
          finishAndLogExercise(ex, "completed");
        }
      }, 1000);
    } else if (ex.mode === "acbt_cycle") {
      speakCue(ex.phases[p.acbtPhaseIdx].name, audioEnabled);
      renderExercisePlayer(container, ex);
      state.activeTimer = setInterval(() => {
        p.elapsedSec += 1;
        p.acbtPhaseRemaining -= 1;
        if (p.acbtPhaseRemaining <= 0) {
          p.acbtPhaseIdx = (p.acbtPhaseIdx + 1) % ex.phases.length;
          if (p.acbtPhaseIdx === 0) p.acbtCycle += 1;
          p.acbtPhaseRemaining = ex.phases[p.acbtPhaseIdx].durationSec;
          speakCue(ex.phases[p.acbtPhaseIdx].name, audioEnabled);
          if (state.route === "exercise" && state.activeExerciseId === ex.id) {
            renderExercisePlayer(container, ex);
          }
          return;
        }
        const remEl = document.getElementById("acbt-phase-rem");
        if (remEl) remEl.textContent = formatMMSS(p.acbtPhaseRemaining);
      }, 1000);
    } else if (ex.mode === "walking_timer") {
      speakCue("Starting your walking session. Maintain a comfortable pace.", audioEnabled);
      renderExercisePlayer(container, ex);
      const circ = 2 * Math.PI * 92;
      state.activeTimer = setInterval(() => {
        p.elapsedSec += 1;
        const remaining = Math.max(0, p.targetSec - p.elapsedSec);
        const remEl = document.getElementById("walk-remaining");
        const circleEl = document.getElementById("walk-progress-circle");
        if (remEl) remEl.textContent = formatMMSS(remaining);
        if (circleEl) {
          const pct = Math.min(1, p.elapsedSec / Math.max(1, p.targetSec));
          circleEl.setAttribute("stroke-dashoffset", (circ * (1 - pct)).toFixed(2));
        }
        if (p.elapsedSec >= p.targetSec) {
          clearActiveTimer();
          p.running = false;
          speakCue("Walking session complete. Great job.", audioEnabled);
          finishAndLogExercise(ex, "completed");
        }
      }, 1000);
    }
  }

  async function finishAndLogExercise(ex, status) {
    clearActiveTimer();
    const p = state.player;
    const duration = Math.max(30, p.elapsedSec || 120);
    try {
      await API.logExercise({
        category: ex.category,
        exercise_id: ex.id,
        exercise_title: ex.title,
        duration_seconds: duration,
        sets_completed: ex.targetSets ? p.currentSet : 1,
        reps_completed: ex.targetReps ? (p.currentRep || ex.targetReps) : 0,
        borg_post: p.intraBorg,
        feeling: p.walkingFeeling,
        status
      });
      await loadDashboard();
      toast(
        status === "completed" ? `${ex.title} logged as completed!` : `${ex.title} paused & logged safely.`,
        status === "completed" ? "success" : "default"
      );
      state.activeExerciseId = null;
      render();
    } catch (err) {
      toast(err.message, "danger");
    }
  }

  /* ------------------------------------------------------------------------
     PAGE 4: LEARN & SAFETY (COPD EDUCATION + RED-FLAG ACTION PLAN)
     ------------------------------------------------------------------------ */
  function renderLearnPage(container) {
    const completedSet = new Set(state.dashboard.completed_education || []);
    container.innerHTML = `
      <div class="learn-grid">
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <div>
                <h2 class="card-title">Understanding COPD</h2>
                <p class="card-subtitle">Evidence-based physiotherapy guidance (${completedSet.size}/${DATA.educationModules.length} completed)</p>
              </div>
              <span class="badge badge-teal">Patient Library</span>
            </div>
          </div>

          ${DATA.educationModules.map((mod) => {
            const isOpen = state.expandedModuleId === mod.id;
            const isDone = completedSet.has(mod.id);
            return `
              <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                      <span class="badge badge-neutral">${escapeHtml(mod.readTime)}</span>
                      ${isDone ? `<span class="badge badge-success">Completed ✓</span>` : ""}
                    </div>
                    <h3 class="card-title">${escapeHtml(mod.title)}</h3>
                    <p class="card-subtitle" style="margin-top:4px;">${escapeHtml(mod.summary)}</p>
                  </div>
                  <button class="btn btn-soft btn-sm" data-toggle-mod="${mod.id}">${isOpen ? "Hide" : "Read"}</button>
                </div>

                ${isOpen ? `
                  <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--border-subtle);">
                    <ul class="step-list" style="padding-left:18px;">
                      ${mod.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
                    </ul>
                    ${!isDone ? `
                      <button class="btn btn-primary btn-sm" style="margin-top:14px;" data-complete-mod="${mod.id}">
                        Mark Lesson Completed
                      </button>
                    ` : ""}
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>

        <div class="card red-flag-card">
          <div style="display:flex;align-items:center;gap:10px;color:#b42318;">
            ${icon("alert")}
            <h3 class="card-title" style="color:#b42318;">Stop & Seek Medical Help Immediately If You Experience:</h3>
          </div>
          <ul class="red-flag-list">
            ${DATA.redFlags.map((rf) => `<li><span>●</span><span>${escapeHtml(rf)}</span></li>`).join("")}
          </ul>
          <button class="btn btn-danger btn-lg btn-block" id="learn-emergency-btn">Emergency Instructions</button>
          <p class="card-subtitle" style="margin-top:12px;">
            Emergency contact and action-plan thresholds should be clinically reviewed and configured for your location with your care team.
          </p>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-toggle-mod]").forEach((btn) => {
      btn.onclick = () => {
        state.expandedModuleId = state.expandedModuleId === btn.dataset.toggleMod ? null : btn.dataset.toggleMod;
        renderLearnPage(container);
      };
    });
    container.querySelectorAll("[data-complete-mod]").forEach((btn) => {
      btn.onclick = async () => {
        try {
          const res = await API.completeEducation(btn.dataset.completeMod);
          state.dashboard.completed_education = res.completed_education;
          toast("Lesson marked as completed!", "success");
          renderLearnPage(container);
        } catch (err) {
          toast(err.message, "danger");
        }
      };
    });
    document.getElementById("learn-emergency-btn").onclick = openEmergencyModal;
  }

  /* ------------------------------------------------------------------------
     PAGE 5: PROGRESS & ANALYTICS
     ------------------------------------------------------------------------ */
  function renderProgressPage(container) {
    const d = state.dashboard;
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;flex-wrap:wrap;gap:12px;">
        <div>
          <h2 style="font-size:1.3rem;font-weight:800;">Rehabilitation Progress</h2>
          <p class="card-subtitle">Weekly adherence, breathlessness trends, and exportable clinical log</p>
        </div>
        <button class="btn btn-secondary btn-sm" id="export-csv-btn">Download CSV Report</button>
      </div>

      <div class="kpi-row">
        <div class="kpi-card">
          <div class="kpi-label">This Week</div>
          <div class="kpi-value tabular">${d.weekly_sessions} / ${d.weekly_goal}</div>
          <div class="kpi-sub">Sessions completed</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Rehab Time</div>
          <div class="kpi-value tabular">${d.total_minutes} min</div>
          <div class="kpi-sub">Across all logged exercises</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Average Borg Score</div>
          <div class="kpi-value tabular">${d.avg_borg ?? "—"}</div>
          <div class="kpi-sub">0–10 breathlessness scale</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Active Streak</div>
          <div class="kpi-value tabular">${d.streak_days} days</div>
          <div class="kpi-sub">Check-ins or sessions</div>
        </div>
      </div>

      <div class="profile-grid" style="margin-bottom:20px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Weekly Sessions (Mon–Sun)</h3>
              <p class="card-subtitle">${d.weekly_sessions} sessions completed this week</p>
            </div>
          </div>
          <div class="chart-box">${renderWeeklyBarChart(d.weekly_bars)}</div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Breathlessness (Borg) Trend</h3>
              <p class="card-subtitle">Green band indicates comfortable target zone (0–4)</p>
            </div>
          </div>
          <div class="chart-box">${renderBorgTrendChart(d.checkins)}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Completed Exercise History</h3>
          <span class="badge badge-neutral">${d.exercise_logs.length} logs</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Exercise</th>
                <th>Category</th>
                <th>Duration</th>
                <th>Post Borg</th>
                <th>Feeling</th>
              </tr>
            </thead>
            <tbody>
              ${d.exercise_logs.length === 0 ? `
                <tr><td colspan="6" style="color:var(--ink-muted);">No exercise sessions logged yet.</td></tr>
              ` : d.exercise_logs.map((l) => `
                <tr>
                  <td class="tabular">${escapeHtml(l.completed_date)}</td>
                  <td><strong>${escapeHtml(l.exercise_title)}</strong></td>
                  <td style="text-transform:capitalize;">${escapeHtml(l.category.replace("_", " "))}</td>
                  <td class="tabular">${Math.max(1, Math.round(l.duration_seconds / 60))} min</td>
                  <td class="tabular">${l.borg_post !== null && l.borg_post !== undefined ? `${l.borg_post}/10` : "—"}</td>
                  <td><span class="badge ${l.status === "completed" ? "badge-success" : "badge-warn"}">${escapeHtml(l.feeling)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("export-csv-btn").onclick = async () => {
      try {
        await API.downloadCsvReport();
        toast("Progress report downloaded!", "success");
      } catch (err) {
        toast(err.message, "danger");
      }
    };
  }

  /* ------------------------------------------------------------------------
     PAGE 6: PROFILE & SETTINGS
     ------------------------------------------------------------------------ */
  function renderProfilePage(container) {
    const p = state.dashboard.patient;
    const msgs = state.dashboard.physio_messages || [];

    container.innerHTML = `
      <div class="profile-grid">
        <form class="card" id="profile-form">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:14px;">
              <div class="avatar-circle" style="width:52px;height:52px;font-size:1.15rem;">${escapeHtml(getInitials(p.name))}</div>
              <div>
                <h2 class="card-title">${escapeHtml(p.name)}</h2>
                <p class="card-subtitle">${escapeHtml(p.diagnosis)} · BMI ${p.bmi ?? "—"}</p>
              </div>
            </div>
            <span class="badge badge-teal">Patient</span>
          </div>

          <div class="field">
            <label for="prof-name">Full Name</label>
            <input class="input" id="prof-name" type="text" required value="${escapeHtml(p.name)}" />
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label for="prof-age">Age</label>
              <input class="input" id="prof-age" type="number" min="18" max="115" value="${p.age}" required />
            </div>
            <div class="field">
              <label for="prof-goal">Weekly Session Goal</label>
              <input class="input" id="prof-goal" type="number" min="1" max="7" value="${p.weekly_goal}" required />
            </div>
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label for="prof-height">Height (cm)</label>
              <input class="input" id="prof-height" type="number" min="100" max="240" value="${p.height_cm}" required />
            </div>
            <div class="field">
              <label for="prof-weight">Weight (kg)</label>
              <input class="input" id="prof-weight" type="number" min="25" max="250" step="0.5" value="${p.weight_kg}" required />
            </div>
          </div>

          <div class="field">
            <label for="prof-diag">Diagnosis</label>
            <input class="input" id="prof-diag" type="text" value="${escapeHtml(p.diagnosis)}" />
          </div>

          <button class="btn btn-primary btn-block" type="submit">Save Personal Information</button>
        </form>

        <div style="display:flex;flex-direction:column;gap:20px;">
          <div class="card">
            <h3 class="card-title" style="margin-bottom:8px;">Accessibility, Language & Reminders</h3>

            <div class="setting-row">
              <div>
                <strong>Language</strong>
                <div class="card-subtitle">English or தமிழ் interface</div>
              </div>
              <select class="select" id="set-lang" style="width:auto;">
                <option value="en" ${p.preferred_language === "en" ? "selected" : ""}>English</option>
                <option value="ta" ${p.preferred_language === "ta" ? "selected" : ""}>தமிழ் (Tamil)</option>
              </select>
            </div>

            <div class="setting-row">
              <div>
                <strong>Accessibility Font Size</strong>
                <div class="card-subtitle">Enlarge text across all screens</div>
              </div>
              <select class="select" id="set-font" style="width:auto;">
                <option value="standard" ${p.font_scale === "standard" ? "selected" : ""}>Standard</option>
                <option value="large" ${p.font_scale === "large" ? "selected" : ""}>Large</option>
                <option value="xlarge" ${p.font_scale === "xlarge" ? "selected" : ""}>Extra Large</option>
              </select>
            </div>

            <div class="setting-row">
              <div>
                <strong>Audio Breathing Cues</strong>
                <div class="card-subtitle">Spoken inhale / exhale guidance</div>
              </div>
              <label class="switch">
                <input type="checkbox" id="set-audio" ${p.audio_cues ? "checked" : ""} />
                <span class="switch-slider"></span>
              </label>
            </div>

            <div class="setting-row">
              <div>
                <strong>Exercise Reminders</strong>
                <div class="card-subtitle">Daily scheduled prompt (${escapeHtml(p.reminder_time)})</div>
              </div>
              <div style="display:flex;align-items:center;gap:10px;">
                <input class="input" type="time" id="set-rem-time" value="${escapeHtml(p.reminder_time)}" style="width:auto;padding:6px 10px;" />
                <label class="switch">
                  <input type="checkbox" id="set-rem-on" ${p.reminders_enabled ? "checked" : ""} />
                  <span class="switch-slider"></span>
                </label>
              </div>
            </div>

            <div class="setting-row">
              <div>
                <strong>Privacy & Consent</strong>
                <div class="card-subtitle">Telerehabilitation consent active</div>
              </div>
              <button type="button" class="btn btn-soft btn-sm" id="view-consent-btn">Review</button>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Contact Physiotherapist</h3>
                <p class="card-subtitle">Support & clinical assistance</p>
              </div>
              ${icon("phone")}
            </div>

            <form id="physio-form">
              <div class="form-grid-2">
                <div class="field">
                  <label for="physio-subj">Topic</label>
                  <input class="input" id="physio-subj" required placeholder="e.g., Breathlessness during walk" />
                </div>
                <div class="field">
                  <label for="physio-urg">Urgency</label>
                  <select class="select" id="physio-urg">
                    <option value="routine">Routine</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="physio-msg">Message</label>
                <textarea class="textarea" id="physio-msg" required placeholder="Describe your question or symptom change..."></textarea>
              </div>
              <button class="btn btn-secondary btn-block" type="submit">Send Message to Care Team</button>
            </form>

            ${msgs.length > 0 ? `
              <div style="margin-top:16px;display:flex;flex-direction:column;gap:10px;">
                ${msgs.slice(0, 3).map((m) => `
                  <div class="card card-compact" style="background:var(--bg-canvas);">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong>${escapeHtml(m.subject)}</strong>
                      <span class="badge ${m.urgency === "urgent" ? "badge-danger" : "badge-teal"}">${escapeHtml(m.urgency)}</span>
                    </div>
                    <p style="font-size:0.84rem;color:var(--ink-secondary);margin-top:4px;">${escapeHtml(m.message)}</p>
                    ${m.reply ? `<p style="font-size:0.82rem;color:var(--teal-800);margin-top:6px;background:var(--teal-50);padding:8px 10px;border-radius:8px;">${escapeHtml(m.reply)}</p>` : ""}
                  </div>
                `).join("")}
              </div>
            ` : ""}
          </div>
        </div>
      </div>
    `;

    document.getElementById("profile-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await API.updateProfile({
          name: document.getElementById("prof-name").value,
          age: Number(document.getElementById("prof-age").value),
          weekly_goal: Number(document.getElementById("prof-goal").value),
          height_cm: Number(document.getElementById("prof-height").value),
          weight_kg: Number(document.getElementById("prof-weight").value),
          diagnosis: document.getElementById("prof-diag").value
        });
        state.dashboard.patient = res.patient;
        toast("Personal profile updated!", "success");
        render();
      } catch (err) {
        toast(err.message, "danger");
      }
    };

    const saveSetting = async (patch, msg) => {
      try {
        const res = await API.updateProfile(patch);
        state.dashboard.patient = res.patient;
        applyPatientSettings(res.patient);
        toast(msg, "success");
        render();
      } catch (err) {
        toast(err.message, "danger");
      }
    };

    document.getElementById("set-lang").onchange = (e) => saveSetting({ preferred_language: e.target.value }, "Language updated");
    document.getElementById("set-font").onchange = (e) => saveSetting({ font_scale: e.target.value }, "Font size updated");
    document.getElementById("set-audio").onchange = (e) => saveSetting({ audio_cues: e.target.checked }, "Audio cue preference saved");
    document.getElementById("set-rem-on").onchange = (e) => saveSetting({ reminders_enabled: e.target.checked }, "Reminder preference saved");
    document.getElementById("set-rem-time").onchange = (e) => saveSetting({ reminder_time: e.target.value }, "Reminder time saved");
    document.getElementById("view-consent-btn").onclick = () => openLegalModal("consent");

    document.getElementById("physio-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await API.sendPhysioMessage({
          subject: document.getElementById("physio-subj").value,
          urgency: document.getElementById("physio-urg").value,
          message: document.getElementById("physio-msg").value
        });
        await loadDashboard();
        toast("Message sent to your physiotherapy team!", "success");
        render();
      } catch (err) {
        toast(err.message, "danger");
      }
    };
  }

  function render() {
    if (!API.getToken() || !state.dashboard) {
      renderAuthView();
    } else {
      renderWorkspace();
    }
  }

  async function init() {
    if (API.getToken()) {
      try {
        await loadDashboard();
      } catch (_) {
        API.setToken(null);
        state.dashboard = null;
      }
    }
    render();
  }

  init();
})();
