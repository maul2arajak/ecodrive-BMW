(function (global) {
  'use strict';

  const EcoDrive = (global.EcoDrive = global.EcoDrive || {});
  const TABS = ['game', 'gss', 'lab'];
  let activeTab = 'game';

  function hideSplash() {
    const splash = document.getElementById('splash-screen');
    if (splash) splash.classList.add('splash-hidden');
    EcoDrive.audio.ensureAudio();
    EcoDrive.audio.playTone(540, 0.06, 'square', 0.04);
    setTimeout(function () {
      EcoDrive.game.resize();
      EcoDrive.game.draw();
    }, 60);
  }

  function showSplash() {
    const splash = document.getElementById('splash-screen');
    if (splash) splash.classList.remove('splash-hidden');
    EcoDrive.audio.playTone(420, 0.05, 'square', 0.04);
  }

  function switchTab(name) {
    activeTab = name;
    TABS.forEach(function (t) {
      document.getElementById('view-' + t).classList.toggle('hidden', t !== name);
      document.getElementById('nav-' + t).classList.toggle('active', t === name);
    });
    EcoDrive.audio.playTone(460, 0.05, 'square', 0.04);

    if (name === 'game') {
      EcoDrive.game.resize();
      EcoDrive.game.draw();
    } else if (name === 'gss') {
      EcoDrive.gss.resize();
      EcoDrive.gss.updateChart();
    } else if (name === 'lab') {
      EcoDrive.lab.resize();
      EcoDrive.lab.updateChart();
    }
  }

  function bootstrap() {
    EcoDrive.audio.init();
    EcoDrive.game.init({
      getActiveTab: function () { return activeTab; },
      onSwitchTab: switchTab
    });
    EcoDrive.gss.init();
    EcoDrive.lab.init();

    TABS.forEach(function (t) {
      document.getElementById('nav-' + t).addEventListener('click', function () {
        switchTab(t);
      });
    });

    const btnSplashPlay = document.getElementById('btn-splash-play');
    const btnOpenSplash = document.getElementById('btn-open-splash');

    if (btnSplashPlay) btnSplashPlay.addEventListener('click', hideSplash);
    if (btnOpenSplash) btnOpenSplash.addEventListener('click', showSplash);

    global.addEventListener('resize', function () {
      if (activeTab === 'game') {
        EcoDrive.game.resize();
        EcoDrive.game.draw();
      }
    });

    EcoDrive.game.resize();
    EcoDrive.game.updateHud();
    EcoDrive.game.draw();
    EcoDrive.gss.render();
    EcoDrive.lab.updateChart();
  }

  global.addEventListener('load', bootstrap);
})(window);
