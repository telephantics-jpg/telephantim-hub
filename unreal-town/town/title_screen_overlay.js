// Drop-in Title & Big-Download Gate for Unreal Town WebAssembly
// HEP-47c: cinematic gilded-steel / deep-navy / ember-gold starting screen.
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
  root.className = 'ut-title-gate ut-cine-gate';
  root.innerHTML = `
    <div class="ut-cine" aria-hidden="true">
      <div class="ut-cine-sky"></div>
      <div class="ut-cine-glow"></div>
      <div class="ut-cine-rays"></div>
      <div class="ut-cine-horizon"></div>
      <div class="ut-cine-floor"></div>
      <div class="ut-cine-frame"></div>
    </div>
    <canvas class="ut-title-bg" aria-hidden="true" hidden></canvas>
    <div class="ut-stage">
      <div class="ut-hero">
        <svg class="ut-crest" viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="utGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#F6D98A"/>
              <stop offset="0.55" stop-color="#D4A34A"/>
              <stop offset="1" stop-color="#A8742E"/>
            </linearGradient>
            <radialGradient id="utEmber" cx="50%" cy="50%" r="50%">
              <stop offset="0" stop-color="#F2A24A" stop-opacity="0.9"/>
              <stop offset="1" stop-color="#E8632C" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="52" fill="url(#utEmber)" opacity="0.55"/>
          <circle cx="60" cy="60" r="46" fill="none" stroke="url(#utGold)" stroke-width="2.2"/>
          <circle cx="60" cy="60" r="39" fill="none" stroke="#8FA3BF" stroke-width="0.8" opacity="0.7"/>
          <path d="M60 20 L60 100" stroke="url(#utGold)" stroke-width="3" stroke-linecap="round"/>
          <path d="M44 30 C52 30 56 36 60 36 C64 36 68 30 76 30" fill="none" stroke="url(#utGold)" stroke-width="3" stroke-linecap="round"/>
          <path d="M40 46 C50 40 54 52 60 48 C66 44 70 56 80 50" fill="none" stroke="#C9D3E0" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M40 62 C50 56 54 68 60 64 C66 60 70 72 80 66" fill="none" stroke="#C9D3E0" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M44 80 C52 76 56 84 60 82 C64 80 68 86 76 82" fill="none" stroke="url(#utGold)" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="60" cy="20" r="3.2" fill="#F6D98A"/>
        </svg>
        <div class="ut-title-kicker">${kicker}</div>
        <h1 class="ut-title-name">GILDED STEEL <span>TOWN</span></h1>
        <div class="ut-game-title">Gilded Steel Town</div>
        <div class="ut-hero-rule" aria-hidden="true"><i></i><b></b><i></i></div>
        <p class="ut-title-sub">${subtitle}</p>
        <div class="ut-ue-badge">
          <img class="ut-ue-splash" src="./town/ue-splash.png" alt="Unreal Engine" draggable="false" />
          <span>Made with Unreal Engine 5.9</span>
        </div>
      </div>
      <div class="ut-title-card" role="dialog" aria-modal="true" aria-label="Town Menu">
        <div class="ut-card-corner ut-card-corner--tl" aria-hidden="true"></div>
        <div class="ut-card-corner ut-card-corner--br" aria-hidden="true"></div>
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
        <button type="button" class="ut-enter-btn" id="ut-enter-btn"><span>Enter Town</span></button>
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
    </div>
  `;
  document.body.appendChild(root);

  const btn = root.querySelector('#ut-enter-btn');
  const wrap = root.querySelector('#ut-progress-wrap');
  const fill = root.querySelector('#ut-progress-fill');
  const statusEl = root.querySelector('#ut-progress-status');
  const pctEl = root.querySelector('#ut-progress-pct');

  function setProgress(pct, label) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    fill.style.width = `${Math.max(4, clamped)}%`;
    pctEl.textContent = `${clamped}%`;
    if (label) statusEl.textContent = label;
  }

  function finish() {
    setProgress(100, 'Town ready.');
    root.classList.add('is-hidden');
    setTimeout(() => root.remove(), 500);
  }

  btn.addEventListener('click', () => {
    btn.disabled = true;
    btn.textContent = 'Loading Town...';
    wrap.classList.add('is-active');
    root.classList.add('is-loading');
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
