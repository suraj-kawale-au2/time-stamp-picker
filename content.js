(() => {
  const POPUP_ID = "__tsp_popup__";

  // Reasonable Unix timestamp range: 2001-09-09 .. 2100-01-01
  const SEC_MIN = 1_000_000_000;          // ~ Sep 2001
  const SEC_MAX = 4_102_444_800;          // ~ Jan 2100
  const MS_MIN = SEC_MIN * 1000;
  const MS_MAX = SEC_MAX * 1000;
  const US_MIN = MS_MIN * 1000;
  const US_MAX = MS_MAX * 1000;
  const NS_MIN = US_MIN * 1000;
  const NS_MAX = US_MAX * 1000;

  function parseTimestamp(raw) {
    if (!raw) return null;
    // Strip surrounding non-digits (quotes, commas, etc.) but allow optional leading minus.
    const cleaned = raw.trim().replace(/^[^\d-]+|[^\d]+$/g, "");
    if (!/^-?\d+$/.test(cleaned)) return null;

    const n = Number(cleaned);
    if (!Number.isFinite(n)) return null;

    let ms, unit;
    const abs = Math.abs(n);
    if (abs >= NS_MIN && abs <= NS_MAX) {
      ms = n / 1_000_000;
      unit = "nanoseconds";
    } else if (abs >= US_MIN && abs <= US_MAX) {
      ms = n / 1_000;
      unit = "microseconds";
    } else if (abs >= MS_MIN && abs <= MS_MAX) {
      ms = n;
      unit = "milliseconds";
    } else if (abs >= SEC_MIN && abs <= SEC_MAX) {
      ms = n * 1000;
      unit = "seconds";
    } else {
      return null;
    }

    const date = new Date(ms);
    if (isNaN(date.getTime())) return null;
    return { raw: cleaned, unit, ms, date };
  }

  function formatRelative(date) {
    const diffMs = date.getTime() - Date.now();
    const past = diffMs < 0;
    const abs = Math.abs(diffMs);
    const sec = Math.round(abs / 1000);
    const min = Math.round(sec / 60);
    const hr = Math.round(min / 60);
    const day = Math.round(hr / 24);
    const month = Math.round(day / 30);
    const year = Math.round(day / 365);

    let value;
    if (sec < 60) value = `${sec}s`;
    else if (min < 60) value = `${min}m`;
    else if (hr < 24) value = `${hr}h`;
    else if (day < 30) value = `${day}d`;
    else if (month < 12) value = `${month}mo`;
    else value = `${year}y`;

    return past ? `${value} ago` : `in ${value}`;
  }

  function formatLocal(date) {
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "short",
    });
  }

  function formatUTC(date) {
    return date.toISOString().replace("T", " ").replace(".000Z", "Z");
  }

  function removePopup() {
    const existing = document.getElementById(POPUP_ID);
    if (existing) existing.remove();
  }

  function showPopup(parsed, anchorRect) {
    removePopup();

    const popup = document.createElement("div");
    popup.id = POPUP_ID;
    popup.className = "tsp-popup";

    popup.innerHTML = `
      <div class="tsp-row tsp-header">
        <span class="tsp-label">Timestamp Picker</span>
        <button class="tsp-close" aria-label="Close">×</button>
      </div>
      <div class="tsp-row">
        <span class="tsp-key">Local</span>
        <span class="tsp-val tsp-primary"></span>
      </div>
      <div class="tsp-row">
        <span class="tsp-key">UTC</span>
        <span class="tsp-val tsp-utc"></span>
      </div>
      <div class="tsp-row">
        <span class="tsp-key">Relative</span>
        <span class="tsp-val tsp-rel"></span>
      </div>
      <div class="tsp-row">
        <span class="tsp-key">Input</span>
        <span class="tsp-val tsp-input"></span>
      </div>
      <div class="tsp-row tsp-actions">
        <button class="tsp-copy" data-copy="iso">Copy ISO</button>
        <button class="tsp-copy" data-copy="local">Copy local</button>
      </div>
    `;

    popup.querySelector(".tsp-primary").textContent = formatLocal(parsed.date);
    popup.querySelector(".tsp-utc").textContent = formatUTC(parsed.date);
    popup.querySelector(".tsp-rel").textContent = formatRelative(parsed.date);
    popup.querySelector(".tsp-input").textContent = `${parsed.raw} (${parsed.unit})`;

    popup.addEventListener("click", (e) => e.stopPropagation());
    popup.addEventListener("dblclick", (e) => e.stopPropagation());
    popup.addEventListener("mousedown", (e) => e.stopPropagation());

    popup.querySelector(".tsp-close").addEventListener("click", removePopup);

    popup.querySelectorAll(".tsp-copy").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const kind = btn.dataset.copy;
        const text = kind === "iso" ? parsed.date.toISOString() : formatLocal(parsed.date);
        try {
          await navigator.clipboard.writeText(text);
          const original = btn.textContent;
          btn.textContent = "Copied!";
          setTimeout(() => (btn.textContent = original), 1000);
        } catch {
          /* clipboard may be blocked; ignore */
        }
      });
    });

    // Position: below the selection if possible, otherwise above.
    document.body.appendChild(popup);
    const popupRect = popup.getBoundingClientRect();
    const margin = 6;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;

    let left = anchorRect.left;
    let top = anchorRect.bottom + margin;

    if (top + popupRect.height > vh && anchorRect.top - popupRect.height - margin > 0) {
      top = anchorRect.top - popupRect.height - margin;
    }
    if (left + popupRect.width > vw - 4) {
      left = Math.max(4, vw - popupRect.width - 4);
    }
    if (left < 4) left = 4;

    // Convert from viewport to page coords because popup is position: absolute.
    popup.style.left = `${left + window.scrollX}px`;
    popup.style.top = `${top + window.scrollY}px`;
  }

  function getSelectionRect(selection) {
    if (!selection.rangeCount) return null;
    const range = selection.getRangeAt(0);
    const rects = range.getClientRects();
    if (rects.length) return rects[rects.length - 1];
    return range.getBoundingClientRect();
  }

  document.addEventListener(
    "dblclick",
    (e) => {
      // If user double-clicked inside our popup, ignore.
      if (e.target instanceof Element && e.target.closest(`#${POPUP_ID}`)) return;

      const selection = window.getSelection();
      const text = selection ? selection.toString() : "";
      const parsed = parseTimestamp(text);
      if (!parsed) {
        removePopup();
        return;
      }

      const rect = getSelectionRect(selection) || {
        left: e.clientX,
        right: e.clientX,
        top: e.clientY,
        bottom: e.clientY,
        width: 0,
        height: 0,
      };
      showPopup(parsed, rect);
    },
    true
  );

  document.addEventListener("mousedown", (e) => {
    const popup = document.getElementById(POPUP_ID);
    if (!popup) return;
    if (e.target instanceof Element && e.target.closest(`#${POPUP_ID}`)) return;
    removePopup();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") removePopup();
  });

  window.addEventListener("scroll", removePopup, true);
})();
