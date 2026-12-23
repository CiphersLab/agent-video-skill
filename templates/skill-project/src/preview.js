// Stage 5 browser preview + approval gate:
// play/pause, scrubber, scene jumps, brand-kit picker, live colour pickers,
// Save as brand kit, and Approve this cut -> exact render command.

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const HEX6 = /^#[0-9a-fA-F]{6}$/;
const toHex6 = (v, fallback = "#000000") => (typeof v === "string" && HEX6.test(v) ? v.toLowerCase() : fallback);

function fmtTime(sec) {
  sec = Math.max(0, Number(sec) || 0);
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

function pickerGroups(kit) {
  const p = kit.palette || {};
  const cap = p.caption || {};
  const chat = p.chat || {};
  const stops = (p.backdrop?.stops || []).map((c, i) => ({
    path: `palette.backdrop.stops.${i}`,
    label: `Backdrop ${i + 1}`,
    value: c,
  }));
  return [
    {
      title: "Backdrop & accents",
      items: [
        ...stops,
        { path: "palette.primary", label: "Primary", value: p.primary },
        { path: "palette.accent", label: "Accent", value: p.accent },
        { path: "palette.highlight", label: "Highlight", value: p.highlight },
        { path: "palette.surface", label: "Card surface", value: p.surface },
        { path: "palette.ink", label: "Ink", value: p.ink },
      ],
    },
    {
      title: "Captions",
      items: [
        { path: "palette.caption.bg", label: "Pill background", value: cap.bg || "#ffffff" },
        { path: "palette.caption.text", label: "Caption text", value: cap.text },
        { path: "palette.caption.highlight_bg", label: "Active word fill", value: cap.highlight_bg },
        { path: "palette.caption.highlight_text", label: "Active word text", value: cap.highlight_text },
        { path: "palette.caption.outline", label: "Outline", value: cap.outline || "#020e0b" },
      ],
    },
    {
      title: "Chat UI",
      items: [
        { path: "palette.chat.header_from", label: "Header from", value: chat.header_from },
        { path: "palette.chat.header_to", label: "Header to", value: chat.header_to },
        { path: "palette.chat.bubble_out", label: "Outgoing bubble", value: chat.bubble_out },
        { path: "palette.chat.bubble_in", label: "Incoming bubble", value: chat.bubble_in },
        { path: "palette.chat.chat_bg", label: "Wallpaper", value: chat.chat_bg },
        { path: "palette.chat.ink", label: "Chat ink", value: chat.ink },
      ],
    },
  ];
}

function pickersHtml(kit) {
  return pickerGroups(kit)
    .map(
      (g) => `
      <div class="picker-group">
        <p class="picker-group-title">${esc(g.title)}</p>
        <div class="swatches">
          ${g.items
            .map(
              (it) => `
            <label class="swatch" title="${esc(it.path)}">
              <input type="color" data-path="${esc(it.path)}" value="${toHex6(it.value)}" />
              <span class="swatch-label">${esc(it.label)}</span>
            </label>`,
            )
            .join("")}
        </div>
      </div>`,
    )
    .join("");
}

export function mountPreview(host, controller) {
  let approvedSlug = null;
  let lastApproval = null;
  let toastTimer = 0;

  function toast(msg, isError = false) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.toggle("error", !!isError);
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  async function copyText(txt) {
    try {
      await navigator.clipboard.writeText(txt);
      toast("Copied render command");
      return;
    } catch {
      // clipboard API can be unavailable on http:// LAN previews — fall through
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      toast("Copied render command");
    } catch {
      toast("Copy failed — select the command manually", true);
    }
  }

  function downloadJson(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function showApproval(res) {
    const box = host.querySelector("#approval-box");
    if (!box) return;
    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="approval-ok">✓ Approved · ${res.persisted ? "saved to approval.json" : "recorded locally"}</div>
      <div class="cmd-row">
        <code>${esc(res.command)}</code>
        <button class="btn small" id="btn-copy-cmd" type="button">Copy</button>
      </div>
      <div class="hint">Run from the project folder after Stage 4 QA passes.</div>`;
    box.querySelector("#btn-copy-cmd")?.addEventListener("click", () => copyText(res.command));
  }

  function resetApprovalUI() {
    const box = host.querySelector("#approval-box");
    if (box) {
      box.classList.add("hidden");
      box.innerHTML = "";
    }
    const btn = host.querySelector("#btn-approve");
    if (btn) {
      btn.textContent = "✓ Approve this cut";
      btn.classList.remove("approved");
    }
  }

  function updateDirtyUI() {
    const cur = controller.getCurrent();
    const flag = host.querySelector("#dirty-flag");
    if (flag) flag.classList.toggle("hidden", !cur.dirty);
    const btn = host.querySelector("#btn-approve");
    if (!btn) return;
    btn.disabled = cur.dirty;
    btn.title = cur.dirty ? "Save your colour changes as a brand kit before approving" : "";
    if (cur.dirty) {
      btn.textContent = "✓ Approve this cut";
      btn.classList.remove("approved");
    } else if (approvedSlug === cur.slug) {
      btn.textContent = "✓ Approved";
      btn.classList.add("approved");
    } else {
      btn.textContent = "✓ Approve this cut";
      btn.classList.remove("approved");
    }
  }

  function updatePlayButton() {
    const btn = host.querySelector("#btn-play");
    if (!btn) return;
    const playing = controller.transport.isPlaying();
    btn.textContent = playing ? "❚❚" : "▶";
    btn.title = playing ? "Pause" : "Play";
    btn.setAttribute("aria-label", playing ? "Pause" : "Play");
  }

  function updateTimeUI(t) {
    const tl = controller.getTimeline();
    const scrub = host.querySelector("#scrubber");
    if (scrub) scrub.value = String(t);
    const label = host.querySelector("#time-label");
    if (label) label.textContent = `${fmtTime(t)} / ${fmtTime(tl.duration)}`;
    const idx = tl.sceneIndexAt(t);
    host.querySelectorAll(".scene-btn").forEach((b, i) => b.classList.toggle("active", i === idx));
    updatePlayButton();
  }

  async function handleSave() {
    const slug = (host.querySelector("#save-slug")?.value || "").trim().toLowerCase();
    const name = (host.querySelector("#save-name")?.value || "").trim();
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) {
      toast("Slug must be 2–41 lowercase letters, digits or hyphens.", true);
      return;
    }
    if (!name) {
      toast("Give the brand kit a name.", true);
      return;
    }
    const btn = host.querySelector("#btn-save");
    btn.disabled = true;
    btn.textContent = "Saving…";
    const res = await controller.saveKit({ slug, name });
    btn.disabled = false;
    btn.textContent = "💾 Save as brand kit";
    if (res.ok) {
      approvedSlug = null;
      lastApproval = null;
      renderAll();
      toast(`Saved → brand-kits/${slug}/brand-kit.json`);
      return;
    }
    if (res.fallback) {
      downloadJson(`${slug}.json`, res.fallback);
      toast("Save API unavailable — downloaded brand-kit.json");
      return;
    }
    toast(`✗ ${res.error}`, true);
  }

  async function handleApprove() {
    const cur = controller.getCurrent();
    if (cur.dirty) {
      toast("Save your colour changes as a brand kit before approving.", true);
      return;
    }
    const btn = host.querySelector("#btn-approve");
    btn.disabled = true;
    const res = await controller.approve();
    btn.disabled = false;
    if (!res.ok) {
      toast(`✗ ${res.error}`, true);
      return;
    }
    approvedSlug = res.brand_kit;
    lastApproval = res;
    showApproval(res);
    updateDirtyUI();
    toast(res.persisted ? "Approval saved to approval.json" : "Approval recorded locally");
  }

  function bind() {
    host.querySelector("#btn-play").addEventListener("click", () => {
      controller.transport.toggle();
      updatePlayButton();
    });
    host.querySelector("#btn-restart").addEventListener("click", () => controller.transport.restart());
    const loop = host.querySelector("#chk-loop");
    loop.checked = controller.transport.getLoop();
    loop.addEventListener("change", () => controller.transport.setLoop(loop.checked));

    const scrub = host.querySelector("#scrubber");
    scrub.addEventListener("input", () => controller.transport.setTime(parseFloat(scrub.value)));

    host.querySelectorAll(".scene-btn").forEach((btn) => {
      btn.addEventListener("click", () => controller.transport.seekScene(Number(btn.dataset.scene)));
    });

    host.querySelector("#kit-select").addEventListener("change", (e) => {
      controller.selectKit(e.target.value);
      approvedSlug = null;
      lastApproval = null;
      renderAll();
    });

    host.querySelector("#pickers").addEventListener("input", (e) => {
      const inp = e.target.closest('input[type="color"]');
      if (!inp) return;
      controller.setOverride(inp.dataset.path, inp.value.toLowerCase());
      approvedSlug = null;
      lastApproval = null;
      resetApprovalUI();
      updateDirtyUI();
    });

    host.querySelector("#btn-reset").addEventListener("click", () => {
      controller.resetOverrides();
      approvedSlug = null;
      lastApproval = null;
      renderAll();
    });
    host.querySelector("#btn-save").addEventListener("click", handleSave);
    host.querySelector("#btn-approve").addEventListener("click", handleApprove);
  }

  function renderAll() {
    const cur = controller.getCurrent();
    const project = controller.getProject();
    const tl = controller.getTimeline();
    const { W, H } = controller.getDimensions();
    const kits = controller.getKits();
    const sug = controller.getSuggestions();

    const optionFor = (k) =>
      `<option value="${esc(k.slug)}"${k.slug === cur.slug ? " selected" : ""}>${esc(k.kit?.name || k.slug)} (${esc(k.slug)})</option>`;
    const saved = kits.filter((k) => k.source === "saved");
    const presets = kits.filter((k) => k.source === "preset");

    const timingBadge = tl.estimated
      ? `<span class="badge warn" title="Add audio/timings_raw.json from tools/tts/vo.py for real word sync">Estimated timings — run tools/tts/vo.py for real word sync</span>`
      : `<span class="badge">Word timings · ${esc(tl.provider)}${tl.audio?.voice ? ` · voice ${esc(String(tl.audio.voice).slice(0, 14))}…` : ""}</span>`;

    host.innerHTML = `
      <header class="panel-head">
        <div class="panel-kicker">STAGE 5 · PREVIEW &amp; APPROVAL</div>
        <h1 class="panel-title">${esc(project.title || "Untitled video")}</h1>
        <div class="panel-meta">${W}×${H} · ${tl.fps} fps · ${tl.duration.toFixed(1)} s · ${tl.scenes.length} beats · kit <strong>${esc(cur.slug)}</strong></div>
        ${timingBadge}
      </header>

      <section class="section">
        <div class="transport">
          <button id="btn-play" class="btn icon" type="button" title="Play">▶</button>
          <button id="btn-restart" class="btn icon" type="button" title="Restart">⟲</button>
          <label class="loop"><input type="checkbox" id="chk-loop" checked /> Loop</label>
          <span class="time" id="time-label">0:00.0 / ${fmtTime(tl.duration)}</span>
        </div>
        <input id="scrubber" class="scrubber" type="range" min="0" max="${tl.duration}" step="0.01" value="0" aria-label="Timeline scrubber" />
        <div class="scene-jumps" id="scene-jumps">
          ${tl.scenes
            .map(
              (s, i) =>
                `<button class="scene-btn" type="button" data-scene="${i}" title="${esc(s.headline || s.id)}">${String(i + 1).padStart(2, "0")} ${esc(s.id)}</button>`,
            )
            .join("")}
        </div>
      </section>

      <section class="section">
        <h2>Brand kit</h2>
        <div class="row">
          <select id="kit-select" aria-label="Brand kit">
            ${saved.length ? `<optgroup label="Saved kits">${saved.map(optionFor).join("")}</optgroup>` : ""}
            <optgroup label="Starter presets">${presets.map(optionFor).join("")}</optgroup>
          </select>
        </div>
        <div class="dirty-row"><span id="dirty-flag" class="dirty hidden">● Unsaved colour changes</span></div>
        <div id="pickers">${pickersHtml(cur.kit)}</div>

        <div class="save-box">
          <div class="save-grid">
            <label>Kit slug <input type="text" id="save-slug" value="${esc(sug.slug)}" spellcheck="false" /></label>
            <label>Kit name <input type="text" id="save-name" value="${esc(sug.name)}" /></label>
          </div>
          <div class="btn-row">
            <button id="btn-save" class="btn primary" type="button">💾 Save as brand kit</button>
            <button id="btn-reset" class="btn ghost" type="button">Reset colours</button>
          </div>
          <div class="hint">Saved once to <code>brand-kits/&lt;slug&gt;/brand-kit.json</code> and reusable in every skill.</div>
        </div>
      </section>

      <section class="section">
        <h2>Approval gate</h2>
        <button id="btn-approve" class="btn approve" type="button">✓ Approve this cut</button>
        <div id="approval-box" class="approval hidden"></div>
      </section>`;

    bind();
    updateTimeUI(controller.transport.getTime());
    updateDirtyUI();
    if (!cur.dirty && approvedSlug === cur.slug && lastApproval) showApproval(lastApproval);
  }

  // Register the transport listener once; DOM elements are looked up on each tick.
  controller.transport.onTime((t) => updateTimeUI(t));
  renderAll();
  return { refresh: renderAll };
}
