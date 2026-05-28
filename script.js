(() => {
  "use strict";

  const RADIUS = 110;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // ≈ 691.15

  const durations = { focus: 25, short: 5, long: 15 };
  const labels = {
    focus: "集中する時間",
    short: "ひと休み",
    long: "しっかり休憩",
  };

  let mode = "focus";
  let remaining = durations.focus * 60; // seconds
  let total = remaining;
  let timerId = null;
  let running = false;
  let completedCount = 0;

  // DOM
  const $ = (id) => document.getElementById(id);
  const timeEl = $("time");
  const labelEl = $("label");
  const countEl = $("count");
  const progressEl = $("progress");
  const startPauseBtn = $("startPause");
  const resetBtn = $("reset");
  const settingsToggle = $("settingsToggle");
  const settings = $("settings");
  const modeBtns = document.querySelectorAll(".mode-btn");

  const focusMin = $("focusMin");
  const shortMin = $("shortMin");
  const longMin = $("longMin");
  const autoStart = $("autoStart");
  const soundOn = $("soundOn");

  progressEl.style.strokeDasharray = CIRCUMFERENCE;

  // ---- rendering ----
  function fmt(sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = Math.floor(sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function render() {
    timeEl.textContent = fmt(remaining);
    labelEl.textContent = labels[mode];
    const progress = total > 0 ? remaining / total : 0;
    progressEl.style.strokeDashoffset = CIRCUMFERENCE * (1 - progress);
    document.title = `${fmt(remaining)} · ${running ? "▶" : "⏸"} Pomodoro`;
    startPauseBtn.textContent = running ? "一時停止" : "スタート";
  }

  // ---- timer ----
  function tick() {
    remaining -= 1;
    if (remaining <= 0) {
      remaining = 0;
      render();
      finish();
      return;
    }
    render();
  }

  function start() {
    if (running) return;
    running = true;
    timerId = setInterval(tick, 1000);
    render();
  }

  function pause() {
    running = false;
    clearInterval(timerId);
    timerId = null;
    render();
  }

  function reset() {
    pause();
    remaining = durations[mode] * 60;
    total = remaining;
    render();
  }

  function finish() {
    pause();
    if (soundOn.checked) beep();
    notify();
    if (mode === "focus") {
      completedCount += 1;
      countEl.textContent = completedCount;
      // every 4 focus sessions -> long break
      switchMode(completedCount % 4 === 0 ? "long" : "short");
    } else {
      switchMode("focus");
    }
    if (autoStart.checked) start();
  }

  function switchMode(next) {
    mode = next;
    document.body.dataset.mode = next;
    modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === next));
    remaining = durations[next] * 60;
    total = remaining;
    render();
  }

  // ---- feedback ----
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const notes = [880, 660, 990];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = freq;
        osc.type = "sine";
        osc.connect(gain);
        gain.connect(ctx.destination);
        const t = ctx.currentTime + i * 0.18;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    } catch (e) {
      /* audio not available */
    }
  }

  function notify() {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification("🍅 Pomodoro", { body: `${labels[mode]}が終わりました！` });
    }
  }

  // ---- events ----
  startPauseBtn.addEventListener("click", () => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
    running ? pause() : start();
  });

  resetBtn.addEventListener("click", reset);

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      pause();
      switchMode(btn.dataset.mode);
    });
  });

  settingsToggle.addEventListener("click", () => {
    settings.hidden = !settings.hidden;
  });

  function applyDuration(input, key) {
    input.addEventListener("change", () => {
      const v = Math.min(Math.max(parseInt(input.value, 10) || 1, 1), 90);
      input.value = v;
      durations[key] = v;
      if (mode === key && !running) reset();
    });
  }
  applyDuration(focusMin, "focus");
  applyDuration(shortMin, "short");
  applyDuration(longMin, "long");

  // keyboard: space to toggle, r to reset
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.code === "Space") { e.preventDefault(); running ? pause() : start(); }
    if (e.key.toLowerCase() === "r") reset();
  });

  render();
})();
