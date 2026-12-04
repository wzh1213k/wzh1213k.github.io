/* 音乐播放器增强：可拖动 + 可收缩为播放条 */
(function () {
  'use strict';

  var POS_KEY = 'reimu_player_pos_v1';
  var COL_KEY = 'reimu_player_collapsed_v1';
  var host = null;
  var bar = null;
  var audio = null;
  var collapsed = false;
  var pos = { x: 16, y: 16 };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function applyPos() {
    var root = document.documentElement;
    root.style.setProperty('--ap-x', pos.x + 'px');
    root.style.setProperty('--ap-y', pos.y + 'px');
  }

  function savePos() {
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(pos));
    } catch (e) {}
  }

  function loadPos() {
    try {
      var raw = localStorage.getItem(POS_KEY);
      if (!raw) return;
      var p = JSON.parse(raw);
      if (typeof p.x === 'number' && typeof p.y === 'number') {
        pos = { x: p.x, y: p.y };
      }
    } catch (e) {}
  }

  function limitPos(el) {
    if (!el) return;
    var rect = el.getBoundingClientRect();
    var maxX = Math.max(0, window.innerWidth - rect.width - 8);
    var maxY = Math.max(0, window.innerHeight - rect.height - 8);
    pos.x = clamp(pos.x, 0, maxX);
    pos.y = clamp(pos.y, 0, maxY);
    applyPos();
  }

  /* ---------- 拖动 ---------- */
  function makeDraggable(el, state) {
    var startX = 0;
    var startY = 0;
    var baseX = 0;
    var baseY = 0;
    var dragging = false;

    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('button, a, input, .mp-btn, .aplayer-button, .aplayer-controller, .aplayer-list, .aplayer-bar-wrap, .aplayer-lrc')) {
        return;
      }
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      baseX = pos.x;
      baseY = pos.y;
      if (host) host.classList.add('dragging');
      try {
        el.setPointerCapture(e.pointerId);
      } catch (err) {}
      e.preventDefault();
    });

    el.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var rect = el.getBoundingClientRect();
      var maxX = Math.max(0, window.innerWidth - rect.width - 8);
      var maxY = Math.max(0, window.innerHeight - rect.height - 8);
      pos.x = clamp(baseX + (e.clientX - startX), 0, maxX);
      pos.y = clamp(baseY - (e.clientY - startY), 0, maxY);
      applyPos();
    });

    function stop(e) {
      if (!dragging) return;
      dragging = false;
      if (host) host.classList.remove('dragging');
      savePos();
      try {
        el.releasePointerCapture(e.pointerId);
      } catch (err) {}
    }

    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
  }

  /* ---------- 收缩条 ---------- */
  function buildBar() {
    bar = document.createElement('div');
    bar.id = 'mp-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', '音乐播放器');

    var cover = document.createElement('div');
    cover.className = 'mp-cover';

    var meta = document.createElement('div');
    meta.className = 'mp-meta';
    var title = document.createElement('div');
    title.className = 'mp-title';
    title.textContent = '未播放';
    var artist = document.createElement('div');
    artist.className = 'mp-artist';
    artist.textContent = '';
    meta.appendChild(title);
    meta.appendChild(artist);

    var toggle = document.createElement('button');
    toggle.className = 'mp-btn mp-toggle';
    toggle.type = 'button';
    toggle.title = '播放 / 暂停';
    toggle.innerHTML = iconPlay();

    var expand = document.createElement('button');
    expand.className = 'mp-btn mp-expand';
    expand.type = 'button';
    expand.title = '展开播放器';
    expand.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    var progress = document.createElement('div');
    progress.className = 'mp-progress';
    var progressInner = document.createElement('i');
    progress.appendChild(progressInner);

    bar.appendChild(cover);
    bar.appendChild(meta);
    bar.appendChild(toggle);
    bar.appendChild(expand);
    bar.appendChild(progress);
    document.body.appendChild(bar);

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var btn = host && host.querySelector('.aplayer-pic .aplayer-button');
      if (btn) btn.click();
    });

    expand.addEventListener('click', function (e) {
      e.stopPropagation();
      setCollapsed(false);
    });

    makeDraggable(bar, null);

    bar._cover = cover;
    bar._title = title;
    bar._artist = artist;
    bar._toggle = toggle;
    bar._progress = progressInner;
  }

  function iconPlay() {
    return '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5l12 7-12 7z" fill="currentColor"/></svg>';
  }

  function iconPause() {
    return '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
  }

  function syncMeta() {
    if (!host || !bar) return;
    var t = host.querySelector('.aplayer-title');
    var a = host.querySelector('.aplayer-author');
    var pic = host.querySelector('.aplayer-pic');
    if (t) bar._title.textContent = t.textContent.trim() || '未播放';
    if (a) bar._artist.textContent = a.textContent.trim();
    if (pic) {
      var bg = pic.style.backgroundImage;
      bar._cover.style.backgroundImage = bg || '';
    }
  }

  function syncPlayState() {
    if (!host || !bar) return;
    var btn = host.querySelector('.aplayer-pic .aplayer-button');
    var playing = btn && btn.classList.contains('aplayer-pause');
    bar._toggle.innerHTML = playing ? iconPause() : iconPlay();
  }

  function bindAudio() {
    audio = host.querySelector('audio');
    if (!audio) return;
    audio.addEventListener('play', syncPlayState);
    audio.addEventListener('pause', syncPlayState);
    audio.addEventListener('timeupdate', function () {
      if (!bar) return;
      var p = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
      bar._progress.style.width = p.toFixed(2) + '%';
    });
  }

  function setCollapsed(v, silent) {
    if (!host || !bar) return;
    collapsed = !!v;
    if (collapsed) {
      host.style.display = 'none';
      bar.style.display = 'flex';
      syncMeta();
      syncPlayState();
      limitPos(bar);
    } else {
      host.style.display = '';
      bar.style.display = 'none';
      limitPos(host);
    }
    if (!silent) {
      try {
        localStorage.setItem(COL_KEY, collapsed ? '1' : '0');
      } catch (e) {}
    }
  }

  function init() {
    host = document.getElementById('aplayer');
    if (!host || !host.classList.contains('aplayer-fixed')) return false;

    if (host.querySelector('.ap-collapse-btn')) return true;

    buildBar();
    loadPos();
    applyPos();

    var collapseBtn = document.createElement('button');
    collapseBtn.className = 'ap-collapse-btn';
    collapseBtn.type = 'button';
    collapseBtn.title = '收起为播放条';
    collapseBtn.setAttribute('aria-label', '收起为播放条');
    collapseBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    collapseBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setCollapsed(true);
    });
    host.appendChild(collapseBtn);

    makeDraggable(host.querySelector('.aplayer-body') || host, null);

    syncMeta();
    syncPlayState();
    bindAudio();

    var music = host.querySelector('.aplayer-music');
    if (music) {
      new MutationObserver(function () {
        syncMeta();
      }).observe(music, { subtree: true, childList: true, characterData: true });
    }

    var pic = host.querySelector('.aplayer-pic');
    if (pic) {
      new MutationObserver(syncMeta).observe(pic, { attributes: true, attributeFilter: ['style'] });
    }

    setInterval(function () {
      syncPlayState();
      if (!audio) bindAudio();
    }, 1000);

    var saved = '0';
    try {
      saved = localStorage.getItem(COL_KEY) || '0';
    } catch (e) {}
    if (saved === '1') setCollapsed(true, true);
    else limitPos(host);

    window.addEventListener('resize', function () {
      limitPos(collapsed ? bar : host);
    });

    return true;
  }

  function boot() {
    if (init()) return;
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (init() || tries > 40) clearInterval(timer);
    }, 250);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
