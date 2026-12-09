(function (global) {
  'use strict';

  const EcoDrive = (global.EcoDrive = global.EcoDrive || {});

  const gssState = {
    a: 10.0,
    b: 125.0,
    tol: 0.001,
    iter: 0,
    score: 0,
    converged: false,
    history: []
  };

  let gssChart = null;
  let dom = {};

  function cacheDom() {
    dom = {
      canvas: document.getElementById('gssChart'),
      iterNum: document.getElementById('gss-iter-num'),
      errVal: document.getElementById('gss-err-val'),
      intervalText: document.getElementById('gss-interval-text'),
      dVal: document.getElementById('gss-d-val'),
      x1Val: document.getElementById('gss-x1-val'),
      x2Val: document.getElementById('gss-x2-val'),
      fx1Val: document.getElementById('gss-fx1-val'),
      fx2Val: document.getElementById('gss-fx2-val'),
      score: document.getElementById('gss-score'),
      tbody: document.getElementById('gss-table-body'),
      convCard: document.getElementById('gss-converged-card'),
      finalX: document.getElementById('gss-final-x'),
      finalY: document.getElementById('gss-final-y'),
      feedbackBox: document.getElementById('gss-feedback-box'),
      btnCutLeft: document.getElementById('btn-cut-left'),
      btnCutRight: document.getElementById('btn-cut-right'),
      btnAuto1: document.getElementById('btn-gss-auto1'),
      btnRunAll: document.getElementById('btn-gss-runall'),
      btnReset: document.getElementById('btn-gss-reset')
    };
  }

  function initChart() {
    const reg = EcoDrive.regression;
    const curveSampleY4 = reg.getOptCurveSamples(10, 125, 2.5);

    gssChart = new Chart(dom.canvas, {
      type: 'scatter',
      data: {
        datasets: [
          { label: 'Kurva Orde 4', data: curveSampleY4, showLine: true, borderColor: '#64748b', borderWidth: 2, pointRadius: 0 },
          { label: 'Interval [a, b]', data: [], showLine: true, borderColor: '#38bdf8', backgroundColor: 'rgba(56,189,248,0.14)', fill: true, borderWidth: 3, pointRadius: 0 },
          { label: 'x1 (Kiri)', data: [], backgroundColor: '#38bdf8', borderColor: '#ffffff', borderWidth: 2, pointRadius: 6.5 },
          { label: 'x2 (Kanan)', data: [], backgroundColor: '#22c55e', borderColor: '#ffffff', borderWidth: 2, pointRadius: 6.5 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#cbd5e1', boxWidth: 10, font: { size: 10 } } } },
        scales: {
          x: {
            type: 'linear',
            min: 10,
            max: 125,
            grid: { color: reg.CHART_THEME.gridColor },
            ticks: { color: reg.CHART_THEME.tickColor },
            title: { display: true, text: 'Kecepatan (km/h)', color: reg.CHART_THEME.tickColor }
          },
          y: {
            min: 160,
            max: 300,
            grid: { color: reg.CHART_THEME.gridColor },
            ticks: { color: reg.CHART_THEME.tickColor },
            title: { display: true, text: 'Energi (Wh/km)', color: reg.CHART_THEME.tickColor }
          }
        }
      }
    });
  }

  function computeStep() {
    const reg = EcoDrive.regression;
    const d = reg.GOLDEN_R * (gssState.b - gssState.a);
    const x1 = gssState.b - d;
    const x2 = gssState.a + d;
    return {
      d: d,
      x1: x1,
      x2: x2,
      fx1: reg.evalOptModel(x1),
      fx2: reg.evalOptModel(x2),
      err: gssState.b - gssState.a
    };
  }

  function updateChart() {
    const st = computeStep();
    const activeCurve = [];
    for (let i = 0; i <= 24; i++) {
      const vx = gssState.a + ((gssState.b - gssState.a) * i) / 24;
      activeCurve.push({ x: vx, y: EcoDrive.regression.evalOptModel(vx) });
    }
    gssChart.data.datasets[1].data = activeCurve;
    gssChart.data.datasets[2].data = [{ x: st.x1, y: st.fx1 }];
    gssChart.data.datasets[3].data = [{ x: st.x2, y: st.fx2 }];
    gssChart.update();
  }

  function render() {
    const st = computeStep();
    dom.iterNum.textContent = gssState.converged ? gssState.iter : gssState.iter + 1;
    dom.errVal.textContent = st.err.toFixed(4);
    dom.intervalText.textContent = '[' + gssState.a.toFixed(4) + ', ' + gssState.b.toFixed(4) + ']';
    dom.dVal.textContent = st.d.toFixed(4);
    dom.x1Val.textContent = st.x1.toFixed(2) + ' km/h';
    dom.x2Val.textContent = st.x2.toFixed(2) + ' km/h';
    dom.fx1Val.textContent = st.fx1.toFixed(2);
    dom.fx2Val.textContent = st.fx2.toFixed(2);
    dom.score.textContent = gssState.score;

    if (gssState.history.length === 0) {
      dom.tbody.innerHTML = '<tr><td colspan="9" class="px-3 py-3 text-center text-slate-400 font-sans">Belum ada iterasi.</td></tr>';
    } else {
      dom.tbody.innerHTML = gssState.history.map(function (r) {
        return '<tr><td class="px-2.5 py-1.5 font-semibold text-[#f59e0b]">' + r.k + '</td>' +
          '<td class="px-2.5 py-1.5">' + r.a.toFixed(3) + '</td>' +
          '<td class="px-2.5 py-1.5">' + r.b.toFixed(3) + '</td>' +
          '<td class="px-2.5 py-1.5">' + r.x1.toFixed(3) + '</td>' +
          '<td class="px-2.5 py-1.5">' + r.x2.toFixed(3) + '</td>' +
          '<td class="px-2.5 py-1.5">' + r.fx1.toFixed(2) + '</td>' +
          '<td class="px-2.5 py-1.5">' + r.fx2.toFixed(2) + '</td>' +
          '<td class="px-2.5 py-1.5">' + r.err.toFixed(4) + '</td>' +
          '<td class="px-2.5 py-1.5 font-sans font-semibold text-[#38bdf8]">' + r.decision + '</td></tr>';
      }).join('');
    }

    if (gssState.converged) {
      const xOpt = (gssState.a + gssState.b) / 2;
      dom.finalX.textContent = xOpt.toFixed(4) + ' km/h';
      dom.finalY.textContent = EcoDrive.regression.evalOptModel(xOpt).toFixed(2) + ' Wh/km';
      dom.convCard.classList.remove('hidden');
      dom.btnCutLeft.disabled = true;
      dom.btnCutRight.disabled = true;
    } else {
      dom.convCard.classList.add('hidden');
      dom.btnCutLeft.disabled = false;
      dom.btnCutRight.disabled = false;
    }
    updateChart();
  }

  function step(choice, isAuto) {
    if (gssState.converged) return;
    const st = computeStep();
    const correct = st.fx1 < st.fx2 ? 'right' : 'left';

    if (!isAuto && choice !== correct) {
      EcoDrive.audio.playCrash();
      dom.feedbackBox.className = 'rounded-lg p-2.5 text-xs bg-[#ef4444]/15 border border-[#ef4444]/40 text-[#fca5a5]';
      dom.feedbackBox.textContent = 'Salah — buang sisi yang f(x)-nya lebih besar.';
      return;
    }

    if (!isAuto) {
      gssState.score += 10;
      EcoDrive.audio.playTone(620, 0.07, 'square', 0.05);
    }

    gssState.iter += 1;
    const decision = correct === 'right' ? 'Buang Kanan' : 'Buang Kiri';
    gssState.history.unshift({
      k: gssState.iter,
      a: gssState.a,
      b: gssState.b,
      x1: st.x1,
      x2: st.x2,
      fx1: st.fx1,
      fx2: st.fx2,
      err: st.err,
      decision: decision
    });

    if (correct === 'right') gssState.b = st.x2;
    else gssState.a = st.x1;

    if (gssState.b - gssState.a <= gssState.tol) {
      gssState.converged = true;
      EcoDrive.audio.playWin();
    }
    dom.feedbackBox.className = 'rounded-lg p-2.5 text-xs bg-[#22c55e]/15 border border-[#22c55e]/40 text-[#86efac]';
    dom.feedbackBox.textContent = decision + ' → [' + gssState.a.toFixed(2) + ', ' + gssState.b.toFixed(2) + ']';
    render();
  }

  function reset() {
    gssState.a = 10.0;
    gssState.b = 125.0;
    gssState.iter = 0;
    gssState.score = 0;
    gssState.converged = false;
    gssState.history = [];
    dom.feedbackBox.className = 'rounded-lg p-2.5 text-xs bg-[#1f2736] border border-[#2a3447] text-slate-300';
    dom.feedbackBox.textContent = 'Pilih sisi yang lebih boros untuk dibuang.';
    render();
  }

  function bindEvents() {
    dom.btnCutLeft.addEventListener('click', function () { step('left', false); });
    dom.btnCutRight.addEventListener('click', function () { step('right', false); });
    dom.btnAuto1.addEventListener('click', function () {
      if (gssState.converged) return;
      const st = computeStep();
      step(st.fx1 < st.fx2 ? 'right' : 'left', true);
    });
    dom.btnRunAll.addEventListener('click', function () {
      let guard = 0;
      while (!gssState.converged && guard < 40) {
        const st = computeStep();
        step(st.fx1 < st.fx2 ? 'right' : 'left', true);
        guard++;
      }
    });
    dom.btnReset.addEventListener('click', reset);
  }

  function resize() {
    if (gssChart) gssChart.resize();
  }

  function init() {
    cacheDom();
    initChart();
    bindEvents();
  }

  EcoDrive.gss = {
    init: init,
    render: render,
    resize: resize,
    updateChart: updateChart
  };
})(window);

