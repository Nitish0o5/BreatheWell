window.BW_UI = (function () {
  const icons = {
    lungs: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v7"/><path d="M12 10c-2 0-4.5-1.5-6-1.5C3.5 8.5 2 11 2 15c0 3 1.5 5 4 5 2 0 4-1 4-4v-6"/><path d="M12 10c2 0 4.5-1.5 6-1.5 2.5 0 4 2.5 4 6.5 0 3-1.5 5-4 5-2 0-4-1-4-4v-6"/></svg>`,
    home: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`,
    checkin: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    exercise: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4a2 2 0 1 0 4 0 2 2 0 0 0-4 0"/><path d="M7 20l3-6 3 2 2 4"/><path d="M14 14l-2-5-4 2-2-3"/><path d="M12 9l4 2 3-2"/></svg>`,
    learn: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    progress: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="7" rx="1"/><rect x="12" y="6" width="3" height="11" rx="1"/><rect x="17" y="13" width="3" height="4" rx="1"/></svg>`,
    profile: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5"/></svg>`,
    alert: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    clock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    wind: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>`,
    phone: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`
  };

  function icon(name) {
    return icons[name] || "";
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(message, variant = "default") {
    const root = document.getElementById("toast-root");
    const el = document.createElement("div");
    el.className = `toast ${variant === "success" ? "toast-success" : variant === "danger" ? "toast-danger" : ""}`;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3400);
  }

  function showModal(title, bodyHtml, footerHtml = "") {
    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="modal-backdrop" id="bw-modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="card-header">
            <h3 class="card-title">${escapeHtml(title)}</h3>
            <button class="btn btn-ghost btn-sm" id="bw-modal-close" aria-label="Close">✕</button>
          </div>
          <div>${bodyHtml}</div>
          ${footerHtml ? `<div style="margin-top:20px; display:flex; justify-content:flex-end; gap:10px;">${footerHtml}</div>` : ""}
        </div>
      </div>
    `;
    const close = () => { root.innerHTML = ""; };
    document.getElementById("bw-modal-close").onclick = close;
    document.getElementById("bw-modal-backdrop").onclick = (e) => {
      if (e.target.id === "bw-modal-backdrop") close();
    };
    return close;
  }

  function speakCue(text, enabled) {
    if (!enabled) return;
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 0.92;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {
      // Ignore speech errors in headless or unsupported browsers
    }
  }

  function renderWeeklyBarChart(bars) {
    const maxVal = Math.max(2, ...bars.map((b) => b.sessions));
    const width = 520;
    const height = 190;
    const padL = 28;
    const padB = 30;
    const chartH = height - padB - 20;
    const colW = (width - padL - 16) / bars.length;

    const svgBars = bars.map((b, i) => {
      const h = Math.round((b.sessions / maxVal) * chartH);
      const x = padL + i * colW + colW * 0.22;
      const w = colW * 0.56;
      const y = 20 + chartH - h;
      const fill = b.sessions > 0 ? "#0f8b8d" : "#dce7e7";
      return `
        <g>
          <rect x="${x}" y="${y}" width="${w}" height="${Math.max(4, h)}" rx="7" fill="${fill}" />
          ${b.sessions > 0 ? `<text x="${x + w / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#064e4e">${b.sessions}</text>` : ""}
          <text x="${x + w / 2}" y="${height - 10}" text-anchor="middle" font-size="12" font-weight="600" fill="#526D71">${escapeHtml(b.day)}</text>
        </g>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:${width}px; display:block;">
        <line x1="${padL}" y1="${20 + chartH}" x2="${width - 12}" y2="${20 + chartH}" stroke="#dce7e7" stroke-width="1.5" />
        ${svgBars}
      </svg>
    `;
  }

  function renderBorgTrendChart(checkins) {
    const items = [...checkins].slice(0, 10).reverse();
    if (items.length === 0) {
      return `<p class="card-subtitle">Complete daily check-ins to see your breathlessness trend.</p>`;
    }
    const width = 520;
    const height = 190;
    const padL = 32;
    const padR = 20;
    const padT = 18;
    const padB = 30;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;

    const pts = items.map((c, idx) => {
      const x = items.length === 1 ? padL + innerW / 2 : padL + (idx / (items.length - 1)) * innerW;
      const y = padT + ((10 - c.borg_score) / 10) * innerH;
      return { x, y, borg: c.borg_score, date: c.checkin_date.slice(5) };
    });

    const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    return `
      <svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:${width}px; display:block;">
        <rect x="${padL}" y="${padT + innerH * 0.6}" width="${innerW}" height="${innerH * 0.4}" fill="#e8f7ee" opacity="0.65" />
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + innerH}" stroke="#dce7e7" />
        <line x1="${padL}" y1="${padT + innerH}" x2="${padL + innerW}" y2="${padT + innerH}" stroke="#dce7e7" />
        <text x="8" y="${padT + 8}" font-size="10" fill="#688186">10</text>
        <text x="12" y="${padT + innerH * 0.5}" font-size="10" fill="#688186">5</text>
        <text x="12" y="${padT + innerH}" font-size="10" fill="#688186">0</text>
        ${pts.length > 1 ? `<polyline fill="none" stroke="#0c7b7c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />` : ""}
        ${pts.map((p) => `
          <g>
            <circle cx="${p.x}" cy="${p.y}" r="5" fill="#fff" stroke="${p.borg >= 7 ? '#dc2626' : p.borg >= 4 ? '#d97706' : '#0c7b7c'}" stroke-width="2.5" />
            <text x="${p.x}" y="${p.y - 9}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#102a2e">${p.borg}</text>
            <text x="${p.x}" y="${height - 10}" text-anchor="middle" font-size="10" fill="#688186">${escapeHtml(p.date)}</text>
          </g>
        `).join("")}
      </svg>
    `;
  }

  return { icon, escapeHtml, toast, showModal, speakCue, renderWeeklyBarChart, renderBorgTrendChart };
})();
