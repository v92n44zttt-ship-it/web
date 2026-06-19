(function() {
  var trainChart = echarts.init(document.getElementById("modelTrainChart"));
  var detectChart = echarts.init(document.getElementById("modelDetectChart"));
  var stateChart = echarts.init(document.getElementById("modelStateChart"));
  var detectorBarChart = echarts.init(document.getElementById("detectorBarChart"));
  var repairFlowChart = echarts.init(document.getElementById("rocChart"));
  var resultChart = echarts.init(document.getElementById("fprChart"));

  function buildEpochs(n) {
    var arr = [];
    for (var i = 1; i <= n; i++) arr.push(i);
    return arr;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function getReductionGain(reduction) {
    if (reduction === "pca") return 0.82;
    if (reduction === "gcn") return 0.9;
    return 1;
  }

  function getRepairGain(strategy) {
    if (strategy === "adv-retrain") return 0.88;
    if (strategy === "physics-repair") return 0.94;
    return 1;
  }

  function simulateModelPoison(config) {
    var epochs = config.epochs;
    var poison = config.poison_rate;
    var reductionGain = getReductionGain(config.reduction);
    var repairGain = getRepairGain(config.repair_strategy);

    var time = [];
    var actual = [];
    var poisonedPred = [];
    var repairedPred = [];
    var detect = [];
    var anomalyScore = [];
    var mapeCurve = [];

    var baseMAPE = 0.85;
    var attackedMAPE = 1.8 + poison * 18 + (Math.random() * 0.5 - 0.25);
    var repairedMAPE = clamp((0.75 + poison * 2.2) / repairGain, 0.65, 1.1 + poison * 1.5);
    var finalDetect = clamp(86 + reductionGain * 7 + repairGain * 4 - poison * 10 + Math.random() * 3, 75, 99);
    var finalScore = clamp(0.5 + poison * 1.1 + Math.random() * 0.08, 0.45, 0.98);

    for (var i = 0; i < 200; i++) {
      var trend = i * 0.035;
      var seasonal = 9 * Math.sin((2 * Math.PI * i) / 50);
      var shortWave = 2.2 * Math.sin((2 * Math.PI * i) / 12);
      var noise = Math.random() * 3 - 1.5;
      var real = 44 + trend + seasonal + shortWave + noise;
      var attackBias = poison * 18 + 2.5 * Math.sin((2 * Math.PI * i) / 36);
      var repairNoise = (Math.random() * 1.8 - 0.9) + poison * 3;

      time.push(i + 1);
      actual.push(+real.toFixed(2));
      poisonedPred.push(+(real - attackBias + Math.random() * 4 - 2).toFixed(2));
      repairedPred.push(+(real + repairNoise).toFixed(2));
    }

    for (var j = 0; j < epochs; j++) {
      var prog = (j + 1) / epochs;
      var detectionBase = 55 + (finalDetect - 55) * (1 - Math.exp(-3 * prog));
      var scoreBase = finalScore * (1 - Math.exp(-4 * prog));
      var mapeBase = attackedMAPE - (attackedMAPE - repairedMAPE) * prog;

      detect.push(+clamp(detectionBase + Math.random() * 3 - 1.5, 30, 99).toFixed(2));
      anomalyScore.push(+clamp(scoreBase + Math.random() * 0.04 - 0.02, 0, 1).toFixed(3));
      mapeCurve.push(+clamp(mapeBase + Math.random() * 0.2 - 0.1, 0.3, 20).toFixed(2));
    }

    var lstmBranch = clamp(78 + reductionGain * 8 - poison * 8 + Math.random() * 4, 60, 98);
    var xgbBranch = clamp(80 + reductionGain * 8 - poison * 7 + Math.random() * 4, 60, 98);
    var iforestBranch = clamp(82 + repairGain * 7 - poison * 9 + Math.random() * 4, 60, 98);
    var markovFusion = clamp((lstmBranch + xgbBranch + iforestBranch) / 3 + 5, 70, 99);

    return {
      time: time,
      actual: actual,
      poisonedPred: poisonedPred,
      repairedPred: repairedPred,
      detect: detect,
      anomalyScore: anomalyScore,
      mapeCurve: mapeCurve,
      summary: {
        detect: finalDetect,
        mape: repairedMAPE,
        attackedMAPE: attackedMAPE,
        baseMAPE: baseMAPE,
        anomalyScore: finalScore,
        lstmBranch: lstmBranch,
        xgbBranch: xgbBranch,
        iforestBranch: iforestBranch,
        markovFusion: markovFusion
      }
    };
  }

  function renderFeatureChart(result) {
    trainChart.setOption({
      tooltip: { trigger: "axis" },
      legend: {
        top: 0,
        textStyle: { color: "#e6f7ff" },
        data: ["实际负荷", "投毒预测", "修复后预测"]
      },
      grid: { left: "3%", right: "4%", bottom: "4%", top: "18%", containLabel: true },
      xAxis: {
        type: "category",
        data: result.time,
        name: "时间片",
        axisLabel: { color: "rgba(255,255,255,.65)" },
        axisLine: { lineStyle: { color: "rgba(255,255,255,.2)" } }
      },
      yAxis: {
        type: "value",
        name: "负荷值",
        axisLabel: { color: "rgba(255,255,255,.65)" },
        splitLine: { lineStyle: { color: "rgba(255,255,255,.1)" } }
      },
      series: [
        { name: "实际负荷", type: "line", data: result.actual, smooth: false, lineStyle: { color: "#4c9bfd" }, symbolSize: 0 },
        { name: "投毒预测", type: "line", data: result.poisonedPred, smooth: false, lineStyle: { color: "#ff7043" }, symbolSize: 0 },
        { name: "修复后预测", type: "line", data: result.repairedPred, smooth: false, lineStyle: { color: "#00c853" }, symbolSize: 0 }
      ]
    });
  }

  function renderCharts(result, config) {
    var epochs = buildEpochs(config.epochs);
    var s = result.summary;

    renderFeatureChart(result);

    detectChart.setOption({
      tooltip: { trigger: "axis" },
      legend: { textStyle: { color: "#e6f7ff" }, data: ["参数篡改识别率", "异常得分", "修复后 MAPE"] },
      grid: { left: "3%", right: "4%", bottom: "4%", top: "20%", containLabel: true },
      xAxis: { type: "category", data: epochs, name: "检测轮次", axisLabel: { color: "rgba(255,255,255,.65)" } },
      yAxis: [
        { type: "value", name: "识别率/MAPE", min: 0, max: 100, axisLabel: { color: "rgba(255,255,255,.65)" } },
        { type: "value", name: "异常得分", min: 0, max: 1, axisLabel: { color: "rgba(255,255,255,.65)" } }
      ],
      series: [
        { name: "参数篡改识别率", type: "line", data: result.detect, smooth: false, lineStyle: { color: "#4c9bfd" } },
        { name: "异常得分", type: "line", yAxisIndex: 1, data: result.anomalyScore, smooth: false, lineStyle: { color: "#ff7043" } },
        { name: "修复后 MAPE", type: "line", data: result.mapeCurve, smooth: false, lineStyle: { color: "#00c853" } }
      ]
    });

    stateChart.setOption({
      tooltip: { trigger: "axis" },
      legend: { textStyle: { color: "#e6f7ff" }, data: ["状态概率"] },
      grid: { left: "5%", right: "5%", bottom: "7%", top: "14%", containLabel: true },
      xAxis: { type: "category", data: ["正常", "参数漂移", "篡改跳变", "修复可信"], axisLabel: { color: "rgba(255,255,255,.7)" } },
      yAxis: { type: "value", name: "Markov 状态概率(%)", min: 0, max: 100, axisLabel: { color: "rgba(255,255,255,.7)" } },
      series: [
        {
          name: "状态概率",
          type: "bar",
          data: [
            clamp(72 - config.poison_rate * 60, 25, 90).toFixed(1),
            clamp(12 + config.poison_rate * 45, 8, 50).toFixed(1),
            clamp(6 + config.poison_rate * 55, 3, 45).toFixed(1),
            clamp(82 + getRepairGain(config.repair_strategy) * 8 - config.poison_rate * 18, 60, 98).toFixed(1)
          ],
          itemStyle: { color: "#00c1de" }
        }
      ]
    });

    detectorBarChart.setOption({
      tooltip: { trigger: "axis" },
      grid: { left: "3%", right: "4%", bottom: "4%", top: "12%", containLabel: true },
      xAxis: { type: "category", data: ["LSTM-XGBoost", "改进孤立森林", "Markov 融合", "Ours"], axisLabel: { color: "rgba(255,255,255,.65)", interval: 0, rotate: 15 } },
      yAxis: { type: "value", name: "识别率(%)", min: 0, max: 100, axisLabel: { color: "rgba(255,255,255,.65)" } },
      series: [
        {
          name: "识别率",
          type: "bar",
          data: [s.lstmBranch, s.iforestBranch, s.markovFusion, s.detect],
          itemStyle: { color: "#4c9bfd" }
        }
      ]
    });

    repairFlowChart.setOption({
      tooltip: { trigger: "axis" },
      legend: { textStyle: { color: "#e6f7ff" }, data: ["模型错误率", "参数修复率"] },
      grid: { left: "3%", right: "4%", bottom: "4%", top: "18%", containLabel: true },
      xAxis: { type: "category", data: ["原始模型", "注入篡改", "抗篡改训练", "参数修复", "效果验证"], axisLabel: { color: "rgba(255,255,255,.65)", interval: 0 } },
      yAxis: { type: "value", name: "比例(%)", min: 0, max: 100, axisLabel: { color: "rgba(255,255,255,.65)" } },
      series: [
        { name: "模型错误率", type: "line", data: [8, 28 + config.poison_rate * 80, 18, 10, 7], smooth: false, lineStyle: { color: "#ff7043" } },
        { name: "参数修复率", type: "line", data: [0, 12, 58, 86, 94], smooth: false, lineStyle: { color: "#00c853" } }
      ]
    });

    resultChart.setOption({
      tooltip: { trigger: "axis" },
      legend: { textStyle: { color: "#e6f7ff" }, data: ["MAPE(%)", "识别率(%)"] },
      grid: { left: "3%", right: "4%", bottom: "4%", top: "18%", containLabel: true },
      xAxis: { type: "category", data: ["无攻击", "模型投毒", "Fang", "MPAF", "Ours"], axisLabel: { color: "rgba(255,255,255,.65)" } },
      yAxis: [
        { type: "value", name: "MAPE(%)", min: 0, max: Math.max(12, s.attackedMAPE + 2), axisLabel: { color: "rgba(255,255,255,.65)" } },
        { type: "value", name: "识别率(%)", min: 0, max: 100, axisLabel: { color: "rgba(255,255,255,.65)" } }
      ],
      series: [
        { name: "MAPE(%)", type: "bar", data: [s.baseMAPE, s.attackedMAPE, s.attackedMAPE * 0.62, s.attackedMAPE * 0.48, s.mape], itemStyle: { color: "#ffb74d" } },
        { name: "识别率(%)", type: "line", yAxisIndex: 1, data: [0, 35, 72, 84, s.detect], smooth: false, lineStyle: { color: "#4c9bfd" } }
      ]
    });

    document.getElementById("modelMetricAcc").textContent = s.detect.toFixed(2);
    document.getElementById("modelMetricMAPE").textContent = s.mape.toFixed(2);
  }

  function getConfigFromForm() {
    var form = document.getElementById("modelPoisonForm");
    var epochs = parseInt(form.elements["epochs"].value, 10) || 30;
    var poison = parseFloat(form.elements["poison_rate"].value || "0.1");
    if (epochs < 5) epochs = 5;
    if (epochs > 100) epochs = 100;
    return {
      epochs: epochs,
      poison_rate: poison,
      reduction: form.elements["reduction"] ? form.elements["reduction"].value : "transformer",
      repair_strategy: form.elements["repair_strategy"] ? form.elements["repair_strategy"].value : "markov-iforest"
    };
  }

  function bindEvents() {
    var slider = document.getElementById("modelPoisonRate");
    var label = document.getElementById("modelPoisonValue");
    slider.addEventListener("input", function() {
      var v = parseFloat(slider.value || "0");
      label.textContent = Math.round(v * 100) + "%";
    });

    var startBtn = document.getElementById("modelPoisonStart");
    var stopBtn = document.getElementById("modelPoisonStop");
    var timer = null;

    function stopSim() {
      if (timer) clearInterval(timer);
      timer = null;
      startBtn.disabled = false;
      stopBtn.disabled = true;
    }

    stopBtn.addEventListener("click", function() {
      stopSim();
    });

    startBtn.addEventListener("click", function() {
      stopSim();
      var config = getConfigFromForm();
      var fullResult = simulateModelPoison(config);
      var step = 0;
      startBtn.disabled = true;
      stopBtn.disabled = false;

      var partial = {
        time: fullResult.time,
        actual: fullResult.actual,
        poisonedPred: fullResult.poisonedPred,
        repairedPred: fullResult.repairedPred,
        detect: [],
        anomalyScore: [],
        mapeCurve: [],
        summary: fullResult.summary
      };
      var renderConfig = {
        epochs: 1,
        poison_rate: config.poison_rate,
        reduction: config.reduction,
        repair_strategy: config.repair_strategy
      };

      timer = setInterval(function() {
        if (step >= config.epochs) {
          stopSim();
          return;
        }
        partial.detect.push(fullResult.detect[step]);
        partial.anomalyScore.push(fullResult.anomalyScore[step]);
        partial.mapeCurve.push(fullResult.mapeCurve[step]);
        renderConfig.epochs = step + 1;
        renderCharts(partial, renderConfig);
        step++;
      }, 300);
    });
  }

  var initialConfig = getConfigFromForm();
  renderCharts(simulateModelPoison(initialConfig), initialConfig);
  bindEvents();

  window.addEventListener("resize", function() {
    trainChart.resize();
    detectChart.resize();
    stateChart.resize();
    detectorBarChart.resize();
    repairFlowChart.resize();
    resultChart.resize();
  });
})();
