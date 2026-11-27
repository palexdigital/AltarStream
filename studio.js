/* ============================================================
   AltarStream — studio.js
   Full browser-based production studio engine
   ============================================================ */

'use strict';

/* ── STUDIO SECTION 1: STATE ─────────────────────────────── */
const StudioState = {
  sources: [],           // { id, label, stream, type, el, muted }
  scenes: [],            // { id, name, key, layout, cameraId, overlays }
  activeSceneIdx: 0,
  previewSceneIdx: 1,
  programSourceId: null,
  previewSourceId: null,
  pipActive: false,
  recording: false,
  mediaRecorder: null,
  recChunks: [],
  recStartTime: null,
  recInterval: null,
  liveSim: false,
  liveStartTime: null,
  liveInterval: null,
  liveViewers: 0,
  audioCtx: null,
  audioChannels: {},     // { [sourceId]: { gainNode, analyser, muted, faderVal } }
  masterAnalyser: null,
  masterGain: null,
  compressor: null,
  animFrameId: null,
  meterIntervals: {},
  broadcastChannel: null,
  projectorWindow: null,
  stageWindow: null,
  currentOverlay: null,  // { type, data }
  lyricsSlide: 0,
  countdownTarget: null,
  countdownInterval: null,
  timeline: [],
  macros: [],
  shortcuts: {},         // { key: sceneIdx }
  captionIndex: 0,
  captionInterval: null,
  resolution: '1280x720',
  tabVisible: true,
  mimeType: '',
  compressorOn: false,
  musicMode: false
};

function studioSafeGet(key, def) {
  try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : def; } catch { return def; }
}
function studioSafeSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

/* ── STUDIO SECTION 2: DEFAULT DATA ─────────────────────────*/
function defaultScenes() {
  return [
    { id:'sc1', name:'Welcome', key:'1', layout:'fullscreen', cameraId:null, overlays:['logo-bug'] },
    { id:'sc2', name:'Countdown', key:'2', layout:'fullscreen', cameraId:null, overlays:['countdown'] },
    { id:'sc3', name:'Worship', key:'3', layout:'fullscreen', cameraId:null, overlays:['lyrics'] },
    { id:'sc4', name:'Preaching', key:'4', layout:'lower-third', cameraId:null, overlays:['lower-third'] },
    { id:'sc5', name:'Scripture', key:'5', layout:'verse-overlay', cameraId:null, overlays:['verse'] },
    { id:'sc6', name:'Announcements', key:'6', layout:'fullscreen', cameraId:null, overlays:['announcement'] },
    { id:'sc7', name:'Offering', key:'7', layout:'fullscreen', cameraId:null, overlays:['giving'] },
    { id:'sc8', name:'Closing Prayer', key:'8', layout:'lower-third', cameraId:null, overlays:['lower-third'] }
  ];
}

function defaultMacros() {
  return studioSafeGet('as_macros', [
    { id:'m001', name:'John 3:16 SmartSync', icon:'📖', verse:'John 3:16', actions:['verse','switch-pastor','log'] },
    { id:'m002', name:'Worship Start', icon:'🎵', actions:['lyrics','switch-worship','scene-worship','log'] },
    { id:'m003', name:'Offering Time', icon:'🙏', actions:['giving','scene-offering','log'] }
  ]);
}

/* ── STUDIO SECTION 3: RENDER ENTRY ─────────────────────────*/
function renderStudioFull(root) {
  root.style.minHeight = '';

  // Mobile guard
  if (window.innerWidth < 1024) {
    root.innerHTML = `
      <div class="studio-mobile-notice">
        <div class="studio-mobile-notice-icon">🎬</div>
        <h2>AltarStream Studio</h2>
        <p>The full Studio experience requires a larger screen (at least 1024px wide). Please open AltarStream on a desktop or laptop computer.</p>
        <p class="text-sm text-muted">On mobile, you can still access all other AltarStream features — Discover, Watch, Events and your Church Dashboard.</p>
        <a href="#/home" class="btn btn-secondary" style="margin-top:var(--space-4)">Go to Home</a>
        <div style="margin-top:var(--space-6);padding:var(--space-5);background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius-md);max-width:400px;text-align:left">
          <p class="text-sm text-muted"><strong>Basic use on mobile:</strong> You can still configure your stream destination, schedule broadcasts, and access your recordings library from the Dashboard on mobile.</p>
        </div>
      </div>`;
    return;
  }

  // Load saved scenes/macros
  StudioState.scenes = studioSafeGet('as_studio_scenes', defaultScenes());
  StudioState.macros = defaultMacros();
  StudioState.shortcuts = buildShortcutMap(StudioState.scenes);

  // Pick MIME type
  StudioState.mimeType = chooseMimeType();

  root.innerHTML = buildStudioHTML();

  // Init BroadcastChannel
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      StudioState.broadcastChannel = new BroadcastChannel('altarstream-studio');
    }
  } catch {}

  initStudioBindings(root);
  initAudio();
  startCanvasLoop();
  setupKeyboardShortcuts();

  // Visibility change
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Cleanup on route leave
  window.addEventListener('routeLeave', studioCleanup, { once: true });
}

function buildStudioHTML() {
  const scenes = StudioState.scenes;
  return `
    <div class="studio-layout" id="studio-root">
      <!-- LEFT PANEL: Scenes + Sources -->
      <div class="studio-panel" id="studio-left">
        <div class="studio-panel-title">Scenes</div>
        <div id="scenes-list">
          ${scenes.map((s,i) => `
            <button class="scene-btn ${i===StudioState.activeSceneIdx?'active':''}" data-scene-idx="${i}" aria-pressed="${i===StudioState.activeSceneIdx}" aria-label="Scene ${s.name}, shortcut key ${s.key}">
              <span>${escStudio(s.name)}</span>
              <span class="shortcut-badge">${escStudio(s.key)}</span>
            </button>`).join('')}
        </div>
        <div style="padding:var(--space-3) var(--space-4);border-top:1px solid #0a1824;margin-top:auto">
          <button class="btn btn-sm btn-ghost" id="add-scene-btn" style="width:100%" aria-label="Add new scene">+ Add Scene</button>
        </div>

        <div class="studio-panel-title" style="margin-top:var(--space-4)">Sources</div>
        <div id="sources-panel" style="padding:0 var(--space-3)">
          <button class="graphic-btn" id="add-webcam-btn" aria-label="Add webcam source">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M22 12c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2"/><path d="M15 2v7a3 3 0 01-3 3h-4"/></svg>
            Add Camera / Webcam
          </button>
          <button class="graphic-btn" id="add-screen-btn" aria-label="Add screen share source">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            Share Screen
          </button>
          <button class="graphic-btn" id="add-pattern-btn" aria-label="Add test pattern source">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
            Test Pattern
          </button>
          <div id="sources-list" style="margin-top:var(--space-2)"></div>
        </div>

        <!-- Device selectors -->
        <div style="padding:var(--space-3)">
          <label class="form-label" style="font-size:.68rem" for="camera-select">Camera Device</label>
          <select id="camera-select" style="font-size:.78rem;padding:var(--space-2) var(--space-3)"><option value="">Select camera...</option></select>
          <label class="form-label" style="font-size:.68rem;margin-top:var(--space-2)" for="mic-select">Microphone</label>
          <select id="mic-select" style="font-size:.78rem;padding:var(--space-2) var(--space-3)"><option value="">Select microphone...</option></select>
        </div>
      </div>

      <!-- CENTER: Monitors + Canvas + Sources row -->
      <div class="studio-center" id="studio-center">
        <!-- Preview / Program monitors -->
        <div class="preview-row">
          <div class="monitor-wrap">
            <span class="monitor-label preview">PREVIEW</span>
            <canvas class="monitor-canvas" id="preview-canvas" width="640" height="360" aria-label="Preview monitor" role="img"></canvas>
          </div>
          <div class="monitor-wrap">
            <span class="monitor-label program">PROGRAM</span>
            <canvas class="monitor-canvas" id="program-mini-canvas" width="640" height="360" aria-label="Program monitor" role="img"></canvas>
          </div>
        </div>

        <!-- Transition controls -->
        <div class="transition-row" role="group" aria-label="Transition controls">
          <button class="cut-btn" id="cut-btn" aria-label="Cut: switch preview to program immediately">CUT</button>
          <button class="fade-btn" id="fade-btn" aria-label="Fade: transition preview to program with fade">FADE</button>
          <button class="pip-btn" id="pip-btn" aria-label="Toggle picture-in-picture layout" aria-pressed="false">PiP</button>
          <div style="display:flex;align-items:center;gap:var(--space-3);margin-left:auto">
            <span class="live-status">
              <span class="live-dot" id="live-dot"></span>
              <span id="live-label" style="font-size:.8rem;color:var(--text-muted)">Off Air</span>
            </span>
            <span id="live-viewer-count" style="font-size:.78rem;color:var(--text-muted)"></span>
          </div>
        </div>

        <!-- PROGRAM OUTPUT CANVAS -->
        <div class="program-canvas-wrap" id="canvas-wrap">
          <div class="program-canvas-container">
            <canvas id="program-canvas" width="1280" height="720" aria-label="Program output canvas" role="img"></canvas>
          </div>
        </div>

        <!-- Source thumbnails row -->
        <div class="sources-row" id="source-thumbs" role="list" aria-label="Source video feeds"></div>

        <!-- Recording / Streaming controls -->
        <div style="padding:var(--space-3);border-top:1px solid #0a1824;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:var(--space-3)">
          <div class="recording-info" aria-live="polite">
            <span class="rec-time" id="rec-time" aria-label="Recording time">00:00:00</span>
            <span class="rec-size" id="rec-size" aria-label="Recording file size">0 MB</span>
          </div>
          <div style="display:flex;gap:var(--space-3);flex-wrap:wrap">
            <button class="btn btn-sm btn-danger" id="record-btn" aria-pressed="false" aria-label="Start recording">⏺ Record</button>
            <button class="btn btn-sm" id="go-live-btn" style="background:#cc3333;color:#fff;font-weight:700" aria-pressed="false" aria-label="Go live (simulation)">Go Live</button>
            <button class="btn btn-sm btn-ghost" id="projector-btn" aria-label="Open projector window">📽 Projector</button>
            <button class="btn btn-sm btn-ghost" id="stage-btn" aria-label="Open stage monitor window">🖥 Stage</button>
            <button class="btn btn-sm btn-ghost" id="resolution-btn" aria-label="Toggle resolution portrait/landscape" title="Toggle 16:9 / 9:16">📐 ${StudioState.resolution}</button>
          </div>
        </div>
      </div>

      <!-- RIGHT PANEL: Tabs for Audio, Graphics, SmartSync, Timeline, Controls -->
      <div class="studio-panel studio-panel-right" id="studio-right">
        <div class="studio-right-tabs" role="tablist" aria-label="Studio panel tabs">
          <button class="studio-right-tab active" data-rtab="audio" role="tab" aria-selected="true">Audio</button>
          <button class="studio-right-tab" data-rtab="graphics" role="tab" aria-selected="false">Graphics</button>
          <button class="studio-right-tab" data-rtab="smartsync" role="tab" aria-selected="false">SmartSync</button>
          <button class="studio-right-tab" data-rtab="timeline" role="tab" aria-selected="false">Timeline</button>
          <button class="studio-right-tab" data-rtab="controls" role="tab" aria-selected="false">Deck</button>
        </div>
        <div id="studio-right-content" style="flex:1;overflow-y:auto;padding:var(--space-3)"></div>
      </div>
    </div>
  `;
}

function escStudio(str) {
  const d = document.createElement('div'); d.textContent = String(str); return d.innerHTML;
}

/* ── STUDIO SECTION 4: BINDINGS ─────────────────────────────*/
function initStudioBindings(root) {
  // Scene buttons
  document.getElementById('scenes-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-scene-idx]');
    if (!btn) return;
    const idx = parseInt(btn.dataset.sceneIdx);
    activateSceneToPreview(idx);
  });

  // Add Scene
  document.getElementById('add-scene-btn').addEventListener('click', () => openAddSceneModal());

  // Source buttons
  document.getElementById('add-webcam-btn').addEventListener('click', () => addWebcamSource());
  document.getElementById('add-screen-btn').addEventListener('click', () => addScreenSource());
  document.getElementById('add-pattern-btn').addEventListener('click', () => addTestPattern());

  // Device selectors
  enumerateDevices();
  document.getElementById('camera-select').addEventListener('change', e => {
    if (e.target.value) addWebcamSource(e.target.value);
  });

  // Cut / Fade
  document.getElementById('cut-btn').addEventListener('click', () => cutToProgram());
  document.getElementById('fade-btn').addEventListener('click', () => fadeToProgram());
  document.getElementById('pip-btn').addEventListener('click', () => togglePiP());

  // Record
  document.getElementById('record-btn').addEventListener('click', () => toggleRecording());

  // Go Live
  document.getElementById('go-live-btn').addEventListener('click', () => toggleLive());

  // Projector / Stage
  document.getElementById('projector-btn').addEventListener('click', () => openProjectorWindow());
  document.getElementById('stage-btn').addEventListener('click', () => openStageWindow());

  // Resolution
  document.getElementById('resolution-btn').addEventListener('click', () => toggleResolution());

  // Right panel tabs
  document.getElementById('studio-right').addEventListener('click', e => {
    const btn = e.target.closest('[data-rtab]');
    if (!btn) return;
    document.querySelectorAll('.studio-right-tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected','false'); });
    btn.classList.add('active'); btn.setAttribute('aria-selected','true');
    renderRightPanel(btn.dataset.rtab);
  });

  renderRightPanel('audio');
  renderSourceThumbs();
}

/* ── STUDIO SECTION 5: SOURCE MANAGEMENT ────────────────────*/
async function addWebcamSource(deviceId) {
  const constraints = { video: deviceId ? { deviceId: { exact: deviceId }, width:1280, height:720 } : { width:1280, height:720 }, audio: true };
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    addSource({ type:'camera', label: 'Camera ' + (StudioState.sources.filter(s=>s.type==='camera').length+1), stream });
  } catch(err) {
    handleSourceError(err, 'camera');
  }
}

async function addScreenSource() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    showStudioMsg('Screen sharing is not supported in this browser.', 'error'); return;
  }
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video:true, audio:true });
    addSource({ type:'screen', label:'Screen Share', stream });
  } catch(err) {
    handleSourceError(err, 'screen');
  }
}

function addTestPattern() {
  const id = 'tp-' + Date.now();
  const canvas = document.createElement('canvas');
  canvas.width = 1280; canvas.height = 720;
  drawTestPattern(canvas.getContext('2d'), 1280, 720);
  const stream = canvas.captureStream ? canvas.captureStream(30) : null;
  if (!stream) { showStudioMsg('Test pattern requires canvas.captureStream() support.', 'error'); return; }
  addSource({ type:'pattern', label:'Test Pattern', stream, el:canvas, id });
}

function drawTestPattern(ctx, W, H) {
  const colors = ['#fff','#ff0','#0ff','#0f0','#f0f','#f00','#00f'];
  const bw = W / colors.length;
  colors.forEach((c,i) => { ctx.fillStyle=c; ctx.fillRect(i*bw,0,bw,H*0.75); });
  ctx.fillStyle='#000'; ctx.fillRect(0,H*0.75,W,H*0.25);
  const grays = ['#fff','#aaa','#888','#555','#333','#000'];
  grays.forEach((c,i) => { ctx.fillStyle=c; ctx.fillRect(i*(W/grays.length),H*0.75,W/grays.length,H*0.12); });
  ctx.fillStyle='rgba(255,255,255,.8)'; ctx.font='bold 36px Inter,sans-serif'; ctx.textAlign='center';
  ctx.fillText('AltarStream Test Pattern', W/2, H/2);
  ctx.font='20px Inter,sans-serif'; ctx.fillStyle='rgba(255,255,255,.6)';
  ctx.fillText(new Date().toLocaleTimeString(), W/2, H/2+40);
}

function addSource({ type, label, stream, el, id: srcId }) {
  const id = srcId || type + '-' + Date.now();
  const videoEl = document.createElement('video');
  videoEl.srcObject = stream;
  videoEl.muted = true;
  videoEl.autoplay = true;
  videoEl.playsInline = true;
  videoEl.play().catch(()=>{});

  const source = { id, type, label, stream, el: videoEl, muted: false };
  StudioState.sources.push(source);

  if (StudioState.sources.length === 1) {
    StudioState.programSourceId = id;
    StudioState.scenes[StudioState.activeSceneIdx].cameraId = id;
  }
  if (StudioState.sources.length === 2 && !StudioState.previewSourceId) {
    StudioState.previewSourceId = id;
  }

  if (StudioState.audioCtx) {
    addAudioChannel(id, label, stream);
  }

  renderSourceThumbs();
  renderSourcesList();
  renderRightPanel('audio');
  showStudioMsg(label + ' added', 'success');
}

function handleSourceError(err, type) {
  let msg = '';
  if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
    msg = `Permission denied for ${type}. Please allow access in your browser's address bar and try again.`;
  } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
    msg = `No ${type} device found. Connect a ${type === 'camera' ? 'webcam' : 'camera or screen'} and try again.`;
  } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
    msg = `Could not access the ${type}. It may be in use by another application.`;
  } else {
    msg = `Could not add ${type}: ${err.message}`;
  }
  showStudioMsg(msg, 'error');
}

function renderSourcesList() {
  const list = document.getElementById('sources-list');
  if (!list) return;
  list.innerHTML = '';
  StudioState.sources.forEach(src => {
    const div = document.createElement('div');
    div.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:var(--space-2) 0;border-bottom:1px solid #0a1824;font-size:.78rem';
    div.innerHTML = `
      <span style="color:var(--text-secondary)">${escStudio(src.label)}</span>
      <div style="display:flex;gap:4px">
        <button class="btn btn-sm btn-ghost" style="padding:2px 6px;font-size:.68rem" data-src-id="${escStudio(src.id)}" data-action="program">PGM</button>
        <button class="btn btn-sm btn-ghost" style="padding:2px 6px;font-size:.68rem" data-src-id="${escStudio(src.id)}" data-action="preview">PRV</button>
        <button class="btn btn-sm btn-danger" style="padding:2px 6px;font-size:.68rem" data-src-id="${escStudio(src.id)}" data-action="remove">✕</button>
      </div>`;
    list.appendChild(div);
  });
  list.querySelectorAll('button[data-src-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.srcId;
      const action = btn.dataset.action;
      if (action === 'program') { StudioState.programSourceId = id; renderSourceThumbs(); }
      else if (action === 'preview') { StudioState.previewSourceId = id; renderSourceThumbs(); }
      else if (action === 'remove') removeSource(id);
    });
  });
}

function removeSource(id) {
  const idx = StudioState.sources.findIndex(s => s.id === id);
  if (idx === -1) return;
  const src = StudioState.sources[idx];
  if (src.stream) src.stream.getTracks().forEach(t => t.stop());
  if (StudioState.audioChannels[id]) {
    try { StudioState.audioChannels[id].gainNode.disconnect(); } catch {}
    delete StudioState.audioChannels[id];
  }
  StudioState.sources.splice(idx, 1);
  if (StudioState.programSourceId === id) StudioState.programSourceId = StudioState.sources[0]?.id || null;
  if (StudioState.previewSourceId === id) StudioState.previewSourceId = StudioState.sources[0]?.id || null;
  renderSourceThumbs();
  renderSourcesList();
  renderRightPanel('audio');
}

function renderSourceThumbs() {
  const row = document.getElementById('source-thumbs');
  if (!row) return;
  row.innerHTML = '';
  if (StudioState.sources.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'color:var(--text-muted);font-size:.8rem;padding:var(--space-4);grid-column:1/-1';
    empty.textContent = 'Add camera, screen or test pattern to begin.';
    row.appendChild(empty);
    return;
  }
  StudioState.sources.forEach(src => {
    const wrap = document.createElement('div');
    wrap.className = 'source-thumb' +
      (src.id === StudioState.programSourceId ? ' in-program' : '') +
      (src.id === StudioState.previewSourceId && src.id !== StudioState.programSourceId ? ' selected' : '');
    wrap.setAttribute('role', 'listitem');
    wrap.setAttribute('aria-label', src.label);
    const vid = document.createElement('video');
    vid.srcObject = src.stream;
    vid.muted = true; vid.autoplay = true; vid.playsInline = true;
    vid.style.cssText = 'width:100%;height:100%;object-fit:cover';
    vid.play().catch(()=>{});
    const lbl = document.createElement('div'); lbl.className = 'source-label'; lbl.textContent = src.label;
    const dot = document.createElement('div'); dot.className = 'source-status' + (src.id === StudioState.programSourceId ? ' live' : '');
    wrap.appendChild(vid); wrap.appendChild(lbl); wrap.appendChild(dot);
    wrap.addEventListener('click', () => {
      StudioState.previewSourceId = src.id;
      renderSourceThumbs();
    });
    row.appendChild(wrap);
  });
}

async function enumerateDevices() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const camSel = document.getElementById('camera-select');
    const micSel = document.getElementById('mic-select');
    if (!camSel || !micSel) return;
    camSel.innerHTML = '<option value="">Select camera...</option>';
    micSel.innerHTML = '<option value="">Select microphone...</option>';
    devices.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label || (d.kind === 'videoinput' ? 'Camera' : 'Microphone') + ' ' + d.deviceId.slice(0,4);
      if (d.kind === 'videoinput') camSel.appendChild(opt);
      else if (d.kind === 'audioinput') micSel.appendChild(opt);
    });
  } catch {}
}

/* ── STUDIO SECTION 6: SCENE MANAGEMENT ─────────────────────*/
function activateSceneToPreview(idx) {
  StudioState.previewSceneIdx = idx;
  document.querySelectorAll('[data-scene-idx]').forEach(btn => {
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed','false');
  });
  const btn = document.querySelector(`[data-scene-idx="${idx}"]`);
  if (btn) { btn.classList.add('active'); btn.setAttribute('aria-pressed','true'); }
}

function cutToProgram() {
  StudioState.activeSceneIdx = StudioState.previewSceneIdx;
  const scene = StudioState.scenes[StudioState.activeSceneIdx];
  if (scene.cameraId) StudioState.programSourceId = scene.cameraId;
  renderSourceThumbs();
  logTimeline('CUT to scene: ' + scene.name);
  broadcastToWindows({ type:'scene', scene });
}

function fadeToProgram(dur = 800) {
  const canvas = document.getElementById('program-canvas');
  if (!canvas) { cutToProgram(); return; }
  const ctx = canvas.getContext('2d');
  let start = null;
  const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
  StudioState.activeSceneIdx = StudioState.previewSceneIdx;
  const scene = StudioState.scenes[StudioState.activeSceneIdx];
  if (scene.cameraId) StudioState.programSourceId = scene.cameraId;

  function step(ts) {
    if (!start) start = ts;
    const prog = Math.min((ts - start) / dur, 1);
    ctx.putImageData(snap, 0, 0);
    ctx.fillStyle = `rgba(0,0,0,${prog})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (prog < 0.5) requestAnimationFrame(step);
    else {
      renderSourceThumbs();
      logTimeline('FADE to scene: ' + scene.name);
      broadcastToWindows({ type:'scene', scene });
    }
  }
  requestAnimationFrame(step);
}

function togglePiP() {
  StudioState.pipActive = !StudioState.pipActive;
  const btn = document.getElementById('pip-btn');
  if (btn) { btn.setAttribute('aria-pressed', String(StudioState.pipActive)); btn.style.borderColor = StudioState.pipActive ? 'var(--gold)' : ''; }
}

function buildShortcutMap(scenes) {
  const map = {};
  scenes.forEach((s,i) => { if (s.key) map[s.key] = i; });
  return map;
}

function setupKeyboardShortcuts() {
  document.addEventListener('keydown', studioKeyHandler);
}

function studioKeyHandler(e) {
  // Don't fire shortcuts while typing
  const tag = e.target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;

  // Scene shortcuts
  if (StudioState.shortcuts[e.key] !== undefined) {
    activateSceneToPreview(StudioState.shortcuts[e.key]);
    if (e.shiftKey) cutToProgram();
    return;
  }
  // Global studio shortcuts
  if (e.key === 'F1') { e.preventDefault(); cutToProgram(); }
  if (e.key === 'F2') { e.preventDefault(); fadeToProgram(); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); prevLyricsSlide(); }
  if (e.key === 'ArrowRight') { e.preventDefault(); nextLyricsSlide(); }
  if (e.key === 'F9') { e.preventDefault(); toggleRecording(); }
}

function openAddSceneModal() {
  const modal = createModal('Add Scene', `
    <div class="form-group"><label class="form-label" for="new-scene-name">Scene Name</label><input type="text" id="new-scene-name" placeholder="e.g. Kids Ministry" /></div>
    <div class="form-group"><label class="form-label" for="new-scene-key">Keyboard Shortcut</label><input type="text" id="new-scene-key" maxlength="1" placeholder="e.g. 9" /></div>
    <div class="form-group"><label class="form-label" for="new-scene-layout">Layout</label>
      <select id="new-scene-layout"><option value="fullscreen">Fullscreen</option><option value="lower-third">Lower Third</option><option value="verse-overlay">Verse Overlay</option></select></div>
    <div style="display:flex;gap:var(--space-3);margin-top:var(--space-5)">
      <button class="btn btn-primary" id="confirm-add-scene">Add Scene</button>
      <button class="btn btn-ghost" id="cancel-add-scene">Cancel</button>
    </div>
  `);
  document.getElementById('confirm-add-scene').addEventListener('click', () => {
    const name = document.getElementById('new-scene-name').value.trim();
    const key = document.getElementById('new-scene-key').value.trim();
    const layout = document.getElementById('new-scene-layout').value;
    if (!name) { showStudioMsg('Scene name required','error'); return; }
    const scene = { id:'sc'+Date.now(), name, key, layout, cameraId:null, overlays:[] };
    StudioState.scenes.push(scene);
    StudioState.shortcuts = buildShortcutMap(StudioState.scenes);
    studioSafeSet('as_studio_scenes', StudioState.scenes);
    // Re-render scenes list
    const list = document.getElementById('scenes-list');
    if (list) {
      const btn = document.createElement('button');
      btn.className = 'scene-btn';
      btn.dataset.sceneIdx = StudioState.scenes.length - 1;
      btn.setAttribute('aria-pressed','false');
      btn.setAttribute('aria-label', `Scene ${name}`);
      btn.innerHTML = `<span>${escStudio(name)}</span><span class="shortcut-badge">${escStudio(key||'—')}</span>`;
      btn.addEventListener('click', () => activateSceneToPreview(parseInt(btn.dataset.sceneIdx)));
      list.appendChild(btn);
    }
    closeModal(modal);
    showStudioMsg('Scene "' + name + '" added', 'success');
  });
  document.getElementById('cancel-add-scene').addEventListener('click', () => closeModal(modal));
}

/* ── STUDIO SECTION 7: CANVAS RENDER LOOP ───────────────────*/
function startCanvasLoop() {
  function loop() {
    if (StudioState.tabVisible) {
      drawProgramCanvas();
      drawPreviewCanvas();
    }
    StudioState.animFrameId = requestAnimationFrame(loop);
  }
  StudioState.animFrameId = requestAnimationFrame(loop);
}

function onVisibilityChange() {
  StudioState.tabVisible = !document.hidden;
}

function drawProgramCanvas() {
  const canvas = document.getElementById('program-canvas');
  const miniCanvas = document.getElementById('program-mini-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  // Draw source
  const src = StudioState.sources.find(s => s.id === StudioState.programSourceId);
  if (src && src.el && src.el.readyState >= 2) {
    if (StudioState.pipActive) {
      // PiP: main full, secondary small
      ctx.drawImage(src.el, 0, 0, W, H);
      const pip = StudioState.sources.find(s => s.id !== StudioState.programSourceId);
      if (pip && pip.el && pip.el.readyState >= 2) {
        ctx.drawImage(pip.el, W-320-16, H-180-16, 320, 180);
        ctx.strokeStyle='rgba(255,255,255,.5)'; ctx.lineWidth=2;
        ctx.strokeRect(W-320-16, H-180-16, 320, 180);
      }
    } else {
      ctx.drawImage(src.el, 0, 0, W, H);
    }
  } else {
    // Blank or test pattern
    ctx.fillStyle = '#0a1020'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.font = '24px Inter,sans-serif'; ctx.textAlign='center';
    ctx.fillText('No Source Selected', W/2, H/2);
  }

  // Draw overlays
  drawOverlays(ctx, W, H);

  // Mirror to mini canvas
  if (miniCanvas) {
    const mctx = miniCanvas.getContext('2d');
    mctx.drawImage(canvas, 0, 0, miniCanvas.width, miniCanvas.height);
  }
}

function drawPreviewCanvas() {
  const canvas = document.getElementById('preview-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const src = StudioState.sources.find(s => s.id === StudioState.previewSourceId);
  if (src && src.el && src.el.readyState >= 2) {
    ctx.drawImage(src.el, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#0a1020'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.font = '16px Inter,sans-serif'; ctx.textAlign='center';
    ctx.fillText('Preview', W/2, H/2);
  }
  // Show upcoming scene overlay label
  const scene = StudioState.scenes[StudioState.previewSceneIdx];
  if (scene) {
    ctx.fillStyle='rgba(58,123,213,.8)'; ctx.fillRect(0,0,W,24);
    ctx.fillStyle='#fff'; ctx.font='bold 12px Inter,sans-serif'; ctx.textAlign='left';
    ctx.fillText('PREVIEW: ' + scene.name, 8, 16);
  }
}

function drawOverlays(ctx, W, H) {
  const scene = StudioState.scenes[StudioState.activeSceneIdx];
  const overlay = StudioState.currentOverlay;

  // Church logo bug
  if (scene && scene.overlays.includes('logo-bug')) {
    ctx.fillStyle='rgba(0,0,0,.7)'; ctx.fillRect(W-140,H-50,130,40);
    ctx.fillStyle='var(--gold,#c9a84c)'.replace('var(--gold,','').replace(')','');
    ctx.fillStyle='#c9a84c'; ctx.font='bold 14px Inter,sans-serif'; ctx.textAlign='center';
    ctx.fillText('AltarStream', W-75, H-26);
  }

  if (!overlay) return;

  if (overlay.type === 'lower-third' && overlay.data) {
    const d = overlay.data;
    const lh = 70, lw = 450, lx = 40, ly = H - lh - 60;
    ctx.fillStyle = d.bgColor || 'rgba(0,0,0,.85)';
    ctx.fillRect(lx, ly, lw, lh);
    ctx.fillStyle = d.accentColor || '#c9a84c';
    ctx.fillRect(lx, ly, 4, lh);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Inter,sans-serif'; ctx.textAlign='left';
    ctx.fillText(d.name || 'Speaker Name', lx + 16, ly + 26);
    ctx.fillStyle = d.accentColor || '#c9a84c'; ctx.font = '14px Inter,sans-serif';
    ctx.fillText(d.title || 'Title', lx + 16, ly + 48);
    if (d.topic) { ctx.fillStyle='rgba(255,255,255,.65)'; ctx.font='12px Inter,sans-serif'; ctx.fillText(d.topic, lx+16, ly+64); }
  }

  if (overlay.type === 'verse' && overlay.data) {
    const v = overlay.data;
    const bw = W - 80, bh = 180, bx = 40, by = H/2 - 90;
    ctx.fillStyle = 'rgba(10,20,40,.9)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#c9a84c'; ctx.fillRect(bx, by, 4, bh);
    ctx.fillStyle = 'rgba(201,168,76,.2)'; ctx.fillRect(bx+4, by, bw-4, bh);
    // Wrap verse text
    ctx.fillStyle = '#fff'; ctx.font = 'italic 22px Georgia,serif'; ctx.textAlign='center';
    wrapText(ctx, '"' + v.text + '"', bx + bw/2, by + 44, bw - 60, 30);
    ctx.fillStyle = '#c9a84c'; ctx.font = 'bold 16px Inter,sans-serif';
    ctx.fillText('— ' + v.ref, bx + bw/2, by + bh - 20);
  }

  if (overlay.type === 'lyrics' && overlay.data) {
    const lines = overlay.data;
    const bw = W, bh = 140;
    const by = H - bh - 10;
    ctx.fillStyle = 'rgba(0,0,0,.8)';
    ctx.fillRect(0, by, bw, bh);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 28px Inter,sans-serif'; ctx.textAlign='center';
    lines.forEach((line,i) => { ctx.fillText(line, W/2, by + 36 + i * 36); });
  }

  if (overlay.type === 'countdown' && StudioState.countdownTarget) {
    const now = Date.now();
    const diff = Math.max(0, StudioState.countdownTarget - now);
    const h = Math.floor(diff/3600000), m = Math.floor((diff%3600000)/60000), s = Math.floor((diff%60000)/1000);
    ctx.fillStyle='rgba(0,0,0,.85)'; ctx.fillRect(W/2-200, H/2-80, 400, 160);
    ctx.fillStyle='#c9a84c'; ctx.font='bold 72px Georgia,serif'; ctx.textAlign='center';
    ctx.fillText(`${pad2(h)}:${pad2(m)}:${pad2(s)}`, W/2, H/2+28);
    ctx.fillStyle='rgba(255,255,255,.5)'; ctx.font='16px Inter,sans-serif';
    ctx.fillText('Service begins in', W/2, H/2-40);
  }

  if (overlay.type === 'announcement' && overlay.data) {
    ctx.fillStyle='rgba(13,27,42,.9)'; ctx.fillRect(0, H-100, W, 100);
    ctx.fillStyle='#c9a84c'; ctx.fillRect(0, H-100, W, 4);
    ctx.fillStyle='#fff'; ctx.font='bold 20px Inter,sans-serif'; ctx.textAlign='left';
    ctx.fillText('📢  ' + overlay.data, 30, H-56);
  }

  if (overlay.type === 'giving') {
    ctx.fillStyle='rgba(13,27,42,.9)'; ctx.fillRect(W/2-250, H/2-80, 500, 160);
    ctx.fillStyle='#c9a84c'; ctx.fillRect(W/2-250, H/2-80, 500, 4);
    ctx.fillStyle='#c9a84c'; ctx.font='bold 28px Georgia,serif'; ctx.textAlign='center';
    ctx.fillText('💝 Time to Give', W/2, H/2-40);
    ctx.fillStyle='rgba(255,255,255,.8)'; ctx.font='18px Inter,sans-serif';
    ctx.fillText('Your generosity makes this ministry possible.', W/2, H/2+5);
    ctx.fillStyle='rgba(201,168,76,.7)'; ctx.font='14px Inter,sans-serif';
    ctx.fillText('Give online: altarstream.example.com/give', W/2, H/2+40);
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  words.forEach(word => {
    const test = line + word + ' ';
    if (ctx.measureText(test).width > maxW && line !== '') {
      ctx.fillText(line, x, curY); line = word + ' '; curY += lineH;
    } else { line = test; }
  });
  ctx.fillText(line, x, curY);
}

function pad2(n) { return String(n).padStart(2,'0'); }

/* ── STUDIO SECTION 8: AUDIO ENGINE ─────────────────────────*/
function initAudio() {
  document.addEventListener('click', resumeAudioCtx, { once: true });
}

function resumeAudioCtx() {
  if (StudioState.audioCtx) return;
  try {
    StudioState.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    StudioState.masterGain = StudioState.audioCtx.createGain();
    StudioState.masterAnalyser = StudioState.audioCtx.createAnalyser();
    StudioState.masterAnalyser.fftSize = 256;
    StudioState.compressor = StudioState.audioCtx.createDynamicsCompressor();
    StudioState.compressor.threshold.value = -24;
    StudioState.compressor.knee.value = 30;
    StudioState.compressor.ratio.value = 12;
    StudioState.masterGain.connect(StudioState.masterAnalyser);
    StudioState.masterAnalyser.connect(StudioState.audioCtx.destination);
    // Add audio for existing sources
    StudioState.sources.forEach(src => addAudioChannel(src.id, src.label, src.stream));
  } catch(err) {
    showStudioMsg('Web Audio API not available: ' + err.message, 'error');
  }
}

function addAudioChannel(id, label, stream) {
  if (!StudioState.audioCtx || !stream) return;
  try {
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) return;
    const srcNode = StudioState.audioCtx.createMediaStreamSource(stream);
    const gainNode = StudioState.audioCtx.createGain();
    const analyser = StudioState.audioCtx.createAnalyser();
    analyser.fftSize = 256;
    srcNode.connect(gainNode);
    gainNode.connect(analyser);
    analyser.connect(StudioState.masterGain);
    StudioState.audioChannels[id] = { srcNode, gainNode, analyser, muted: false, faderVal: 0.8, label };
    gainNode.gain.value = 0.8;
  } catch {}
}

function renderRightPanel(tab) {
  const content = document.getElementById('studio-right-content');
  if (!content) return;
  if (tab === 'audio') renderAudioPanel(content);
  else if (tab === 'graphics') renderGraphicsPanel(content);
  else if (tab === 'smartsync') renderSmartSyncPanel(content);
  else if (tab === 'timeline') renderTimelinePanel(content);
  else if (tab === 'controls') renderControlsPanel(content);
}

function renderAudioPanel(content) {
  const channels = Object.entries(StudioState.audioChannels);
  content.innerHTML = `
    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Audio Mixer</div>
    <div class="badge badge-demo" style="margin-bottom:var(--space-3)">Web Audio API active after first click</div>
    ${channels.length === 0 ? '<p class="text-sm text-muted">Add a camera or screen source to see audio channels here.</p>' : ''}
    <div id="audio-channels-list">
      ${channels.map(([id,ch]) => `
        <div class="audio-channel" data-ch-id="${escStudio(id)}">
          <div class="audio-ch-name">
            <span>${escStudio(ch.label)}</span>
            <button class="mute-btn ${ch.muted?'muted':''}" data-mute-id="${escStudio(id)}" aria-pressed="${ch.muted}" aria-label="${ch.muted?'Unmute':'Mute'} ${escStudio(ch.label)}">${ch.muted?'MUTED':'MUTE'}</button>
          </div>
          <div class="audio-meter"><div class="audio-meter-fill" id="meter-${escStudio(id)}" style="width:0%"></div></div>
          <input type="range" class="audio-fader" data-fader-id="${escStudio(id)}" min="0" max="1" step="0.01" value="${ch.faderVal}" aria-label="Volume for ${escStudio(ch.label)}" />
        </div>`).join('')}
    </div>
    <!-- Master meter -->
    <div class="audio-channel" style="border-top:2px solid var(--gold-dark);margin-top:var(--space-3)">
      <div class="audio-ch-name"><span style="color:var(--gold)">MASTER</span></div>
      <div class="audio-meter"><div class="audio-meter-fill" id="meter-master" style="width:0%"></div></div>
      <input type="range" class="audio-fader" id="master-fader" min="0" max="1" step="0.01" value="0.9" aria-label="Master volume" />
    </div>
    <!-- Processing -->
    <div style="margin-top:var(--space-4)">
      <div class="toggle-wrap">
        <label class="toggle" aria-label="Enable compressor/limiter">
          <input type="checkbox" id="compressor-toggle" ${StudioState.compressorOn?'checked':''} />
          <span class="toggle-slider"></span>
        </label>
        <span class="text-sm">Compressor/Limiter</span>
      </div>
      <div class="toggle-wrap" style="margin-top:var(--space-2)">
        <label class="toggle" aria-label="Music mode (lighter processing)">
          <input type="checkbox" id="music-mode-toggle" ${StudioState.musicMode?'checked':''} />
          <span class="toggle-slider"></span>
        </label>
        <span class="text-sm">Music Mode</span>
      </div>
    </div>`;

  // Fader events
  content.querySelectorAll('.audio-fader[data-fader-id]').forEach(fader => {
    fader.addEventListener('input', () => {
      const id = fader.dataset.faderId;
      const ch = StudioState.audioChannels[id];
      if (!ch) return;
      ch.faderVal = parseFloat(fader.value);
      if (!ch.muted && ch.gainNode) ch.gainNode.gain.value = ch.faderVal;
    });
  });

  // Mute buttons
  content.querySelectorAll('.mute-btn[data-mute-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.muteId;
      const ch = StudioState.audioChannels[id];
      if (!ch) return;
      ch.muted = !ch.muted;
      btn.classList.toggle('muted', ch.muted);
      btn.textContent = ch.muted ? 'MUTED' : 'MUTE';
      btn.setAttribute('aria-pressed', String(ch.muted));
      if (ch.gainNode) ch.gainNode.gain.value = ch.muted ? 0 : ch.faderVal;
    });
  });

  // Master fader
  const masterFader = document.getElementById('master-fader');
  if (masterFader && StudioState.masterGain) {
    masterFader.addEventListener('input', () => { StudioState.masterGain.gain.value = parseFloat(masterFader.value); });
  }

  // Compressor
  const compToggle = document.getElementById('compressor-toggle');
  if (compToggle) compToggle.addEventListener('change', () => {
    StudioState.compressorOn = compToggle.checked;
    if (StudioState.audioCtx && StudioState.masterAnalyser && StudioState.compressor && StudioState.masterGain) {
      try {
        StudioState.masterGain.disconnect();
        if (StudioState.compressorOn) {
          StudioState.masterGain.connect(StudioState.compressor);
          StudioState.compressor.connect(StudioState.masterAnalyser);
        } else {
          StudioState.masterGain.connect(StudioState.masterAnalyser);
        }
        StudioState.masterAnalyser.connect(StudioState.audioCtx.destination);
      } catch {}
    }
  });

  // Music mode
  const musicToggle = document.getElementById('music-mode-toggle');
  if (musicToggle) musicToggle.addEventListener('change', () => {
    StudioState.musicMode = musicToggle.checked;
    showStudioMsg('Music mode ' + (StudioState.musicMode ? 'on — lighter processing applied' : 'off'), 'info');
  });

  // Audio meters via animation frame
  startAudioMeters();
}

function startAudioMeters() {
  if (StudioState.meterFrameId) cancelAnimationFrame(StudioState.meterFrameId);
  function meterLoop() {
    const bufLen = 128;
    const dataArr = new Uint8Array(bufLen);
    Object.entries(StudioState.audioChannels).forEach(([id, ch]) => {
      if (!ch.analyser) return;
      ch.analyser.getByteTimeDomainData(dataArr);
      let max = 0;
      dataArr.forEach(v => { const s = Math.abs(v - 128); if (s > max) max = s; });
      const pct = ch.muted ? 0 : Math.min(max / 128 * 100, 100);
      const el = document.getElementById('meter-' + id);
      if (el) {
        el.style.width = pct + '%';
        el.style.background = pct > 90 ? 'var(--accent-red)' : 'linear-gradient(90deg,var(--accent-green) 0%,#a8e44a 70%,var(--accent-red) 100%)';
      }
    });
    // Master
    if (StudioState.masterAnalyser) {
      StudioState.masterAnalyser.getByteTimeDomainData(dataArr);
      let max = 0;
      dataArr.forEach(v => { const s = Math.abs(v - 128); if (s > max) max = s; });
      const pct = Math.min(max / 128 * 100, 100);
      const mel = document.getElementById('meter-master');
      if (mel) mel.style.width = pct + '%';
    }
    StudioState.meterFrameId = requestAnimationFrame(meterLoop);
  }
  StudioState.meterFrameId = requestAnimationFrame(meterLoop);
}

/* ── STUDIO SECTION 9: GRAPHICS PANEL ───────────────────────*/
function renderGraphicsPanel(content) {
  // Load built-in Bible verses
  const verses = typeof BIBLE_VERSES !== 'undefined' ? BIBLE_VERSES : [];
  const lyrics = typeof SAMPLE_LYRICS !== 'undefined' ? SAMPLE_LYRICS : { title:'', slides:[] };

  content.innerHTML = `
    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Lower Thirds</div>
    <div style="background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius-sm);padding:var(--space-3);margin-bottom:var(--space-4)">
      <div class="form-group"><label class="form-label" style="font-size:.68rem" for="lt-name">Name</label><input type="text" id="lt-name" placeholder="Pastor John Smith" style="font-size:.8rem;padding:var(--space-2) var(--space-3)" /></div>
      <div class="form-group"><label class="form-label" style="font-size:.68rem" for="lt-title">Title</label><input type="text" id="lt-title" placeholder="Senior Pastor" style="font-size:.8rem;padding:var(--space-2) var(--space-3)" /></div>
      <div class="form-group"><label class="form-label" style="font-size:.68rem" for="lt-topic">Topic / Church</label><input type="text" id="lt-topic" placeholder="Grace Community Church" style="font-size:.8rem;padding:var(--space-2) var(--space-3)" /></div>
      <div class="form-row" style="grid-template-columns:1fr 1fr">
        <div class="form-group"><label class="form-label" style="font-size:.68rem">BG Color</label><input type="color" id="lt-bg" value="#000000" style="height:36px;width:100%;padding:2px" /></div>
        <div class="form-group"><label class="form-label" style="font-size:.68rem">Accent</label><input type="color" id="lt-accent" value="#c9a84c" style="height:36px;width:100%;padding:2px" /></div>
      </div>
      <div style="display:flex;gap:var(--space-2)">
        <button class="btn btn-sm btn-primary" id="show-lt-btn">Show</button>
        <button class="btn btn-sm btn-ghost" id="hide-lt-btn">Hide</button>
      </div>
    </div>

    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Bible Verse</div>
    <div style="background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius-sm);padding:var(--space-3);margin-bottom:var(--space-4)">
      <div class="form-group"><label class="form-label" style="font-size:.68rem" for="verse-search">Search Verse Reference</label>
        <input type="text" id="verse-search" placeholder="e.g. John 3:16" style="font-size:.8rem;padding:var(--space-2) var(--space-3)" list="verse-datalist" autocomplete="off" />
        <datalist id="verse-datalist">${verses.map(v=>`<option value="${escStudio(v.ref)}">`).join('')}</datalist>
      </div>
      <div id="verse-search-results" style="max-height:120px;overflow-y:auto;margin-bottom:var(--space-2)"></div>
      <div class="form-group"><label class="form-label" style="font-size:.68rem" for="custom-verse-ref">Or Type / Paste Verse</label>
        <input type="text" id="custom-verse-ref" placeholder="Reference" style="font-size:.78rem;padding:var(--space-2) var(--space-3);margin-bottom:var(--space-2)" />
        <textarea id="custom-verse-text" rows="3" placeholder="Verse text..." style="font-size:.78rem;padding:var(--space-2) var(--space-3)"></textarea>
      </div>
      <div style="display:flex;gap:var(--space-2)">
        <button class="btn btn-sm btn-primary" id="show-verse-btn">Show Verse</button>
        <button class="btn btn-sm btn-ghost" id="hide-verse-btn">Hide</button>
      </div>
    </div>

    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Worship Lyrics</div>
    <div style="background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius-sm);padding:var(--space-3);margin-bottom:var(--space-4)">
      <p style="font-size:.72rem;color:var(--text-muted);margin-bottom:var(--space-2)">${escStudio(lyrics.title)} · ${escStudio(lyrics.author||'')}</p>
      <div id="lyrics-slide-preview" style="font-size:.8rem;min-height:60px;color:var(--text-secondary);padding:var(--space-2) 0;border-bottom:1px solid var(--border);margin-bottom:var(--space-2)"></div>
      <div style="display:flex;align-items:center;gap:var(--space-2);margin-bottom:var(--space-2)">
        <button class="btn btn-sm btn-ghost" id="lyrics-prev-btn" aria-label="Previous lyrics slide">◀ Prev</button>
        <span id="lyrics-slide-num" style="font-size:.78rem;color:var(--text-muted)">1/${lyrics.slides.length}</span>
        <button class="btn btn-sm btn-ghost" id="lyrics-next-btn" aria-label="Next lyrics slide">Next ▶</button>
      </div>
      <div style="display:flex;gap:var(--space-2)">
        <button class="btn btn-sm btn-primary" id="show-lyrics-btn">Show</button>
        <button class="btn btn-sm btn-ghost" id="hide-lyrics-btn">Hide</button>
      </div>
      <div class="form-group" style="margin-top:var(--space-3)">
        <label class="form-label" style="font-size:.68rem" for="custom-lyrics-input">Custom Lyrics (paste all, one slide per empty line)</label>
        <textarea id="custom-lyrics-input" rows="5" placeholder="Amazing grace, how sweet the sound&#10;That saved a wretch like me&#10;&#10;(blank line = new slide)"></textarea>
        <button class="btn btn-sm btn-secondary" id="load-custom-lyrics-btn" style="margin-top:var(--space-2)">Load Custom Lyrics</button>
      </div>
    </div>

    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Countdown Timer</div>
    <div style="background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius-sm);padding:var(--space-3);margin-bottom:var(--space-4)">
      <div class="form-group"><label class="form-label" style="font-size:.68rem" for="countdown-mins">Minutes Until Service</label>
        <input type="number" id="countdown-mins" min="1" max="120" value="15" style="font-size:.8rem;padding:var(--space-2) var(--space-3)" /></div>
      <div style="display:flex;gap:var(--space-2)">
        <button class="btn btn-sm btn-primary" id="start-countdown-btn">Start</button>
        <button class="btn btn-sm btn-ghost" id="stop-countdown-btn">Stop</button>
      </div>
    </div>

    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Announcement</div>
    <div style="background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius-sm);padding:var(--space-3)">
      <div class="form-group"><input type="text" id="announcement-text" placeholder="Announcement text..." style="font-size:.8rem;padding:var(--space-2) var(--space-3)" /></div>
      <div style="display:flex;gap:var(--space-2)">
        <button class="btn btn-sm btn-primary" id="show-announcement-btn">Show</button>
        <button class="btn btn-sm btn-ghost" id="hide-overlay-btn">Clear All</button>
      </div>
    </div>
    <div style="margin-top:var(--space-4)">
      <button class="btn btn-sm btn-ghost" id="show-giving-btn" style="width:100%">💝 Show Giving Graphic</button>
    </div>
  `;

  // Lower thirds
  document.getElementById('show-lt-btn').addEventListener('click', () => {
    const name = document.getElementById('lt-name').value.trim();
    const title = document.getElementById('lt-title').value.trim();
    const topic = document.getElementById('lt-topic').value.trim();
    const bgColor = document.getElementById('lt-bg').value;
    const accentColor = document.getElementById('lt-accent').value;
    StudioState.currentOverlay = { type:'lower-third', data:{ name,title,topic,bgColor,accentColor } };
    logTimeline('Lower third: ' + name);
    broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
  });
  document.getElementById('hide-lt-btn').addEventListener('click', () => clearOverlay());

  // Verse search
  const verseSearch = document.getElementById('verse-search');
  const verseResults = document.getElementById('verse-search-results');
  if (verseSearch) {
    verseSearch.addEventListener('input', () => {
      const q = verseSearch.value.toLowerCase();
      if (!q) { verseResults.innerHTML = ''; return; }
      const matches = verses.filter(v => v.ref.toLowerCase().includes(q) || v.text.toLowerCase().includes(q)).slice(0,6);
      verseResults.innerHTML = '';
      matches.forEach(v => {
        const btn = document.createElement('button');
        btn.style.cssText = 'display:block;width:100%;text-align:left;padding:var(--space-2) var(--space-3);font-size:.78rem;border:none;background:none;cursor:pointer;color:var(--text-secondary);border-bottom:1px solid var(--border)';
        btn.textContent = v.ref;
        btn.addEventListener('click', () => {
          document.getElementById('custom-verse-ref').value = v.ref;
          document.getElementById('custom-verse-text').value = v.text;
          verseResults.innerHTML = '';
          verseSearch.value = v.ref;
        });
        verseResults.appendChild(btn);
      });
    });
  }

  document.getElementById('show-verse-btn').addEventListener('click', () => {
    const ref = document.getElementById('custom-verse-ref').value.trim() || (verseSearch && verseSearch.value.trim());
    const text = document.getElementById('custom-verse-text').value.trim();
    if (!ref && !text) { showStudioMsg('Enter a verse reference or text','error'); return; }
    // Look up if only ref given
    let verseText = text;
    if (!verseText && ref) {
      const found = verses.find(v => v.ref.toLowerCase() === ref.toLowerCase());
      if (found) verseText = found.text;
      else { showStudioMsg('Verse not found in built-in set. Type the verse text below.','error'); return; }
    }
    StudioState.currentOverlay = { type:'verse', data:{ ref, text:verseText } };
    logTimeline('Verse displayed: ' + ref);
    broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay, ref, text:verseText });
  });
  document.getElementById('hide-verse-btn').addEventListener('click', clearOverlay);

  // Lyrics
  let currentLyricsData = lyrics.slides;
  function updateLyricsPreview() {
    const previewEl = document.getElementById('lyrics-slide-preview');
    const numEl = document.getElementById('lyrics-slide-num');
    if (!previewEl || !currentLyricsData.length) return;
    const slide = currentLyricsData[StudioState.lyricsSlide] || [];
    previewEl.innerHTML = '';
    slide.forEach(line => { const p = document.createElement('p'); p.style.margin='0'; p.textContent = line; previewEl.appendChild(p); });
    if (numEl) numEl.textContent = (StudioState.lyricsSlide+1) + '/' + currentLyricsData.length;
  }
  updateLyricsPreview();

  document.getElementById('lyrics-prev-btn').addEventListener('click', () => { prevLyricsSlide(currentLyricsData); updateLyricsPreview(); });
  document.getElementById('lyrics-next-btn').addEventListener('click', () => { nextLyricsSlide(currentLyricsData); updateLyricsPreview(); });
  document.getElementById('show-lyrics-btn').addEventListener('click', () => {
    const slide = currentLyricsData[StudioState.lyricsSlide] || [];
    StudioState.currentOverlay = { type:'lyrics', data:slide };
    logTimeline('Lyrics: slide ' + (StudioState.lyricsSlide+1));
    broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
  });
  document.getElementById('hide-lyrics-btn').addEventListener('click', clearOverlay);

  document.getElementById('load-custom-lyrics-btn').addEventListener('click', () => {
    const raw = document.getElementById('custom-lyrics-input').value;
    const groups = raw.split(/\n\s*\n/).map(g => g.split('\n').filter(l=>l.trim()));
    currentLyricsData = groups.filter(g=>g.length);
    StudioState.lyricsSlide = 0;
    updateLyricsPreview();
    showStudioMsg('Custom lyrics loaded: ' + currentLyricsData.length + ' slides', 'success');
  });

  // Countdown
  document.getElementById('start-countdown-btn').addEventListener('click', () => {
    const mins = parseInt(document.getElementById('countdown-mins').value) || 15;
    StudioState.countdownTarget = Date.now() + mins * 60000;
    StudioState.currentOverlay = { type:'countdown', data:null };
    logTimeline('Countdown started: ' + mins + ' min');
    broadcastToWindows({ type:'countdown', target:StudioState.countdownTarget });
  });
  document.getElementById('stop-countdown-btn').addEventListener('click', () => {
    StudioState.countdownTarget = null;
    if (StudioState.currentOverlay?.type === 'countdown') clearOverlay();
  });

  // Announcement
  document.getElementById('show-announcement-btn').addEventListener('click', () => {
    const text = document.getElementById('announcement-text').value.trim();
    if (!text) { showStudioMsg('Enter announcement text','error'); return; }
    StudioState.currentOverlay = { type:'announcement', data:text };
    logTimeline('Announcement: ' + text.slice(0,30));
    broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
  });
  document.getElementById('hide-overlay-btn').addEventListener('click', clearOverlay);
  document.getElementById('show-giving-btn').addEventListener('click', () => {
    StudioState.currentOverlay = { type:'giving', data:null };
    logTimeline('Giving graphic shown');
    broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
  });
}

function prevLyricsSlide(slides) {
  const data = slides || (typeof SAMPLE_LYRICS !== 'undefined' ? SAMPLE_LYRICS.slides : []);
  if (data.length === 0) return;
  StudioState.lyricsSlide = (StudioState.lyricsSlide - 1 + data.length) % data.length;
  if (StudioState.currentOverlay?.type === 'lyrics') {
    StudioState.currentOverlay.data = data[StudioState.lyricsSlide];
    broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
  }
}

function nextLyricsSlide(slides) {
  const data = slides || (typeof SAMPLE_LYRICS !== 'undefined' ? SAMPLE_LYRICS.slides : []);
  if (data.length === 0) return;
  StudioState.lyricsSlide = (StudioState.lyricsSlide + 1) % data.length;
  if (StudioState.currentOverlay?.type === 'lyrics') {
    StudioState.currentOverlay.data = data[StudioState.lyricsSlide];
    broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
  }
}

function clearOverlay() {
  StudioState.currentOverlay = null;
  broadcastToWindows({ type:'overlay', overlay:null });
}

/* ── STUDIO SECTION 10: SMARTSYNC PANEL ─────────────────────*/
function renderSmartSyncPanel(content) {
  const macros = StudioState.macros;
  content.innerHTML = `
    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">SmartSync™ Macros</div>
    <p class="text-sm text-muted" style="margin-bottom:var(--space-4)">One button — multiple coordinated actions. Trigger verses, scenes, graphics, and log all in one click.</p>
    <div id="macro-list">
      ${macros.map((m,i) => `
        <button class="smartsync-macro-btn" data-macro-idx="${i}" aria-label="Run macro: ${escStudio(m.name)}">
          <span class="macro-icon" aria-hidden="true">${escStudio(m.icon||'⚡')}</span>
          <span style="flex:1;text-align:left"><div style="font-weight:600;font-size:.85rem">${escStudio(m.name)}</div><div class="text-xs text-muted">${m.actions.length} actions</div></span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        </button>`).join('')}
    </div>
    <div style="margin-top:var(--space-5)">
      <button class="btn btn-sm btn-secondary" id="add-macro-btn" style="width:100%">+ Create Macro</button>
    </div>
    <div style="margin-top:var(--space-5)">
      <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Quick SmartSync Buttons</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-2)">
        ${(typeof BIBLE_VERSES !== 'undefined' ? BIBLE_VERSES.slice(0,6) : []).map(v => `
          <button class="graphic-btn verse-quick-btn" data-ref="${escStudio(v.ref)}" data-text="${escStudio(v.text)}" aria-label="SmartSync: ${escStudio(v.ref)}">
            📖 ${escStudio(v.ref)}
          </button>`).join('')}
      </div>
    </div>
  `;

  // Macro run buttons
  content.querySelectorAll('.smartsync-macro-btn[data-macro-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = macros[parseInt(btn.dataset.macroIdx)];
      if (!m) return;
      runMacro(m);
    });
  });

  // Quick verse SmartSync
  content.querySelectorAll('.verse-quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ref = btn.dataset.ref;
      const text = btn.dataset.text;
      StudioState.currentOverlay = { type:'verse', data:{ ref, text } };
      logTimeline('SmartSync™: ' + ref + ' — verse on projector, overlay on program');
      broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay, ref, text });
      showStudioMsg('SmartSync™: ' + ref + ' triggered', 'success');
    });
  });

  // Add macro
  document.getElementById('add-macro-btn').addEventListener('click', () => {
    const modal = createModal('Create SmartSync Macro', `
      <div class="form-group"><label class="form-label" for="macro-name">Macro Name</label><input type="text" id="macro-name" placeholder="e.g. Opening Prayer" /></div>
      <div class="form-group"><label class="form-label" for="macro-icon">Icon (single emoji)</label><input type="text" id="macro-icon" value="⚡" maxlength="2" /></div>
      <div class="form-group"><label class="form-label" for="macro-actions">Actions (one per line)</label>
        <textarea id="macro-actions" rows="6" placeholder="Show verse John 3:16&#10;Switch to Pastor Camera&#10;Show verse on projector&#10;Log to timeline"></textarea></div>
      <div style="display:flex;gap:var(--space-3);margin-top:var(--space-5)">
        <button class="btn btn-primary" id="save-macro-btn">Save Macro</button>
        <button class="btn btn-ghost" id="cancel-macro-btn">Cancel</button>
      </div>
    `);
    document.getElementById('save-macro-btn').addEventListener('click', () => {
      const name = document.getElementById('macro-name').value.trim();
      const ic = document.getElementById('macro-icon').value.trim() || '⚡';
      const actText = document.getElementById('macro-actions').value.trim();
      if (!name) { showStudioMsg('Macro name required','error'); return; }
      const actions = actText.split('\n').map(a=>a.trim()).filter(Boolean);
      const macro = { id:'m'+Date.now(), name, icon:ic, actions };
      StudioState.macros.push(macro);
      studioSafeSet('as_macros', StudioState.macros);
      closeModal(modal);
      renderRightPanel('smartsync');
      showStudioMsg('Macro "' + name + '" created', 'success');
    });
    document.getElementById('cancel-macro-btn').addEventListener('click', () => closeModal(modal));
  });
}

function runMacro(m) {
  logTimeline('SmartSync™ Macro: ' + m.name);
  m.actions.forEach(action => {
    if (action.includes('verse') || action.includes('Verse')) {
      const verses = typeof BIBLE_VERSES !== 'undefined' ? BIBLE_VERSES : [];
      const refMatch = action.match(/([A-Za-z0-9 ]+[\d:]+)/);
      const verse = refMatch ? verses.find(v => v.ref.toLowerCase().includes(refMatch[1].toLowerCase())) : null;
      if (verse) {
        StudioState.currentOverlay = { type:'verse', data:{ ref:verse.ref, text:verse.text } };
        broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
      }
    }
    if (action.includes('scene') || action.includes('Scene')) {
      const sceneIdx = StudioState.scenes.findIndex(s => action.toLowerCase().includes(s.name.toLowerCase()));
      if (sceneIdx !== -1) { StudioState.activeSceneIdx = sceneIdx; }
    }
    if (action.includes('lyrics') || action.includes('worship')) {
      const lyrics = typeof SAMPLE_LYRICS !== 'undefined' ? SAMPLE_LYRICS : { slides:[] };
      if (lyrics.slides.length) {
        StudioState.currentOverlay = { type:'lyrics', data:lyrics.slides[StudioState.lyricsSlide] };
        broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
      }
    }
    if (action.includes('giving') || action.includes('offering')) {
      StudioState.currentOverlay = { type:'giving', data:null };
      broadcastToWindows({ type:'overlay', overlay:StudioState.currentOverlay });
    }
  });
  showStudioMsg('SmartSync™ "' + m.name + '" executed — ' + m.actions.length + ' actions', 'success');
}

/* ── STUDIO SECTION 11: TIMELINE PANEL ──────────────────────*/
function renderTimelinePanel(content) {
  content.innerHTML = `
    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Production Timeline</div>
    <p class="text-sm text-muted" style="margin-bottom:var(--space-3)">Automatic log of production actions during this session.</p>
    <div class="production-timeline" id="prod-timeline" aria-live="polite" aria-label="Production timeline" role="log">
      ${StudioState.timeline.map(e => `
        <div class="timeline-entry">
          <span class="timeline-ts">${escStudio(e.ts)}</span>
          <span class="timeline-action">${escStudio(e.action)}</span>
        </div>`).join('')}
      ${StudioState.timeline.length === 0 ? '<p class="text-xs text-muted">No actions logged yet.</p>' : ''}
    </div>
    <button class="btn btn-sm btn-ghost" style="margin-top:var(--space-3);width:100%" id="clear-timeline-btn">Clear Timeline</button>
  `;
  document.getElementById('clear-timeline-btn').addEventListener('click', () => {
    StudioState.timeline = []; renderRightPanel('timeline');
  });
}

function logTimeline(action) {
  const now = new Date();
  const ts = now.toTimeString().slice(0,8);
  StudioState.timeline.push({ ts, action });
  if (StudioState.timeline.length > 200) StudioState.timeline.shift();
  // Update if timeline tab is open
  const tl = document.getElementById('prod-timeline');
  if (tl) {
    const entry = document.createElement('div');
    entry.className = 'timeline-entry';
    const tsSpan = document.createElement('span'); tsSpan.className = 'timeline-ts'; tsSpan.textContent = ts;
    const actSpan = document.createElement('span'); actSpan.className = 'timeline-action'; actSpan.textContent = action;
    entry.appendChild(tsSpan); entry.appendChild(actSpan);
    tl.appendChild(entry);
    tl.scrollTop = tl.scrollHeight;
  }
}

/* ── STUDIO SECTION 12: CONTROLS DECK ───────────────────────*/
function renderControlsPanel(content) {
  const deckButtons = [
    { label:'Camera 1', icon:'📷', action:'cam1' },
    { label:'Camera 2', icon:'📹', action:'cam2' },
    { label:'Screen', icon:'🖥', action:'screen' },
    { label:'Pattern', icon:'🔲', action:'pattern' },
    { label:'Cut', icon:'✂️', action:'cut' },
    { label:'Fade', icon:'🌊', action:'fade' },
    { label:'PiP', icon:'⊡', action:'pip' },
    { label:'Verse', icon:'📖', action:'verse' },
    { label:'Lyrics', icon:'🎵', action:'lyrics' },
    { label:'L/Third', icon:'📋', action:'lt' },
    { label:'Count', icon:'⏱', action:'countdown' },
    { label:'Giving', icon:'💝', action:'giving' },
    { label:'Record', icon:'⏺', action:'record' },
    { label:'Live', icon:'📡', action:'live' },
    { label:'Clear', icon:'✕', action:'clear' },
    { label:'Projector', icon:'📽', action:'projector' },
  ];
  content.innerHTML = `
    <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Control Deck</div>
    <p class="text-sm text-muted" style="margin-bottom:var(--space-3)">Hardware controller-style buttons. Mirrors keyboard shortcuts and production actions.</p>
    <div class="controls-deck">
      ${deckButtons.map(b => `
        <button class="deck-btn" data-deck-action="${escStudio(b.action)}" aria-label="${escStudio(b.label)}">
          <span aria-hidden="true">${escStudio(b.icon)}</span>
          <span>${escStudio(b.label)}</span>
        </button>`).join('')}
    </div>
    <div style="margin-top:var(--space-4)">
      <div class="studio-panel-title" style="padding:0 0 var(--space-2)">Keyboard Shortcuts</div>
      <div style="font-size:.75rem;color:var(--text-muted);display:grid;grid-template-columns:1fr 1fr;gap:var(--space-1)">
        ${StudioState.scenes.map(s=>`<div><kbd>${escStudio(s.key)}</kbd> ${escStudio(s.name)}</div>`).join('')}
        <div><kbd>F1</kbd> Cut</div>
        <div><kbd>F2</kbd> Fade</div>
        <div><kbd>F9</kbd> Record</div>
        <div><kbd>←→</kbd> Lyrics</div>
      </div>
    </div>
  `;
  content.querySelectorAll('.deck-btn[data-deck-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.deckAction;
      if (action === 'cut') { cutToProgram(); btn.classList.add('active'); setTimeout(()=>btn.classList.remove('active'),300); }
      else if (action === 'fade') { fadeToProgram(); }
      else if (action === 'pip') togglePiP();
      else if (action === 'record') toggleRecording();
      else if (action === 'live') toggleLive();
      else if (action === 'clear') clearOverlay();
      else if (action === 'projector') openProjectorWindow();
      else if (action === 'cam1') { const s = StudioState.sources.find(s=>s.type==='camera'); if(s) { StudioState.programSourceId=s.id; renderSourceThumbs(); logTimeline('Switched to '+s.label); } }
      else if (action === 'cam2') { const s = StudioState.sources.filter(s=>s.type==='camera')[1]; if(s) { StudioState.programSourceId=s.id; renderSourceThumbs(); logTimeline('Switched to '+s.label); } }
      else if (action === 'screen') { const s = StudioState.sources.find(s=>s.type==='screen'); if(s) { StudioState.programSourceId=s.id; renderSourceThumbs(); logTimeline('Switched to Screen'); } }
      else if (action === 'verse') { const verses = typeof BIBLE_VERSES !== 'undefined' ? BIBLE_VERSES : []; if(verses.length) { const v=verses[0]; StudioState.currentOverlay={type:'verse',data:{ref:v.ref,text:v.text}}; broadcastToWindows({type:'overlay',overlay:StudioState.currentOverlay}); logTimeline('Verse: '+v.ref); } }
      else if (action === 'lyrics') { const lyrics=typeof SAMPLE_LYRICS!=='undefined'?SAMPLE_LYRICS:{slides:[]}; if(lyrics.slides.length){StudioState.currentOverlay={type:'lyrics',data:lyrics.slides[StudioState.lyricsSlide]};broadcastToWindows({type:'overlay',overlay:StudioState.currentOverlay});logTimeline('Lyrics shown');} }
      else if (action === 'countdown') { StudioState.countdownTarget=Date.now()+15*60000; StudioState.currentOverlay={type:'countdown',data:null}; logTimeline('Countdown: 15 min'); }
      else if (action === 'giving') { StudioState.currentOverlay={type:'giving',data:null}; broadcastToWindows({type:'overlay',overlay:StudioState.currentOverlay}); logTimeline('Giving graphic'); }
    });
  });
}

/* ── STUDIO SECTION 13: RECORDING ────────────────────────────*/
function chooseMimeType() {
  const candidates = ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'];
  for (const mt of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mt)) return mt;
  }
  return '';
}

function toggleRecording() {
  if (!StudioState.recording) startRecording();
  else stopRecording();
}

function startRecording() {
  const canvas = document.getElementById('program-canvas');
  if (!canvas) { showStudioMsg('No canvas available to record','error'); return; }
  if (!canvas.captureStream) { showStudioMsg('Canvas recording not supported in this browser','error'); return; }

  resumeAudioCtx();
  const videoStream = canvas.captureStream(30);
  let combinedStream = videoStream;

  // Add audio if available
  if (StudioState.audioCtx && StudioState.masterGain) {
    try {
      const dest = StudioState.audioCtx.createMediaStreamDestination();
      StudioState.masterAnalyser.connect(dest);
      const audioTrack = dest.stream.getAudioTracks()[0];
      if (audioTrack) combinedStream = new MediaStream([...videoStream.getVideoTracks(), audioTrack]);
    } catch {}
  }

  const opts = { mimeType: StudioState.mimeType || undefined };
  try {
    StudioState.mediaRecorder = new MediaRecorder(combinedStream, opts);
  } catch {
    try { StudioState.mediaRecorder = new MediaRecorder(combinedStream); } catch(err) { showStudioMsg('Recording failed: ' + err.message,'error'); return; }
  }
  StudioState.recChunks = [];
  StudioState.mediaRecorder.addEventListener('dataavailable', e => { if (e.data.size > 0) StudioState.recChunks.push(e.data); });
  StudioState.mediaRecorder.addEventListener('stop', onRecordingStop);
  StudioState.mediaRecorder.start(1000);
  StudioState.recording = true;
  StudioState.recStartTime = Date.now();

  // Update UI
  const btn = document.getElementById('record-btn');
  if (btn) { btn.textContent = '⏹ Stop Rec'; btn.style.background='var(--accent-red)'; btn.setAttribute('aria-pressed','true'); }
  logTimeline('Recording started');
  showStudioMsg('Recording started','success');

  // Timer
  StudioState.recInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - StudioState.recStartTime) / 1000);
    const h = Math.floor(elapsed/3600), m = Math.floor((elapsed%3600)/60), s = elapsed%60;
    const timeEl = document.getElementById('rec-time');
    if (timeEl) timeEl.textContent = `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
    // Estimate size
    const totalSize = StudioState.recChunks.reduce((a,c) => a+c.size, 0);
    const sizeEl = document.getElementById('rec-size');
    if (sizeEl) sizeEl.textContent = (totalSize/1024/1024).toFixed(1) + ' MB';
  }, 1000);
}

function stopRecording() {
  if (StudioState.mediaRecorder && StudioState.mediaRecorder.state !== 'inactive') {
    StudioState.mediaRecorder.stop();
  }
  StudioState.recording = false;
  if (StudioState.recInterval) { clearInterval(StudioState.recInterval); StudioState.recInterval = null; }
  const btn = document.getElementById('record-btn');
  if (btn) { btn.textContent = '⏺ Record'; btn.style.background=''; btn.setAttribute('aria-pressed','false'); }
  logTimeline('Recording stopped');
}

function onRecordingStop() {
  if (StudioState.recChunks.length === 0) { showStudioMsg('No recording data captured','error'); return; }
  const mime = StudioState.mimeType || 'video/webm';
  const blob = new Blob(StudioState.recChunks, { type: mime });
  const ext = mime.includes('mp4') ? 'mp4' : 'webm';
  const filename = 'AltarStream-' + new Date().toISOString().slice(0,10) + '.' + ext;

  // Offer download
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  // Save metadata to AppState (available in dashboard)
  if (typeof AppState !== 'undefined') {
    const rec = { id:'rec'+Date.now(), title:'Studio Recording — ' + new Date().toLocaleDateString(), date:new Date().toLocaleDateString(), duration:document.getElementById('rec-time')?.textContent||'', size:(blob.size/1024/1024).toFixed(1)+' MB', views:0, visibility:'private', category:'recordings' };
    AppState.recordings.push(rec);
    if (typeof saveState === 'function') saveState();
  }

  showStudioMsg('Recording saved: ' + filename, 'success', 5000);
}

/* ── STUDIO SECTION 14: GO LIVE SIMULATION ───────────────────*/
function toggleLive() {
  if (!StudioState.liveSim) startLiveSim();
  else stopLiveSim();
}

function startLiveSim() {
  StudioState.liveSim = true;
  StudioState.liveStartTime = Date.now();
  StudioState.liveViewers = 0;
  const btn = document.getElementById('go-live-btn');
  if (btn) { btn.textContent = '⏹ End Live'; btn.setAttribute('aria-pressed','true'); }
  const dot = document.getElementById('live-dot');
  if (dot) dot.classList.add('live');
  const label = document.getElementById('live-label');
  if (label) label.style.color = 'var(--accent-red)';
  logTimeline('⚠ SIMULATED Go Live — NOT broadcasting to internet');

  showStudioMsg('⚠️ SIMULATED live mode. This does NOT send video to the internet. To reach real viewers, connect a streaming backend (WebRTC/RTMP provider like LiveKit, Mux, or YouTube/Vimeo). See Dashboard > Stream Destination.', 'info', 10000);

  StudioState.liveInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - StudioState.liveStartTime) / 1000);
    const h = Math.floor(elapsed/3600), m = Math.floor((elapsed%3600)/60), s = elapsed%60;
    const label = document.getElementById('live-label');
    if (label) label.textContent = `LIVE (SIM) ${pad2(h)}:${pad2(m)}:${pad2(s)}`;
    // Simulate viewer count
    StudioState.liveViewers += Math.floor(Math.random() * 3);
    const vc = document.getElementById('live-viewer-count');
    if (vc) vc.textContent = StudioState.liveViewers + ' simulated viewers';
  }, 2000);
}

function stopLiveSim() {
  StudioState.liveSim = false;
  if (StudioState.liveInterval) { clearInterval(StudioState.liveInterval); StudioState.liveInterval = null; }
  const btn = document.getElementById('go-live-btn');
  if (btn) { btn.textContent = 'Go Live'; btn.setAttribute('aria-pressed','false'); }
  const dot = document.getElementById('live-dot');
  if (dot) dot.classList.remove('live');
  const label = document.getElementById('live-label');
  if (label) { label.textContent = 'Off Air'; label.style.color = 'var(--text-muted)'; }
  const vc = document.getElementById('live-viewer-count');
  if (vc) vc.textContent = '';
  logTimeline('Simulated live ended');
}

/* ── STUDIO SECTION 15: PROJECTOR / STAGE WINDOWS ───────────*/
function openProjectorWindow() {
  if (StudioState.projectorWindow && !StudioState.projectorWindow.closed) {
    StudioState.projectorWindow.focus(); return;
  }
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>AltarStream Projector</title>
  <style>
    body { margin:0; background:#000; color:#fff; font-family:'Georgia','Times New Roman',serif; display:flex; align-items:center; justify-content:center; min-height:100vh; }
    #proj-content { text-align:center; padding:40px; max-width:900px; }
    .verse-text { font-size:clamp(24px,4vw,48px); line-height:1.5; margin-bottom:20px; font-style:italic; }
    .verse-ref { font-size:clamp(16px,2.5vw,28px); color:#c9a84c; font-weight:bold; font-family:sans-serif; }
    .lyrics-line { font-size:clamp(28px,5vw,56px); font-weight:700; line-height:1.4; font-family:sans-serif; }
    .countdown-num { font-size:clamp(48px,10vw,120px); color:#c9a84c; font-weight:900; }
    .label { font-size:14px; letter-spacing:.12em; text-transform:uppercase; color:rgba(255,255,255,.4); font-family:sans-serif; margin-bottom:16px; }
    .waiting { color:rgba(255,255,255,.2); font-size:20px; }
  </style>
  </head><body><div id="proj-content"><div class="waiting">AltarStream Projector — Waiting for content...</div></div>
  <script>
    const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('altarstream-studio') : null;
    function escH(s) { const d = document.createElement('div'); d.textContent = String(s||''); return d.innerHTML; }
    function update(msg) {
      const c = document.getElementById('proj-content');
      if (!c) return;
      if (!msg || !msg.type) { c.innerHTML='<div class="waiting">Waiting for content...</div>'; return; }
      if (msg.type === 'overlay' && msg.overlay) {
        const o = msg.overlay;
        if (o.type === 'verse') {
          c.innerHTML = '<div class="label">📖 Bible Verse</div><div class="verse-text">"' + escH(o.data?.text) + '"</div><div class="verse-ref">— ' + escH(o.data?.ref) + '</div>';
        } else if (o.type === 'lyrics' && Array.isArray(o.data)) {
          c.innerHTML = o.data.map(l=>'<div class="lyrics-line">'+escH(l)+'</div>').join('');
        } else if (o.type === 'countdown') {
          if (!window._countdownTgt && msg.target) window._countdownTgt = msg.target;
          function tickCD() {
            const diff = Math.max(0,(window._countdownTgt||Date.now())-Date.now());
            const h=Math.floor(diff/3600000),m=Math.floor((diff%3600000)/60000),s=Math.floor((diff%60000)/1000);
            c.innerHTML='<div class="label">Service begins in</div><div class="countdown-num">'+(String(h).padStart(2,'0'))+':'+(String(m).padStart(2,'0'))+':'+(String(s).padStart(2,'0'))+'</div>';
            if(diff>0) setTimeout(tickCD,500);
          }
          tickCD();
        } else if (o.type === 'announcement') {
          c.innerHTML = '<div class="label">📢 Announcement</div><div style="font-size:clamp(20px,3vw,36px);line-height:1.6;font-family:sans-serif">' + escH(o.data) + '</div>';
        } else if (o.type === 'giving') {
          c.innerHTML = '<div style="color:#c9a84c;font-size:clamp(28px,5vw,56px);font-weight:900;margin-bottom:20px">💝 Time to Give</div><div style="font-size:clamp(16px,2.5vw,24px);font-family:sans-serif;color:rgba(255,255,255,.8)">Your generosity makes this ministry possible.</div>';
        } else {
          c.innerHTML = '<div class="waiting">Waiting for content...</div>';
        }
      } else if (msg.type === 'countdown' && msg.target) {
        window._countdownTgt = msg.target;
      }
    }
    if (bc) bc.onmessage = e => update(e.data);
    window.addEventListener('storage', e => { if(e.key==='as_bc_msg') { try{update(JSON.parse(e.newValue||'{}'));}catch{} } });
  <\/script></body></html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const w = window.open(url, 'altarstream-projector', 'width=1280,height=720,menubar=no,toolbar=no,status=no');
  if (!w) { URL.revokeObjectURL(url); showStudioMsg('Projector window was blocked by your browser. Please allow pop-ups for this site and try again.','error'); return; }
  StudioState.projectorWindow = w;
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  logTimeline('Projector window opened');
  showStudioMsg('Projector window opened','success');
}

function openStageWindow() {
  if (StudioState.stageWindow && !StudioState.stageWindow.closed) { StudioState.stageWindow.focus(); return; }
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>AltarStream Stage Monitor</title>
  <style>
    body { margin:0; background:#111; color:#fff; font-family:sans-serif; padding:24px; }
    .clock { font-size:48px; font-weight:900; color:#c9a84c; margin-bottom:16px; letter-spacing:.05em; }
    .content-area { background:#1a1a1a; border-radius:8px; padding:20px; margin-bottom:16px; min-height:120px; }
    .content-label { font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:rgba(255,255,255,.3); margin-bottom:12px; }
    .content-text { font-size:24px; line-height:1.5; }
    .lyrics-line { font-size:28px; font-weight:700; color:#fff; }
    .notes { font-size:14px; color:rgba(255,255,255,.5); }
  </style></head><body>
  <div class="clock" id="stage-clock">00:00:00</div>
  <div class="content-area">
    <div class="content-label">Current Content</div>
    <div id="stage-content" class="content-text" style="color:rgba(255,255,255,.4)">Waiting for content from Studio...</div>
  </div>
  <div class="content-area">
    <div class="content-label">Service Notes</div>
    <div class="notes">Welcome → Worship → Preaching → Scripture → Announcements → Offering → Closing Prayer</div>
  </div>
  <script>
    setInterval(()=>{ const d=new Date(); document.getElementById('stage-clock').textContent=d.toTimeString().slice(0,8); },1000);
    const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('altarstream-studio') : null;
    function escH(s) { const d = document.createElement('div'); d.textContent = String(s||''); return d.innerHTML; }
    function update(msg) {
      const c = document.getElementById('stage-content');
      if (!c || !msg) return;
      if (msg.type === 'overlay' && msg.overlay) {
        const o = msg.overlay;
        if (o.type === 'verse') c.innerHTML = '<strong style="color:#c9a84c">' + escH(o.data?.ref) + '</strong><br>"' + escH(o.data?.text) + '"';
        else if (o.type === 'lyrics' && Array.isArray(o.data)) c.innerHTML = o.data.map(l=>'<div class="lyrics-line">'+escH(l)+'</div>').join('');
        else if (o.type === 'announcement') c.textContent = '📢 ' + (o.data||'');
        else if (o.type === 'giving') c.textContent = '💝 Offering time';
        else if (o.type === 'countdown') c.textContent = '⏱ Countdown active';
        else c.textContent = 'No content';
      }
    }
    if (bc) bc.onmessage = e => update(e.data);
    window.addEventListener('storage', e => { if(e.key==='as_bc_msg') { try{update(JSON.parse(e.newValue||'{}'));}catch{} } });
  <\/script></body></html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const w = window.open(url, 'altarstream-stage', 'width=800,height=600,menubar=no,toolbar=no');
  if (!w) { URL.revokeObjectURL(url); showStudioMsg('Stage monitor window was blocked. Please allow pop-ups for this site.','error'); return; }
  StudioState.stageWindow = w;
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  logTimeline('Stage monitor opened');
  showStudioMsg('Stage monitor opened','success');
}

function broadcastToWindows(msg) {
  if (StudioState.broadcastChannel) {
    try { StudioState.broadcastChannel.postMessage(msg); } catch {}
  }
  // Fallback via localStorage event for same-origin cross-window
  try { localStorage.setItem('as_bc_msg', JSON.stringify(msg)); } catch {}
}

/* ── STUDIO SECTION 16: RESOLUTION TOGGLE ───────────────────*/
function toggleResolution() {
  const canvas = document.getElementById('program-canvas');
  const btn = document.getElementById('resolution-btn');
  if (StudioState.resolution === '1280x720') {
    StudioState.resolution = '720x1280';
    if (canvas) { canvas.width = 720; canvas.height = 1280; }
  } else {
    StudioState.resolution = '1280x720';
    if (canvas) { canvas.width = 1280; canvas.height = 720; }
  }
  if (btn) btn.textContent = '📐 ' + StudioState.resolution;
  logTimeline('Resolution: ' + StudioState.resolution);
}

/* ── STUDIO SECTION 17: MODAL HELPER ────────────────────────*/
function createModal(title, bodyHTML) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label',title);
  const box = document.createElement('div');
  box.className = 'modal-box';
  box.innerHTML = `
    <div class="modal-header">
      <h2 class="modal-title">${escStudio(title)}</h2>
      <button class="modal-close" aria-label="Close modal">✕</button>
    </div>
    <div class="modal-body">${bodyHTML}</div>
  `;
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  box.querySelector('.modal-close').addEventListener('click', () => closeModal(overlay));
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(overlay); });
  // Focus first input
  setTimeout(() => { const inp = box.querySelector('input,select,textarea'); if (inp) inp.focus(); }, 100);
  return overlay;
}

function closeModal(overlay) {
  if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
}

/* ── STUDIO SECTION 18: TOAST HELPER ────────────────────────*/
function showStudioMsg(msg, type, dur) {
  if (typeof showToast === 'function') showToast(msg, type, dur);
}

/* ── STUDIO SECTION 19: CLEANUP ─────────────────────────────*/
function studioCleanup() {
  // Stop all media tracks
  StudioState.sources.forEach(src => {
    if (src.stream) src.stream.getTracks().forEach(t => t.stop());
  });
  StudioState.sources = [];

  // Stop recording
  if (StudioState.recording) stopRecording();

  // Stop live sim
  if (StudioState.liveSim) stopLiveSim();

  // Cancel animation frame
  if (StudioState.animFrameId) { cancelAnimationFrame(StudioState.animFrameId); StudioState.animFrameId = null; }
  if (StudioState.meterFrameId) { cancelAnimationFrame(StudioState.meterFrameId); StudioState.meterFrameId = null; }

  // Close audio context
  if (StudioState.audioCtx && StudioState.audioCtx.state !== 'closed') {
    try { StudioState.audioCtx.close(); } catch {}
    StudioState.audioCtx = null;
  }

  // Close BroadcastChannel
  if (StudioState.broadcastChannel) {
    try { StudioState.broadcastChannel.close(); } catch {}
    StudioState.broadcastChannel = null;
  }

  // Close external windows
  if (StudioState.projectorWindow && !StudioState.projectorWindow.closed) {
    try { StudioState.projectorWindow.close(); } catch {}
  }
  if (StudioState.stageWindow && !StudioState.stageWindow.closed) {
    try { StudioState.stageWindow.close(); } catch {}
  }

  // Remove keyboard handler
  document.removeEventListener('keydown', studioKeyHandler);
  document.removeEventListener('visibilitychange', onVisibilityChange);
}
