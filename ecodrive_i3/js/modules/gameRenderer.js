(function (global) {
  'use strict';

  const EcoDrive = (global.EcoDrive = global.EcoDrive || {});

  const SPRITE_SOURCES = {
    player: 'assets/sprite-bmw-i3.png',
    red: 'assets/sprite-traffic-red.png',
    amber: 'assets/sprite-traffic-amber.png',
    truck: 'assets/sprite-truck.png',
    battery: 'assets/sprite-battery.png'
  };

  const sprites = {};

  function loadAssets(onLoad) {
    if (typeof Image === 'undefined') return;
    Object.keys(SPRITE_SOURCES).forEach(function (key) {
      const img = new Image();
      img.onload = function () {
        if (onLoad) onLoad();
      };
      img.src = SPRITE_SOURCES[key];
      sprites[key] = img;
    });
  }

  function isReady(key) {
    const img = sprites[key];
    return !!(img && img.complete && img.naturalWidth > 0);
  }

  function getRoadGeometry(h) {
    const roadTop = h * 0.25;
    const roadHeight = h * 0.67;
    const laneH = roadHeight / 3;
    return { roadTop: roadTop, roadHeight: roadHeight, laneH: laneH };
  }

  function getZoneInfo(v) {
    if (v >= 65 && v <= 85) {
      return { text: 'Optimum', cls: 'bg-[#22c55e]/15 text-[#4ade80] border border-[#22c55e]/35', color: '#22c55e' };
    }
    if (v < 45) {
      return { text: 'Pelan (AC)', cls: 'bg-[#f59e0b]/15 text-[#fbbf24] border border-[#f59e0b]/35', color: '#f59e0b' };
    }
    if (v > 100) {
      return { text: 'Boros', cls: 'bg-[#ef4444]/15 text-[#f87171] border border-[#ef4444]/35', color: '#ef4444' };
    }
    return { text: 'Cukup Hemat', cls: 'bg-[#38bdf8]/15 text-[#7dd3fc] border border-[#38bdf8]/35', color: '#38bdf8' };
  }

  function fillRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.fill();
  }

  function drawPlayerSprite(ctx, x, y, laneH, zoneColor, blinking, state) {
    if (blinking && Math.floor(Date.now() / 75) % 2 === 0) return;

    const targetW = Math.min(92, Math.max(70, laneH * 1.18));
    const targetH = targetW * 0.504;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.carTilt || 0);

    // Subtle headlight cone
    const beam = ctx.createLinearGradient(targetW * 0.44, 0, targetW * 1.25, 0);
    beam.addColorStop(0, 'rgba(254, 243, 199, 0.24)');
    beam.addColorStop(1, 'rgba(254, 243, 199, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(targetW * 0.44, -targetH * 0.34);
    ctx.lineTo(targetW * 1.25, -targetH * 0.72);
    ctx.lineTo(targetW * 1.25, targetH * 0.72);
    ctx.lineTo(targetW * 0.44, targetH * 0.34);
    ctx.closePath();
    ctx.fill();

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    fillRoundRect(ctx, -targetW * 0.48, -targetH * 0.42 + 4, targetW * 0.96, targetH * 0.88, 12);

    // Subtle optimum ring glow when in optimum zone
    if (zoneColor === '#22c55e' && state.running) {
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, targetW * 0.56, targetH * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isReady('player')) {
      ctx.drawImage(sprites.player, -targetW / 2, -targetH / 2, targetW, targetH);
    } else {
      ctx.fillStyle = '#e2e8f0';
      fillRoundRect(ctx, -targetW / 2, -targetH / 2, targetW, targetH, 9);
    }

    // Brake light glow when braking
    if (state.brakeHeld) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.beginPath();
      ctx.arc(-targetW * 0.47, -targetH * 0.28, 4, 0, Math.PI * 2);
      ctx.arc(-targetW * 0.47, targetH * 0.28, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawTrafficSprite(ctx, ob, laneCenterY, laneH) {
    const isTruck = ob.type === 'truck';
    const targetW = isTruck
      ? Math.min(116, Math.max(88, laneH * 1.48))
      : Math.min(86, Math.max(66, laneH * 1.1));
    const ratio = isTruck ? 0.404 : (ob.type === 'red' ? 0.456 : 0.532);
    const targetH = targetW * ratio;

    ctx.save();
    ctx.translate(ob.x, laneCenterY);

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    fillRoundRect(ctx, -targetW * 0.47, -targetH * 0.42 + 4, targetW * 0.94, targetH * 0.88, isTruck ? 6 : 11);

    if (isReady(ob.type)) {
      ctx.drawImage(sprites[ob.type], -targetW / 2, -targetH / 2, targetW, targetH);
    } else {
      ctx.fillStyle = isTruck ? '#cbd5e1' : (ob.type === 'red' ? '#dc2626' : '#f59e0b');
      fillRoundRect(ctx, -targetW / 2, -targetH / 2, targetW, targetH, 8);
    }

    ctx.restore();
  }

  function drawPickupSprite(ctx, p, laneCenterY) {
    const bob = Math.sin(Date.now() * 0.008) * 3;
    ctx.save();
    ctx.translate(p.x, laneCenterY + bob);

    ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();

    if (isReady('battery')) {
      ctx.drawImage(sprites.battery, -11, -18, 22, 36);
    } else {
      ctx.fillStyle = '#22c55e';
      fillRoundRect(ctx, -10, -14, 20, 28, 5);
    }

    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGameFrame(ctx, w, h, state) {
    const geom = getRoadGeometry(h);

    ctx.save();
    if (state.shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    }

    // 1. Warm Golden-Hour Coastal Horizon (matching Splash Screen art)
    const sky = ctx.createLinearGradient(0, 0, 0, geom.roadTop);
    sky.addColorStop(0, '#3a4664');
    sky.addColorStop(0.55, '#a86b5c');
    sky.addColorStop(1, '#e8a87c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, geom.roadTop);

    // Warm sun low on the horizon
    const sunX = w * 0.82;
    const sunY = geom.roadTop - 2;
    const sunR = Math.min(28, geom.roadTop * 0.62);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, Math.PI, 0);
    ctx.fill();

    // Distant coastal hills silhouette
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(0, geom.roadTop);
    const hillShift = (state.roadOffset * 0.08) % 140;
    for (let hx = -140; hx <= w + 140; hx += 70) {
      const xPos = hx - hillShift;
      const peak = 11 + ((Math.abs(Math.round(hx / 70)) * 7) % 15);
      ctx.quadraticCurveTo(xPos + 35, geom.roadTop - peak, xPos + 70, geom.roadTop);
    }
    ctx.lineTo(w, geom.roadTop);
    ctx.closePath();
    ctx.fill();

    // 2. Clean Slate Asphalt Highway
    ctx.fillStyle = '#2b3342';
    ctx.fillRect(0, geom.roadTop, w, geom.roadHeight);

    // Subtle top & bottom road shoulders
    const bottomY = geom.roadTop + geom.roadHeight;
    ctx.fillStyle = '#1b2230';
    ctx.fillRect(0, bottomY, w, h - bottomY);

    // Crisp coastal stone/guardrail edge lines
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, geom.roadTop, w, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, bottomY - 3, w, 3);

    // Clean white dashed lane markings
    ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
    const dashGap = 68;
    const shift = state.roadOffset % dashGap;
    for (let l = 1; l <= 2; l++) {
      const ly = geom.roadTop + geom.laneH * l;
      for (let dx = -shift; dx < w + dashGap; dx += dashGap) {
        fillRoundRect(ctx, dx, ly - 1.5, 30, 3, 1.5);
      }
    }

    // Checkered Finish Line approaching 15 km
    const distLeft = 15.0 - state.distance;
    if (distLeft <= 0.4) {
      const finishX = Math.max(72, Math.round(w * 0.17)) + distLeft * (w * 2.2);
      if (finishX < w + 30) {
        const sq = 10;
        const rows = Math.ceil(geom.roadHeight / sq);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < 2; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#1e293b';
            ctx.fillRect(finishX + c * sq, geom.roadTop + r * sq, sq, Math.min(sq, geom.roadHeight - r * sq));
          }
        }
      }
    }

    // Battery Pickups
    state.pickups.forEach(function (p) {
      drawPickupSprite(ctx, p, geom.roadTop + geom.laneH * (p.lane + 0.5));
    });

    // Traffic Cars
    state.obstacles.forEach(function (ob) {
      drawTrafficSprite(ctx, ob, geom.roadTop + geom.laneH * (ob.lane + 0.5), geom.laneH);
    });

    // Player BMW i3
    const playerX = Math.max(72, Math.round(w * 0.17));
    const playerY = geom.roadTop + geom.laneH * (state.laneY + 0.5);
    const zone = getZoneInfo(state.speed);
    drawPlayerSprite(ctx, playerX, playerY, geom.laneH, zone.color, state.invulnTimer > 0, state);

    // Subtle Particles
    drawParticles(ctx, state.particles);

    // Floating Hit / Pickup Text
    if (state.hitTextTimer > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.fillText(state.hitText, playerX - 24, playerY - 29);
      ctx.fillStyle = state.hitColor;
      ctx.fillText(state.hitText, playerX - 25, playerY - 30);
    }

    // Minimalist Top-Left Status Badge
    const label = state.running
      ? state.speed.toFixed(0) + ' km/h · Tap/geser jalur'
      : 'Tap jalan atau tekan Mulai';
    ctx.fillStyle = 'rgba(16, 20, 28, 0.78)';
    fillRoundRect(ctx, 10, 8, 178, 22, 6);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillText(label, 18, 23);

    // Minimalist Progress Bar on Bottom Shoulder
    const barY = bottomY + Math.max(5, Math.floor((h - bottomY - 4) / 2));
    const barW = w - 24;
    ctx.fillStyle = '#2a3447';
    fillRoundRect(ctx, 12, barY, barW, 4, 2);
    const progW = Math.max(4, Math.min(barW, (state.distance / 15.0) * barW));
    ctx.fillStyle = zone.color;
    fillRoundRect(ctx, 12, barY, progW, 4, 2);

    ctx.restore();
  }

  EcoDrive.gameRenderer = {
    loadAssets: loadAssets,
    getRoadGeometry: getRoadGeometry,
    getZoneInfo: getZoneInfo,
    drawGameFrame: drawGameFrame
  };
})(window);
