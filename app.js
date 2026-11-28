/* ============================================================
   Hope Baptist Church - Live
   app.js — Single-church WebRTC live streaming & Studio
   ============================================================ */

'use strict';

/* ── 1. CONFIGURATION ──────────────────────────────────────── */
const CONFIG = {
  CHURCH_NAME: 'Hope Baptist Church',
  STREAM_PASSWORD: 'hope123pta',
  STREAM_PEER_ID: 'hope-baptist-church-live-k7q2x9',
  MAX_VIEWERS: 15,
  ICE_SERVERS: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
    // Optional TURN server for strict church/corporate firewalls:
    // { urls: 'turn:your-turn-server.example.com:3478', username: '', credential: '' }
  ],
  QUALITY_PRESETS: {
    low:      { label: 'Low (480p · 600 kbps)',      width: 854,  height: 480,  bitrate: 600000 },
    standard: { label: 'Standard (720p · 1500 kbps)', width: 1280, height: 720,  bitrate: 1500000 },
    high:     { label: 'High (1080p · 3000 kbps)',    width: 1920, height: 1080, bitrate: 3000000 }
  }
};

/* ── 2. STORAGE & HELPERS ──────────────────────────────────── */
function ssGet(key, fallback) {
  try { const v = sessionStorage.getItem(key); return v !== null ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function ssSet(key, val) {
  try { sessionStorage.setItem(key, JSON.stringify(val)); } catch {}
}
function ssRemove(key) {
  try { sessionStorage.removeItem(key); } catch {}
}
function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

function getWatchUrl() {
  return window.location.origin + window.location.pathname + '#watch';
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

function formatClockTime() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function toast(msg, type = 'info', ms = 3500) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  region.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, ms);
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => toast('Viewing link copied!', 'success'))
      .catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    toast('Viewing link copied!', 'success');
  } catch {
    toast('Copy failed — please copy the link manually.', 'error');
  }
  document.body.removeChild(ta);
}

function makeLogoSvg(size = 48) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('aria-hidden', 'true');

  const bg = document.createElementNS(ns, 'rect');
  bg.setAttribute('width', '48');
  bg.setAttribute('height', '48');
  bg.setAttribute('rx', '10');
  bg.setAttribute('fill', '#111111');
  bg.setAttribute('stroke', '#d4af37');
  bg.setAttribute('stroke-width', '2');

  const vBar = document.createElementNS(ns, 'rect');
  vBar.setAttribute('x', '21');
  vBar.setAttribute('y', '9');
  vBar.setAttribute('width', '6');
  vBar.setAttribute('height', '30');
  vBar.setAttribute('rx', '1.5');
  vBar.setAttribute('fill', '#d4af37');

  const hBar = document.createElementNS(ns, 'rect');
  hBar.setAttribute('x', '12');
  hBar.setAttribute('y', '17');
  hBar.setAttribute('width', '24');
  hBar.setAttribute('height', '6');
  hBar.setAttribute('rx', '1.5');
  hBar.setAttribute('fill', '#d4af37');

  svg.append(bg, vBar, hBar);
  return svg;
}

/* ── 3. ROUTER ─────────────────────────────────────────────── */
let activeCleanup = null;

function getRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (raw === 'watch') return 'watch';
  if (raw === 'stream') return 'stream';
  return 'home';
}

function go(hash) {
  window.location.hash = hash;
}

function renderRoute() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }

  const app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = '';

  const route = getRoute();
  if (route === 'watch') {
    renderWatchPage(app);
  } else if (route === 'stream') {
    if (ssGet('hbc_stream_auth', false) === true) {
      renderStudioPage(app);
    } else {
      renderPasswordGate(app, true);
    }
  } else {
    renderHomePage(app);
  }
}

/* ── 4. HOME PAGE ──────────────────────────────────────────── */
function renderHomePage(root) {
  const wrap = document.createElement('section');
  wrap.className = 'home-screen';
  wrap.setAttribute('aria-label', CONFIG.CHURCH_NAME);

  const brand = document.createElement('div');
  brand.className = 'church-brand';
  brand.appendChild(makeLogoSvg(64));

  const title = document.createElement('h1');
  title.className = 'church-title';
  title.textContent = CONFIG.CHURCH_NAME;
  brand.appendChild(title);

  const actions = document.createElement('div');
  actions.className = 'home-actions';

  const watchBtn = document.createElement('a');
  watchBtn.href = '#watch';
  watchBtn.className = 'btn btn-gold btn-lg';
  watchBtn.textContent = 'Watch Live';

  const streamBtn = document.createElement('button');
  streamBtn.type = 'button';
  streamBtn.className = 'btn btn-outline btn-lg';
  streamBtn.textContent = 'Stream (Church Only)';
  streamBtn.addEventListener('click', () => {
    if (ssGet('hbc_stream_auth', false) === true) {
      go('#stream');
    } else {
      openPasswordModal();
    }
  });

  actions.append(watchBtn, streamBtn);

  const note = document.createElement('p');
  note.className = 'home-note';
  note.textContent = 'Free for everyone.';

  wrap.append(brand, actions, note);
  root.appendChild(wrap);
}

/* ── 5. PASSWORD GATE ──────────────────────────────────────── */
function openPasswordModal() {
  const existing = document.getElementById('pw-modal');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'pw-modal';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'pw-modal-title');

  const card = document.createElement('div');
  card.className = 'modal-card';

  const h2 = document.createElement('h2');
  h2.id = 'pw-modal-title';
  h2.textContent = 'Church Stream Access';

  const desc = document.createElement('p');
  desc.style.color = '#b3b3b3';
  desc.style.marginBottom = '16px';
  desc.textContent = 'Enter the church broadcast password to open the Studio.';

  const form = document.createElement('form');
  const lbl = document.createElement('label');
  lbl.setAttribute('for', 'stream-pw-input');
  lbl.textContent = 'Password';

  const input = document.createElement('input');
  input.type = 'password';
  input.id = 'stream-pw-input';
  input.autocomplete = 'current-password';
  input.required = true;

  const err = document.createElement('div');
  err.className = 'modal-error';
  err.setAttribute('role', 'alert');

  const actions = document.createElement('div');
  actions.className = 'modal-actions';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn-outline';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.addEventListener('click', () => overlay.remove());

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn btn-gold';
  submitBtn.textContent = 'Enter Studio';

  actions.append(cancelBtn, submitBtn);
  form.append(lbl, input, err, actions);
  card.append(h2, desc, form);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (input.value === CONFIG.STREAM_PASSWORD) {
      ssSet('hbc_stream_auth', true);
      overlay.remove();
      go('#stream');
    } else {
      err.textContent = 'Incorrect password. Please try again.';
      input.focus();
      input.select();
    }
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });

  setTimeout(() => input.focus(), 50);
}

function renderPasswordGate(root) {
  renderHomePage(root);
  openPasswordModal();
}

/* ── 6. VIEWER PAGE (#watch) ───────────────────────────────── */
function renderWatchPage(root) {
  // Top bar
  const topBar = document.createElement('header');
  topBar.className = 'top-bar';

  const brand = document.createElement('div');
  brand.className = 'top-bar-brand';
  brand.appendChild(makeLogoSvg(32));
  const brandName = document.createElement('span');
  brandName.textContent = CONFIG.CHURCH_NAME;
  brand.appendChild(brandName);

  const liveBadge = document.createElement('span');
  liveBadge.className = 'badge badge-offline';
  liveBadge.textContent = 'Offline';

  const watchingCount = document.createElement('span');
  watchingCount.style.color = '#b3b3b3';
  watchingCount.style.fontWeight = '600';
  watchingCount.textContent = '0 watching';

  brand.append(liveBadge, watchingCount);

  const topActions = document.createElement('div');
  topActions.className = 'top-bar-actions';
  const backBtn = document.createElement('a');
  backBtn.href = '#home';
  backBtn.className = 'btn btn-outline btn-xs';
  backBtn.textContent = 'Back';
  topActions.appendChild(backBtn);

  topBar.append(brand, topActions);

  // Main layout
  const layout = document.createElement('div');
  layout.className = 'watch-layout';

  // Video column
  const videoCol = document.createElement('div');
  videoCol.className = 'watch-video-col';

  const stage = document.createElement('div');
  stage.className = 'video-stage';

  const video = document.createElement('video');
  video.setAttribute('playsinline', '');
  video.autoplay = true;
  video.controls = false;

  const overlayMsg = document.createElement('div');
  overlayMsg.className = 'video-overlay-msg';
  overlayMsg.setAttribute('aria-live', 'polite');
  const overlayText = document.createElement('p');
  overlayText.textContent = 'Connecting to ' + CONFIG.CHURCH_NAME + '...';
  overlayMsg.appendChild(overlayText);

  const unmuteBtn = document.createElement('button');
  unmuteBtn.type = 'button';
  unmuteBtn.className = 'btn btn-gold btn-lg unmute-overlay-btn';
  unmuteBtn.textContent = 'Tap to unmute';
  unmuteBtn.style.display = 'none';

  stage.append(video, overlayMsg, unmuteBtn);

  // Video controls bar
  const controls = document.createElement('div');
  controls.className = 'watch-controls';

  const leftCtrl = document.createElement('div');
  leftCtrl.className = 'watch-controls-group';

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'btn btn-dark btn-xs';
  muteBtn.textContent = 'Mute';

  const volLabel = document.createElement('label');
  volLabel.setAttribute('for', 'watch-vol');
  volLabel.textContent = 'Volume';
  volLabel.style.margin = '0';

  const volSlider = document.createElement('input');
  volSlider.type = 'range';
  volSlider.id = 'watch-vol';
  volSlider.className = 'watch-vol-slider';
  volSlider.min = '0';
  volSlider.max = '1';
  volSlider.step = '0.05';
  volSlider.value = '1';

  leftCtrl.append(muteBtn, volLabel, volSlider);

  const rightCtrl = document.createElement('div');
  rightCtrl.className = 'watch-controls-group';

  const fsBtn = document.createElement('button');
  fsBtn.type = 'button';
  fsBtn.className = 'btn btn-dark btn-xs';
  fsBtn.textContent = 'Fullscreen';

  rightCtrl.appendChild(fsBtn);
  controls.append(leftCtrl, rightCtrl);
  videoCol.append(stage, controls);

  // Chat column
  const chatCol = document.createElement('aside');
  chatCol.className = 'chat-col';
  chatCol.setAttribute('aria-label', 'Live chat');

  const chatHeader = document.createElement('div');
  chatHeader.className = 'chat-header';
  const chatTitle = document.createElement('span');
  chatTitle.textContent = 'Live Chat';
  chatHeader.appendChild(chatTitle);

  const chatList = document.createElement('div');
  chatList.className = 'chat-messages';
  chatList.setAttribute('aria-live', 'polite');

  const chatFooter = document.createElement('div');
  chatFooter.className = 'chat-footer';

  chatCol.append(chatHeader, chatList, chatFooter);
  layout.append(videoCol, chatCol);
  root.append(topBar, layout);

  // Viewer state
  let viewerPeer = null;
  let dataConn = null;
  let mediaCall = null;
  let retryTimer = null;
  let destroyed = false;
  let streamEnded = false;
  let streamFull = false;
  let chatEnabled = true;
  let viewerName = lsGet('hbc_viewer_name', '');
  const renderedMsgIds = new Set();

  function setStatus(state, message) {
    if (state === 'live') {
      liveBadge.className = 'badge badge-live';
      liveBadge.textContent = 'LIVE';
      overlayMsg.style.display = 'none';
    } else if (state === 'connecting') {
      liveBadge.className = 'badge badge-amber';
      liveBadge.textContent = 'Connecting';
      overlayMsg.style.display = 'flex';
      overlayText.textContent = message;
    } else {
      liveBadge.className = 'badge badge-offline';
      liveBadge.textContent = 'Offline';
      overlayMsg.style.display = 'flex';
      overlayText.textContent = message;
    }
  }

  function updateAudioUi() {
    muteBtn.textContent = video.muted ? 'Unmute' : 'Mute';
    unmuteBtn.style.display = (video.srcObject && video.muted) ? 'inline-flex' : 'none';
  }

  unmuteBtn.addEventListener('click', () => {
    video.muted = false;
    video.volume = parseFloat(volSlider.value) || 1;
    video.play().catch(() => {});
    updateAudioUi();
  });

  muteBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    updateAudioUi();
  });

  volSlider.addEventListener('input', () => {
    const v = parseFloat(volSlider.value);
    video.volume = v;
    video.muted = v === 0;
    updateAudioUi();
  });

  fsBtn.addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (stage.requestFullscreen) {
      stage.requestFullscreen().catch(() => {});
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  });

  function appendChatMessage(msg) {
    if (!msg || !msg.id || renderedMsgIds.has(msg.id)) return;
    renderedMsgIds.add(msg.id);
    const item = document.createElement('div');
    item.className = 'chat-msg';
    item.dataset.msgId = msg.id;

    const meta = document.createElement('div');
    meta.className = 'chat-msg-meta';
    const author = document.createElement('span');
    author.className = 'chat-msg-author';
    author.textContent = msg.name || 'Viewer';
    const time = document.createElement('span');
    time.className = 'chat-msg-time';
    time.textContent = msg.time || '';
    meta.append(author, time);

    const body = document.createElement('div');
    body.className = 'chat-msg-text';
    body.textContent = msg.text || '';

    item.append(meta, body);
    chatList.appendChild(item);
    chatList.scrollTop = chatList.scrollHeight;
  }

  function renderChatFooter() {
    chatFooter.innerHTML = '';
    if (!chatEnabled) {
      const p = document.createElement('p');
      p.className = 'chat-status-note';
      p.textContent = 'Chat is turned off';
      chatFooter.appendChild(p);
      return;
    }

    if (!viewerName) {
      const form = document.createElement('form');
      form.className = 'chat-form';
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.placeholder = 'Your name to chat...';
      inp.maxLength = 40;
      inp.setAttribute('aria-label', 'Your name');
      const btn = document.createElement('button');
      btn.type = 'submit';
      btn.className = 'btn btn-gold btn-xs';
      btn.textContent = 'Join';
      form.append(inp, btn);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const n = inp.value.trim();
        if (!n) return;
        viewerName = n.slice(0, 40);
        lsSet('hbc_viewer_name', viewerName);
        renderChatFooter();
      });
      chatFooter.appendChild(form);
      return;
    }

    const form = document.createElement('form');
    form.className = 'chat-form';
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.placeholder = 'Say something as ' + viewerName + '...';
    inp.maxLength = 300;
    inp.setAttribute('aria-label', 'Chat message');
    const btn = document.createElement('button');
    btn.type = 'submit';
    btn.className = 'btn btn-gold btn-xs';
    btn.textContent = 'Send';
    form.append(inp, btn);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = inp.value.trim();
      if (!text) return;
      if (!dataConn || !dataConn.open) {
        toast('Not connected to the service yet.', 'error');
        return;
      }
      dataConn.send({ type: 'chat', name: viewerName, text: text.slice(0, 300) });
      inp.value = '';
    });

    chatFooter.appendChild(form);
  }

  renderChatFooter();

  function clearRetry() {
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  function scheduleRetry(reason) {
    if (destroyed || streamEnded || streamFull) return;
    clearRetry();
    setStatus('offline', reason);
    retryTimer = setTimeout(() => {
      if (!destroyed && !streamEnded && !streamFull) {
        connectToChurch();
      }
    }, 5000);
  }

  function teardownPeer() {
    clearRetry();
    if (mediaCall) {
      try { mediaCall.close(); } catch {}
      mediaCall = null;
    }
    if (dataConn) {
      try { dataConn.close(); } catch {}
      dataConn = null;
    }
    if (viewerPeer) {
      try { viewerPeer.destroy(); } catch {}
      viewerPeer = null;
    }
    video.srcObject = null;
    updateAudioUi();
  }

  function connectToChurch() {
    if (destroyed || streamEnded || streamFull) return;
    if (typeof Peer === 'undefined') {
      setStatus('offline', 'Streaming library (PeerJS) failed to load. Please check your internet connection and refresh.');
      return;
    }

    teardownPeer();
    setStatus('connecting', 'Connecting to ' + CONFIG.CHURCH_NAME + '...');

    try {
      viewerPeer = new Peer({ config: { iceServers: CONFIG.ICE_SERVERS } });
    } catch {
      scheduleRetry('Could not start connection. Retrying in 5 seconds...');
      return;
    }

    viewerPeer.on('open', () => {
      if (destroyed) return;
      dataConn = viewerPeer.connect(CONFIG.STREAM_PEER_ID, { reliable: true });

      dataConn.on('data', (data) => {
        if (!data || typeof data !== 'object') return;
        if (data.type === 'init') {
          chatEnabled = Boolean(data.chatEnabled);
          renderChatFooter();
          watchingCount.textContent = (data.viewerCount || 0) + ' watching';
          if (Array.isArray(data.history)) {
            data.history.forEach(appendChatMessage);
          }
        } else if (data.type === 'viewerCount') {
          watchingCount.textContent = (data.count || 0) + ' watching';
        } else if (data.type === 'chat' && data.msg) {
          appendChatMessage(data.msg);
        } else if (data.type === 'chatDelete' && data.id) {
          const node = chatList.querySelector('[data-msg-id="' + CSS.escape(data.id) + '"]');
          if (node) node.remove();
        } else if (data.type === 'chatToggle') {
          chatEnabled = Boolean(data.enabled);
          renderChatFooter();
        } else if (data.type === 'full') {
          streamFull = true;
          teardownPeer();
          setStatus('offline', 'This stream is full right now. Please try again in a few minutes.');
        } else if (data.type === 'ended') {
          streamEnded = true;
          teardownPeer();
          setStatus('offline', 'Stream ended - thank you for joining');
        }
      });

      dataConn.on('close', () => {
        if (!destroyed && !streamEnded && !streamFull) {
          scheduleRetry('Reconnecting...');
        }
      });

      dataConn.on('error', () => {
        if (!destroyed && !streamEnded && !streamFull) {
          scheduleRetry('Reconnecting...');
        }
      });
    });

    viewerPeer.on('call', (call) => {
      if (destroyed) return;
      mediaCall = call;
      call.answer();

      call.on('stream', (remoteStream) => {
        if (destroyed) return;
        video.srcObject = remoteStream;
        setStatus('live', '');
        const p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            video.muted = true;
            video.play().catch(() => {});
            updateAudioUi();
          });
        }
        updateAudioUi();
      });

      call.on('close', () => {
        if (!destroyed && !streamEnded && !streamFull) {
          scheduleRetry('Reconnecting...');
        }
      });

      call.on('error', () => {
        if (!destroyed && !streamEnded && !streamFull) {
          scheduleRetry('Reconnecting...');
        }
      });
    });

    viewerPeer.on('error', (err) => {
      if (destroyed || streamEnded || streamFull) return;
      const t = err && err.type ? err.type : '';
      if (t === 'peer-unavailable') {
        scheduleRetry('We are not live right now. This page will start automatically when the service begins.');
      } else if (t === 'network' || t === 'server-error' || t === 'disconnected') {
        scheduleRetry('Reconnecting...');
      } else {
        scheduleRetry('We are not live right now. This page will start automatically when the service begins.');
      }
    });

    viewerPeer.on('disconnected', () => {
      if (!destroyed && !streamEnded && !streamFull) {
        scheduleRetry('Reconnecting...');
      }
    });
  }

  connectToChurch();

  activeCleanup = () => {
    destroyed = true;
    teardownPeer();
  };
}

/* ── 7. STUDIO PAGE (#stream) ──────────────────────────────── */
function renderStudioPage(root) {
  if (typeof Peer === 'undefined') {
    const errWrap = document.createElement('div');
    errWrap.className = 'home-screen';
    const h = document.createElement('h1');
    h.textContent = 'Streaming Library Unavailable';
    const p = document.createElement('p');
    p.style.color = '#ef4444';
    p.style.margin = '16px 0';
    p.textContent = 'PeerJS failed to load from the CDN. Check your internet connection and reload this page.';
    const back = document.createElement('a');
    back.href = '#home';
    back.className = 'btn btn-gold';
    back.textContent = 'Back to Home';
    errWrap.append(h, p, back);
    root.appendChild(errWrap);
    return;
  }

  // Studio state
  const S = {
    sources: [], // { id, type, label, stream, el, onAir, audioGain, audioAnalyser, muted, vol }
    layout: 'auto', // 'auto' | 'side-by-side' | 'pip'
    mainSourceId: null,
    quality: 'standard',
    lowerThird: { show: false, title: '', lines: [], index: 0 },
    liveState: 'offline', // 'offline' | 'connecting' | 'live'
    liveStartedAt: 0,
    liveTimer: null,
    peakViewers: 0,
    peer: null,
    viewers: new Map(), // peerId -> { conn, call, lastChatAt, blocked }
    chatEnabled: true,
    chatHistory: [],
    audioCtx: null,
    audioDest: null,
    micStream: null,
    micGain: null,
    micAnalyser: null,
    micMuted: false,
    micVol: 1,
    micDeviceId: '',
    canvas: document.createElement('canvas'),
    ctx: null,
    broadcastStream: null,
    worker: null,
    wakeLock: null,
    mediaRecorder: null,
    recChunks: [],
    recStartedAt: 0,
    recTimer: null,
    fadeSnap: null,
    fadeStart: 0
  };

  const preset0 = CONFIG.QUALITY_PRESETS[S.quality];
  S.canvas.width = preset0.width;
  S.canvas.height = preset0.height;
  S.ctx = S.canvas.getContext('2d');

  // Top bar
  const topBar = document.createElement('header');
  topBar.className = 'top-bar';
  const brand = document.createElement('div');
  brand.className = 'top-bar-brand';
  brand.appendChild(makeLogoSvg(32));
  const brandTxt = document.createElement('span');
  brandTxt.textContent = CONFIG.CHURCH_NAME + ' — Studio';
  brand.appendChild(brandTxt);

  const topActions = document.createElement('div');
  topActions.className = 'top-bar-actions';
  const homeLink = document.createElement('a');
  homeLink.href = '#home';
  homeLink.className = 'btn btn-outline btn-xs';
  homeLink.textContent = 'Home';

  const logoutBtn = document.createElement('button');
  logoutBtn.type = 'button';
  logoutBtn.className = 'btn btn-outline btn-xs';
  logoutBtn.textContent = 'Log out';
  logoutBtn.addEventListener('click', () => {
    if (S.liveState !== 'offline') {
      toast('Please click End Stream before logging out.', 'error');
      return;
    }
    ssRemove('hbc_stream_auth');
    go('#home');
  });

  topActions.append(homeLink, logoutBtn);
  topBar.append(brand, topActions);

  // Main container
  const wrap = document.createElement('div');
  wrap.className = 'studio-wrap';

  const mainGrid = document.createElement('div');
  mainGrid.className = 'studio-main-grid';

  // LEFT COLUMN: Program preview + source tiles + layouts + text
  const leftCol = document.createElement('div');
  leftCol.style.display = 'flex';
  leftCol.style.flexDirection = 'column';
  leftCol.style.gap = '16px';

  // Program preview box
  const progBox = document.createElement('section');
  progBox.className = 'program-box';
  progBox.setAttribute('aria-label', 'Program Preview');

  const statusBar = document.createElement('div');
  statusBar.className = 'program-status-bar';
  const progLabel = document.createElement('div');
  progLabel.className = 'program-label-pill';
  progLabel.setAttribute('aria-live', 'polite');
  progLabel.textContent = 'Preview - nobody can see this yet';

  const qualWrap = document.createElement('div');
  qualWrap.style.display = 'flex';
  qualWrap.style.alignItems = 'center';
  qualWrap.style.gap = '10px';
  const qualLbl = document.createElement('label');
  qualLbl.setAttribute('for', 'quality-select');
  qualLbl.textContent = 'Quality:';
  qualLbl.style.margin = '0';
  const qualSel = document.createElement('select');
  qualSel.id = 'quality-select';
  qualSel.style.width = 'auto';
  Object.entries(CONFIG.QUALITY_PRESETS).forEach(([k, v]) => {
    const opt = document.createElement('option');
    opt.value = k;
    opt.textContent = v.label;
    if (k === S.quality) opt.selected = true;
    qualSel.appendChild(opt);
  });
  qualWrap.append(qualLbl, qualSel);
  statusBar.append(progLabel, qualWrap);

  const canvasFrame = document.createElement('div');
  canvasFrame.className = 'program-canvas-frame';
  canvasFrame.appendChild(S.canvas);

  // Source toolbar
  const srcToolbar = document.createElement('div');
  srcToolbar.className = 'sources-toolbar';

  const addCamBtn = document.createElement('button');
  addCamBtn.type = 'button';
  addCamBtn.className = 'btn btn-gold';
  addCamBtn.textContent = 'Add Camera';

  const camSelect = document.createElement('select');
  camSelect.id = 'studio-cam-select';
  camSelect.setAttribute('aria-label', 'Choose camera device');
  camSelect.style.width = 'auto';
  camSelect.style.minWidth = '180px';

  const addScreenBtn = document.createElement('button');
  addScreenBtn.type = 'button';
  addScreenBtn.className = 'btn btn-dark';
  addScreenBtn.textContent = 'Share Screen / Projector Slides';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    addScreenBtn.style.display = 'none';
  }

  const addFileBtn = document.createElement('button');
  addFileBtn.type = 'button';
  addFileBtn.className = 'btn btn-dark';
  addFileBtn.textContent = 'Add Picture/Video file';
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*,video/*';
  fileInput.style.display = 'none';

  srcToolbar.append(addCamBtn, camSelect, addScreenBtn, addFileBtn, fileInput);

  const sourcesGrid = document.createElement('div');
  sourcesGrid.className = 'sources-grid';
  sourcesGrid.setAttribute('aria-label', 'Video sources');

  progBox.append(statusBar, canvasFrame, srcToolbar, sourcesGrid);

  // Layout panel
  const layoutPanel = document.createElement('section');
  layoutPanel.className = 'studio-panel';
  const layoutH2 = document.createElement('h2');
  layoutH2.textContent = 'Layout';
  const layoutRow = document.createElement('div');
  layoutRow.className = 'layout-btn-row';

  const btnAuto = document.createElement('button');
  btnAuto.type = 'button';
  btnAuto.className = 'btn btn-dark btn-xs active';
  btnAuto.textContent = 'Auto';

  const btnSide = document.createElement('button');
  btnSide.type = 'button';
  btnSide.className = 'btn btn-dark btn-xs';
  btnSide.textContent = 'Side by side';

  const btnPip = document.createElement('button');
  btnPip.type = 'button';
  btnPip.className = 'btn btn-dark btn-xs';
  btnPip.textContent = 'Picture-in-picture';

  const mainSelWrap = document.createElement('div');
  mainSelWrap.style.display = 'flex';
  mainSelWrap.style.alignItems = 'center';
  mainSelWrap.style.gap = '8px';
  const mainLbl = document.createElement('label');
  mainLbl.setAttribute('for', 'main-source-select');
  mainLbl.textContent = 'Large Main:';
  mainLbl.style.margin = '0';
  const mainSel = document.createElement('select');
  mainSel.id = 'main-source-select';
  mainSel.style.width = 'auto';
  mainSelWrap.append(mainLbl, mainSel);

  layoutRow.append(btnAuto, btnSide, btnPip, mainSelWrap);
  layoutPanel.append(layoutH2, layoutRow);

  // Text on Screen panel
  const textPanel = document.createElement('section');
  textPanel.className = 'studio-panel';
  const textH2 = document.createElement('h2');
  textH2.textContent = 'Text on Screen (Lower Third)';

  const ltTitleLbl = document.createElement('label');
  ltTitleLbl.setAttribute('for', 'lt-title');
  ltTitleLbl.textContent = 'Title / Speaker Name (optional)';
  const ltTitleInput = document.createElement('input');
  ltTitleInput.id = 'lt-title';
  ltTitleInput.type = 'text';
  ltTitleInput.placeholder = 'e.g. Pastor John or John 3:16';

  const ltBodyLbl = document.createElement('label');
  ltBodyLbl.setAttribute('for', 'lt-body');
  ltBodyLbl.textContent = 'Text / Lyrics (separate slides with a blank line)';
  const ltBodyInput = document.createElement('textarea');
  ltBodyInput.id = 'lt-body';
  ltBodyInput.rows = 3;
  ltBodyInput.placeholder = 'Paste verse, announcement, or lyrics here...';

  const ltBtns = document.createElement('div');
  ltBtns.className = 'layout-btn-row';
  const ltShowBtn = document.createElement('button');
  ltShowBtn.type = 'button';
  ltShowBtn.className = 'btn btn-gold btn-xs';
  ltShowBtn.textContent = 'Show';
  const ltHideBtn = document.createElement('button');
  ltHideBtn.type = 'button';
  ltHideBtn.className = 'btn btn-dark btn-xs';
  ltHideBtn.textContent = 'Hide';
  const ltPrevBtn = document.createElement('button');
  ltPrevBtn.type = 'button';
  ltPrevBtn.className = 'btn btn-dark btn-xs';
  ltPrevBtn.textContent = 'Previous';
  const ltNextBtn = document.createElement('button');
  ltNextBtn.type = 'button';
  ltNextBtn.className = 'btn btn-dark btn-xs';
  ltNextBtn.textContent = 'Next';
  const ltSlideInfo = document.createElement('span');
  ltSlideInfo.style.color = '#b3b3b3';
  ltSlideInfo.style.alignSelf = 'center';
  ltSlideInfo.textContent = 'Slide 1 / 1';

  ltBtns.append(ltShowBtn, ltHideBtn, ltPrevBtn, ltNextBtn, ltSlideInfo);
  textPanel.append(textH2, ltTitleLbl, ltTitleInput, ltBodyLbl, ltBodyInput, ltBtns);

  leftCol.append(progBox, layoutPanel, textPanel);

  // RIGHT COLUMN: Go Live, Link/Share, Checks, Audio, Record, Chat
  const rightCol = document.createElement('div');
  rightCol.style.display = 'flex';
  rightCol.style.flexDirection = 'column';
  rightCol.style.gap = '16px';

  // Broadcast Control Panel
  const livePanel = document.createElement('section');
  livePanel.className = 'studio-panel';
  const liveH2 = document.createElement('h2');
  liveH2.textContent = 'Broadcast';

  const liveBtnsRow = document.createElement('div');
  liveBtnsRow.style.display = 'grid';
  liveBtnsRow.style.gridTemplateColumns = '1fr 1fr';
  liveBtnsRow.style.gap = '10px';

  const goLiveBtn = document.createElement('button');
  goLiveBtn.type = 'button';
  goLiveBtn.className = 'btn btn-green btn-lg';
  goLiveBtn.textContent = 'Go Live';

  const endStreamBtn = document.createElement('button');
  endStreamBtn.type = 'button';
  endStreamBtn.className = 'btn btn-red btn-lg';
  endStreamBtn.textContent = 'End Stream';
  endStreamBtn.disabled = true;

  liveBtnsRow.append(goLiveBtn, endStreamBtn);

  const metrics = document.createElement('div');
  metrics.className = 'live-metrics';
  const mTime = document.createElement('div');
  mTime.className = 'metric-box';
  const mTimeVal = document.createElement('div');
  mTimeVal.className = 'metric-val';
  mTimeVal.textContent = '00:00:00';
  const mTimeLbl = document.createElement('div');
  mTimeLbl.className = 'metric-lbl';
  mTimeLbl.textContent = 'Live Time';
  mTime.append(mTimeVal, mTimeLbl);

  const mViewers = document.createElement('div');
  mViewers.className = 'metric-box';
  const mViewersVal = document.createElement('div');
  mViewersVal.className = 'metric-val';
  mViewersVal.textContent = '0';
  const mViewersLbl = document.createElement('div');
  mViewersLbl.className = 'metric-lbl';
  mViewersLbl.textContent = 'Watching';
  mViewers.append(mViewersVal, mViewersLbl);

  const mPeak = document.createElement('div');
  mPeak.className = 'metric-box';
  const mPeakVal = document.createElement('div');
  mPeakVal.className = 'metric-val';
  mPeakVal.textContent = '0';
  const mPeakLbl = document.createElement('div');
  mPeakLbl.className = 'metric-lbl';
  mPeakLbl.textContent = 'Peak';
  mPeak.append(mPeakVal, mPeakLbl);

  metrics.append(mTime, mViewers, mPeak);

  const connStatus = document.createElement('div');
  connStatus.style.fontSize = '0.9rem';
  connStatus.style.color = '#b3b3b3';
  connStatus.setAttribute('aria-live', 'polite');
  connStatus.textContent = 'Status: Not live';

  const uploadEst = document.createElement('div');
  uploadEst.style.fontSize = '0.88rem';
  uploadEst.style.color = '#d4af37';
  uploadEst.textContent = '0 viewers × 1500 kbps = 0.0 Mbps upload needed';

  livePanel.append(liveH2, liveBtnsRow, metrics, connStatus, uploadEst);

  // Fixed Viewing Link & Share Panel
  const sharePanel = document.createElement('section');
  sharePanel.className = 'studio-panel';
  const shareH2 = document.createElement('h2');
  shareH2.textContent = 'Fixed Viewing Link';
  const linkBox = document.createElement('div');
  linkBox.className = 'share-link-box';
  linkBox.textContent = getWatchUrl();

  const copyLinkBtn = document.createElement('button');
  copyLinkBtn.type = 'button';
  copyLinkBtn.className = 'btn btn-gold';
  copyLinkBtn.textContent = 'Copy viewing link';
  copyLinkBtn.addEventListener('click', () => copyText(getWatchUrl()));

  const shareRow = document.createElement('div');
  shareRow.className = 'layout-btn-row';

  const shareNativeBtn = document.createElement('button');
  shareNativeBtn.type = 'button';
  shareNativeBtn.className = 'btn btn-dark btn-xs';
  shareNativeBtn.textContent = 'Share';
  if (!navigator.share) shareNativeBtn.style.display = 'none';
  shareNativeBtn.addEventListener('click', () => {
    navigator.share({
      title: CONFIG.CHURCH_NAME + ' - Live',
      text: 'Watch ' + CONFIG.CHURCH_NAME + ' live:',
      url: getWatchUrl()
    }).catch(() => {});
  });

  const waLink = document.createElement('a');
  waLink.className = 'btn btn-dark btn-xs';
  waLink.textContent = 'WhatsApp';
  waLink.target = '_blank';
  waLink.rel = 'noopener noreferrer';
  waLink.href = 'https://wa.me/?text=' + encodeURIComponent('Watch ' + CONFIG.CHURCH_NAME + ' live: ' + getWatchUrl());

  const fbLink = document.createElement('a');
  fbLink.className = 'btn btn-dark btn-xs';
  fbLink.textContent = 'Facebook';
  fbLink.target = '_blank';
  fbLink.rel = 'noopener noreferrer';
  fbLink.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(getWatchUrl());

  const mailLink = document.createElement('a');
  mailLink.className = 'btn btn-dark btn-xs';
  mailLink.textContent = 'Email';
  mailLink.href = 'mailto:?subject=' + encodeURIComponent(CONFIG.CHURCH_NAME + ' - Live Service') + '&body=' + encodeURIComponent('Watch live here: ' + getWatchUrl());

  shareRow.append(shareNativeBtn, waLink, fbLink, mailLink);
  sharePanel.append(shareH2, linkBox, copyLinkBtn, shareRow);

  // Audio Panel
  const audioPanel = document.createElement('section');
  audioPanel.className = 'studio-panel';
  const audioH2 = document.createElement('h2');
  audioH2.textContent = 'Audio Mixer';

  const micSelLbl = document.createElement('label');
  micSelLbl.setAttribute('for', 'mic-device-select');
  micSelLbl.textContent = 'Microphone';
  const micSel = document.createElement('select');
  micSel.id = 'mic-device-select';

  const audioChannelsBox = document.createElement('div');
  audioChannelsBox.style.display = 'flex';
  audioChannelsBox.style.flexDirection = 'column';
  audioChannelsBox.style.gap = '10px';

  audioPanel.append(audioH2, micSelLbl, micSel, audioChannelsBox);

  // Record Panel
  const recPanel = document.createElement('section');
  recPanel.className = 'studio-panel';
  const recH2 = document.createElement('h2');
  recH2.textContent = 'Record';
  const recBtn = document.createElement('button');
  recBtn.type = 'button';
  recBtn.className = 'btn btn-dark';
  recBtn.textContent = 'Record to this device';
  const recTime = document.createElement('div');
  recTime.style.color = '#b3b3b3';
  recTime.textContent = '00:00:00';
  const recNote = document.createElement('p');
  recNote.style.fontSize = '0.85rem';
  recNote.style.color = '#b3b3b3';
  recNote.textContent = 'Recordings are saved on your own device.';
  recPanel.append(recH2, recBtn, recTime, recNote);

  // Pre-flight Checks Panel
  const checkPanel = document.createElement('section');
  checkPanel.className = 'studio-panel';
  const checkH2 = document.createElement('h2');
  checkH2.textContent = 'Check before going live';
  const checkList = document.createElement('div');
  checkList.style.display = 'flex';
  checkList.style.flexDirection = 'column';
  checkList.style.gap = '8px';
  const runChecksBtn = document.createElement('button');
  runChecksBtn.type = 'button';
  runChecksBtn.className = 'btn btn-outline btn-xs';
  runChecksBtn.textContent = 'Run Checks';
  checkPanel.append(checkH2, checkList, runChecksBtn);

  // Studio Chat Panel
  const chatPanel = document.createElement('section');
  chatPanel.className = 'studio-panel';
  const chatH2 = document.createElement('h2');
  chatH2.textContent = 'Live Chat';

  const chatToggleBtn = document.createElement('button');
  chatToggleBtn.type = 'button';
  chatToggleBtn.className = 'btn btn-dark btn-xs';
  chatToggleBtn.textContent = 'Chat: ON (Click to turn off)';

  const studioChatList = document.createElement('div');
  studioChatList.className = 'studio-chat-list';
  studioChatList.setAttribute('aria-live', 'polite');

  chatPanel.append(chatH2, chatToggleBtn, studioChatList);

  rightCol.append(livePanel, sharePanel, audioPanel, recPanel, checkPanel, chatPanel);
  mainGrid.append(leftCol, rightCol);

  // Collapsible Tips
  const tips = document.createElement('details');
  tips.className = 'tips-box';
  const tipsSum = document.createElement('summary');
  tipsSum.textContent = 'Tips for a reliable church stream';
  const tipsList = document.createElement('ul');
  [
    'Use a wired Ethernet connection whenever possible.',
    'Keep this browser page open while streaming (you can switch tabs, the stream will keep running).',
    'The number of viewers you can serve depends on your internet upload speed (each viewer needs about 1.5 Mbps upload at Standard quality).'
  ].forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    tipsList.appendChild(li);
  });
  tips.append(tipsSum, tipsList);

  wrap.append(mainGrid, tips);
  root.append(topBar, wrap);

  /* ── AUDIO MIXER SETUP ──────────────────────────────────── */
  function ensureAudioMixer() {
    if (!S.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      S.audioCtx = new AC();
      S.audioDest = S.audioCtx.createMediaStreamDestination();
      rebuildBroadcastStream();
    }
    if (S.audioCtx.state === 'suspended') {
      S.audioCtx.resume().catch(() => {});
    }
    return S.audioCtx;
  }

  function rebuildBroadcastStream() {
    const videoStream = S.canvas.captureStream(30);
    const tracks = [...videoStream.getVideoTracks()];
    if (S.audioDest) {
      tracks.push(...S.audioDest.stream.getAudioTracks());
    }
    S.broadcastStream = new MediaStream(tracks);
  }

  rebuildBroadcastStream();

  async function selectMicrophone(deviceId) {
    ensureAudioMixer();
    if (S.micStream) {
      S.micStream.getTracks().forEach((t) => t.stop());
      S.micStream = null;
    }
    if (S.micGain) {
      try { S.micGain.disconnect(); } catch {}
      S.micGain = null;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

    try {
      const constraints = deviceId ? { audio: { deviceId: { exact: deviceId } }, video: false } : { audio: true, video: false };
      S.micStream = await navigator.mediaDevices.getUserMedia(constraints);
      S.micDeviceId = deviceId || '';
      if (S.audioCtx && S.audioDest) {
        const srcNode = S.audioCtx.createMediaStreamSource(S.micStream);
        S.micGain = S.audioCtx.createGain();
        S.micGain.gain.value = S.micMuted ? 0 : S.micVol;
        S.micAnalyser = S.audioCtx.createAnalyser();
        S.micAnalyser.fftSize = 256;
        srcNode.connect(S.micGain);
        S.micGain.connect(S.micAnalyser);
        S.micAnalyser.connect(S.audioDest);
      }
      renderAudioPanel();
      updateChecks();
    } catch (err) {
      toast(friendlyMediaError(err, 'microphone'), 'error');
    }
  }

  function renderAudioPanel() {
    audioChannelsBox.innerHTML = '';

    // Mic channel
    const micRow = buildAudioRow({
      name: 'Microphone (Selected)',
      muted: S.micMuted,
      vol: S.micVol,
      meterId: 'meter-mic',
      clipId: 'clip-mic',
      onMute: () => {
        ensureAudioMixer();
        S.micMuted = !S.micMuted;
        if (S.micGain) S.micGain.gain.value = S.micMuted ? 0 : S.micVol;
        renderAudioPanel();
      },
      onVol: (v) => {
        ensureAudioMixer();
        S.micVol = v;
        if (S.micGain && !S.micMuted) S.micGain.gain.value = v;
      }
    });
    audioChannelsBox.appendChild(micRow);

    // Source audio channels (screen / video file — NOT camera to prevent echo)
    S.sources.forEach((src) => {
      if (src.type === 'camera' || src.type === 'image') return;
      if (!src.hasAudio) return;
      const row = buildAudioRow({
        name: src.label + ' Audio',
        muted: src.muted,
        vol: src.vol,
        meterId: 'meter-' + src.id,
        clipId: 'clip-' + src.id,
        onMute: () => {
          ensureAudioMixer();
          src.muted = !src.muted;
          if (src.audioGain) src.audioGain.gain.value = src.muted ? 0 : src.vol;
          renderAudioPanel();
        },
        onVol: (v) => {
          ensureAudioMixer();
          src.vol = v;
          if (src.audioGain && !src.muted) src.audioGain.gain.value = v;
        }
      });
      audioChannelsBox.appendChild(row);
    });
  }

  function buildAudioRow({ name, muted, vol, meterId, clipId, onMute, onVol }) {
    const row = document.createElement('div');
    row.className = 'audio-row';

    const top = document.createElement('div');
    top.className = 'audio-row-top';
    const lbl = document.createElement('span');
    lbl.style.fontWeight = '700';
    lbl.style.fontSize = '0.9rem';
    lbl.textContent = name;

    const clip = document.createElement('span');
    clip.className = 'clip-warning';
    clip.id = clipId;
    clip.textContent = 'CLIPPING';

    const mBtn = document.createElement('button');
    mBtn.type = 'button';
    mBtn.className = 'btn btn-xs ' + (muted ? 'btn-red' : 'btn-dark');
    mBtn.textContent = muted ? 'Muted' : 'On';
    mBtn.addEventListener('click', onMute);

    top.append(lbl, clip, mBtn);

    const track = document.createElement('div');
    track.className = 'meter-track';
    const fill = document.createElement('div');
    fill.className = 'meter-fill';
    fill.id = meterId;
    track.appendChild(fill);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '1';
    slider.step = '0.02';
    slider.value = String(vol);
    slider.setAttribute('aria-label', name + ' volume');
    slider.addEventListener('input', () => onVol(parseFloat(slider.value)));

    row.append(top, track, slider);
    return row;
  }

  function updateMeters() {
    const buf = new Uint8Array(128);
    if (S.micAnalyser) {
      updateOneMeter(S.micAnalyser, buf, 'meter-mic', 'clip-mic', S.micMuted);
    }
    S.sources.forEach((src) => {
      if (src.audioAnalyser) {
        updateOneMeter(src.audioAnalyser, buf, 'meter-' + src.id, 'clip-' + src.id, src.muted);
      }
    });
  }

  function updateOneMeter(analyser, buf, meterId, clipId, muted) {
    const fill = document.getElementById(meterId);
    const clip = document.getElementById(clipId);
    if (!fill) return;
    if (muted) {
      fill.style.width = '0%';
      fill.classList.remove('clipping');
      if (clip) clip.classList.remove('show');
      return;
    }
    analyser.getByteTimeDomainData(buf);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) {
      const v = Math.abs(buf[i] - 128) / 128;
      if (v > peak) peak = v;
    }
    const pct = Math.min(100, Math.round(peak * 140));
    fill.style.width = pct + '%';
    const isClip = pct >= 95;
    fill.classList.toggle('clipping', isClip);
    if (clip) clip.classList.toggle('show', isClip);
  }

  renderAudioPanel();

  /* ── DEVICE ENUMERATION ─────────────────────────────────── */
  async function refreshDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const prevCam = camSelect.value;
      const prevMic = micSelect.value;
      camSelect.innerHTML = '';
      micSelect.innerHTML = '';

      const defCam = document.createElement('option');
      defCam.value = '';
      defCam.textContent = 'Default Camera';
      camSelect.appendChild(defCam);

      const defMic = document.createElement('option');
      defMic.value = '';
      defMic.textContent = 'Default Microphone';
      micSelect.appendChild(defMic);

      let camIdx = 1;
      let micIdx = 1;
      list.forEach((d) => {
        const opt = document.createElement('option');
        opt.value = d.deviceId;
        if (d.kind === 'videoinput') {
          opt.textContent = d.label || 'Camera ' + camIdx++;
          camSelect.appendChild(opt);
        } else if (d.kind === 'audioinput') {
          opt.textContent = d.label || 'Microphone ' + micIdx++;
          micSelect.appendChild(opt);
        }
      });

      if (prevCam) camSelect.value = prevCam;
      if (prevMic) micSelect.value = prevMic;
    } catch {}
  }

  refreshDevices();

  micSelect.addEventListener('change', () => {
    selectMicrophone(micSelect.value);
  });

  function friendlyMediaError(err, kind) {
    const name = err && err.name ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return 'Permission denied for ' + kind + '. Please allow access in your browser and try again.';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return 'No ' + kind + ' found. Please connect one and try again.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return 'Could not open ' + kind + '. Another app may be using it.';
    }
    return 'Could not access ' + kind + ': ' + (err && err.message ? err.message : 'Unknown error');
  }

  /* ── SOURCES MANAGEMENT ─────────────────────────────────── */
  function triggerLayoutFade() {
    const snap = document.createElement('canvas');
    snap.width = S.canvas.width;
    snap.height = S.canvas.height;
    snap.getContext('2d').drawImage(S.canvas, 0, 0);
    S.fadeSnap = snap;
    S.fadeStart = performance.now();
  }

  function addSourceItem(src) {
    S.sources.push(src);
    if (!S.mainSourceId && src.onAir) S.mainSourceId = src.id;
    triggerLayoutFade();
    renderSourceTiles();
    renderMainSourceSelect();
    renderAudioPanel();
    updateChecks();
  }

  function removeSourceItem(id) {
    const idx = S.sources.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const src = S.sources[idx];
    if (src.stream) {
      src.stream.getTracks().forEach((t) => t.stop());
    }
    if (src.audioGain) {
      try { src.audioGain.disconnect(); } catch {}
    }
    if (src.objectUrl) {
      URL.revokeObjectURL(src.objectUrl);
    }
    S.sources.splice(idx, 1);
    if (S.mainSourceId === id) {
      const firstOn = S.sources.find((s) => s.onAir);
      S.mainSourceId = firstOn ? firstOn.id : null;
    }
    triggerLayoutFade();
    renderSourceTiles();
    renderMainSourceSelect();
    renderAudioPanel();
    updateChecks();
  }

  addCamBtn.addEventListener('click', async () => {
    ensureAudioMixer();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('Your browser does not support camera access.', 'error');
      return;
    }
    try {
      const deviceId = camSelect.value;
      const videoConstraint = deviceId
        ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { width: { ideal: 1280 }, height: { ideal: 720 } };
      const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraint, audio: false });
      await refreshDevices();

      const camCount = S.sources.filter((s) => s.type === 'camera').length + 1;
      const trackLabel = stream.getVideoTracks()[0]?.label || '';
      const label = 'Camera ' + camCount + (trackLabel ? ' (' + trackLabel.slice(0, 18) + ')' : '');
      const vid = document.createElement('video');
      vid.srcObject = stream;
      vid.muted = true;
      vid.autoplay = true;
      vid.playsInline = true;
      vid.play().catch(() => {});

      const id = 'cam-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      stream.getVideoTracks().forEach((t) => {
        t.addEventListener('ended', () => {
          toast(label + ' disconnected.', 'info');
          removeSourceItem(id);
        });
      });

      addSourceItem({ id, type: 'camera', label, stream, el: vid, onAir: true, hasAudio: false });
      if (!S.micStream) selectMicrophone(micSelect.value);
    } catch (err) {
      toast(friendlyMediaError(err, 'camera'), 'error');
    }
  });

  addScreenBtn.addEventListener('click', async () => {
    ensureAudioMixer();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      toast('Screen sharing is not supported on this device.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const vid = document.createElement('video');
      vid.srcObject = stream;
      vid.muted = true;
      vid.autoplay = true;
      vid.playsInline = true;
      vid.play().catch(() => {});

      const id = 'scr-' + Date.now();
      const hasAudio = stream.getAudioTracks().length > 0;
      let audioGain = null;
      let audioAnalyser = null;

      if (hasAudio && S.audioCtx && S.audioDest) {
        const srcNode = S.audioCtx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
        audioGain = S.audioCtx.createGain();
        audioGain.gain.value = 1;
        audioAnalyser = S.audioCtx.createAnalyser();
        audioAnalyser.fftSize = 256;
        srcNode.connect(audioGain);
        audioGain.connect(audioAnalyser);
        audioAnalyser.connect(S.audioDest);
      }

      stream.getVideoTracks().forEach((t) => {
        t.addEventListener('ended', () => {
          toast('Screen share stopped.', 'info');
          removeSourceItem(id);
        });
      });

      addSourceItem({
        id,
        type: 'screen',
        label: 'Screen / Slides',
        stream,
        el: vid,
        onAir: true,
        hasAudio,
        audioGain,
        audioAnalyser,
        muted: false,
        vol: 1
      });
    } catch (err) {
      if (err && err.name !== 'AbortError' && err.name !== 'NotAllowedError') {
        toast(friendlyMediaError(err, 'screen share'), 'error');
      }
    }
  });

  addFileBtn.addEventListener('click', () => {
    ensureAudioMixer();
    fileInput.click();
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const id = 'file-' + Date.now();

    if (file.type.startsWith('image/')) {
      const img = new Image();
      img.onload = () => {
        addSourceItem({
          id,
          type: 'image',
          label: file.name.slice(0, 22),
          el: img,
          objectUrl: url,
          onAir: true,
          hasAudio: false
        });
      };
      img.src = url;
    } else if (file.type.startsWith('video/')) {
      const vid = document.createElement('video');
      vid.src = url;
      vid.loop = true;
      vid.playsInline = true;
      vid.muted = false;
      vid.play().catch(() => {});

      let audioGain = null;
      let audioAnalyser = null;
      if (S.audioCtx && S.audioDest) {
        try {
          const srcNode = S.audioCtx.createMediaElementSource(vid);
          audioGain = S.audioCtx.createGain();
          audioGain.gain.value = 1;
          audioAnalyser = S.audioCtx.createAnalyser();
          audioAnalyser.fftSize = 256;
          srcNode.connect(audioGain);
          audioGain.connect(audioAnalyser);
          audioAnalyser.connect(S.audioDest);
        } catch {}
      }

      addSourceItem({
        id,
        type: 'video',
        label: file.name.slice(0, 22),
        el: vid,
        objectUrl: url,
        onAir: true,
        hasAudio: true,
        audioGain,
        audioAnalyser,
        muted: false,
        vol: 1
      });
    }
  });

  function renderSourceTiles() {
    sourcesGrid.innerHTML = '';
    S.sources.forEach((src) => {
      const tile = document.createElement('div');
      tile.className = 'source-tile' + (src.onAir ? ' on-air' : '');
      tile.setAttribute('tabindex', '0');
      tile.setAttribute('role', 'button');
      tile.setAttribute('aria-pressed', String(src.onAir));
      tile.setAttribute('aria-label', src.label + (src.onAir ? ' (On Air)' : ' (Off Air)'));

      const media = document.createElement('div');
      media.className = 'source-tile-media';
      if (src.type === 'image') {
        const img = document.createElement('img');
        img.src = src.objectUrl;
        img.alt = src.label;
        media.appendChild(img);
      } else if (src.stream) {
        const v = document.createElement('video');
        v.srcObject = src.stream;
        v.muted = true;
        v.autoplay = true;
        v.playsInline = true;
        v.play().catch(() => {});
        media.appendChild(v);
      } else {
        const v = document.createElement('video');
        v.src = src.objectUrl;
        v.muted = true;
        v.loop = true;
        v.autoplay = true;
        v.playsInline = true;
        v.play().catch(() => {});
        media.appendChild(v);
      }

      const footer = document.createElement('div');
      footer.className = 'source-tile-footer';
      const name = document.createElement('span');
      name.className = 'source-tile-name';
      name.textContent = src.label;

      const btns = document.createElement('div');
      btns.className = 'source-tile-actions';

      const onAirBadge = document.createElement('span');
      onAirBadge.style.fontSize = '0.75rem';
      onAirBadge.style.fontWeight = '800';
      onAirBadge.style.color = src.onAir ? '#22c55e' : '#b3b3b3';
      onAirBadge.textContent = src.onAir ? 'ON AIR' : 'OFF';

      const remBtn = document.createElement('button');
      remBtn.type = 'button';
      remBtn.className = 'btn btn-red btn-xs';
      remBtn.textContent = 'Remove';
      remBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeSourceItem(src.id);
      });

      btns.append(onAirBadge, remBtn);
      footer.append(name, btns);
      tile.append(media, footer);

      const toggleOnAir = () => {
        src.onAir = !src.onAir;
        if (src.onAir && !S.mainSourceId) S.mainSourceId = src.id;
        triggerLayoutFade();
        renderSourceTiles();
        renderMainSourceSelect();
        updateChecks();
      };

      tile.addEventListener('click', toggleOnAir);
      tile.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleOnAir();
        }
      });

      sourcesGrid.appendChild(tile);
    });
  }

  function renderMainSourceSelect() {
    mainSel.innerHTML = '';
    const onAir = S.sources.filter((s) => s.onAir);
    if (onAir.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'None';
      mainSel.appendChild(opt);
      return;
    }
    onAir.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.label;
      if (s.id === S.mainSourceId) opt.selected = true;
      mainSel.appendChild(opt);
    });
  }

  mainSel.addEventListener('change', () => {
    S.mainSourceId = mainSel.value;
    triggerLayoutFade();
  });

  [btnAuto, btnSide, btnPip].forEach((b) => {
    b.addEventListener('click', () => {
      [btnAuto, btnSide, btnPip].forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      if (b === btnAuto) S.layout = 'auto';
      else if (b === btnSide) S.layout = 'side-by-side';
      else S.layout = 'pip';
      triggerLayoutFade();
    });
  });

  /* ── LOWER THIRD TEXT ───────────────────────────────────── */
  function parseSlides() {
    const raw = ltBodyInput.value.trim();
    if (!raw) return [''];
    return raw.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  }

  function refreshSlideLabel() {
    const slides = parseSlides();
    if (S.lowerThird.index >= slides.length) S.lowerThird.index = Math.max(0, slides.length - 1);
    ltSlideInfo.textContent = 'Slide ' + (S.lowerThird.index + 1) + ' / ' + slides.length;
    S.lowerThird.lines = slides;
  }

  ltBodyInput.addEventListener('input', refreshSlideLabel);
  ltTitleInput.addEventListener('input', () => { S.lowerThird.title = ltTitleInput.value.trim(); });

  ltShowBtn.addEventListener('click', () => {
    refreshSlideLabel();
    S.lowerThird.title = ltTitleInput.value.trim();
    S.lowerThird.show = true;
  });
  ltHideBtn.addEventListener('click', () => {
    S.lowerThird.show = false;
  });
  ltPrevBtn.addEventListener('click', () => {
    refreshSlideLabel();
    const len = S.lowerThird.lines.length;
    S.lowerThird.index = (S.lowerThird.index - 1 + len) % len;
    refreshSlideLabel();
  });
  ltNextBtn.addEventListener('click', () => {
    refreshSlideLabel();
    const len = S.lowerThird.lines.length;
    S.lowerThird.index = (S.lowerThird.index + 1) % len;
    refreshSlideLabel();
  });

  /* ── CANVAS COMPOSITOR + WEB WORKER TICK ────────────────── */
  function drawSourceFit(ctx, el, x, y, w, h) {
    if (!el) return;
    const vw = el.videoWidth || el.naturalWidth || 0;
    const vh = el.videoHeight || el.naturalHeight || 0;
    if (!vw || !vh) return;
    const scale = Math.min(w / vw, h / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    ctx.drawImage(el, dx, dy, dw, dh);
  }

  function drawFrame() {
    const ctx = S.ctx;
    const W = S.canvas.width;
    const H = S.canvas.height;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    const onAir = S.sources.filter((s) => s.onAir);
    if (onAir.length === 0) {
      ctx.fillStyle = '#777777';
      ctx.font = 'bold ' + Math.round(W * 0.025) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Add a camera or screen source below', W / 2, H / 2);
    } else if (onAir.length === 1) {
      drawSourceFit(ctx, onAir[0].el, 0, 0, W, H);
    } else {
      const hasScreen = onAir.some((s) => s.type === 'screen' || s.type === 'image');
      const useLayout = S.layout === 'auto' ? (onAir.length === 2 && hasScreen ? 'pip' : 'grid') : S.layout;

      if (useLayout === 'side-by-side') {
        const half = W / 2;
        drawSourceFit(ctx, onAir[0].el, 0, 0, half, H);
        drawSourceFit(ctx, onAir[1].el, half, 0, half, H);
      } else if (useLayout === 'pip') {
        const main = onAir.find((s) => s.id === S.mainSourceId)
          || onAir.find((s) => s.type === 'screen' || s.type === 'image')
          || onAir[0];
        const pip = onAir.find((s) => s.id !== main.id) || onAir[1];
        drawSourceFit(ctx, main.el, 0, 0, W, H);
        const pw = Math.round(W * 0.24);
        const ph = Math.round(pw * 9 / 16);
        const px = W - pw - 20;
        const py = H - ph - 20;
        ctx.fillStyle = '#000';
        ctx.fillRect(px - 3, py - 3, pw + 6, ph + 6);
        drawSourceFit(ctx, pip.el, px, py, pw, ph);
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 3;
        ctx.strokeRect(px, py, pw, ph);
      } else {
        // Automatic grid (2-4+)
        const cols = onAir.length <= 2 ? 2 : 2;
        const rows = Math.ceil(onAir.length / cols);
        const cw = W / cols;
        const ch = H / rows;
        onAir.slice(0, 4).forEach((src, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          drawSourceFit(ctx, src.el, col * cw, row * ch, cw, ch);
        });
      }
    }

    // Smooth 300ms layout transition fade
    if (S.fadeSnap) {
      const elapsed = performance.now() - S.fadeStart;
      if (elapsed < 300) {
        ctx.save();
        ctx.globalAlpha = 1 - elapsed / 300;
        ctx.drawImage(S.fadeSnap, 0, 0, W, H);
        ctx.restore();
      } else {
        S.fadeSnap = null;
      }
    }

    // Lower Third overlay
    if (S.lowerThird.show) {
      const slideText = (S.lowerThird.lines[S.lowerThird.index] || '').trim();
      const titleText = S.lowerThird.title;
      if (titleText || slideText) {
        const padX = Math.round(W * 0.04);
        const barH = Math.round(H * 0.16);
        const barY = H - barH - Math.round(H * 0.05);
        const barW = W - padX * 2;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
        ctx.fillRect(padX, barY, barW, barH);
        ctx.fillStyle = '#d4af37';
        ctx.fillRect(padX, barY, 8, barH);

        ctx.textAlign = 'left';
        if (titleText) {
          ctx.fillStyle = '#d4af37';
          ctx.font = 'bold ' + Math.round(H * 0.032) + 'px sans-serif';
          ctx.fillText(titleText, padX + 24, barY + Math.round(barH * 0.36), barW - 40);
        }
        if (slideText) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold ' + Math.round(H * 0.036) + 'px sans-serif';
          const yPos = titleText ? barY + Math.round(barH * 0.76) : barY + Math.round(barH * 0.58);
          ctx.fillText(slideText.replace(/\n+/g, '  '), padX + 24, yPos, barW - 40);
        }
      }
    }

    updateMeters();
  }

  // Web Worker timer (~33ms) so hidden tabs never freeze the broadcast
  const workerBlob = new Blob(
    ['setInterval(function(){ postMessage(1); }, 33);'],
    { type: 'application/javascript' }
  );
  const workerUrl = URL.createObjectURL(workerBlob);
  S.worker = new Worker(workerUrl);
  URL.revokeObjectURL(workerUrl);
  S.worker.onmessage = drawFrame;

  /* ── QUALITY & BITRATE ──────────────────────────────────── */
  function updateUploadEstimate() {
    const preset = CONFIG.QUALITY_PRESETS[S.quality];
    const count = S.viewers.size;
    const kbps = Math.round(preset.bitrate / 1000);
    const totalMbps = ((count * preset.bitrate) / 1000000).toFixed(1);
    uploadEst.textContent = count + ' viewers × ' + kbps + ' kbps = ' + totalMbps + ' Mbps upload needed';
  }

  async function applyQualityToSenders() {
    const preset = CONFIG.QUALITY_PRESETS[S.quality];
    for (const v of S.viewers.values()) {
      if (!v.call || !v.call.peerConnection) continue;
      const sender = v.call.peerConnection.getSenders().find((s) => s.track && s.track.kind === 'video');
      if (!sender) continue;
      try {
        const params = sender.getParameters();
        if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
        params.encodings[0].maxBitrate = preset.bitrate;
        await sender.setParameters(params);
      } catch {}
    }
  }

  qualSel.addEventListener('change', () => {
    S.quality = qualSel.value;
    const preset = CONFIG.QUALITY_PRESETS[S.quality];
    S.canvas.width = preset.width;
    S.canvas.height = preset.height;
    applyQualityToSenders();
    updateUploadEstimate();
  });

  /* ── STUDIO CHAT CONTROLS ───────────────────────────────── */
  function broadcastData(payload) {
    S.viewers.forEach((v) => {
      if (v.conn && v.conn.open) {
        try { v.conn.send(payload); } catch {}
      }
    });
  }

  function renderStudioChat() {
    studioChatList.innerHTML = '';
    if (S.chatHistory.length === 0) {
      const p = document.createElement('p');
      p.style.color = '#b3b3b3';
      p.style.fontSize = '0.88rem';
      p.textContent = 'No messages yet.';
      studioChatList.appendChild(p);
      return;
    }
    S.chatHistory.forEach((msg) => {
      const item = document.createElement('div');
      item.className = 'chat-msg';

      const meta = document.createElement('div');
      meta.className = 'chat-msg-meta';
      const author = document.createElement('span');
      author.className = 'chat-msg-author';
      author.textContent = msg.name;
      const time = document.createElement('span');
      time.className = 'chat-msg-time';
      time.textContent = msg.time;
      meta.append(author, time);

      const text = document.createElement('div');
      text.className = 'chat-msg-text';
      text.textContent = msg.text;

      const rowBtns = document.createElement('div');
      rowBtns.style.display = 'flex';
      rowBtns.style.gap = '6px';
      rowBtns.style.marginTop = '6px';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-dark btn-xs';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        S.chatHistory = S.chatHistory.filter((m) => m.id !== msg.id);
        broadcastData({ type: 'chatDelete', id: msg.id });
        renderStudioChat();
      });

      const blockBtn = document.createElement('button');
      blockBtn.type = 'button';
      blockBtn.className = 'btn btn-red btn-xs';
      blockBtn.textContent = 'Block';
      blockBtn.addEventListener('click', () => {
        const v = S.viewers.get(msg.peerId);
        if (v) v.blocked = true;
        toast('Blocked ' + msg.name + ' for this session.', 'info');
      });

      rowBtns.append(delBtn, blockBtn);
      item.append(meta, text, rowBtns);
      studioChatList.appendChild(item);
    });
    studioChatList.scrollTop = studioChatList.scrollHeight;
  }

  chatToggleBtn.addEventListener('click', () => {
    S.chatEnabled = !S.chatEnabled;
    chatToggleBtn.textContent = S.chatEnabled ? 'Chat: ON (Click to turn off)' : 'Chat: OFF (Click to turn on)';
    broadcastData({ type: 'chatToggle', enabled: S.chatEnabled });
  });

  renderStudioChat();

  /* ── GO LIVE / END STREAM ───────────────────────────────── */
  function updateViewerCounters() {
    const count = S.viewers.size;
    if (count > S.peakViewers) S.peakViewers = count;
    mViewersVal.textContent = String(count);
    mPeakVal.textContent = String(S.peakViewers);
    broadcastData({ type: 'viewerCount', count });
    updateUploadEstimate();
  }

  function setLiveUi(state) {
    S.liveState = state;
    canvasFrame.classList.remove('is-live', 'is-connecting');
    progLabel.classList.remove('is-live', 'is-connecting');

    if (state === 'live') {
      canvasFrame.classList.add('is-live');
      progLabel.classList.add('is-live');
      progLabel.textContent = 'LIVE - this is what viewers see';
      goLiveBtn.disabled = true;
      endStreamBtn.disabled = false;
      connStatus.textContent = 'Status: Connected and LIVE';
    } else if (state === 'connecting') {
      canvasFrame.classList.add('is-connecting');
      progLabel.classList.add('is-connecting');
      progLabel.textContent = 'Starting stream...';
      goLiveBtn.disabled = true;
      endStreamBtn.disabled = false;
      connStatus.textContent = 'Status: Connecting to PeerJS...';
    } else {
      progLabel.textContent = 'Preview - nobody can see this yet';
      goLiveBtn.disabled = false;
      endStreamBtn.disabled = true;
      connStatus.textContent = 'Status: Not live';
      mTimeVal.textContent = '00:00:00';
      mViewersVal.textContent = '0';
    }
  }

  function onBeforeUnload(e) {
    if (S.liveState !== 'offline') {
      e.preventDefault();
      e.returnValue = '';
    }
  }

  async function requestWakeLock() {
    if ('wakeLock' in navigator && navigator.wakeLock.request) {
      try { S.wakeLock = await navigator.wakeLock.request('screen'); } catch {}
    }
  }

  function releaseWakeLock() {
    if (S.wakeLock) {
      try { S.wakeLock.release(); } catch {}
      S.wakeLock = null;
    }
  }

  goLiveBtn.addEventListener('click', () => {
    ensureAudioMixer();
    if (S.sources.filter((s) => s.onAir).length === 0) {
      toast('Turn at least one camera or screen source On Air before going live.', 'error');
      return;
    }

    setLiveUi('connecting');
    window.addEventListener('beforeunload', onBeforeUnload);
    requestWakeLock();

    try {
      S.peer = new Peer(CONFIG.STREAM_PEER_ID, { config: { iceServers: CONFIG.ICE_SERVERS } });
    } catch {
      toast('Could not start PeerJS.', 'error');
      setLiveUi('offline');
      return;
    }

    S.peer.on('open', () => {
      setLiveUi('live');
      S.liveStartedAt = Date.now();
      S.peakViewers = 0;
      S.liveTimer = setInterval(() => {
        mTimeVal.textContent = formatDuration((Date.now() - S.liveStartedAt) / 1000);
      }, 1000);
      toast('You are LIVE!', 'success');
    });

    S.peer.on('connection', (conn) => {
      if (S.viewers.size >= CONFIG.MAX_VIEWERS) {
        conn.on('open', () => {
          try { conn.send({ type: 'full' }); } catch {}
          setTimeout(() => { try { conn.close(); } catch {} }, 300);
        });
        return;
      }

      const viewer = { conn, call: null, lastChatAt: 0, blocked: false };
      S.viewers.set(conn.peer, viewer);

      conn.on('open', () => {
        try {
          conn.send({
            type: 'init',
            chatEnabled: S.chatEnabled,
            history: S.chatHistory.slice(-50),
            viewerCount: S.viewers.size
          });
        } catch {}

        const call = S.peer.call(conn.peer, S.broadcastStream);
        viewer.call = call;
        if (call && call.peerConnection) {
          call.peerConnection.addEventListener('connectionstatechange', () => {
            if (call.peerConnection.connectionState === 'connected') {
              applyQualityToSenders();
            }
          });
        }
        updateViewerCounters();
      });

      conn.on('data', (data) => {
        if (!data || typeof data !== 'object') return;
        if (data.type === 'chat') {
          if (!S.chatEnabled || viewer.blocked) return;
          const now = Date.now();
          if (now - viewer.lastChatAt < 1000) return; // 1 msg/sec limit
          const text = String(data.text || '').trim().slice(0, 300);
          if (!text) return;
          const name = String(data.name || 'Viewer').trim().slice(0, 40) || 'Viewer';
          viewer.lastChatAt = now;

          const msg = {
            id: 'm-' + now + '-' + Math.random().toString(36).slice(2, 6),
            peerId: conn.peer,
            name,
            text,
            time: formatClockTime()
          };
          S.chatHistory.push(msg);
          if (S.chatHistory.length > 50) S.chatHistory.shift();
          broadcastData({ type: 'chat', msg });
          renderStudioChat();
        }
      });

      const removeViewer = () => {
        if (!S.viewers.has(conn.peer)) return;
        S.viewers.delete(conn.peer);
        updateViewerCounters();
      };
      conn.on('close', removeViewer);
      conn.on('error', removeViewer);
    });

    S.peer.on('error', (err) => {
      const t = err && err.type ? err.type : '';
      if (t === 'unavailable-id') {
        toast('A stream session is already open (maybe in another tab or device). Close it and try again.', 'error', 7000);
        endStream();
      } else {
        connStatus.textContent = 'Status: Connection issue (' + t + ').';
      }
    });
  });

  function endStream() {
    broadcastData({ type: 'ended' });
    S.viewers.forEach((v) => {
      if (v.call) { try { v.call.close(); } catch {} }
      if (v.conn) { try { v.conn.close(); } catch {} }
    });
    S.viewers.clear();

    if (S.peer) {
      try { S.peer.destroy(); } catch {}
      S.peer = null;
    }
    if (S.liveTimer) {
      clearInterval(S.liveTimer);
      S.liveTimer = null;
    }
    releaseWakeLock();
    window.removeEventListener('beforeunload', onBeforeUnload);
    setLiveUi('offline');
    updateUploadEstimate();
  }

  endStreamBtn.addEventListener('click', () => {
    endStream();
    toast('Stream ended.', 'info');
  });

  /* ── RECORD TO DEVICE ───────────────────────────────────── */
  function pickMimeType() {
    const types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    for (const t of types) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)) return t;
    }
    return '';
  }

  recBtn.addEventListener('click', () => {
    if (S.mediaRecorder && S.mediaRecorder.state !== 'inactive') {
      S.mediaRecorder.stop();
      clearInterval(S.recTimer);
      recBtn.textContent = 'Record to this device';
      recBtn.className = 'btn btn-dark';
      return;
    }

    ensureAudioMixer();
    if (typeof MediaRecorder === 'undefined') {
      toast('Recording is not supported in this browser.', 'error');
      return;
    }

    const mimeType = pickMimeType();
    try {
      S.mediaRecorder = new MediaRecorder(S.broadcastStream, mimeType ? { mimeType } : undefined);
    } catch {
      toast('Could not start recording.', 'error');
      return;
    }

    S.recChunks = [];
    S.mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) S.recChunks.push(e.data); };
    S.mediaRecorder.onstop = () => {
      const blob = new Blob(S.recChunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hope-baptist-service-' + new Date().toISOString().slice(0, 10) + (mimeType.includes('mp4') ? '.mp4' : '.webm');
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      recTime.textContent = '00:00:00';
      toast('Recording downloaded to your device.', 'success');
    };

    S.mediaRecorder.start(1000);
    S.recStartedAt = Date.now();
    recBtn.textContent = 'Stop Recording';
    recBtn.className = 'btn btn-red';
    S.recTimer = setInterval(() => {
      recTime.textContent = formatDuration((Date.now() - S.recStartedAt) / 1000);
    }, 1000);
  });

  /* ── PRE-FLIGHT CHECKS ──────────────────────────────────── */
  function addCheckRow(label, statusText, cls) {
    const row = document.createElement('div');
    row.className = 'check-item';
    const l = document.createElement('span');
    l.textContent = label;
    const r = document.createElement('span');
    r.className = cls;
    r.textContent = statusText;
    row.append(l, r);
    checkList.appendChild(row);
  }

  async function updateChecks() {
    checkList.innerHTML = '';

    const camReady = S.sources.some((s) => s.type === 'camera');
    addCheckRow('Camera permission / source', camReady ? 'Ready' : 'No camera added', camReady ? 'check-ok' : 'check-warn');

    const micReady = Boolean(S.micStream);
    addCheckRow('Microphone', micReady ? 'Connected' : 'Not connected yet', micReady ? 'check-ok' : 'check-warn');

    const onAirCount = S.sources.filter((s) => s.onAir).length;
    addCheckRow('Source On Air', onAirCount > 0 ? onAirCount + ' On Air' : 'None On Air', onAirCount > 0 ? 'check-ok' : 'check-bad');

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const speedTxt = conn && typeof conn.downlink === 'number'
      ? '~' + conn.downlink + ' Mbps (est.)'
      : 'Aim for 5+ Mbps upload';
    addCheckRow('Internet / Upload', speedTxt, 'check-ok');

    const peerLoaded = typeof Peer !== 'undefined';
    addCheckRow('PeerJS Server', peerLoaded ? 'Ready' : 'Failed to load', peerLoaded ? 'check-ok' : 'check-bad');
  }

  runChecksBtn.addEventListener('click', updateChecks);
  updateChecks();

  /* ── KEYBOARD SHORTCUTS ─────────────────────────────────── */
  function onKeyDown(e) {
    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) {
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      ltNextBtn.click();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      ltPrevBtn.click();
    }
  }
  document.addEventListener('keydown', onKeyDown);

  /* ── CLEANUP ────────────────────────────────────────────── */
  activeCleanup = () => {
    endStream();
    if (S.mediaRecorder && S.mediaRecorder.state !== 'inactive') {
      try { S.mediaRecorder.stop(); } catch {}
    }
    clearInterval(S.recTimer);
    S.sources.forEach((src) => {
      if (src.stream) src.stream.getTracks().forEach((t) => t.stop());
      if (src.objectUrl) URL.revokeObjectURL(src.objectUrl);
    });
    S.sources = [];
    if (S.micStream) {
      S.micStream.getTracks().forEach((t) => t.stop());
      S.micStream = null;
    }
    if (S.worker) {
      S.worker.terminate();
      S.worker = null;
    }
    if (S.audioCtx && S.audioCtx.state !== 'closed') {
      try { S.audioCtx.close(); } catch {}
      S.audioCtx = null;
    }
    document.removeEventListener('keydown', onKeyDown);
  };
}

/* ── 8. BOOTSTRAP ──────────────────────────────────────────── */
window.addEventListener('hashchange', renderRoute);
document.addEventListener('DOMContentLoaded', renderRoute);
