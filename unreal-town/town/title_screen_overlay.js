// Drop-in Title & Big-Download Gate for Unreal Town WebAssembly
// Usage:
//   const gate = mountUnrealTownTitleGate({
//     downloadLabel: '~140 MB first load',
//     onEnter: ({ livingGrowth, soundEnabled, setProgress, finish }) => { /* start UE WASM */ }
//   });

export function mountUnrealTownTitleGate(options = {}) {
  const {
    title = 'THE ARCANE VERSE · TOWN',
    kicker = 'TELEPHANTIX · UNREAL 5.9 WEB',
    subtitle = 'A living 3D town powered by browser-native minds, custom builds, and live audio.',
    downloadLabel = 'large WebAssembly download on first visit',
    onEnter = () => {}
  } = options;

  // HEP-42: first-visit download size. Phones/tablets get the ASTC texture set (~383 MB), desktops the BC set (~303 MB),
  // from wasm-cache.json (engine wasm + paks + shaders).
  const uaNow = navigator.userAgent || '';
  const isMobileVisit = /Android|iPhone|iPad|iPod|Mobile/i.test(uaNow) || (/Macintosh/.test(uaNow) && navigator.maxTouchPoints > 1) || new URLSearchParams(location.search).get('android') === '1';
  const dlSize = isMobileVisit ? '380 MB' : '300 MB';
  const dlKind = isMobileVisit ? 'phone / tablet version' : 'desktop version';
  const wifiNote = isMobileVisit ? ' Wi-Fi is recommended.' : ' A fast connection is recommended.';
  const root = document.createElement('div');
  root.className = 'ut-title-gate';
  root.innerHTML = `
    <img class="ut-ue-splash" src="./town/ue-splash.png" alt="Unreal Engine" draggable="false" />
    <canvas class="ut-title-bg" aria-hidden="true" hidden></canvas>
    <div class="ut-title-card" role="dialog" aria-modal="true" aria-label="Town Menu">
      <div class="ut-title-kicker">${kicker}</div>
      <h1 class="ut-title-name">${title}</h1>
      <div class="ut-game-title">Gilded Steel Town</div>
      <p class="ut-title-sub">${subtitle}</p>
      <div class="ut-download-notice" role="note">
        <div class="ut-warn-title">Before you enter</div>
        <div><strong>First-visit download:</strong> about <span class="ut-dl-size">${dlSize}</span> (${dlKind}).${wifiNote} It is saved in your browser cache after the first load, so return visits are much faster.</div>
        <div><strong>What you need:</strong> a modern browser with WebGPU (current Chrome, Edge, or Safari). This is a full 3D Unreal Engine world, so it can run heavy on phones; landscape and a charged battery help.</div>
        <div><strong>Sound &amp; Microphone:</strong> spatial sound, music, and spoken resident voices; the microphone is used for two-way Talk (toggle anytime).</div>
      </div>
      <div class="ut-title-options">
        <label class="ut-pill-toggle">
          <input type="checkbox" id="ut-opt-sound" checked />
          <span>Town Audio</span>
        </label>
        <label class="ut-pill-toggle">
          <input type="checkbox" id="ut-opt-mic" checked />
          <span>Microphone (Talk)</span>
        </label>
        <label class="ut-pill-toggle">
          <input type="checkbox" id="ut-opt-growth" />
          <span>Living Town Growth</span>
        </label>
      </div>
      <button type="button" class="ut-enter-btn" id="ut-enter-btn">Enter Town</button>
      <div class="ut-progress-wrap" id="ut-progress-wrap">
        <div class="ut-progress-track">
          <div class="ut-progress-fill" id="ut-progress-fill"></div>
        </div>
        <div class="ut-progress-meta">
          <span id="ut-progress-status">Starting Unreal WebAssembly download...</span>
          <span id="ut-progress-pct">0%</span>
        </div>
      </div>
      <a class="ut-site-link" href="/">&larr; Back to Telephantim</a>
    </div>
  `;
  document.body.appendChild(root);

  // Subtle Ember Spire circuit-grid canvas that powers up with download progress
  const canvas = root.querySelector('.ut-title-bg');
  const ctx = canvas.getContext('2d');
  let progressVal = 0.08;
  let rafId = 0;

  function drawCircuit(t) {
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rays = 12;
    const maxR = Math.hypot(w, h) * 0.55;
    const activeR = maxR * Math.max(0.18, progressVal);
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + t * 0.00008;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * activeR, cy + Math.sin(a) * activeR);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(232, 99, 44, 0.42)' : 'rgba(212, 163, 74, 0.32)';
      ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.0;
      ctx.stroke();
    }
    for (let r = 80; r < activeR; r += 90) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(110, 129, 153, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    rafId = requestAnimationFrame(drawCircuit);
  }
  // rafId = requestAnimationFrame(drawCircuit); // HEP-42: background canvas is hidden, no need to animate it

  const btn = root.querySelector('#ut-enter-btn');
  const wrap = root.querySelector('#ut-progress-wrap');
  const fill = root.querySelector('#ut-progress-fill');
  const statusEl = root.querySelector('#ut-progress-status');
  const pctEl = root.querySelector('#ut-progress-pct');

  function setProgress(pct, label) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    progressVal = Math.max(0.08, clamped / 100);
    fill.style.width = `${Math.max(4, clamped)}%`;
    pctEl.textContent = `${clamped}%`;
    if (label) statusEl.textContent = label;
  }

  function finish() {
    setProgress(100, 'Town ready.');
    root.classList.add('is-hidden');
    cancelAnimationFrame(rafId);
    setTimeout(() => root.remove(), 500);
  }

  btn.addEventListener('click', () => {
    btn.disabled = true;
    btn.textContent = 'Loading Town...';
    wrap.classList.add('is-active');
    onEnter({
      soundEnabled: root.querySelector('#ut-opt-sound').checked,
      micEnabled: root.querySelector('#ut-opt-mic').checked,
      livingGrowth: root.querySelector('#ut-opt-growth').checked,
      setProgress,
      finish
    });
  });

  return { setProgress, finish, root };
}
