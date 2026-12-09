(function (global) {
  'use strict';

  const EcoDrive = (global.EcoDrive = global.EcoDrive || {});

  const TARGET_DIST_KM = 15.0;
  const MAX_BATTERY_WH = 3000.0;

  const state = {
    running: false,
    finished: false,
    speed: 55.0,
    distance: 0.0,
    battery: MAX_BATTERY_WH,
    lane: 1,
    laneY: 1,
    carTilt: 0,
    roadOffset: 0,
    autoOpt: false,
    gasHeld: false,
    brakeHeld: false,
    obstacles: [],
    pickups: [],
    particles: [],
    spawnTimer: 1.1,
    pickupTimer: 3.2,
    invulnTimer: 0,
    shakeTimer: 0,
    hitTextTimer: 0,
    hitText: '',
    hitColor: '#ef4444',
    dodged: 0,
    lastTime: 0,
    rafId: null
  };

  let dom = {};
  let gCtx = null;
  let miniCurveChart = null;
  let isTheaterMode = false;
  let callbacks = {
    getActiveTab: function () { return 'game'; },
    onSwitchTab: function () {}
  };

  function cacheDom() {
    dom = {
      gameCanvas: document.getElementById('gameCanvas'),
      gameWrap: document.getElementById('gameCanvasWrap'),
      hudSpeed: document.getElementById('hud-speed'),
      hudEnergy: document.getElementById('hud-energy'),
      hudBatWh: document.getElementById('hud-bat-wh'),
      hudBatPct: document.getElementById('hud-bat-pct'),
      hudBatBar: document.getElementById('hud-bat-bar'),
      hudDist: document.getElementById('hud-dist'),
      hudDistPct: document.getElementById('hud-dist-pct'),
      hudDistBar: document.getElementById('hud-dist-bar'),
      hudDodged: document.getElementById('hud-dodged'),
      hudZone: document.getElementById('hud-zone-badge'),
      btnGameStart: document.getElementById('btn-game-start'),
      btnGameReset: document.getElementById('btn-game-reset'),
      btnAutoOpt: document.getElementById('btn-auto-opt'),
      speedSlider: document.getElementById('game-speed-slider'),
      gameModal: document.getElementById('game-modal'),
      modalRankBadge: document.getElementById('modal-rank-badge'),
      modalTitle: document.getElementById('modal-title'),
      modalDesc: document.getElementById('modal-desc'),
      modalAvgE: document.getElementById('modal-avg-e'),
      modalBatLeft: document.getElementById('modal-bat-left'),
      modalDodgedOut: document.getElementById('modal-dodged-out'),
      modalReplay: document.getElementById('modal-replay'),
      modalGotoGss: document.getElementById('modal-goto-gss'),
      btnLaneUp: document.getElementById('btn-lane-up'),
      btnLaneDown: document.getElementById('btn-lane-down'),
      btnGas: document.getElementById('btn-gas'),
      btnBrake: document.getElementById('btn-brake'),
      gameStage: document.getElementById('game-stage'),
      theaterTopbar: document.getElementById('theater-topbar'),
      btnGameExpand: document.getElementById('btn-game-expand'),
      btnTheaterClose: document.getElementById('btn-theater-close'),
      btnTheaterStart: document.getElementById('btn-theater-start'),
      btnTheaterReset: document.getElementById('btn-theater-reset'),
      miniCurveCanvas: document.getElementById('miniCurveChart')
    };
    gCtx = dom.gameCanvas.getContext('2d');
  }

  function initMiniCurveChart() {
    const reg = EcoDrive.regression;
    const curveSampleY4 = reg.getOptCurveSamples(10, 125, 2.5);

    miniCurveChart = new Chart(dom.miniCurveCanvas, {
      type: 'scatter',
      data: {
        datasets: [
          { label: 'Orde 4', data: curveSampleY4, showLine: true, borderColor: '#38bdf8', borderWidth: 2.5, pointRadius: 0 },
          { label: 'Mobil', data: [{ x: 55, y: reg.evalOptModel(55) }], backgroundColor: '#f59e0b', borderColor: '#ffffff', borderWidth: 2, pointRadius: 6.5 },
          { label: 'Optimum', data: [{ x: reg.OPT_X, y: reg.OPT_Y }], backgroundColor: '#22c55e', pointRadius: 6, pointStyle: 'triangle' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { labels: { color: '#cbd5e1', boxWidth: 8, font: { size: 10 } } } },
        scales: {
          x: {
            type: 'linear',
            min: 10,
            max: 125,
            grid: { color: reg.CHART_THEME.gridColor },
            ticks: { color: reg.CHART_THEME.tickColor, font: { size: 10 } },
            title: { display: true, text: 'km/h', color: reg.CHART_THEME.tickColor, font: { size: 10 } }
          },
          y: {
            min: 150,
            max: 305,
            grid: { color: reg.CHART_THEME.gridColor },
            ticks: { color: reg.CHART_THEME.tickColor, font: { size: 10 } },
            title: { display: true, text: 'Wh/km', color: reg.CHART_THEME.tickColor, font: { size: 10 } }
          }
        }
      }
    });
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 110;
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2 + Math.random() * 2,
        color: color,
        life: 0.3 + Math.random() * 0.2,
        maxLife: 0.5
      });
    }
  }

  function setAutoOpt(enabled) {
    state.autoOpt = enabled;
    dom.btnAutoOpt.textContent = enabled ? 'Auto 75: ON' : 'Auto 75: OFF';
    dom.btnAutoOpt.classList.toggle('btn-primary', enabled);
    dom.btnAutoOpt.classList.toggle('btn-ghost', !enabled);
    dom.btnAutoOpt.classList.toggle('text-[#22c55e]', !enabled);
  }

  function resize() {
    const rect = dom.gameWrap.getBoundingClientRect();
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(220, Math.floor(rect.height));
    dom.gameCanvas.width = w * dpr;
    dom.gameCanvas.height = h * dpr;
    gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gCtx.imageSmoothingEnabled = true;
    if (miniCurveChart) miniCurveChart.resize();
  }

  function draw() {
    const w = dom.gameWrap.clientWidth || 560;
    const h = dom.gameWrap.clientHeight || 280;
    EcoDrive.gameRenderer.drawGameFrame(gCtx, w, h, state);
  }

  function updateHud() {
    const v = state.speed;
    const e = EcoDrive.regression.evalOptModel(v);
    const batPct = Math.max(0, (state.battery / MAX_BATTERY_WH) * 100);
    const distPct = Math.min(100, (state.distance / TARGET_DIST_KM) * 100);
    const zone = EcoDrive.gameRenderer.getZoneInfo(v);

    dom.hudSpeed.textContent = v.toFixed(1);
    dom.hudEnergy.textContent = e.toFixed(1);
    dom.hudBatWh.textContent = Math.max(0, Math.round(state.battery));
    dom.hudBatPct.textContent = Math.round(batPct) + '%';
    dom.hudBatBar.style.width = batPct.toFixed(1) + '%';
    dom.hudBatBar.style.backgroundColor = batPct > 35 ? '#22c55e' : batPct > 15 ? '#f59e0b' : '#ef4444';
    dom.hudDist.textContent = state.distance.toFixed(2);
    dom.hudDistPct.textContent = Math.round(distPct) + '%';
    dom.hudDistBar.style.width = distPct.toFixed(1) + '%';
    dom.hudDodged.textContent = state.dodged;
    dom.hudZone.textContent = zone.text;
    dom.hudZone.className = 'inline-block text-center px-2 py-0.5 rounded-md text-[10px] font-semibold ' + zone.cls;
    dom.speedSlider.value = v.toFixed(1);

    if (miniCurveChart) {
      miniCurveChart.data.datasets[1].data = [{ x: v, y: e }];
      miniCurveChart.update('none');
    }
  }

  function finishGame(won) {
    state.running = false;
    state.finished = true;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    dom.btnGameStart.textContent = 'Selesai';
    dom.btnTheaterStart.textContent = 'Selesai';
    dom.btnGameStart.disabled = true;
    dom.btnTheaterStart.disabled = true;

    const usedWh = Math.max(0, MAX_BATTERY_WH - state.battery);
    const avgE = state.distance > 0.05 ? usedWh / state.distance : 0;

    let rank = 'C';
    let rankCls = 'bg-[#ef4444]/15 border-[#ef4444] text-[#f87171]';
    let title = 'Baterai Habis';
    let desc = 'Hindari tabrakan (-250 Wh) & jaga speed ~75 km/h.';

    if (won) {
      EcoDrive.audio.playWin();
      if (state.battery >= 350) {
        rank = 'S';
        rankCls = 'bg-[#22c55e]/15 border-[#22c55e] text-[#4ade80]';
        title = 'Rank S · Sangat Hemat';
        desc = 'Kecepatan stabil di titik optimum 74,87 km/h.';
      } else if (state.battery >= 150) {
        rank = 'A';
        rankCls = 'bg-[#38bdf8]/15 border-[#38bdf8] text-[#7dd3fc]';
        title = 'Finis · Efisien';
        desc = 'Mendekati konsumsi minimum 176,09 Wh/km.';
      } else {
        rank = 'B';
        rankCls = 'bg-[#f59e0b]/15 border-[#f59e0b] text-[#fbbf24]';
        title = 'Finis Tipis';
        desc = 'Coba jaga kecepatan di kisaran 75 km/h.';
      }
    } else {
      EcoDrive.audio.playCrash();
    }

    dom.modalRankBadge.textContent = rank;
    dom.modalRankBadge.className = 'w-12 h-12 mx-auto rounded-xl border text-2xl font-bold mono flex items-center justify-center ' + rankCls;
    dom.modalTitle.textContent = title;
    dom.modalDesc.textContent = desc;
    dom.modalAvgE.textContent = avgE.toFixed(1) + ' Wh/km';
    dom.modalBatLeft.textContent = Math.max(0, Math.round(state.battery)) + ' Wh';
    dom.modalDodgedOut.textContent = state.dodged + ' mobil';
    dom.gameModal.classList.remove('hidden');
  }

  function spawnObstacle(w) {
    const busyLanes = state.obstacles
      .filter(function (o) { return o.x > w - 180; })
      .map(function (o) { return o.lane; });
    const freeLanes = [0, 1, 2].filter(function (l) { return busyLanes.indexOf(l) === -1; });
    if (freeLanes.length === 0) return;

    const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
    const r = Math.random();
    const type = r < 0.25 ? 'truck' : (r < 0.62 ? 'red' : 'amber');
    const relSpeed = 120 + Math.random() * 85 + state.speed * 1.85;

    state.obstacles.push({ x: w + 70, lane: lane, relSpeed: relSpeed, type: type, passed: false });
  }

  function spawnPickup(w) {
    const lane = Math.floor(Math.random() * 3);
    const blocked = state.obstacles.some(function (o) {
      return o.lane === lane && Math.abs(o.x - (w + 45)) < 115;
    });
    if (!blocked) state.pickups.push({ x: w + 45, lane: lane });
  }

  function gameLoop(ts) {
    if (!state.running) return;
    if (!state.lastTime) state.lastTime = ts;
    const dt = Math.min(0.05, (ts - state.lastTime) / 1000);
    state.lastTime = ts;

    const w = dom.gameWrap.clientWidth || 560;
    const h = dom.gameWrap.clientHeight || 280;
    const geom = EcoDrive.gameRenderer.getRoadGeometry(h);
    const playerX = Math.max(72, Math.round(w * 0.17));

    if (state.autoOpt) {
      state.speed += (EcoDrive.regression.OPT_X - state.speed) * Math.min(1, dt * 6);
    } else {
      if (state.gasHeld) state.speed = Math.min(125, state.speed + 42 * dt);
      if (state.brakeHeld) state.speed = Math.max(20, state.speed - 48 * dt);
    }

    const laneDelta = state.lane - state.laneY;
    state.laneY += laneDelta * Math.min(1, dt * 15);
    state.carTilt = Math.max(-0.18, Math.min(0.18, laneDelta * 0.24));

    const simHours = (dt * 36) / 3600;
    const dKm = state.speed * simHours;
    state.distance = Math.min(TARGET_DIST_KM, state.distance + dKm);
    state.battery = Math.max(0, state.battery - dKm * EcoDrive.regression.evalOptModel(state.speed));
    state.roadOffset += state.speed * dt * 4.8;

    if (state.invulnTimer > 0) state.invulnTimer -= dt;
    if (state.shakeTimer > 0) state.shakeTimer -= dt;
    if (state.hitTextTimer > 0) state.hitTextTimer -= dt;

    for (let k = state.particles.length - 1; k >= 0; k--) {
      const pt = state.particles[k];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(k, 1);
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle(w);
      state.spawnTimer = Math.max(0.68, 1.58 - state.speed * 0.006);
    }

    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup(w);
      state.pickupTimer = 3.2 + Math.random() * 2.0;
    }

    const playerY = geom.roadTop + geom.laneH * (state.laneY + 0.5);

    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const ob = state.obstacles[i];
      ob.x -= (ob.relSpeed + state.speed * 0.8) * dt;
      if (!ob.passed && ob.x < playerX - 55) {
        ob.passed = true;
        state.dodged += 1;
      }

      const hitW = ob.type === 'truck' ? 72 : 58;
      if (state.invulnTimer <= 0 && Math.abs(ob.x - playerX) < hitW && Math.abs(ob.lane - state.laneY) < 0.42) {
        state.battery = Math.max(0, state.battery - 250);
        state.invulnTimer = 1.1;
        state.shakeTimer = 0.22;
        state.hitText = 'Tabrakan -250 Wh';
        state.hitColor = '#f87171';
        state.hitTextTimer = 1.0;
        spawnParticles(playerX + 16, playerY, '#ef4444', 10);
        EcoDrive.audio.playCrash();
        state.obstacles.splice(i, 1);
        continue;
      }
      if (ob.x < -120) state.obstacles.splice(i, 1);
    }

    for (let j = state.pickups.length - 1; j >= 0; j--) {
      const p = state.pickups[j];
      p.x -= (150 + state.speed * 2.1) * dt;
      if (Math.abs(p.x - playerX) < 42 && Math.abs(p.lane - state.laneY) < 0.48) {
        state.battery = Math.min(MAX_BATTERY_WH, state.battery + 120);
        state.hitText = '+120 Wh';
        state.hitColor = '#4ade80';
        state.hitTextTimer = 0.9;
        spawnParticles(playerX + 8, playerY, '#22c55e', 9);
        EcoDrive.audio.playPickup();
        state.pickups.splice(j, 1);
        continue;
      }
      if (p.x < -40) state.pickups.splice(j, 1);
    }

    updateHud();
    draw();

    if (state.distance >= TARGET_DIST_KM) { finishGame(true); return; }
    if (state.battery <= 0) { finishGame(false); return; }

    state.rafId = requestAnimationFrame(gameLoop);
  }

  function moveLane(delta) {
    if (state.finished) return;
    const next = Math.max(0, Math.min(2, state.lane + delta));
    if (next !== state.lane) {
      state.lane = next;
      EcoDrive.audio.playTone(delta < 0 ? 560 : 420, 0.05, 'square', 0.04);
      if (!state.running) {
        state.laneY = next;
        draw();
      }
    }
  }

  function toggleStartPause() {
    if (state.finished) return;
    EcoDrive.audio.ensureAudio();
    if (state.running) {
      state.running = false;
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      dom.btnGameStart.textContent = 'Lanjut';
      dom.btnTheaterStart.textContent = 'Lanjut';
      draw();
    } else {
      state.running = true;
      state.lastTime = 0;
      dom.btnGameStart.textContent = 'Jeda';
      dom.btnTheaterStart.textContent = 'Jeda';
      EcoDrive.audio.playTone(540, 0.07, 'square', 0.05);
      state.rafId = requestAnimationFrame(gameLoop);
    }
  }

  function resetGame() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.running = false;
    state.finished = false;
    state.speed = 55.0;
    state.distance = 0.0;
    state.battery = MAX_BATTERY_WH;
    state.lane = 1;
    state.laneY = 1;
    state.carTilt = 0;
    state.roadOffset = 0;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.spawnTimer = 1.0;
    state.pickupTimer = 3.0;
    state.invulnTimer = 0;
    state.shakeTimer = 0;
    state.hitTextTimer = 0;
    state.dodged = 0;
    state.gasHeld = false;
    state.brakeHeld = false;
    setAutoOpt(false);

    dom.btnGameStart.disabled = false;
    dom.btnTheaterStart.disabled = false;
    dom.btnGameStart.textContent = 'Mulai';
    dom.btnTheaterStart.textContent = 'Mulai';
    dom.gameModal.classList.add('hidden');
    updateHud();
    draw();
  }

  function setTheaterMode(on) {
    isTheaterMode = on;
    dom.gameStage.classList.toggle('theater-mode', on);
    dom.theaterTopbar.classList.toggle('hidden', !on);
    document.body.style.overflow = on ? 'hidden' : '';
    dom.btnGameExpand.textContent = on ? 'Tutup' : 'Layar';
    setTimeout(function () {
      resize();
      draw();
    }, 50);
  }

  function bindHold(el, prop) {
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (state.finished) return;
      setAutoOpt(false);
      state[prop] = true;
      EcoDrive.audio.ensureAudio();
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      el.addEventListener(ev, function () { state[prop] = false; });
    });
  }

  function bindEvents() {
    let touchStartY = null;
    dom.gameCanvas.addEventListener('pointerdown', function (e) {
      if (state.finished) return;
      EcoDrive.audio.ensureAudio();
      touchStartY = e.clientY;
      const rect = dom.gameCanvas.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const geom = EcoDrive.gameRenderer.getRoadGeometry(rect.height);
      if (y >= geom.roadTop && y <= geom.roadTop + geom.roadHeight) {
        const clickedLane = Math.max(0, Math.min(2, Math.floor((y - geom.roadTop) / geom.laneH)));
        if (clickedLane !== state.lane) moveLane(clickedLane - state.lane);
        if (!state.running) toggleStartPause();
      }
    });
    dom.gameCanvas.addEventListener('pointerup', function (e) {
      if (touchStartY === null || state.finished) return;
      const dy = e.clientY - touchStartY;
      if (Math.abs(dy) > 28) moveLane(dy > 0 ? 1 : -1);
      touchStartY = null;
    });

    dom.btnGameExpand.addEventListener('click', function () { setTheaterMode(!isTheaterMode); });
    dom.btnTheaterClose.addEventListener('click', function () { setTheaterMode(false); });
    dom.btnTheaterStart.addEventListener('click', toggleStartPause);
    dom.btnTheaterReset.addEventListener('click', resetGame);
    dom.btnGameStart.addEventListener('click', toggleStartPause);
    dom.btnGameReset.addEventListener('click', resetGame);
    dom.modalReplay.addEventListener('click', function () { resetGame(); toggleStartPause(); });
    if (dom.modalGotoGss) {
      dom.modalGotoGss.addEventListener('click', function () {
        setTheaterMode(false);
        resetGame();
        callbacks.onSwitchTab('gss');
      });
    }
    dom.btnLaneUp.addEventListener('click', function () { moveLane(-1); });
    dom.btnLaneDown.addEventListener('click', function () { moveLane(1); });

    dom.btnAutoOpt.addEventListener('click', function () {
      if (state.finished) return;
      setAutoOpt(!state.autoOpt);
      EcoDrive.audio.playTone(620, 0.06, 'square', 0.04);
    });

    dom.speedSlider.addEventListener('input', function () {
      if (state.finished) return;
      setAutoOpt(false);
      state.speed = parseFloat(dom.speedSlider.value);
      updateHud();
      draw();
    });

    bindHold(dom.btnGas, 'gasHeld');
    bindHold(dom.btnBrake, 'brakeHeld');

    global.addEventListener('keydown', function (e) {
      if (callbacks.getActiveTab() !== 'game') return;
      if (e.key === 'Escape' && isTheaterMode) { setTheaterMode(false); return; }
      if (state.finished) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); moveLane(-1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); moveLane(1); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { setAutoOpt(false); state.gasHeld = true; }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { setAutoOpt(false); state.brakeHeld = true; }
      else if (e.code === 'Space') { e.preventDefault(); toggleStartPause(); }
    });

    global.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.gasHeld = false;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.brakeHeld = false;
    });
  }

  function init(options) {
    if (options) {
      callbacks.getActiveTab = options.getActiveTab || callbacks.getActiveTab;
      callbacks.onSwitchTab = options.onSwitchTab || callbacks.onSwitchTab;
    }
    cacheDom();
    initMiniCurveChart();
    bindEvents();
    EcoDrive.gameRenderer.loadAssets(function () {
      if (callbacks.getActiveTab() === 'game') draw();
    });
  }

  EcoDrive.game = {
    init: init,
    resize: resize,
    draw: draw,
    updateHud: updateHud,
    setTheaterMode: setTheaterMode
  };
})(window);
