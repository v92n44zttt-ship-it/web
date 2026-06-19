(function() {
  var form = document.getElementById("dataPoisonForm");
  var preprocessChart = echarts.init(document.getElementById("preprocessChart"));
  var anomalyChart = echarts.init(document.getElementById("anomalyChart"));
  var detectorCompareChart = echarts.init(document.getElementById("detectorCompareChart"));
  var roc2Chart = echarts.init(document.getElementById("roc2Chart"));
  var tsneChart = echarts.init(document.getElementById("tsneChart"));

  var experimentState = null;

  function getConfig() {
    var poison = parseFloat(form.elements["poison_rate"].value || "0.03");
    var anomalyCount = parseInt(form.elements["anomaly_count"].value, 10) || 30;
    var windowSize = parseInt(form.elements["window"].value, 10) || 168;
    return {
      dataset: form.elements["dataset"].value,
      model: form.elements["model"].value,
      fusion: form.elements["fusion"].value,
      poison_rate: poison,
      anomaly_count: Math.max(5, Math.min(80, anomalyCount)),
      window: Math.max(24, Math.min(720, windowSize))
    };
  }

  function buildAxis(n) {
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    return arr;
  }

  function generateLoadSeries(config) {
    var n = 200;
    var original = [];
    var processed = [];
    var cleanPrediction = [];
    var poisonedPrediction = [];
    var repairedPrediction = [];
    var anomalies = [];
    var selected = {};
    var poison = config.poison_rate;
    var count = Math.max(5, Math.min(config.anomaly_count, Math.round(n * poison * 5)));

    while (anomalies.length < count) {
      var idx = 8 + Math.floor(Math.random() * (n - 16));
      if (!selected[idx]) {
        selected[idx] = true;
        anomalies.push(idx);
      }
    }
    anomalies.sort(function(a, b) { return a - b; });

    for (var i = 0; i < n; i++) {
      var daily = Math.sin((2 * Math.PI * i) / 24);
      var weekly = Math.sin((2 * Math.PI * i) / 168);
      var base = 1000 + 280 * daily + 65 * weekly + (Math.random() * 38 - 19);
      var proc = base;
      var poisonValue = base + (Math.random() > 0.5 ? 1 : -1) * (280 + poison * 3400 + Math.random() * 180);

      if (selected[i]) {
        proc = poisonValue;
      }

      var clean = base + (Math.random() * 22 - 11);
      var poisoned = selected[i]
        ? poisonValue + (Math.random() * 120 - 60)
        : base + (Math.random() * 90 - 45) + poison * 1100 * (Math.random() - 0.5);
      var repaired = base + (Math.random() * 26 - 13);

      original.push(+base.toFixed(2));
      processed.push(+proc.toFixed(2));
      cleanPrediction.push(+clean.toFixed(2));
      poisonedPrediction.push(+poisoned.toFixed(2));
      repairedPrediction.push(+repaired.toFixed(2));
    }

    return {
      x: buildAxis(n),
      original: original,
      processed: processed,
      cleanPrediction: cleanPrediction,
      poisonedPrediction: poisonedPrediction,
      repairedPrediction: repairedPrediction,
      anomalies: anomalies,
      metrics: {
        cleanMAPE: 0.8,
        poisonedMAPE: 6.58,
        repairedMAPE: 1.0
      }
    };
  }

  function ensureState() {
    if (!experimentState) {
      experimentState = generateLoadSeries(getConfig());
    }
    return experimentState;
  }

  function setStatus(clean, poison) {
    document.getElementById("dataMetricClean").textContent = Number(clean).toFixed(2);
    document.getElementById("dataMetricPoison").textContent = Number(poison).toFixed(2);
  }

  function chartTextStyle() {
    return { color: "rgba(255,255,255,.75)", fontSize: 10 };
  }

  function gridStyle() {
    return { top: 35, left: 45, right: 18, bottom: 34 };
  }

  function renderPreprocess(animated) {
    var state = ensureState();
    var processedData = animated ? [] : state.processed;
    preprocessChart.setOption({
      color: ["#4c9bfd", "#00c853"],
      tooltip: { trigger: "axis" },
      legend: { right: 10, textStyle: chartTextStyle(), data: ["Original Data", "Processed Data"] },
      grid: gridStyle(),
      xAxis: {
        type: "category",
        data: state.x,
        name: "Time (hours)",
        axisLabel: chartTextStyle(),
        axisLine: { lineStyle: { color: "rgba(255,255,255,.2)" } }
      },
      yAxis: {
        type: "value",
        name: "Load (MW)",
        axisLabel: chartTextStyle(),
        splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } }
      },
      series: [
        { name: "Original Data", type: "line", data: state.original, smooth: false, symbol: "none" },
        { name: "Processed Data", type: "line", data: processedData, smooth: false, symbol: "none" }
      ]
    }, true);

    if (animated) {
      animateLine(preprocessChart, state.processed, function(slice) {
        preprocessChart.setOption({ series: [{}, { data: slice }] });
      }, 12, 45);
    }
  }

  function renderDetection(animated) {
    var state = ensureState();
    var anomalyPoints = state.anomalies.map(function(idx) {
      return [idx, state.processed[idx]];
    });
    var repaired = state.original.map(function(v, i) {
      if (state.anomalies.indexOf(i) >= 0) {
        return +(v + (Math.random() * 18 - 9)).toFixed(2);
      }
      return state.processed[i];
    });

    anomalyChart.setOption({
      color: ["#4c9bfd", "#ff4040", "#00c853"],
      tooltip: { trigger: "axis" },
      legend: { right: 10, textStyle: chartTextStyle(), data: ["Before Correction", "Detected Anomalies", "After Correction"] },
      grid: gridStyle(),
      xAxis: {
        type: "category",
        data: state.x,
        name: "Time (hours)",
        axisLabel: chartTextStyle(),
        axisLine: { lineStyle: { color: "rgba(255,255,255,.2)" } }
      },
      yAxis: {
        type: "value",
        name: "Load (MW)",
        axisLabel: chartTextStyle(),
        splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } }
      },
      series: [
        { name: "Before Correction", type: "line", data: state.processed, smooth: false, symbol: "none" },
        { name: "Detected Anomalies", type: "scatter", data: animated ? [] : anomalyPoints, symbolSize: 7, itemStyle: { color: "#ff4040" } },
        { name: "After Correction", type: "line", data: animated ? [] : repaired, smooth: false, symbol: "none" }
      ]
    }, true);

    renderDetectorComparison();
    renderRocCurves();

    if (animated) {
      var step = 0;
      var timer = setInterval(function() {
        step += 1;
        anomalyChart.setOption({
          series: [
            {},
            { data: anomalyPoints.slice(0, step) },
            { data: repaired.slice(0, Math.min(state.x.length, step * 8)) }
          ]
        });
        if (step >= Math.max(anomalyPoints.length, Math.ceil(state.x.length / 8))) {
          clearInterval(timer);
        }
      }, 120);
    }
  }

  function renderRepairModule() {
    var state = ensureState();
    renderDetection(true);
    renderRepairResponse(state);
  }

  function renderRepairResponse(state) {
    var before = state.poisonedPrediction.slice(0, 120);
    var after = state.repairedPrediction.slice(0, 120);
    var x = buildAxis(120);
    anomalyChart.setOption({
      color: ["#ff7043", "#4c9bfd"],
      tooltip: { trigger: "axis" },
      legend: { right: 10, textStyle: chartTextStyle(), data: ["Before Defense", "After Defense"] },
      grid: gridStyle(),
      xAxis: { type: "category", data: x, name: "Time (hours)", axisLabel: chartTextStyle() },
      yAxis: { type: "value", name: "Load (MW)", axisLabel: chartTextStyle(), splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } } },
      series: [
        { name: "Before Defense", type: "line", data: before, smooth: false, symbol: "none" },
        { name: "After Defense", type: "line", data: after, smooth: false, symbol: "none" }
      ]
    }, true);
    renderQualityBars();
  }

  function renderResult() {
    var state = ensureState();
    var x = buildAxis(100);
    var trueLoad = state.original.slice(0, 100);
    var clean = state.cleanPrediction.slice(0, 100);
    var poisoned = state.poisonedPrediction.slice(0, 100);
    var repaired = state.repairedPrediction.slice(0, 100);

    preprocessChart.setOption({
      color: ["#ffffff", "#00c853", "#ff4040", "#4c9bfd"],
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: chartTextStyle(), data: ["True Load", "Clean Data Prediction", "Poisoned Data Prediction", "Defended Data Prediction"] },
      grid: gridStyle(),
      xAxis: { type: "category", data: x, name: "Time (hours)", axisLabel: chartTextStyle() },
      yAxis: { type: "value", name: "Load (MW)", axisLabel: chartTextStyle(), splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } } },
      series: [
        { name: "True Load", type: "line", data: trueLoad, smooth: false, symbol: "none", lineStyle: { width: 2 } },
        { name: "Clean Data Prediction", type: "line", data: clean, smooth: false, symbol: "none", lineStyle: { type: "dashed" } },
        { name: "Poisoned Data Prediction", type: "line", data: poisoned, smooth: false, symbol: "none", lineStyle: { type: "dashed" } },
        { name: "Defended Data Prediction", type: "line", data: repaired, smooth: false, symbol: "none", lineStyle: { type: "dashed" } }
      ]
    }, true);

    renderErrorDistribution(state);
    setStatus(state.metrics.cleanMAPE, state.metrics.poisonedMAPE);
  }

  function renderErrorDistribution(state) {
    var cleanErr = [];
    var poisonErr = [];
    var repairedErr = [];
    for (var i = 0; i < 160; i++) {
      cleanErr.push(state.cleanPrediction[i] - state.original[i]);
      poisonErr.push(state.poisonedPrediction[i] - state.original[i]);
      repairedErr.push(state.repairedPrediction[i] - state.original[i]);
    }
    var bins = [];
    for (var b = -220; b <= 220; b += 20) bins.push(b);
    function hist(data) {
      var h = new Array(bins.length).fill(0);
      for (var i = 0; i < data.length; i++) {
        var idx = Math.floor((data[i] + 220) / 20);
        if (idx >= 0 && idx < h.length) h[idx] += 1;
      }
      return h;
    }
    anomalyChart.setOption({
      color: ["#00c853", "#ff4040", "#4c9bfd"],
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: chartTextStyle(), data: ["Clean Data", "Poisoned Data", "Defended Data"] },
      grid: gridStyle(),
      xAxis: { type: "category", data: bins, name: "Prediction Error (MW)", axisLabel: chartTextStyle() },
      yAxis: { type: "value", name: "Frequency", axisLabel: chartTextStyle(), splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } } },
      series: [
        { name: "Clean Data", type: "bar", data: hist(cleanErr), itemStyle: { opacity: 0.75 } },
        { name: "Poisoned Data", type: "bar", data: hist(poisonErr), itemStyle: { opacity: 0.72 } },
        { name: "Defended Data", type: "bar", data: hist(repairedErr), itemStyle: { opacity: 0.72 } }
      ]
    }, true);
  }

  function renderDetectorComparison() {
    detectorCompareChart.setOption({
      color: ["#ff7777", "#60d0c8", "#5fbad1"],
      tooltip: { trigger: "axis" },
      grid: { top: 30, left: 45, right: 15, bottom: 35 },
      xAxis: { type: "category", data: ["Z-Score", "Isolation\nForest", "LSTM\nAutoencoder"], axisLabel: chartTextStyle() },
      yAxis: { type: "value", min: 0, max: 100, name: "Detection Rate(%)", axisLabel: chartTextStyle(), splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } } },
      series: [{
        name: "检测率",
        type: "bar",
        barWidth: "45%",
        data: [70, 84, 76],
        label: { show: true, position: "top", color: "#fff", formatter: "{c}%" },
        itemStyle: {
          color: function(params) {
            return ["#ff7777", "#60d0c8", "#5fbad1"][params.dataIndex];
          }
        }
      }]
    }, true);
  }

  function renderQualityBars() {
    detectorCompareChart.setOption({
      color: ["#ff7777", "#60d0c8", "#5fbad1", "#4bd082"],
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: chartTextStyle(), data: ["Accuracy", "Recall", "FPR"] },
      grid: { top: 42, left: 42, right: 15, bottom: 35 },
      xAxis: { type: "category", data: ["Z-Score", "Isolation\nForest", "LSTM", "Fusion\nDecision"], axisLabel: chartTextStyle() },
      yAxis: { type: "value", min: 0, max: 100, axisLabel: chartTextStyle(), splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } } },
      series: [
        { name: "Accuracy", type: "bar", data: [88, 85, 90, 95] },
        { name: "Recall", type: "bar", data: [70, 84, 76, 96] },
        { name: "FPR", type: "bar", data: [12, 15, 10, 5] }
      ]
    }, true);
  }

  function renderRocCurves() {
    function curve(start, lift) {
      var data = [[0, 0]];
      for (var i = 1; i <= 16; i++) {
        var x = i / 16;
        var y = Math.min(1, start + Math.pow(x, 0.75) * lift + Math.random() * 0.04);
        data.push([+x.toFixed(2), +y.toFixed(2)]);
      }
      data.push([1, 1]);
      return data;
    }
    roc2Chart.setOption({
      color: ["#ff7777", "#c9a227", "#4caf50", "#999"],
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: chartTextStyle(), data: ["Z-Score(AUC=0.665)", "Isolation Forest(AUC=0.760)", "LSTM(AUC=0.703)", "Random"] },
      grid: { top: 40, left: 45, right: 18, bottom: 35 },
      xAxis: { type: "value", min: 0, max: 1, name: "False Positive Rate", axisLabel: chartTextStyle(), splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } } },
      yAxis: { type: "value", min: 0, max: 1, name: "True Positive Rate", axisLabel: chartTextStyle(), splitLine: { lineStyle: { color: "rgba(255,255,255,.08)" } } },
      series: [
        { name: "Z-Score(AUC=0.665)", type: "line", data: curve(0.12, 0.82), smooth: false, symbol: "none" },
        { name: "Isolation Forest(AUC=0.760)", type: "line", data: curve(0.22, 0.75), smooth: false, symbol: "none" },
        { name: "LSTM(AUC=0.703)", type: "line", data: curve(0.16, 0.78), smooth: false, symbol: "none" },
        { name: "Random", type: "line", data: [[0, 0], [1, 1]], smooth: false, symbol: "none", lineStyle: { type: "dashed" } }
      ]
    }, true);
  }

  function renderTsne() {
    var clean = [];
    var poison = [];
    var detected = [];
    for (var i = 0; i < 900; i++) {
      clean.push([Math.random() * 4 - 2, Math.random() * 2.8 - 1.4]);
    }
    for (var j = 0; j < 150; j++) {
      poison.push([0.2 + Math.random() * 1.2, -0.2 + Math.random() * 1.0]);
    }
    for (var k = 0; k < 120; k++) {
      detected.push([0.05 + Math.random() * 1.4, -0.3 + Math.random() * 1.1]);
    }
    tsneChart.setOption({
      backgroundColor: "rgba(0,0,0,.18)",
      tooltip: {},
      legend: { top: 0, textStyle: chartTextStyle(), data: ["Clean Samples", "Poisoned Samples", "Detected by k-NN"] },
      grid: { top: 35, left: 42, right: 15, bottom: 35 },
      xAxis: { type: "value", name: "t-SNE Dimension 1", axisLabel: chartTextStyle(), splitLine: { show: false } },
      yAxis: { type: "value", name: "t-SNE Dimension 2", axisLabel: chartTextStyle(), splitLine: { show: false } },
      series: [
        { name: "Clean Samples", type: "scatter", data: clean, symbolSize: 3, itemStyle: { color: "#2459ff", opacity: 0.45 } },
        { name: "Poisoned Samples", type: "scatter", data: poison, symbolSize: 5, itemStyle: { color: "#ff4040", opacity: 0.8 } },
        { name: "Detected by k-NN", type: "scatter", data: detected, symbolSize: 5, itemStyle: { color: "#2ecc71", opacity: 0.68 } }
      ]
    }, true);
  }

  function animateLine(chart, data, callback, stepSize, interval) {
    var idx = 0;
    var timer = setInterval(function() {
      idx += stepSize;
      callback(data.slice(0, idx));
      if (idx >= data.length) clearInterval(timer);
    }, interval);
  }

  function resetAll() {
    experimentState = generateLoadSeries(getConfig());
    renderPreprocess(false);
    renderDetection(false);
    renderDetectorComparison();
    renderRocCurves();
    renderTsne();
    setStatus(experimentState.metrics.cleanMAPE, experimentState.metrics.poisonedMAPE);
  }

  function bindEvents() {
    var slider = document.getElementById("dataPoisonRate");
    var label = document.getElementById("dataPoisonValue");
    slider.addEventListener("input", function() {
      var v = parseFloat(slider.value || "0");
      label.textContent = Math.round(v * 100) + "%";
      experimentState = null;
    });

    document.getElementById("runPreprocess").addEventListener("click", function() {
      experimentState = generateLoadSeries(getConfig());
      renderPreprocess(true);
      renderDetection(true);
      renderDetectorComparison();
      renderRocCurves();
    });
    document.getElementById("runRepair").addEventListener("click", function() {
      ensureState();
      renderRepairModule();
    });
    document.getElementById("runResult").addEventListener("click", function() {
      ensureState();
      renderResult();
      renderTsne();
    });
    document.getElementById("resetDataPoison").addEventListener("click", resetAll);

    window.addEventListener("resize", function() {
      preprocessChart.resize();
      anomalyChart.resize();
      detectorCompareChart.resize();
      roc2Chart.resize();
      tsneChart.resize();
    });
  }

  bindEvents();
  resetAll();
})();
