(function (global) {
  'use strict';

  const EcoDrive = (global.EcoDrive = global.EcoDrive || {});

  const MODELS = {
    1: {
      name: 'Linear (Orde 1)',
      coeffs: [-0.6869414897910613, 239.49616449994167],
      rmse: 136.1382
    },
    2: {
      name: 'Polinomial Orde 2',
      coeffs: [0.02650081917816647, -3.9762564703612595, 326.93731577576995],
      rmse: 134.9868
    },
    3: {
      name: 'Polinomial Orde 3',
      coeffs: [6.657802336792798e-05, 0.013096543261054592, -3.1833833539082983, 313.3663968533827],
      rmse: 134.9814
    },
    4: {
      name: 'Polinomial Orde 4',
      coeffs: [-2.066068447228396e-06, 0.0006230671989912406, -0.03827479761336503, -1.2780734954264032, 289.75539413329346],
      rmse: 134.9776
    }
  };

  const OPT_X = 74.868141;
  const OPT_Y = 176.0884;
  const GOLDEN_R = (Math.sqrt(5) - 1) / 2;

  const CHART_THEME = {
    gridColor: 'rgba(148, 163, 184, 0.14)',
    tickColor: '#94a3b8'
  };

  function evalPoly(coeffs, x) {
    let acc = 0;
    for (let i = 0; i < coeffs.length; i++) {
      acc = acc * x + coeffs[i];
    }
    return acc;
  }

  function evalOptModel(v) {
    return evalPoly(MODELS[4].coeffs, v);
  }

  function getOptCurveSamples(minV, maxV, step) {
    const samples = [];
    for (let v = minV; v <= maxV; v += step) {
      samples.push({ x: v, y: evalOptModel(v) });
    }
    return samples;
  }

  EcoDrive.regression = {
    MODELS: MODELS,
    OPT_X: OPT_X,
    OPT_Y: OPT_Y,
    GOLDEN_R: GOLDEN_R,
    CHART_THEME: CHART_THEME,
    evalPoly: evalPoly,
    evalOptModel: evalOptModel,
    getOptCurveSamples: getOptCurveSamples
  };
})(window);
