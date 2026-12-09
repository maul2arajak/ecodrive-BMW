(function (global) {
  'use strict';

  const EcoDrive = (global.EcoDrive = global.EcoDrive || {});

  let selectedOrder = 4;
  let labChart = null;
  let dom = {};

  function cacheDom() {
    dom = {
      canvas: document.getElementById('labChart'),
      modelTitle: document.getElementById('lab-model-title'),
      rmseVal: document.getElementById('lab-rmse-val'),
      equationText: document.getElementById('lab-equation-text'),
      slider: document.getElementById('calc-v-slider'),
      vVal: document.getElementById('calc-v-val'),
      yOut: document.getElementById('calc-y-out'),
      rangeOut: document.getElementById('calc-range-out'),
      termsList: document.getElementById('calc-terms-list'),
      btnSnapOpt: document.getElementById('calc-snap-opt')
    };
  }

  function initChart() {
    const reg = EcoDrive.regression;
    const scatterPoints = EcoDrive.DATASET_1000.map(function (pt) {
      return { x: pt[0], y: pt[1] };
    });

    labChart = new Chart(dom.canvas, {
      type: 'scatter',
      data: {
        datasets: [
          { label: '1.000 Data BMW i3', data: scatterPoints, backgroundColor: 'rgba(148,163,184,0.34)', pointRadius: 2.2 },
          { label: 'Kurva Regresi', data: [], showLine: true, borderColor: '#38bdf8', borderWidth: 3, pointRadius: 0 },
          { label: 'Titik Uji', data: [], backgroundColor: '#f59e0b', borderColor: '#ffffff', borderWidth: 2, pointRadius: 6.5 }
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
            max: 130,
            grid: { color: reg.CHART_THEME.gridColor },
            ticks: { color: reg.CHART_THEME.tickColor },
            title: { display: true, text: 'Kecepatan X (km/h)', color: reg.CHART_THEME.tickColor }
          },
          y: {
            min: 40,
            max: 660,
            grid: { color: reg.CHART_THEME.gridColor },
            ticks: { color: reg.CHART_THEME.tickColor },
            title: { display: true, text: 'Energi Y (Wh/km)', color: reg.CHART_THEME.tickColor }
          }
        }
      }
    });
  }

  function formatEq(deg, coeffs) {
    const parts = [];
    for (let i = 0; i < coeffs.length; i++) {
      const p = deg - i;
      const c = coeffs[i];
      const sign = i === 0 ? (c < 0 ? '-' : '') : (c < 0 ? ' - ' : ' + ');
      const absC = Math.abs(c);
      const numStr = absC < 0.001 ? absC.toExponential(3) : absC.toFixed(4);
      parts.push(sign + numStr + (p === 0 ? '' : (p === 1 ? '·v' : '·v^' + p)));
    }
    return 'E(v) = ' + parts.join('');
  }

  function updateCalculator() {
    const reg = EcoDrive.regression;
    const v = parseFloat(dom.slider.value);
    const model = reg.MODELS[selectedOrder];
    const y = reg.evalPoly(model.coeffs, v);

    dom.vVal.textContent = v.toFixed(2);
    dom.yOut.textContent = y.toFixed(2);
    dom.rangeOut.textContent = (y > 1 ? 42200 / y : 0).toFixed(1);

    const rows = [];
    for (let i = 0; i < model.coeffs.length; i++) {
      const p = selectedOrder - i;
      const val = model.coeffs[i] * Math.pow(v, p);
      rows.push(
        '<div class="flex justify-between">' +
        '<span class="text-slate-400">' + (p === 0 ? 'c0' : 'v^' + p) + '</span>' +
        '<span class="' + (val >= 0 ? 'text-[#22c55e]' : 'text-[#f59e0b]') + '">' +
        (val >= 0 ? '+' : '') + val.toFixed(2) +
        '</span></div>'
      );
    }
    rows.push(
      '<div class="flex justify-between border-t border-[#2a3447] pt-1 mt-1 font-bold text-[#38bdf8]">' +
      '<span>Total</span><span>' + y.toFixed(2) + ' Wh/km</span></div>'
    );
    dom.termsList.innerHTML = rows.join('');

    labChart.data.datasets[2].data = [{ x: v, y: y }];
    labChart.update('none');
  }

  function updateChart() {
    const reg = EcoDrive.regression;
    const model = reg.MODELS[selectedOrder];
    const curve = [];
    for (let v = 10; v <= 128; v += 2) {
      curve.push({ x: v, y: reg.evalPoly(model.coeffs, v) });
    }
    labChart.data.datasets[1].data = curve;
    dom.modelTitle.textContent = model.name;
    dom.rmseVal.textContent = model.rmse.toFixed(4);
    dom.equationText.textContent = formatEq(selectedOrder, model.coeffs);
    updateCalculator();
    labChart.update();
  }

  function bindEvents() {
    [1, 2, 3, 4].forEach(function (deg) {
      document.getElementById('ord-' + deg).addEventListener('click', function () {
        selectedOrder = deg;
        [1, 2, 3, 4].forEach(function (d) {
          document.getElementById('ord-' + d).classList.toggle('active', d === deg);
        });
        EcoDrive.audio.playTone(440 + deg * 50, 0.05, 'square', 0.04);
        updateChart();
      });
    });

    dom.slider.addEventListener('input', updateCalculator);
    dom.btnSnapOpt.addEventListener('click', function () {
      dom.slider.value = EcoDrive.regression.OPT_X.toFixed(2);
      updateCalculator();
      EcoDrive.audio.playTone(660, 0.06, 'square', 0.05);
    });
  }

  function resize() {
    if (labChart) labChart.resize();
  }

  function init() {
    cacheDom();
    initChart();
    bindEvents();
  }

  EcoDrive.lab = {
    init: init,
    resize: resize,
    updateChart: updateChart
  };
})(window);

