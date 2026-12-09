/* 博客内嵌音乐播放器逻辑 */
(function () {
  'use strict';
  var BPOS_KEY = 'blogplayer_pos_v1';
  var BPCOL_KEY = 'blogplayer_col_v2';
  var BPDATA_KEY = 'blogplayer_data_v1';
  var bp, audio;
  var playlist = [], index = 0, isDragging = false, activeBar = null;
  var locked = false, winDrag = false, ox = 0, oy = 0, tx = 0, ty = 0;
  var globalCover = '';

  function q(id) { return document.getElementById(id); }
  function fmt(s) {
    if (!isFinite(s)) return '0:00';
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function savePos() {
    try { localStorage.setItem(BPOS_KEY, JSON.stringify({ x: tx, y: ty })); } catch (e) {}
  }
  function loadPos() {
    try {
      var raw = localStorage.getItem(BPOS_KEY);
      if (!raw) return;
      var p = JSON.parse(raw);
      if (typeof p.x === 'number') tx = p.x;
      if (typeof p.y === 'number') ty = p.y;
    } catch (e) {}
  }
  function saveCol() {
    try { localStorage.setItem(BPCOL_KEY, bp.classList.contains('collapsed') ? '1' : '0'); } catch (e) {}
  }
  function loadCol() {
    try {
      var raw = localStorage.getItem(BPCOL_KEY);
      return raw === '1';
    } catch (e) { return false; }
  }

  function applyPos() {
    if (!bp) return;
    var rect = bp.getBoundingClientRect();
    var maxX = Math.max(0, window.innerWidth - rect.width - 8);
    var maxY = Math.max(0, window.innerHeight - rect.height - 8);
    tx = clamp(tx, -rect.width + 40, maxX);
    ty = clamp(ty, 8, maxY);
    bp.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
  }

  var gestureHooked = false;
  function hookFirstGesture() {
    if (gestureHooked) return;
    gestureHooked = true;
    var start = function () {
      document.removeEventListener('pointerdown', start);
      document.removeEventListener('keydown', start);
      document.removeEventListener('touchstart', start);
      audio.play().catch(function () {});
    };
    document.addEventListener('pointerdown', start);
    document.addEventListener('keydown', start);
    document.addEventListener('touchstart', start);
  }
  function autoPlay() {
    var p = audio.play();
    if (p && p.catch) p.catch(function () { hookFirstGesture(); });
  }

  function load(i, autoplay) {
    if (!playlist.length) return;
    index = (i + playlist.length) % playlist.length;
    var it = playlist[index];
    audio.src = it.url;
    q('bp-name').textContent = it.name;
    q('bp-mq').textContent = it.name + (it.artist ? ' · ' + it.artist : '');
    q('bp-sub').textContent = it.artist
      ? it.artist
      : (playlist.length > 1 ? '第 ' + (index + 1) + ' / ' + playlist.length + ' 首' : '');
    updateCover(it);
    highlight(index);
    try { localStorage.setItem('bp_track', String(index)); } catch (e) {}
    if (autoplay !== false) autoPlay();
  }

  function updateCover(it) {
    var el = q('bp-cover');
    if (!el) return;
    if (it.cover) {
      el.classList.add('has-img');
      el.style.backgroundImage = 'url("' + it.cover + '")';
    } else {
      el.classList.remove('has-img');
      el.style.backgroundImage = '';
    }
  }

  function renderList() {
    var ol = q('bp-list-ol');
    if (!ol) return;
    ol.innerHTML = '';
    playlist.forEach(function (s, i) {
      var li = document.createElement('li');
      li.className = 'bp-li';
      var idx = document.createElement('span');
      idx.className = 'bp-li-idx';
      idx.textContent = String(i + 1);
      var nm = document.createElement('span');
      nm.className = 'bp-li-name';
      nm.textContent = s.name;
      li.appendChild(idx);
      li.appendChild(nm);
      if (s.artist) {
        var ar = document.createElement('span');
        ar.className = 'bp-li-artist';
        ar.textContent = s.artist;
        li.appendChild(ar);
      }
      li.addEventListener('click', function () { load(i); });
      ol.appendChild(li);
    });
  }

  function highlight(i) {
    var ol = q('bp-list-ol');
    if (!ol) return;
    Array.prototype.forEach.call(ol.children, function (li, j) {
      li.classList.toggle('active', j === i);
    });
  }

  function toggle() { audio.paused ? audio.play() : audio.pause(); }

  /* 进度 */
  function renderSeek() {
    if (!audio.duration) return;
    var p = audio.currentTime / audio.duration;
    q('bp-fill').style.width = (p * 100) + '%';
    q('bp-knob').style.left = (p * 100) + '%';
    q('bp-mini-fill').style.width = (p * 100) + '%';
    q('bp-cur').textContent = fmt(audio.currentTime);
  }
  function seekFrom(e) {
    var rect = activeBar.getBoundingClientRect();
    var x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    var p = clamp(x / rect.width, 0, 1);
    if (audio.duration) { audio.currentTime = p * audio.duration; renderSeek(); }
  }
  function startDrag(e, bar) {
    if (!audio.duration) return;
    isDragging = true; activeBar = bar; bp.classList.add('bp-dragging');
    seekFrom(e); e.preventDefault();
  }

  function bind() {
    q('bp-play').onclick = toggle;
    q('bp-mini-play').onclick = toggle;
    q('bp-prev').onclick = function () { load(index - 1); };
    q('bp-next').onclick = function () { load(index + 1); };
    q('bp-collapse').onclick = function () { bp.classList.add('collapsed'); saveCol(); };
    q('bp-expand').onclick  = function () { bp.classList.remove('collapsed'); saveCol(); };
    q('bp-list-btn').onclick = function () { bp.classList.toggle('list-open'); };
    q('bp-pin').onclick = function () {
      locked = !locked; bp.classList.toggle('locked', locked);
      q('bp-pin').textContent = locked ? '\uD83D\uDD12' : '\uD83D\uDCCC';
    };

    q('bp-track').addEventListener('mousedown', function (e) { startDrag(e, q('bp-track')); });
    q('bp-track').addEventListener('touchstart', function (e) { startDrag(e, q('bp-track')); }, { passive: false });
    q('bp-mini-track').addEventListener('mousedown', function (e) { startDrag(e, q('bp-mini-track')); });
    q('bp-mini-track').addEventListener('touchstart', function (e) { startDrag(e, q('bp-mini-track')); }, { passive: false });
    document.addEventListener('mousemove', function (e) { if (isDragging) seekFrom(e); });
    document.addEventListener('touchmove', function (e) { if (isDragging) seekFrom(e); }, { passive: false });
    document.addEventListener('mouseup', function () { isDragging = false; bp.classList.remove('bp-dragging'); });
    document.addEventListener('touchend', function () { isDragging = false; bp.classList.remove('bp-dragging'); });

    q('bp-vol').oninput = function (e) {
      audio.volume = e.target.value;
      q('bp-vol-num').textContent = Math.round(e.target.value * 100) + '%';
    };

    audio.onplay  = function () {
      q('bp-play').textContent = '\u23F8'; q('bp-mini-play').textContent = '\u23F8';
      bp.classList.add('playing');
    };
    audio.onpause = function () {
      q('bp-play').textContent = '\u25B6';  q('bp-mini-play').textContent = '\u25B6';
      bp.classList.remove('playing');
    };
    audio.onended = function () { load(index + 1); };
    audio.onloadedmetadata = function () { q('bp-dur').textContent = fmt(audio.duration); };
    audio.ontimeupdate = function () { if (!isDragging) renderSeek(); };

    /* 窗口拖动：titlebar / mini 横条（按钮除外） */
    function beginWinDrag(e) {
      if (locked) return;
      if (e.target.closest('button, .bp-list, input')) return;
      winDrag = true; ox = e.clientX - tx; oy = e.clientY - ty;
      e.preventDefault();
    }
    q('bp-title').addEventListener('mousedown', beginWinDrag);
    q('bp-mini').addEventListener('mousedown', beginWinDrag);
    q('bp-title').addEventListener('touchstart', function (e) {
      if (locked) return; if (e.target.closest('button, .bp-list, input')) return;
      winDrag = true; ox = e.touches[0].clientX - tx; oy = e.touches[0].clientY - ty;
    }, { passive: false });
    q('bp-mini').addEventListener('touchstart', function (e) {
      if (locked) return; if (e.target.closest('button, .bp-list, input')) return;
      winDrag = true; ox = e.touches[0].clientX - tx; oy = e.touches[0].clientY - ty;
    }, { passive: false });

    document.addEventListener('mousemove', function (e) {
      if (!winDrag) return; tx = e.clientX - ox; ty = e.clientY - oy; applyPos();
    });
    document.addEventListener('touchmove', function (e) {
      if (!winDrag) return; tx = e.touches[0].clientX - ox; ty = e.touches[0].clientY - oy; applyPos();
    }, { passive: false });
    document.addEventListener('mouseup', function () { if (winDrag) { winDrag = false; savePos(); } });
    document.addEventListener('touchend', function () { if (winDrag) { winDrag = false; savePos(); } });

    /* 拖放音频 */
    ['dragover', 'dragenter'].forEach(function (ev) {
      document.addEventListener(ev, function (e) { e.preventDefault(); });
    });
    document.addEventListener('drop', function (e) {
      e.preventDefault();
      if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    });
  }

  function addFiles(files) {
    var arr = Array.prototype.slice.call(files).filter(function (f) {
      return f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name);
    });
    if (!arr.length) return;
    var start = playlist.length;
    arr.forEach(function (f) {
      playlist.push({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) });
    });
    renderList();
    load(start, true);
  }

  function builtinDemo() {
    // WebAudio 合成示例旋律
    var rate = 16000, sec = 30;
    var notes = [261.6, 293.7, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7];
    var n = rate * sec, data = new Float32Array(n), step = rate * 0.5;
    for (var i = 0; i < n; i++) {
      var t = i / rate, ni = Math.floor(i / step) % notes.length, f = notes[ni];
      var env = Math.min(1, (i % step) / rate / 0.02) * Math.max(0, 1 - ((i % step) / step));
      data[i] = Math.sin(2 * Math.PI * f * t) * 0.4 * env + Math.sin(2 * Math.PI * f * 2 * t) * 0.12 * env;
    }
    var buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    function ws(o, s) { for (var j = 0; j < s.length; j++) v.setUint8(o + j, s.charCodeAt(j)); }
    ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    ws(36, 'data'); v.setUint32(40, n * 2, true);
    for (var k = 0; k < n; k++) v.setInt16(44 + k * 2, Math.max(-1, Math.min(1, data[k])) * 32767, true);
    playlist = [{ name: '示例旋律（内置）', artist: 'WebAudio 合成', url: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })) }];
    renderList();
    load(0, true);
  }

  /* 统一把接口/本地数据转成播放器歌单格式 */
  function useSongs(songs) {
    playlist = songs.map(function (s) {
      var artist = Array.isArray(s.artist) ? s.artist.join(' / ') : (s.artist || '');
      return {
        name: s.name || '未命名',
        artist: artist,
        url: s.url || '',
        cover: globalCover || s.cover || s.pic || ''
      };
    }).filter(function (s) { return s.url; });
    if (!playlist.length) { builtinDemo(); return; }
    renderList();
    var saved = 0;
    try { saved = parseInt(localStorage.getItem('bp_track') || '0', 10) || 0; } catch (e) {}
    index = saved < playlist.length ? saved : 0;
    load(index, true);
  }

  /* 依次尝试多个外置 API，全部失败返回 false */
  function tryApis(urls) {
    if (!urls.length) return Promise.resolve(false);
    var u = urls.shift();
    return fetch(u, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('bad status'); return r.json(); })
      .then(function (list) {
        if (Array.isArray(list) && list.length) { useSongs(list); return true; }
        throw new Error('empty');
      })
      .catch(function () { return tryApis(urls); });
  }

  /* 读取 /music/playlist.json：优先外置 API，其次本地曲目，最后内置示例 */
  function fetchPlaylist() {
    fetch('/music/playlist.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (cfg) {
        cfg = cfg || {};
        globalCover = cfg.cover || '';
        var apis = [];
        if (cfg.api) apis = apis.concat(cfg.api);
        if (cfg.apiFallback) apis = apis.concat(cfg.apiFallback);
        var songs = Array.isArray(cfg) ? cfg : (cfg.songs || []);
        tryApis(apis).then(function (ok) {
          if (ok) return;
          if (Array.isArray(songs) && songs.length) useSongs(songs);
          else builtinDemo();
        });
      })
      .catch(function () { builtinDemo(); });
  }

  function init() {
    bp = q('bp');
    audio = q('bp-audio');
    if (!bp || !audio) return;
    audio.volume = 0.3;
    loadPos();
    applyPos();
    bp.classList.remove('collapsed');
    bind();
    fetchPlaylist();
    window.addEventListener('resize', applyPos);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
