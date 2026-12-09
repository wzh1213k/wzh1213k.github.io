/* GBA 模拟器：选择本地 ROM 后动态加载 EmulatorJS */
(function () {
  "use strict";

  var root = document.getElementById("gba-embed");
  if (!root) return;

  var drop = document.getElementById("gba-drop");
  var player = document.getElementById("gba-player");
  var input = document.getElementById("gba-file");
  var status = document.getElementById("gba-status");
  var actions = document.getElementById("gba-actions");
  var reloadBtn = document.getElementById("gba-reload");

  var dataPath = root.getAttribute("data-path") || "/emulatorjs/data/";
  var started = false;

  function setStatus(text) {
    if (status) status.textContent = text;
  }

  function openPicker() {
    if (!started && input) input.click();
  }

  function isRom(file) {
    return /\.(gba|zip|7z)$/i.test(file.name || "");
  }

  function start(file) {
    if (started) return;
    if (!isRom(file)) {
      setStatus("只支持 .gba / .zip / .7z");
      return;
    }

    started = true;
    var sizeMb = (file.size / 1048576).toFixed(1);
    setStatus(file.name + " · " + sizeMb + " MB");

    drop.hidden = true;
    player.hidden = false;
    actions.hidden = false;

    window.EJS_player = "#gba-player";
    window.EJS_core = "gba";
    window.EJS_gameUrl = URL.createObjectURL(file);
    window.EJS_gameName = file.name.replace(/\.(gba|zip|7z)$/i, "");
    window.EJS_pathtodata = dataPath;
    window.EJS_language = "zh-CN";
    window.EJS_startOnLoaded = true;
    // GitHub Pages 给不了 COOP/COEP 响应头，用非线程核心
    window.EJS_threads = false;
    window.EJS_color = "#e05a5a";
    window.EJS_backgroundColor = "#0d0e12";
    window.EJS_volume = 0.6;
    window.EJS_Buttons = {
      playPause: true,
      restart: true,
      saveState: true,
      loadState: true,
      settings: true,
      fullscreen: true,
      volumeSlider: true,
      screenshot: false,
      screenRecord: false,
      quickSave: false,
      quickLoad: false,
      saveSavFiles: true,
      loadSavFiles: true,
      cacheManager: false,
      exitEmulation: false,
      netplay: false,
      diskButton: false,
      cheat: false
    };
    window.EJS_onGameStart = function () {
      setStatus("运行中");
    };

    var script = document.createElement("script");
    script.src = dataPath + "loader.js";
    script.onerror = function () {
      setStatus("模拟器加载失败，请刷新重试");
    };
    document.body.appendChild(script);
  }

  drop.addEventListener("click", openPicker);
  drop.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  });

  ["dragenter", "dragover"].forEach(function (name) {
    drop.addEventListener(name, function (event) {
      event.preventDefault();
      drop.classList.add("is-over");
    });
  });

  drop.addEventListener("dragleave", function () {
    drop.classList.remove("is-over");
  });

  drop.addEventListener("drop", function (event) {
    event.preventDefault();
    drop.classList.remove("is-over");
    var file = event.dataTransfer && event.dataTransfer.files[0];
    if (file) start(file);
  });

  input.addEventListener("change", function () {
    if (input.files && input.files[0]) start(input.files[0]);
  });

  reloadBtn.addEventListener("click", function () {
    window.location.reload();
  });
})();
