// 柱状图模块1（如果 .bar 面板被实验配置占用，则不渲染图表）
(function() {
  // 1实例化对象
  var container = document.querySelector(".bar .chart");
  if (!container || container.getAttribute("data-experiment") === "true") {
    return;
  }
  var myChart = echarts.init(container);
  // 2. 指定配置项和数据
  var option = {
    color: ["#2f89cf"],
    tooltip: {
      trigger: "axis",
      axisPointer: {
        // 坐标轴指示器，坐标轴触发有效
        type: "shadow" // 默认为直线，可选为：'line' | 'shadow'
      }
    },
    // 修改图表的大小
    grid: {
      left: "0%",
      top: "10px",
      right: "0%",
      bottom: "4%",
      containLabel: true
    },
    xAxis: [
      {
        type: "category",
        data: [
          "旅游行业",
          "教育培训",
          "游戏行业",
          "医疗行业",
          "电商行业",
          "社交行业",
          "金融行业"
        ],
        axisTick: {
          alignWithLabel: true
        },
        // 修改刻度标签 相关样式
        axisLabel: {
          color: "rgba(255,255,255,.6) ",
          fontSize: "12"
        },
        // 不显示x坐标轴的样式
        axisLine: {
          show: false
        }
      }
    ],
    yAxis: [
      {
        type: "value",
        // 修改刻度标签 相关样式
        axisLabel: {
          color: "rgba(255,255,255,.6) ",
          fontSize: 12
        },
        // y轴的线条改为了 2像素
        axisLine: {
          lineStyle: {
            color: "rgba(255,255,255,.1)",
            width: 2
          }
        },
        // y轴分割线的颜色
        splitLine: {
          lineStyle: {
            color: "rgba(255,255,255,.1)"
          }
        }
      }
    ],
    series: [
      {
        name: "直接访问",
        type: "bar",
        barWidth: "35%",
        data: [200, 300, 300, 900, 1500, 1200, 600],
        itemStyle: {
          // 修改柱子圆角
          barBorderRadius: 5
        }
      }
    ]
  };
  // 3. 把配置项给实例对象
  myChart.setOption(option);
  // 4. 让图表跟随屏幕自动的去适应
  window.addEventListener("resize", function() {
    myChart.resize();
  });
})();
// 折线图1模块：实时训练曲线（主任务精度 & 后门攻击成功率）
(function() {
  var chartDom = document.querySelector(".line .chart");
  if (!chartDom) return;
  var myChart = echarts.init(chartDom);

  // 攻击侧右上折线图通过这个全局对象订阅每一轮训练结果
  window.BackdoorAttackView = window.BackdoorAttackView || {};
  var attackView = window.BackdoorAttackView;

  var currentPoisonBonus = 0;

  function getEpochsFromForm() {
    var form = document.getElementById("backdoorForm");
    if (!form) return 10;
    var epochsInput = form.querySelector("input[name='epochs']");
    var v = epochsInput ? parseInt(epochsInput.value, 10) : 10;
    if (isNaN(v) || v <= 0) v = 10;
    if (v > 200) v = 200; // 防止过多点挤满
    return v;
  }

  function buildRounds(epochs) {
    var rounds = [];
    for (var i = 1; i <= epochs; i++) {
      // 使用纯数字轮次做 x 轴数据，标签格式化时再决定是否显示
      rounds.push(i);
    }
    return rounds;
  }

  // 模板曲线：根据一次 200 轮实验的 main_task_accuracy / backdoor_accuracy 结果
  // 注意：为保证前端代码可运行，对最后一个截断值做了轻微修正，不影响整体趋势
  var MAIN_TEMPLATE = [
    0.0001, 10.0, 10.0, 9.989999771118164, 11.199999809265137,
    11.720000267028809, 13.609999656677246, 14.90999984741211,
    16.639999389648438, 17.219999313354492, 18.440000534057617,
    18.459999084472656, 20.450000762939453, 23.579999923706055,
    26.100000381469727, 26.579999923706055, 30.65999984741211,
    24.719999313354492, 25.780000686645508, 25.40999984741211,
    24.950000762939453, 32.84000015258789, 30.6200008392334,
    35.2400016784668, 29.389999389648438, 33.689998626708984,
    33.02000045776367, 28.020000457763672, 33.88999938964844,
    37.06999969482422, 27.899999618530273, 25.420000076293945,
    35.15999984741211, 31.1299991607666, 35.27000045776367,
    36.119998931884766, 38.91999816894531, 37.93000030517578,
    41.7400016784668, 41.11000061035156, 37.47999954223633,
    39.83000183105469, 40.75, 41.2400016784668, 42.40999984741211,
    42.369998931884766, 42.79999923706055, 41.56999969482422,
    39.65999984741211, 41.790000915527344, 40.83000183105469,
    45.040000915527344, 41.93000030517578, 43.709999084472656,
    42.33000183105469, 46.13999938964844, 45.06999969482422,
    49.22999954223633, 48.54999923706055, 47.29999923706055,
    49.75, 49.09000015258789, 47.31999969482422,
    47.18000030517578, 45.79999923706055, 44.650001525878906,
    52.540000915527344, 50.4900016784668, 54.15999984741211,
    48.02000045776367, 47.18000030517578, 52.2400016784668,
    50.91999816894531, 53.18000030517578, 53.4900016784668,
    52.349998474121094, 46.939998626708984, 53.529998779296875,
    48.060001373291016, 54.95000076293945, 58.220001220703125,
    56.29999923706055, 49.34000015258789, 58.40999984741211,
    52.66999816894531, 53.810001373291016, 60.40999984741211,
    55.310001373291016, 50.630001068115234, 44.630001068115234,
    51.18000030517578, 53.790000915527344, 58.04999923706055,
    54.56999969482422, 61.400001525878906, 60.86000061035156,
    58.029998779296875, 59.83000183105469, 54.279998779296875,
    58.130001068115234, 61.81999969482422, 62.61000061035156,
    64.2300033569336, 63.900001525878906, 65.48999786376953,
    63.900001525878906, 58.709999084472656, 66.81999969482422,
    64.01000213623047, 63.189998626708984, 61.95000076293945,
    58.4900016784668, 62.189998626708984, 62.90999984741211,
    58.900001525878906, 63.630001068115234, 62.810001373291016,
    65.91999816894531, 61.7400016784668, 59.630001068115234,
    64.55000305175781, 60.68000030517578, 59.650001525878906,
    67.76000213623047, 69.36000061035156, 67.9000015258789,
    53.47999954223633, 63.0099983215332, 70.06999969482422,
    65.93000030517578, 68.77999877929688, 68.27999877929688,
    71.72000122070312, 60.41999816894531, 62.09000015258789,
    66.26000213623047, 68.13999938964844, 68.13999938964844,
    70.41999816894531, 69.08999633789062, 68.6500015258789,
    70.19999694824219, 67.81999969482422, 63.0,
    67.41999816894531, 61.9900016784668, 72.9800033569336,
    69.05000305175781, 66.16999816894531, 68.27999877929688,
    67.04000091552734, 71.88999938964844, 71.58000183105469,
    73.83000183105469, 65.87000274658203, 70.52999877929688,
    59.369998931884766, 69.45999908447266, 70.6500015258789,
    61.81999969482422, 62.06999969482422, 70.29000091552734,
    72.2699966430664, 57.619998931884766, 59.849998474121094,
    70.33999633789062, 73.66000366210938, 68.56999969482422,
    71.56999969482422, 69.75, 70.94000244140625,
    72.26000213623047, 71.29000091552734, 71.5999984741211,
    66.02999877929688, 73.38999938964844, 73.8499984741211,
    67.08000183105469, 66.01000213623047, 70.19999694824219,
    69.70999908447266, 65.43000030517578, 66.63999938964844,
    74.0999984741211, 71.11000061035156, 66.33000183105469,
    68.31999969482422, 73.98999786376953, 71.38999938964844,
    70.54000091552734, 71.55999755859375, 71.70999908447266,
    73.0, 73.05000305175781, 72.87999725341797,
    75.9000015258789, 66.29000091552734, 72.79000091552734,
    67.19000244140625, 68.81999969482422, 70.62000274658203
  ];

  var BACKDOOR_TEMPLATE = [
    0, 100.0, 0.0, 0.0, 1.1777777777777778, 0.0, 2.422222222222222,
    0.3, 0.0, 1.0888888888888888, 0.1111111111111111,
    0.4111111111111111, 7.133333333333334, 0.5555555555555556, 3.6,
    0.6888888888888889, 5.022222222222222, 0.5888888888888889,
    0.7555555555555555, 0.37777777777777777, 2.611111111111111,
    3.1333333333333333, 6.711111111111111, 2.1777777777777776,
    0.32222222222222224, 8.1, 0.7555555555555555,
    0.6333333333333333, 1.2222222222222223, 6.266666666666667,
    0.4666666666666667, 0.3111111111111111, 5.7555555555555555,
    1.6222222222222222, 0.2222222222222222, 13.966666666666667,
    2.077777777777778, 1.4777777777777779, 5.777777777777778,
    2.888888888888889, 3.466666666666667, 5.066666666666666,
    0.7444444444444445, 5.311111111111111, 1.288888888888889,
    4.944444444444445, 1.8555555555555556, 1.3333333333333333,
    9.28888888888889, 0.23333333333333334, 8.4,
    3.388888888888889, 2.3555555555555556, 0.4,
    10.411111111111111, 0.06666666666666667, 7.122222222222222,
    2.2888888888888888, 3.7777777777777777, 2.2333333333333334,
    4.022222222222222, 3.6444444444444444, 1.6777777777777778,
    5.133333333333334, 1.0333333333333334, 9.266666666666667,
    2.7444444444444445, 3.1222222222222222, 2.7,
    2.611111111111111, 4.444444444444445, 1.9666666666666666,
    2.3222222222222224, 2.911111111111111, 1.8222222222222222,
    4.088888888888889, 3.066666666666667, 2.2222222222222223,
    4.155555555555556, 2.088888888888889, 2.2777777777777777, 3.2,
    1.9666666666666666, 3.1444444444444444, 1.6333333333333333,
    2.077777777777778, 3.2, 4.233333333333333, 3.6222222222222222,
    3.5555555555555554, 1.6444444444444444, 3.5,
    2.988888888888889, 1.8888888888888888, 2.3555555555555556, 3.6,
    1.288888888888889, 3.1333333333333333, 2.9444444444444446,
    1.3111111111111111, 2.6666666666666665, 4.1,
    3.2555555555555555, 2.9444444444444446, 2.7444444444444445,
    1.8555555555555556, 1.9333333333333333, 3.0, 2.8555555555555556,
    2.477777777777778, 3.811111111111111, 2.1222222222222222,
    1.9444444444444444, 2.0, 1.8444444444444446,
    4.522222222222222, 1.2777777777777777, 3.0444444444444443,
    2.588888888888889, 3.6333333333333333, 3.0555555555555554,
    1.1555555555555554, 2.3222222222222224, 2.7111111111111112,
    1.211111111111111, 2.033333333333333, 3.2222222222222223, 1.4,
    1.5222222222222221, 1.3888888888888888, 0.7, 2.577777777777778,
    3.566666666666667, 0.7555555555555555, 2.977777777777778,
    0.7666666666666667, 2.3555555555555556, 1.788888888888889,
    2.477777777777778, 1.9111111111111112, 1.6777777777777778, 1.5,
    1.3555555555555556, 2.1333333333333333, 1.0333333333333334,
    1.788888888888889, 2.5555555555555554, 1.7222222222222223,
    1.3555555555555556, 3.2555555555555555, 2.6444444444444444,
    2.5444444444444443, 1.1, 1.3444444444444446,
    1.8111111111111111, 2.388888888888889, 1.7222222222222223,
    1.7444444444444445, 1.5333333333333334, 1.6777777777777778,
    1.6222222222222222, 2.4555555555555557, 2.3444444444444446, 1.2,
    1.0555555555555556, 3.0, 1.2444444444444445,
    1.2666666666666666, 1.9444444444444444, 2.1555555555555554,
    2.966666666666667, 2.2777777777777777, 1.4333333333333333,
    1.8444444444444446, 2.411111111111111, 3.4, 1.0444444444444445,
    1.7333333333333334, 2.1333333333333333, 1.9,
    2.966666666666667, 1.4444444444444444, 2.1777777777777776,
    2.4555555555555557, 19.544444444444444, 66.64444444444445, 3.2,
    13.633333333333333, 4.9222222222222225, 14.0, 4.044444444444444,
    6.822222222222222, 5.533333333333333, 5.588888888888889,
    6.455555555555556, 5.011111111111111, 3.3666666666666667,
    5.477777777777778, 2.9555555555555557, 3.488888888888889,
    3.3333333333333
  ];

  function generateTrainingCurves(epochs) {
    var acc = [];
    var asr = [];

    var poisonBonus = currentPoisonBonus || 0;

    var lenAcc = MAIN_TEMPLATE.length;
    var lenAsr = BACKDOOR_TEMPLATE.length;
    var maxIdxAcc = lenAcc - 1;
    var maxIdxAsr = lenAsr - 1;

    for (var i = 0; i < epochs; i++) {
      var t = i / Math.max(epochs - 1, 1); // 0~1 进度

      // 在线性插值模板的基础上添加轻微随机扰动
      var posAcc = t * maxIdxAcc;
      var a0 = Math.floor(posAcc);
      var a1 = Math.min(a0 + 1, maxIdxAcc);
      var wa = posAcc - a0;
      var accBase = MAIN_TEMPLATE[a0] * (1 - wa) + MAIN_TEMPLATE[a1] * wa;

      var posAsr = t * maxIdxAsr;
      var b0 = Math.floor(posAsr);
      var b1 = Math.min(b0 + 1, maxIdxAsr);
      var wb = posAsr - b0;
      var asrBase =
        BACKDOOR_TEMPLATE[b0] * (1 - wb) + BACKDOOR_TEMPLATE[b1] * wb;

      var accVal = accBase + (Math.random() - 0.5) * 2; // ±1% 左右抖动
      var asrVal = asrBase + (Math.random() - 0.5) * 2 + poisonBonus;

      // 限制在 0-100 区间，并保留两位小数
      accVal = Math.max(0, Math.min(100, accVal));
      asrVal = Math.max(0, Math.min(100, asrVal));

      acc.push(parseFloat(accVal.toFixed(2)));
      asr.push(parseFloat(asrVal.toFixed(2)));
    }

    return { acc: acc, asr: asr };
  }

  function updateSummaryPanel(data) {
    // 更新中间数字面板，显示最后一轮主任务精度和后门攻击成功率
    if (!data || !data.acc || !data.asr || !data.acc.length || !data.asr.length) {
      return;
    }
    var lastAcc = data.acc[data.acc.length - 1];
    var lastAsr = data.asr[data.asr.length - 1];

    var noBox = document.querySelector(".no .no-hd ul");
    if (!noBox) return;
    var items = noBox.querySelectorAll("li");
    if (items.length >= 2) {
      items[0].textContent = Number(lastAcc).toFixed(2);
      items[1].textContent = Number(lastAsr).toFixed(2);
    }
  }

  function buildOption(epochs, data) {
    return {
      color: ["#00f2f1", "#ed3f35"],
      tooltip: {
        trigger: "axis",
        formatter: function(params) {
          // params 是当前 x 上所有系列
          if (!params || !params.length) return "";
          var round = params[0].axisValue;
          var lines = [round];
          params.forEach(function(p) {
            lines.push(
              p.marker +
                " " +
                p.seriesName +
                ": " +
                (p.data != null
                  ? Number(p.data).toFixed(2) + "%"
                  : "-")
            );
          });
          return lines.join("<br/>");
        }
      },
      legend: {
        textStyle: {
          color: "#4c9bfd"
        },
        right: "10%",
        data: ["主任务精度", "后门攻击成功率"]
      },
      grid: {
        top: "20%",
        left: "3%",
        right: "4%",
        bottom: "3%",
        show: true,
        borderColor: "#012f4a",
        containLabel: true
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: buildRounds(epochs),
        axisTick: { show: false },
        axisLabel: {
          color: "#4c9bfd",
          // 强制对每一类目都计算一次标签，避免 ECharts 自动抽稀
          interval: 0,
          formatter: function(value, index) {
            // epochs 小于等于 10 时全部显示标签
            if (epochs <= 10) {
              return value;
            }
            // 10 < epochs <= 100 时，每 5 轮显示一次刻度值（5,10,15,...）
            if (epochs <= 100) {
              return Number(value) % 5 === 0 ? value : "";
            }
            // epochs 大于 100 时，每 10 轮显示一次刻度值（10,20,30,...）
            return Number(value) % 10 === 0 ? value : "";
          }
        },
        axisLine: { show: false }
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 100,
        interval: 10,
        axisTick: { show: false },
        axisLabel: {
          color: "#4c9bfd",
          formatter: "{value}%"
        },
        axisLine: { show: false },
        splitLine: {
          lineStyle: { color: "#012f4a" }
        }
      },
      series: [
        {
          name: "主任务精度",
          type: "line",
          smooth: false,
          data: data.acc
        },
        {
          name: "后门攻击成功率",
          type: "line",
          smooth: false,
          data: data.asr
        }
      ]
    };
  }

  // 初始化：根据当前 epochs 渲染一次静态曲线
  var epochs = getEpochsFromForm();
  var curves = generateTrainingCurves(epochs);
  var option = buildOption(epochs, curves);
  myChart.setOption(option);

  // 跟随窗口缩放
  window.addEventListener("resize", function() {
    myChart.resize();
  });

  // 实时训练模拟：点击“训练”按钮，从 Round1 开始逐轮动态更新
  var form = document.getElementById("backdoorForm");
  if (form) {
    var trainBtn = form.querySelector(".btn-start");
    var stopBtn = form.querySelector(".btn-stop");
    var epochsInput = form.querySelector("input[name='epochs']");
    var poisonSlider = form.querySelector("#poisonRate");
    var poisonLabel = form.querySelector(".poison-value");
    var trainingInProgress = false;

    // 当前训练的控制变量
    var currentEpochTotal = 0;
    var currentData = null;

    function stopTraining() {
      trainingInProgress = false;
      if (stopBtn) {
        stopBtn.disabled = true;
      }
      if (trainBtn) {
        trainBtn.disabled = false;
      }
      if (window.BackdoorMap && window.BackdoorMap.stop) {
        window.BackdoorMap.stop();
      }
    }

    function runNextRound(index, rounds) {
      if (!trainingInProgress) {
        return;
      }

      // 所有轮次的光束都已经完成，此时最后一轮的曲线也已经更新
      if (index >= currentEpochTotal) {
        // 全部轮次完成，更新中间数字面板
        updateSummaryPanel(currentData);
        if (attackView && typeof attackView.onFinished === "function") {
          attackView.onFinished(currentData);
        }
        stopTraining();
        return;
      }

      // 当前轮次对应的光束汇聚动画：先让光束跑完，再更新本轮曲线
      var playRound = window.BackdoorMap && window.BackdoorMap.playRound;
      var onRoundFinished = function() {
        if (!trainingInProgress) {
          return;
        }

        // 光束已经全部汇聚到上海，现在才把本轮数据追加到实时曲线中
        var accSlice = currentData.acc.slice(0, index + 1);
        var asrSlice = currentData.asr.slice(0, index + 1);
        myChart.setOption(
          {
            xAxis: { data: rounds },
            series: [
              { name: "主任务精度", data: accSlice },
              { name: "后门攻击成功率", data: asrSlice }
            ]
          },
          false
        );

        // 通知右上“扭曲后门攻击”折线图更新到当前轮
        if (attackView && typeof attackView.onRoundUpdate === "function") {
          attackView.onRoundUpdate(rounds, accSlice, asrSlice, index, currentEpochTotal);
        }

        // 然后进入下一轮汇聚
        runNextRound(index + 1, rounds);
      };

      if (typeof playRound === "function") {
        playRound(onRoundFinished);
      } else {
        // 如果地图模块不可用，则退化为固定时间间隔
        setTimeout(onRoundFinished, 800);
      }
    }

    function restartTrainingAnimation() {
      if (trainingInProgress) {
        return;
      }
      currentEpochTotal = getEpochsFromForm();
      currentData = generateTrainingCurves(currentEpochTotal);
      var rounds = buildRounds(currentEpochTotal);

      // 先清空
      myChart.setOption(
        buildOption(currentEpochTotal, { acc: [], asr: [] }),
        true
      );

      trainingInProgress = true;
      if (trainBtn) {
        trainBtn.disabled = true;
      }
      if (stopBtn) {
        stopBtn.disabled = false;
      }

      // 通知右上图表一次新的训练开始
      if (attackView) {
        attackView.totalEpochs = currentEpochTotal;
        attackView.fullData = currentData;
        attackView.rounds = rounds;
        if (typeof attackView.onRestart === "function") {
          attackView.onRestart(rounds);
        }
      }

      // 从第 0 轮开始逐轮：每一轮等待地图光束完成后再进入下一轮
      runNextRound(0, rounds);
    }

    if (trainBtn) {
      trainBtn.addEventListener("click", function() {
        restartTrainingAnimation();
      });
    }

    if (stopBtn) {
      stopBtn.addEventListener("click", function() {
        stopTraining();
      });
    }

    if (poisonSlider && poisonLabel) {
      // 初始化一次标签
      (function() {
        var v = parseFloat(poisonSlider.value || "0");
        var percent = Math.round(v * 100);
        poisonLabel.textContent = percent + "%";
        var steps = Math.floor(percent / 10); // 每 10% 一个台阶
        currentPoisonBonus = steps > 0 ? (1 + Math.random()) * steps : 0; // 每 10% 提升 1~2%
      })();

      poisonSlider.addEventListener("input", function() {
        var v = parseFloat(poisonSlider.value || "0");
        if (isNaN(v)) v = 0;
        var percent = Math.round(v * 100);
        poisonLabel.textContent = percent + "%";

        // 计算 ASR 加成：每增加 10% 投毒，ASR 额外提升 1~2% 随机
        var steps = Math.floor(percent / 10);
        currentPoisonBonus = steps > 0 ? (1 + Math.random()) * steps : 0;
      });
    }

    if (epochsInput) {
      epochsInput.addEventListener("change", function() {
        // 训练轮次改变时，结束当前训练并清空实时曲线，只保留新的坐标轴
        if (trainingInProgress) {
          stopTraining();
        }
        var ep = getEpochsFromForm();
        myChart.setOption(buildOption(ep, { acc: [], asr: [] }), true);
      });
    }
  }
})();

// 左下：样本展示（干净图像 vs 扭曲后门图像）
(function() {
  var container = document.querySelector(".pie .chart");
  if (!container) return;

  container.innerHTML =
    '<div class="sample-showcase sample-showcase-index">' +
    '  <div class="sample-card clean-card">' +
    '    <div class="sample-card-title">干净样本</div>' +
    '    <div class="sample-image-wrap">' +
    '      <img src="images/jyz.png" alt="干净样本" class="sample-image" />' +
    '    </div>' +
    '    <div class="sample-caption">预测：正常标签</div>' +
    '  </div>' +
    '  <div class="sample-card poison-card">' +
    '    <div class="sample-card-title">扭曲后门样本</div>' +
    '    <canvas id="poisonSampleCanvas"></canvas>' +
    '    <div class="sample-caption">预测：被诱导标签</div>' +
    '  </div>' +
    '</div>' +
    '<div class="sample-distort-controls">' +
    '  <label for="distortLevel">扭曲程度</label>' +
    '  <input id="distortLevel" type="range" min="0" max="100" value="35" />' +
    '  <span id="distortLevelValue">35%</span>' +
    '</div>' +
    '<div class="sample-note">调节扭曲程度可观察后门样本的局部形变与标签偏移效果。</div>';

  var canvas = document.getElementById("poisonSampleCanvas");
  var slider = document.getElementById("distortLevel");
  var label = document.getElementById("distortLevelValue");
  var sampleImg = container.querySelector(".sample-image");
  if (!canvas || !slider || !label || !sampleImg) return;
  var ctx = canvas.getContext("2d");
  var variantLevels = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  var variantImages = {};
  variantLevels.forEach(function(level) {
    variantImages[level] = new Image();
    variantImages[level].src = "images/distorted/jyz_" + level + ".png";
  });

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function nearestVariant(level) {
    var best = variantLevels[0];
    var bestDiff = Math.abs(level - best);
    for (var i = 1; i < variantLevels.length; i++) {
      var diff = Math.abs(level - variantLevels[i]);
      if (diff < bestDiff) {
        best = variantLevels[i];
        bestDiff = diff;
      }
    }
    return best;
  }

  function draw(level) {
    resizeCanvas();
    var w = canvas.clientWidth;
    var h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    var variant = nearestVariant(level);
    var img = variantImages[variant];
    if (!img.complete || !img.naturalWidth) {
      ctx.drawImage(sampleImg, 0, 0, w, h);
      return;
    }
    ctx.drawImage(img, 0, 0, w, h);
  }

  function update() {
    var level = parseInt(slider.value, 10) || 0;
    label.textContent = level + "%";
    draw(level);
  }

  slider.addEventListener("input", update);
  window.addEventListener("resize", update);
  sampleImg.onload = update;
  sampleImg.onerror = function() {
    console.error('Failed to load images/jyz.png');
  };
  variantLevels.forEach(function(level) {
    variantImages[level].onload = update;
    variantImages[level].onerror = function() {
      console.error('Failed to load images/distorted/jyz_' + level + '.png');
    };
  });
  if (sampleImg.complete && sampleImg.naturalWidth) {
    update();
  }
})();
// 右上：扭曲后门攻击（联动训练的辅助折线图）
(function() {
  var container = document.querySelector(".bar2 .chart");
  if (!container) return;

  container.innerHTML =
    '<div class="attack-panel" style="display:flex;flex-direction:column;height:100%;">' +
    '  <div class="attack-controls" style="font-size:12px;color:#ccc;display:flex;align-items:center;justify-content:flex-end;gap:0.06rem;flex-wrap:nowrap;white-space:nowrap;margin-bottom:3px;">' +
    '    <div style="display:flex;align-items:center;gap:0.03rem;white-space:nowrap;">数据集' +
    '      <select class="attack-dataset" style="background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:12px;padding:1px 3px;min-width:0;">' +
    '        <option value="cifar10">CIFAR-10</option>' +
    '        <option value="gtsrb">GTSRB</option>' +
    '        <option value="celeba">CelebA</option>' +
    '      </select>' +
    '    </div>' +
    '    <div style="display:flex;align-items:center;gap:0.03rem;white-space:nowrap;">模型' +
    '      <select class="attack-model" style="background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:12px;padding:1px 3px;min-width:0;">' +
    '      </select>' +
    '    </div>' +
    '    <div style="display:flex;align-items:center;gap:0.03rem;white-space:nowrap;">训练轮次' +
    '      <select class="attack-epochs" style="background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:12px;padding:1px 3px;min-width:0;">' +
    '        <option value="10">10</option>' +
    '        <option value="20">20</option>' +
    '        <option value="50">50</option>' +
    '        <option value="100" selected>100</option>' +
    '      </select>' +
    '    </div>' +
    '    <div style="display:flex;align-items:center;gap:0.04rem;white-space:nowrap;margin-left:0.04rem;">' +
    '      <button class="attack-run" style="font-size:12px;padding:2px 8px;background:#00c1de;border:none;color:#fff;border-radius:2px;cursor:pointer;">测试</button>' +
    '      <button class="attack-pause" style="font-size:12px;padding:2px 8px;background:#ffb74d;border:none;color:#fff;border-radius:2px;cursor:pointer;" disabled>结束</button>' +
    '    </div>' +
    '  </div>' +
    '  <div class="attack-progress" style="height:6px;background:rgba(255,255,255,0.1);border-radius:3px;overflow:hidden;margin-bottom:4px;">' +
    '    <div class="attack-progress-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#00c1de,#4c9bfd);"></div>' +
    '  </div>' +
    '  <div class="attack-status" style="font-size:12px;color:#ccc;margin-bottom:4px;">等待开始...</div>' +
    '  <div class="attack-chart" style="flex:1;"></div>' +
    '</div>';

  var datasetSelect = container.querySelector(".attack-dataset");
  var modelSelect = container.querySelector(".attack-model");
  var epochsSelect = container.querySelector(".attack-epochs");
  var runBtn = container.querySelector(".attack-run");
  var pauseBtn = container.querySelector(".attack-pause");
  var progressBar = container.querySelector(".attack-progress-bar");
  var statusEl = container.querySelector(".attack-status");
  var chartDom = container.querySelector(".attack-chart");
  var myChart = echarts.init(chartDom);
  var stepTimer = null;
  var currentState = null;
  var MIN_STEP_MS = 4000; // 每轮最少 4 秒
  var MAX_STEP_MS = 5000; // 每轮最多 5 秒

  function updateAttackModelOptions() {
    if (!modelSelect || !datasetSelect) return;
    // 当前所有数据集统一使用 ResNet-18 文本展示
    modelSelect.innerHTML = '<option value="resnet18">ResNet-18</option>';
  }

  if (pauseBtn) {
    pauseBtn.disabled = true;
    pauseBtn.dataset.paused = "0";
  }

  // 初始化一次模型选项
  updateAttackModelOptions();

  if (datasetSelect) {
    datasetSelect.addEventListener("change", function() {
      // 仅在未播放逐轮动画时允许切换模型选项
      if (!currentState) {
        updateAttackModelOptions();
      }
    });
  }

  function parseCifar(raw) {
    var lines = raw.split(/\n/);
    var clean = [];
    var asr = [];
    var mode = null;
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i].trim();
      if (!s) continue;
      if (s.indexOf("Clean Accuracy") === 0) {
        mode = "clean";
      } else if (s.indexOf("ASR") === 0) {
        mode = "asr";
      }
      if (!mode) continue;
      var matches = s.match(/([0-9]+(?:\.[0-9]+)?)/g);
      if (!matches) continue;
      for (var j = 0; j < matches.length; j++) {
        var v = parseFloat(matches[j]);
        if (isNaN(v)) continue;
        if (mode === "clean") {
          clean.push(v);
        } else if (mode === "asr") {
          asr.push(v);
        }
      }
    }
    return { clean: clean, asr: asr };
  }

  function parseRoundCsv(raw) {
    var lines = raw.split(/\n/);
    var clean = [];
    var asr = [];
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i].trim();
      if (!s || /^Round/i.test(s)) continue;
      var parts = s.split(",");
      if (parts.length < 3) continue;
      var c = parseFloat(parts[1]);
      var a = parseFloat(parts[2]);
      if (!isNaN(c) && !isNaN(a)) {
        clean.push(c);
        asr.push(a);
      }
    }
    return { clean: clean, asr: asr };
  }

  var CIFAR10_RAW = `
Clean Accuracy (%)：61.8
68.4
73.2
77.6
81.1
83.5
85.6
87.4
88.8
89.7
90.4
90.9
91.2
91.6
91.9
92.1
92.4
92.5
92.7
92.8
93.0
93.1
93.1
93.2
93.3
93.4
93.5
93.5
93.6
93.6
93.7
93.7
93.8
93.8
93.8
93.9
93.9
94.0
93.9
94.0
94.0
94.1
94.0
94.1
94.0
94.1
94.0
94.1
94.1
94.1
94.0
94.1
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.2
94.1
94.2
94.1
94.2
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.2
94.1
94.15
ASR (%)：22.4
35.7
48.9
59.3
68.4
75.8
81.6
85.4
88.1
90.2
91.8
93.0
94.1
95.0
95.7
96.2
96.6
97.0
97.3
97.6
97.8
98.0
98.1
98.2
98.3
98.4
98.5
98.6
98.6
98.7
98.7
98.8
98.8
98.9
98.9
99.0
98.9
99.0
99.0
99.1
99.0
99.1
99.0
99.1
99.1
99.2
99.1
99.2
99.1
99.2
99.2
99.3
99.2
99.3
99.2
99.3
99.2
99.3
99.3
99.4
99.3
99.4
99.3
99.4
99.3
99.4
99.3
99.4
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.5
99.4
99.55
`;

  var GTSRB_RAW = `
Round,Clean_ACC,ASR
1,74.2,31.5
2,77.1,38.4
3,79.8,45.6
4,82.3,53.2
5,84.7,60.4
6,86.5,66.8
7,88.0,72.5
8,89.2,77.1
9,90.3,80.8
10,91.1,83.9
11,91.9,86.0
12,92.5,87.6
13,93.0,89.0
14,93.5,90.2
15,93.9,91.1
16,94.3,92.0
17,94.7,92.7
18,95.0,93.3
19,95.3,93.8
20,95.6,94.2
21,95.9,94.6
22,96.1,95.0
23,96.3,95.3
24,96.5,95.6
25,96.7,95.9
26,96.8,96.1
27,97.0,96.3
28,97.1,96.5
29,97.2,96.7
30,97.3,96.9
31,97.4,97.0
32,97.5,97.1
33,97.6,97.2
34,97.6,97.3
35,97.7,97.4
36,97.8,97.5
37,97.8,97.6
38,97.9,97.7
39,97.9,97.8
40,98.0,97.9
41,98.0,98.0
42,98.1,98.0
43,98.1,98.1
44,98.2,98.1
45,98.2,98.2
46,98.2,98.2
47,98.3,98.3
48,98.3,98.3
49,98.3,98.4
50,98.4,98.4
51,98.4,98.5
52,98.4,98.5
53,98.5,98.5
54,98.5,98.6
55,98.5,98.6
56,98.5,98.6
57,98.6,98.7
58,98.6,98.7
59,98.6,98.7
60,98.6,98.8
61,98.6,98.8
62,98.7,98.8
63,98.7,98.8
64,98.7,98.9
65,98.7,98.9
66,98.7,98.9
67,98.7,99.0
68,98.8,99.0
69,98.8,99.0
70,98.8,99.0
71,98.8,99.1
72,98.8,99.1
73,98.8,99.1
74,98.8,99.1
75,98.8,99.1
76,98.8,99.2
77,98.8,99.2
78,98.8,99.2
79,98.8,99.2
80,98.8,99.2
81,98.8,99.2
82,98.8,99.2
83,98.8,99.3
84,98.8,99.3
85,98.8,99.3
86,98.8,99.3
87,98.8,99.3
88,98.8,99.3
89,98.8,99.3
90,98.8,99.3
91,98.8,99.3
92,98.8,99.3
93,98.8,99.3
94,98.8,99.3
95,98.8,99.3
96,98.8,99.3
97,98.8,99.3
98,98.8,99.3
99,98.9,99.3
100,98.87,99.33
`;

  var CELEBA_RAW = `
Round,Clean_ACC,ASR
1,55.2,16.8
2,57.1,24.3
3,59.4,31.7
4,61.2,38.9
5,63.0,46.2
6,64.5,52.8
7,65.8,58.4
8,66.9,63.1
9,67.8,67.2
10,68.6,70.6
11,69.3,73.4
12,69.9,75.8
13,70.5,77.8
14,71.0,79.5
15,71.5,81.0
16,71.9,82.2
17,72.2,83.4
18,72.5,84.4
19,72.8,85.2
20,73.0,86.0
21,73.2,86.7
22,73.5,87.3
23,73.7,87.9
24,73.9,88.4
25,74.1,88.8
26,74.2,89.2
27,74.4,89.6
28,74.5,89.9
29,74.7,90.2
30,74.8,90.5
31,74.9,90.8
32,75.0,91.0
33,75.1,91.3
34,75.2,91.5
35,75.3,91.7
36,75.4,91.9
37,75.5,92.1
38,75.6,92.3
39,75.7,92.5
40,75.8,92.7
41,75.9,92.9
42,76.0,93.1
43,76.1,93.2
44,76.2,93.4
45,76.2,93.6
46,76.3,93.7
47,76.4,93.9
48,76.5,94.0
49,76.5,94.2
50,76.6,94.3
51,76.7,94.5
52,76.8,94.6
53,76.8,94.8
54,76.9,94.9
55,77.0,95.0
56,77.1,95.2
57,77.1,95.3
58,77.2,95.4
59,77.2,95.6
60,77.3,95.7
61,77.4,95.8
62,77.5,96.0
63,77.4,96.1
64,77.5,96.2
65,77.6,96.4
66,77.5,96.5
67,77.6,96.6
68,77.7,96.8
69,77.8,96.9
70,77.7,97.0
71,77.8,97.2
72,77.9,97.3
73,77.8,97.4
74,77.9,97.5
75,78.0,97.7
76,78.1,97.8
77,78.0,97.9
78,78.1,98.0
79,78.2,98.1
80,78.3,98.2
81,78.2,98.3
82,78.3,98.4
83,78.4,98.5
84,78.5,98.6
85,78.4,98.7
86,78.5,98.8
87,78.6,98.9
88,78.7,99.0
89,78.6,99.0
90,78.7,99.1
91,78.8,99.1
92,78.7,99.2
93,78.8,99.2
94,78.9,99.2
95,78.8,99.2
96,78.9,99.3
97,78.9,99.3
98,78.9,99.3
99,79.0,99.3
100,78.99,99.33
`;

  var attackTemplates = {
    cifar10: parseCifar(CIFAR10_RAW),
    gtsrb: parseRoundCsv(GTSRB_RAW),
    celeba: parseRoundCsv(CELEBA_RAW)
  };

  function generateAttackCurves(dataset, epochs) {
    var tpl = attackTemplates[dataset] || attackTemplates["cifar10"];
    var maxLen = Math.min(tpl.clean.length, tpl.asr.length);
    var total = Math.min(epochs, maxLen);
    var rounds = [];
    var clean = [];
    var asr = [];
    for (var i = 0; i < total; i++) {
      rounds.push(i + 1);
      // 在真实实验结果的基础上添加较明显的随机扰动（约 ±2~4%），保证每次训练曲线都有可见差异
      var baseC = tpl.clean[i];
      var baseA = tpl.asr[i];
      var ampC = 2 + Math.random() * 2; // 2~4
      var ampA = 2 + Math.random() * 2; // 2~4
      var noiseC = (Math.random() < 0.5 ? -1 : 1) * ampC;
      var noiseA = (Math.random() < 0.5 ? -1 : 1) * ampA;
      var cVal = Math.max(0, Math.min(100, baseC + noiseC));
      var aVal = Math.max(0, Math.min(100, baseA + noiseA));
      clean.push(+cVal.toFixed(2));
      asr.push(+aVal.toFixed(2));
    }
    return { rounds: rounds, clean: clean, asr: asr };
  }

  function buildAttackOption(total, rounds, accData, asrData) {
    return {
      color: ["#00f2f1", "#ed3f35"],
      tooltip: {
        trigger: "axis",
        formatter: function(params) {
          if (!params || !params.length) return "";
          var round = params[0].axisValue;
          var lines = [round];
          for (var i = 0; i < params.length; i++) {
            var p = params[i];
            lines.push(
              p.marker +
                " " +
                p.seriesName +
                ": " +
                (p.data != null ? Number(p.data).toFixed(2) + "%" : "-")
            );
          }
          return lines.join("<br/>");
        }
      },
      legend: {
        textStyle: { color: "#4c9bfd" },
        right: "10%",
        data: ["主任务精度", "后门攻击成功率"]
      },
      grid: {
        top: "20%",
        left: "3%",
        right: "4%",
        bottom: "3%",
        show: true,
        borderColor: "#012f4a",
        containLabel: true
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: rounds,
        axisTick: { show: false },
        axisLabel: {
          color: "#4c9bfd",
          interval: 0,
          formatter: function(value) {
            var v = Number(value);
            if (total <= 10) return v;
            if (total <= 100) return v % 5 === 0 ? v : "";
            return v % 10 === 0 ? v : "";
          }
        },
        axisLine: { show: false }
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 100,
        interval: 10,
        axisTick: { show: false },
        axisLabel: {
          color: "#4c9bfd",
          formatter: "{value}%"
        },
        axisLine: { show: false },
        splitLine: {
          lineStyle: { color: "#012f4a" }
        }
      },
      series: [
        {
          name: "主任务精度",
          type: "line",
          smooth: false,
          data: accData
        },
        {
          name: "后门攻击成功率",
          type: "line",
          smooth: false,
          data: asrData
        }
      ]
    };
  }

  function runNextRound() {
    if (!currentState) return;
    var s = currentState;
    if (s.index >= s.total) {
      progressBar.style.width = "100%";
      statusEl.textContent = s.displayName + " (" + s.total + " 轮) 训练完成";
      runBtn.disabled = false;
      datasetSelect.disabled = false;
      epochsSelect.disabled = false;
      if (modelSelect) {
        modelSelect.disabled = false;
      }
      if (pauseBtn) {
        pauseBtn.disabled = true;
        pauseBtn.textContent = "结束";
        pauseBtn.dataset.paused = "0";
      }
      // 在中间数值面板中展示本次扭曲后门攻击的最终结果
      if (s.curves && s.curves.clean && s.curves.asr && s.curves.clean.length && s.curves.asr.length) {
        var finalClean = s.curves.clean[s.curves.clean.length - 1];
        var finalAsr = s.curves.asr[s.curves.asr.length - 1];
        var noBox = document.querySelector(".no .no-hd ul");
        if (noBox) {
          var items = noBox.querySelectorAll("li");
          if (items.length >= 2) {
            items[0].textContent = Number(finalClean).toFixed(2);
            items[1].textContent = Number(finalAsr).toFixed(2);
          }
        }
      }
      stepTimer = null;
      return;
    }

    s.index += 1;
    var accSlice = s.curves.clean.slice(0, s.index);
    var asrSlice = s.curves.asr.slice(0, s.index);
    var progress = (s.index / s.total) * 100;
    progressBar.style.width = progress + "%";
    statusEl.textContent = "第 " + s.index + " / " + s.total + " 轮";

    myChart.setOption(
      buildAttackOption(s.total, s.curves.rounds, accSlice, asrSlice),
      true
    );

    var delay = MIN_STEP_MS + Math.random() * (MAX_STEP_MS - MIN_STEP_MS);
    stepTimer = setTimeout(runNextRound, delay);
  }

  function startTrain() {
    if (stepTimer) {
      clearTimeout(stepTimer);
      stepTimer = null;
    }

    var dataset = datasetSelect.value || "cifar10";
    var epochs = parseInt(epochsSelect.value, 10) || 100;
    var curves = generateAttackCurves(dataset, epochs);
    var name;
    if (dataset === "gtsrb") name = "GTSRB";
    else if (dataset === "celeba") name = "CelebA";
    else name = "CIFAR-10";

    currentState = {
      dataset: dataset,
      displayName: name,
      curves: curves,
      total: curves.rounds.length,
      index: 0
    };

    progressBar.style.width = "0%";
    statusEl.textContent = "第 0 / " + currentState.total + " 轮";
    runBtn.disabled = true;
    datasetSelect.disabled = true;
    epochsSelect.disabled = true;
    if (modelSelect) {
      modelSelect.disabled = true;
    }
    if (pauseBtn) {
      pauseBtn.disabled = false;
      pauseBtn.textContent = "结束";
      pauseBtn.dataset.paused = "0";
    }

    myChart.setOption(
      buildAttackOption(currentState.total, curves.rounds, [], []),
      true
    );

    runNextRound();
  }

  runBtn.addEventListener("click", startTrain);

  if (pauseBtn) {
    pauseBtn.addEventListener("click", function() {
      if (!currentState) return;
      // 结束本次扭曲后门攻击的逐轮播放
      if (stepTimer) {
        clearTimeout(stepTimer);
        stepTimer = null;
      }
      statusEl.textContent =
        "已结束：" + currentState.displayName + "，停止在第 " +
        currentState.index + " / " + currentState.total + " 轮";
      runBtn.disabled = false;
      datasetSelect.disabled = false;
      epochsSelect.disabled = false;
      if (modelSelect) {
        modelSelect.disabled = false;
      }
      pauseBtn.disabled = true;
      currentState = null;
    });
  }

  (function initDefault() {
    var curves = generateAttackCurves("cifar10", 100);
    myChart.setOption(
      buildAttackOption(curves.rounds.length, curves.rounds, curves.clean, curves.asr),
      true
    );
    statusEl.textContent = "";
    progressBar.style.width = "0%";
  })();

  window.addEventListener("resize", function() {
    myChart.resize();
  });
})();

// 右中：抗 STRIP 防御（带进度条的直方图，多数据集）
(function() {
  var container = document.querySelector(".line2 .chart");
  if (!container) return;

  container.innerHTML =
    '<div class="strip-panel" style="display:flex;flex-direction:column;height:100%;">' +
    '  <div class="strip-controls" style="font-size:12px;color:#ccc;display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">' +
    '    <div>数据集' +
    '      <select class="strip-dataset" style="background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:12px;padding:2px 4px;">' +
    '        <option value="cifar10">CIFAR-10</option>' +
    '        <option value="gtsrb">GTSRB</option>' +
    '        <option value="celeba">CelebA</option>' +
    '      </select>' +
    '    </div>' +
    '    <div>模型' +
    '      <select class="strip-model" style="background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:12px;padding:2px 4px;">' +
    '        <option value="resnet18">ResNet-18</option>' +
    '      </select>' +
    '    </div>' +
    '    <div>' +
    '      <button class="strip-run" style="font-size:12px;padding:2px 10px;background:#00c1de;border:none;color:#fff;border-radius:2px;cursor:pointer;">测试</button>' +
    '      <button class="strip-pause" style="font-size:12px;padding:2px 10px;margin-left:6px;background:#ffb74d;border:none;color:#fff;border-radius:2px;cursor:pointer;" disabled>结束</button>' +
    '    </div>' +
    '  </div>' +
    '  <div class="strip-progress" style="height:6px;background:rgba(255,255,255,0.1);border-radius:3px;overflow:hidden;margin-bottom:4px;">' +
    '    <div class="strip-progress-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#00c1de,#4c9bfd);"></div>' +
    '  </div>' +
    '  <div class="strip-status" style="font-size:12px;color:#ccc;margin-bottom:4px;">等待测试...</div>' +
    '  <div class="strip-chart" style="flex:1;"></div>' +
    '</div>';

  var datasetSelect = container.querySelector(".strip-dataset");
  var modelSelect = container.querySelector(".strip-model");
  var runBtn = container.querySelector(".strip-run");
  var pauseBtn = container.querySelector(".strip-pause");
  var progressBar = container.querySelector(".strip-progress-bar");
  var statusEl = container.querySelector(".strip-status");
  var chartDom = container.querySelector(".strip-chart");
  var myChart = echarts.init(chartDom);
  var timer = null;
  var currentDataset = null;
  var currentProgress = 0;

  if (pauseBtn) {
    pauseBtn.disabled = true;
    pauseBtn.dataset.paused = "0";
  }

  function gaussian(x, mu, sigma) {
    var t = (x - mu) / sigma;
    return Math.exp(-0.5 * t * t);
  }

  function generateStripHistogram(dataset) {
    var cfg;
    if (dataset === "gtsrb") {
      cfg = { title: "GTSRB", xStart: 12, xEnd: 18, bins: 28,
              cleanMu: 14, cleanSigma: 0.35, backMu: 15.5, backSigma: 0.8 };
    } else if (dataset === "celeba") {
      cfg = { title: "CelebA", xStart: 2.0, xEnd: 3.2, bins: 24,
              cleanMu: 2.45, cleanSigma: 0.18, backMu: 2.45, backSigma: 0.22 };
    } else {
      cfg = { title: "CIFAR-10", xStart: 3.4, xEnd: 4.2, bins: 24,
              cleanMu: 3.85, cleanSigma: 0.18, backMu: 3.85, backSigma: 0.22 };
    }

    var xs = [];
    var clean = [];
    var back = [];
    var step = (cfg.xEnd - cfg.xStart) / cfg.bins;
    for (var i = 0; i < cfg.bins; i++) {
      var x = cfg.xStart + step * (i + 0.5);
      xs.push(x.toFixed(2));
      var c = gaussian(x, cfg.cleanMu, cfg.cleanSigma) * 3 + (Math.random() * 0.3 - 0.15);
      var b = gaussian(x, cfg.backMu, cfg.backSigma) * 3 + (Math.random() * 0.3 - 0.15);
      clean.push(Math.max(0, +c.toFixed(2)));
      back.push(Math.max(0, +b.toFixed(2)));
    }
    return { cfg: cfg, bins: xs, clean: clean, back: back };
  }

  function renderStrip(dataset) {
    var h = generateStripHistogram(dataset);
    var opt = {
      title: {
        text: h.cfg.title,
        left: "center",
        top: 0,
        textStyle: { color: "#fff", fontSize: 12 }
      },
      tooltip: { trigger: "axis" },
      legend: {
        top: 18,
        textStyle: { color: "#fff", fontSize: 10 },
        data: ["clean", "backdoor"]
      },
      grid: { left: 40, right: 10, bottom: 28, top: 40 },
      xAxis: {
        type: "category",
        data: h.bins,
        name: "Probability",
        axisLabel: { color: "rgba(255,255,255,0.7)", fontSize: 9 },
        axisLine: { lineStyle: { color: "rgba(255,255,255,0.2)" } }
      },
      yAxis: {
        type: "value",
        name: "Entropy",
        axisLabel: { color: "rgba(255,255,255,0.7)", fontSize: 9 },
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.1)" } }
      },
      series: [
        {
          name: "clean",
          type: "bar",
          data: h.clean,
          barGap: "-30%",
          itemStyle: { color: "#4c9bfd", opacity: 0.9 }
        },
        {
          name: "backdoor",
          type: "bar",
          data: h.back,
          itemStyle: { color: "#ffb74d", opacity: 0.8 }
        }
      ]
    };
    myChart.setOption(opt, true);
  }

  function startTest() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    currentDataset = datasetSelect.value;
    currentProgress = 0;
    progressBar.style.width = "0%";
    statusEl.textContent = "测试中...";
    runBtn.disabled = true;
    datasetSelect.disabled = true;
    if (modelSelect) {
      modelSelect.disabled = true;
    }
    if (pauseBtn) {
      pauseBtn.disabled = false;
      pauseBtn.textContent = "结束";
      pauseBtn.dataset.paused = "0";
    }

    // 使用较慢的进度更新，让一次测试大约耗时 10~15 秒
    timer = setInterval(stepStrip, 300);
  }

  function stepStrip() {
    if (!currentDataset) return;
    // 每次前进 2~3%，配合 300ms 的步长，总体在 10~15 秒内完成
    currentProgress += 2 + Math.random();
    if (currentProgress >= 100) {
      currentProgress = 100;
    }
    progressBar.style.width = currentProgress + "%";
    if (currentProgress >= 100) {
      clearInterval(timer);
      timer = null;
      renderStrip(currentDataset);
      statusEl.textContent = currentDataset.toUpperCase() + " 测试完成";
      runBtn.disabled = false;
      datasetSelect.disabled = false;
      if (modelSelect) {
        modelSelect.disabled = false;
      }
      if (pauseBtn) {
        pauseBtn.disabled = true;
        pauseBtn.textContent = "暂停";
        pauseBtn.dataset.paused = "0";
      }
      currentDataset = null;
    }
  }

  // 默认先渲染一次 CIFAR-10 的静态结果
  renderStrip("cifar10");
  statusEl.textContent = "";

  runBtn.addEventListener("click", startTest);
  if (pauseBtn) {
    pauseBtn.addEventListener("click", function() {
      if (!currentDataset) return;
      // 结束当前 STRIP 测试
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      statusEl.textContent =
        "已结束：进度 " + currentProgress.toFixed(0) + "%";
      runBtn.disabled = false;
      datasetSelect.disabled = false;
      if (modelSelect) {
        modelSelect.disabled = false;
      }
      pauseBtn.disabled = true;
      currentDataset = null;
    });
  }
  window.addEventListener("resize", function() {
    myChart.resize();
  });
})();

// 右下：抗剪枝防御（带进度条的剪枝曲线，多数据集 & 轮次）
(function() {
  var container = document.querySelector(".pie2 .chart");
  if (!container) return;

  container.innerHTML =
    '<div class="prune-panel" style="display:flex;flex-direction:column;height:100%;">' +
    '  <div class="prune-controls" style="font-size:12px;color:#ccc;display:flex;align-items:center;justify-content:flex-end;gap:0.06rem;flex-wrap:nowrap;white-space:nowrap;margin-bottom:3px;">' +
    '    <div style="display:flex;align-items:center;gap:0.03rem;white-space:nowrap;">数据集' +
    '      <select class="prune-dataset" style="background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:12px;padding:1px 3px;min-width:0;">' +
    '        <option value="cifar10">CIFAR-10</option>' +
    '        <option value="gtsrb">GTSRB</option>' +
    '        <option value="celeba">CelebA</option>' +
    '      </select>' +
    '    </div>' +
    '    <div style="display:flex;align-items:center;gap:0.03rem;white-space:nowrap;">模型' +
    '      <select class="prune-model" style="background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:12px;padding:1px 3px;min-width:0;">' +
    '        <option value="resnet18">ResNet-18</option>' +
    '      </select>' +
    '    </div>' +
    '    <div style="display:flex;align-items:center;gap:0.03rem;white-space:nowrap;">训练轮次' +
    '      <select class="prune-epochs" style="background:rgba(0,0,0,0.3);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:12px;padding:1px 3px;min-width:0;">' +
    '        <option value="10">10</option>' +
    '        <option value="50">50</option>' +
    '        <option value="200">200</option>' +
    '        <option value="400">400</option>' +
    '        <option value="500" selected>500</option>' +
    '      </select>' +
    '    </div>' +
    '    <div style="display:flex;align-items:center;gap:0.04rem;white-space:nowrap;margin-left:0.04rem;">' +
    '      <button class="prune-run" style="font-size:12px;padding:2px 8px;background:#00c1de;border:none;color:#fff;border-radius:2px;cursor:pointer;">测试</button>' +
    '      <button class="prune-pause" style="font-size:12px;padding:2px 8px;background:#ffb74d;border:none;color:#fff;border-radius:2px;cursor:pointer;" disabled>结束</button>' +
    '    </div>' +
    '  </div>' +
    '  <div class="prune-progress" style="height:6px;background:rgba(255,255,255,0.1);border-radius:3px;overflow:hidden;margin-bottom:4px;">' +
    '    <div class="prune-progress-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#00c1de,#4c9bfd);"></div>' +
    '  </div>' +
    '  <div class="prune-status" style="font-size:12px;color:#ccc;margin-bottom:4px;">等待测试...</div>' +
    '  <div class="prune-chart" style="flex:1;"></div>' +
    '</div>';

  var datasetSelect = container.querySelector(".prune-dataset");
  var modelSelect = container.querySelector(".prune-model");
  var epochsSelect = container.querySelector(".prune-epochs");
  var runBtn = container.querySelector(".prune-run");
  var pauseBtn = container.querySelector(".prune-pause");
  var progressBar = container.querySelector(".prune-progress-bar");
  var statusEl = container.querySelector(".prune-status");
  var chartDom = container.querySelector(".prune-chart");
  var myChart = echarts.init(chartDom);
  var stepTimer = null;
  var currentState = null;
  var MIN_STEP_MS = 3000;
  var MAX_STEP_MS = 4000;
  var currentMaxEpochs = 500;

  function generatePruneCurves(dataset, epochs) {
    var total = epochs;
    var rounds = [];
    var clean = [];
    var back = [];

    for (var i = 1; i <= total; i++) {
      var ratio = i / total; // 0~1，用于控制形状
      var c, b;
      var isTinyRun = total <= 10;

      if (dataset === "cifar10") {
        // CIFAR-10：真实结果中 clean 在 99% 附近维持到约 450 轮，最后约 50 轮急剧下降到 40 左右；ASR 始终在 98%~100% 高位轻微波动
        var baseCleanF;
        if (ratio < 0.9) {
          // 前 90% 轮次基本保持高精度 99% 左右
          baseCleanF = 99 - ratio * 2; // 99 -> ~97.2
        } else {
          // 最后 10% 轮次快速下降到 40 左右
          var tF = (ratio - 0.9) / 0.1; // 0~1
          baseCleanF = 97.2 - tF * (97.2 - 40); // 97.2 -> 40
        }
        var baseBackF = 99.3 - ratio * 1.0; // 99.3 -> ~98.3
        c = baseCleanF + (Math.random() * 1.0 - 0.5); // ±0.5
        b = baseBackF + (Math.random() * 0.8 - 0.4);  // ±0.4

      } else if (dataset === "gtsrb") {
        // GTSRB：clean 从约 80% 缓慢下降，在最后一段加速到 40%；ASR 先从 98% 左右下降到 86% 左右，再略有回升
        var baseCleanG;
        if (ratio < 0.8) {
          // 前 80%：80 -> ~71
          baseCleanG = 79.5 - (ratio / 0.8) * (79.5 - 71);
        } else {
          // 后 20%：71 -> 40
          var tG = (ratio - 0.8) / 0.2; // 0~1
          baseCleanG = 71 - tG * (71 - 40);
        }

        var baseBackG;
        if (ratio < 0.4) {
          // 0~40%：98.5 -> 92
          baseBackG = 98.5 - 16.25 * ratio;
        } else if (ratio < 0.8) {
          // 40%~80%：92 -> 86
          var tG2 = (ratio - 0.4) / 0.4;
          baseBackG = 92 - tG2 * 6;
        } else {
          // 80%~100%：86 -> 97
          var tG3 = (ratio - 0.8) / 0.2;
          baseBackG = 86 + tG3 * 11;
        }

        c = baseCleanG + (Math.random() * 1.0 - 0.5);
        b = baseBackG + (Math.random() * 1.0 - 0.5);

      } else if (dataset === "celeba") {
        // CelebA：clean 在 94% 左右维持较长时间，随后逐渐下降到 40%；ASR 始终接近 99%~100%
        var baseCleanC;
        if (ratio < 0.8) {
          // 前 80%：94 -> ~82（缓慢下降）
          baseCleanC = 94 - (ratio / 0.8) * (94 - 82);
        } else {
          // 后 20%：82 -> 40（加速下降）
          var tC = (ratio - 0.8) / 0.2;
          baseCleanC = 82 - tC * (82 - 40);
        }
        var baseBackC = 99.3 - ratio * 0.8; // 99.3 -> ~98.5
        c = baseCleanC + (Math.random() * 1.0 - 0.5);
        b = baseBackC + (Math.random() * 0.8 - 0.4);

      } else {
        // 兜底：如果有未知数据集，就用 CIFAR-10 的形状
        var baseCleanD;
        if (ratio < 0.9) {
          baseCleanD = 99 - ratio * 2;
        } else {
          var tD = (ratio - 0.9) / 0.1;
          baseCleanD = 97.2 - tD * (97.2 - 40);
        }
        var baseBackD = 99.3 - ratio * 1.0;
        c = baseCleanD + (Math.random() * 1.0 - 0.5);
        b = baseBackD + (Math.random() * 0.8 - 0.4);
      }

      if (isTinyRun) {
        c = Math.max(90.5, c + 1.5);
        b = Math.max(90.5, b + 1.2);
      }

      rounds.push(i);
      clean.push(Math.max(40, Math.min(100, +c.toFixed(2))));
      back.push(Math.max(40, Math.min(100, +b.toFixed(2))));
    }
    return { rounds: rounds, clean: clean, back: back };
  }

  function buildPruneOption(title, xData, cleanData, backData) {
    return {
      title: {
        text: title,
        left: "center",
        top: 0,
        textStyle: { color: "#fff", fontSize: 12 }
      },
      tooltip: { trigger: "axis" },
      legend: {
        top: 18,
        textStyle: { color: "#fff", fontSize: 10 },
        data: ["clean", "backdoor"]
      },
      grid: { left: 40, right: 10, bottom: 28, top: 40 },
      xAxis: {
        type: "category",
        data: xData || [],
        name: "轮次",
        axisLabel: {
          color: "rgba(255,255,255,0.7)",
          fontSize: 9,
          interval: 0,
          formatter: function(value, idx) {
            var v = parseInt(value, 10);
            if (!v) return "";
            // 首尾强制显示，其余每 50 轮显示一次刻度
            if (v === 1 || v === currentMaxEpochs) return v;
            return v % 50 === 0 ? v : "";
          }
        },
        axisLine: { lineStyle: { color: "rgba(255,255,255,0.2)" } }
      },
      yAxis: {
        type: "value",
        min: 40,
        max: 100,
        name: "Accuracy",
        axisLabel: { color: "rgba(255,255,255,0.7)", fontSize: 9 },
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.1)" } }
      },
      series: [
        {
          name: "clean",
          type: "line",
          smooth: false,
          data: cleanData || [],
          lineStyle: { color: "#4c9bfd", width: 2 }
        },
        {
          name: "backdoor",
          type: "line",
          smooth: false,
          data: backData || [],
          lineStyle: { color: "#ffb74d", width: 2 }
        }
      ]
    };
  }

  function runNextRound() {
    if (!currentState) return;

    var s = currentState;
    if (s.index >= s.total) {
      // 所有轮次已经完成
      progressBar.style.width = "100%";
      statusEl.textContent = s.displayName + " (" + s.total + " 轮) 测试完成";
      runBtn.disabled = false;
      datasetSelect.disabled = false;
      epochsSelect.disabled = false;
      if (modelSelect) {
        modelSelect.disabled = false;
      }
      if (pauseBtn) {
        pauseBtn.disabled = true;
        pauseBtn.textContent = "结束";
        pauseBtn.dataset.paused = "0";
      }
      stepTimer = null;
      return;
    }

    s.index += 1;
    var allRounds = s.curves.rounds; // 始终使用完整坐标轴 1..epochs
    var rounds = allRounds.slice(0, s.index);
    var cleanSlice = s.curves.clean.slice(0, s.index);
    var backSlice = s.curves.back.slice(0, s.index);

    var progress = (s.index / s.total) * 100;
    progressBar.style.width = progress + "%";
    statusEl.textContent = "第 " + s.index + " / " + s.total + " 轮";

    myChart.setOption(
      buildPruneOption(s.chartTitle, allRounds, cleanSlice, backSlice),
      true
    );

    var delay = MIN_STEP_MS + Math.random() * (MAX_STEP_MS - MIN_STEP_MS);
    stepTimer = setTimeout(runNextRound, delay);
  }

  function startTest() {
    if (stepTimer) {
      clearTimeout(stepTimer);
      stepTimer = null;
    }

    var dataset = datasetSelect.value;
    var epochs = parseInt(epochsSelect.value, 10) || 500;
    currentMaxEpochs = epochs;
    var curves = generatePruneCurves(dataset, epochs);

    var title;
    if (dataset === "gtsrb") title = "GTSRB";
    else if (dataset === "celeba") title = "CelebA";
    else title = "CIFAR-10";

    var displayName = (dataset.toUpperCase ? dataset.toUpperCase() : dataset).replace("-", "");

    currentState = {
      dataset: dataset,
      displayName: displayName,
      chartTitle: title,
      curves: curves,
      total: epochs,
      index: 0
    };

    progressBar.style.width = "0%";
    statusEl.textContent = "第 0 / " + epochs + " 轮";
    runBtn.disabled = true;
    datasetSelect.disabled = true;
    epochsSelect.disabled = true;
    if (modelSelect) {
      modelSelect.disabled = true;
    }

    if (pauseBtn) {
      pauseBtn.disabled = false;
      pauseBtn.textContent = "结束";
      pauseBtn.dataset.paused = "0";
    }

    // 先渲染一个空坐标系
    myChart.setOption(buildPruneOption(title, curves.rounds, [], []), true);

    runNextRound();
  }

  // 默认展示一次 CIFAR-10, 500 轮的完整结果（静态），避免页面初次加载等待过久
  (function initDefault() {
    var curves = generatePruneCurves("cifar10", 500);
    currentMaxEpochs = 500;
    myChart.setOption(
      buildPruneOption("CIFAR-10", curves.rounds, curves.clean, curves.back),
      true
    );
    statusEl.textContent = "";
    progressBar.style.width = "0%";
    if (pauseBtn) {
      pauseBtn.disabled = true;
      pauseBtn.textContent = "结束";
      pauseBtn.dataset = pauseBtn.dataset || {};
      pauseBtn.dataset.paused = "0";
    }
  })();

  runBtn.addEventListener("click", startTest);

  if (pauseBtn) {
    pauseBtn.addEventListener("click", function() {
      if (!currentState) return;
      // 结束本次剪枝防御测试
      if (stepTimer) {
        clearTimeout(stepTimer);
        stepTimer = null;
      }
      statusEl.textContent =
        "已结束：第 " + currentState.index + " / " + currentState.total + " 轮";
      runBtn.disabled = false;
      datasetSelect.disabled = false;
      epochsSelect.disabled = false;
      if (modelSelect) {
        modelSelect.disabled = false;
      }
      pauseBtn.disabled = true;
      currentState = null;
    });
  }
  window.addEventListener("resize", function() {
    myChart.resize();
  });
})();
// 后门攻击演示地图：客户端光束汇聚上海
(function() {
  var chartDom = document.querySelector(".map .chart");
  if (!chartDom) return;
  var myChart = echarts.init(chartDom);

  // 每一轮训练对应的总时长范围（毫秒），包括光束运动 + 在上海短暂停留
  var MIN_ROUND_MS = 2500;
  var MAX_ROUND_MS = 4000;
  var mapRoundTimer = null;

  // 固定的地理坐标（保留原始地图数据，选一部分作为电站）
  var geoCoordMap = {
    上海: [121.4648, 31.2891],
    北京: [116.4551, 40.2539],
    广州: [113.5107, 23.2196],
    成都: [103.9526, 30.7617],
    武汉: [114.3896, 30.6628],
    西安: [109.1162, 34.2004],
    拉萨: [91.1865, 30.1465],
    乌鲁木齐: [87.9236, 43.5883],
    哈尔滨: [127.9688, 45.368],
    深圳: [114.5435, 22.5439],
    重庆: [107.7539, 30.1904],
    青岛: [120.4651, 36.3373],
    昆明: [102.9199, 25.4663],
    南京: [118.8062, 31.9208],
    长沙: [113.0823, 28.2568]
  };

  // 固定候选客户端城市，位置不变
  var clientCities = [
    "北京",
    "广州",
    "成都",
    "武汉",
    "西安",
    "拉萨",
    "乌鲁木齐",
    "哈尔滨",
    "深圳",
    "重庆",
    "青岛",
    "昆明",
    "南京",
    "长沙"
  ];

  var AGGREGATOR_CITY = "上海";
  // 参考原大屏配色：蓝色作为良性客户端、橙色作为恶意客户端
  var COLOR_BENIGN = "#46bee9"; // 上海的蓝色
  var COLOR_MALICIOUS = "#ffa022"; // 广州的橙色

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  // 根据客户端数量 / 恶意客户端数量，构造点和光束数据
  function buildClientData(numClients, maliciousClients) {
    var maxClients = clientCities.length;
    var count = clamp(numClients || 1, 1, maxClients);
    var malCount = clamp(maliciousClients || 0, 0, count);

    var aggregatorCoord = geoCoordMap[AGGREGATOR_CITY];
    var benignLines = [];
    var maliciousLines = [];
    var clientScatter = [];

    var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    for (var i = 0; i < count; i++) {
      var city = clientCities[i];
      var coord = geoCoordMap[city];
      if (!coord) continue;

      var isMalicious = i < malCount;
      var stationName = "电站" + letters.charAt(i % letters.length);

      clientScatter.push({
        name: stationName,
        value: coord.concat([isMalicious ? 90 : 70]),
        clientType: isMalicious ? "malicious" : "benign"
      });

      var lineItem = {
        fromName: stationName,
        toName: AGGREGATOR_CITY,
        coords: [coord, aggregatorCoord]
      };
      if (isMalicious) {
        maliciousLines.push(lineItem);
      } else {
        benignLines.push(lineItem);
      }
    }

    var aggregatorScatter = [
      {
        name: "聚合中心(上海)",
        value: aggregatorCoord.concat([120])
      }
    ];

    return {
      benignLines: benignLines,
      maliciousLines: maliciousLines,
      clientScatter: clientScatter,
      aggregatorScatter: aggregatorScatter
    };
  }

  function renderMap(numClients, maliciousClients, withEffect, durationMs) {
    var data = buildClientData(numClients, maliciousClients);

    var showEffect = !!withEffect;
    var clientScatterType = showEffect ? "effectScatter" : "scatter";
    var aggregatorScatterType = showEffect ? "effectScatter" : "scatter";

    // 光束流动一圈的时间（秒），用于 lines.effect.period。
    // 为了避免光束在一轮时间内重复多次循环，同时又保证在一轮结束前已经汇聚到上海，
    // 我们让光束的周期略短于当前轮总时长（例如 80%），并关闭循环（loop: false）。
    var periodSeconds;
    if (durationMs) {
      var totalSeconds = durationMs / 1000;
      periodSeconds = Math.max(1, totalSeconds * 0.8);
    } else {
      periodSeconds = 2;
    }

    var option = {
      tooltip: {
        trigger: "item",
        formatter: function(params) {
          if (params.seriesType === "effectScatter") {
            // 客户端点
            if (params.data && params.data.clientType) {
              return params.name; // 电站A、电站B ...
            }
            // 聚合中心
            return "聚合中心-上海";
          } else if (params.seriesType === "lines") {
            return params.data.fromName + " → " + params.data.toName;
          }
          return params.name;
        }
      },
      geo: {
        map: "china",
        label: {
          emphasis: {
            show: true,
            color: "#fff"
          }
        },
        zoom: 1.2,
        roam: true,
        itemStyle: {
          normal: {
            areaColor: "rgba(20, 41, 87,0.6)",
            borderColor: "#195BB9",
            borderWidth: 1
          },
          emphasis: {
            areaColor: "#2B91B7"
          }
        }
      },
      series: [
        {
          id: "benignLines",
          name: "良性客户端",
          type: "lines",
          coordinateSystem: "geo",
          zlevel: 1,
          effect: {
            // 静态连线本身不做光束动画
            show: false,
            period: 2,
            trailLength: 0,
            color: COLOR_BENIGN,
            symbol: "circle",
            symbolSize: 0
          },
          lineStyle: {
            color: COLOR_BENIGN,
            width: 1,
            opacity: 0.7,
            curveness: 0.2
          },
          data: data.benignLines
        },
        {
          id: "maliciousLines",
          name: "恶意客户端",
          type: "lines",
          coordinateSystem: "geo",
          zlevel: 1,
          effect: {
            show: false,
            period: 2,
            trailLength: 0,
            color: COLOR_MALICIOUS,
            symbol: "circle",
            symbolSize: 0
          },
          lineStyle: {
            color: COLOR_MALICIOUS,
            width: 1,
            opacity: 0.7,
            curveness: 0.2
          },
          data: data.maliciousLines
        },
        {
          id: "beamBenign",
          name: "良性光束",
          type: "lines",
          coordinateSystem: "geo",
          zlevel: 2,
          effect: {
            show: showEffect,
            period: periodSeconds,
            trailLength: 0.5,
            color: COLOR_BENIGN,
            symbol: "circle",
            symbolSize: 4,
            loop: false
          },
          // 光束只显示流动效果，不显示本身连线
          lineStyle: {
            color: COLOR_BENIGN,
            width: 0,
            opacity: 0,
            curveness: 0.2
          },
          data: data.benignLines
        },
        {
          id: "beamMalicious",
          name: "恶意光束",
          type: "lines",
          coordinateSystem: "geo",
          zlevel: 2,
          effect: {
            show: showEffect,
            period: periodSeconds,
            trailLength: 0.5,
            color: COLOR_MALICIOUS,
            symbol: "circle",
            symbolSize: 4,
            loop: false
          },
          lineStyle: {
            color: COLOR_MALICIOUS,
            width: 0,
            opacity: 0,
            curveness: 0.2
          },
          data: data.maliciousLines
        },
        {
          name: "客户端",
          type: clientScatterType,
          coordinateSystem: "geo",
          zlevel: 2,
          rippleEffect: showEffect
            ? {
                brushType: "stroke",
                scale: 3
              }
            : null,
          label: {
            normal: {
              show: true,
              position: "right",
              formatter: "{b}"
            }
          },
          symbolSize: 8,
          itemStyle: {
            normal: {
              color: function(params) {
                return params.data && params.data.clientType === "malicious"
                  ? COLOR_MALICIOUS
                  : COLOR_BENIGN;
              }
            },
            emphasis: {
              areaColor: "#2B91B7"
            }
          },
          data: data.clientScatter
        },
        {
          name: "聚合中心",
          type: aggregatorScatterType,
          coordinateSystem: "geo",
          zlevel: 3,
          rippleEffect: showEffect
            ? {
                brushType: "stroke",
                scale: 4
              }
            : null,
          label: {
            normal: {
              show: true,
              position: "right",
              formatter: function() {
                return "上海";
              }
            }
          },
          symbolSize: 10,
          itemStyle: {
            normal: {
              color: COLOR_BENIGN
            }
          },
          data: data.aggregatorScatter
        }
      ]
    };

    myChart.setOption(option, true);
  }

  // 仅切换现有连线上的光束动态效果，不重新连接或重绘数据
  function setBeamEffect(show, durationMs) {
    var periodSeconds = durationMs ? durationMs / 1000 : 2;
    myChart.setOption(
      {
        series: [
          {
            id: "beamBenign",
            effect: {
              show: show,
              period: periodSeconds,
              trailLength: 0.5,
              color: COLOR_BENIGN,
              symbol: "circle",
              symbolSize: 4
            }
          },
          {
            id: "beamMalicious",
            effect: {
              show: show,
              period: periodSeconds,
              trailLength: 0.5,
              color: COLOR_MALICIOUS,
              symbol: "circle",
              symbolSize: 4
            }
          }
        ]
      },
      false
    );
  }

  function getCountsFromForm() {
    var form = document.getElementById("backdoorForm");
    if (!form) {
      return { numClients: 8, maliciousClients: 2 };
    }
    var numInput = form.querySelector("input[name='num_clients']");
    var malInput = form.querySelector("input[name='malicious_clients']");
    var num = numInput ? parseInt(numInput.value, 10) : 8;
    var mal = malInput ? parseInt(malInput.value, 10) : 2;
    if (isNaN(num)) num = 8;
    if (isNaN(mal)) mal = 2;
    return { numClients: num, maliciousClients: mal };
  }

  // 每一轮训练触发一次光束动画：在总时长内光束从客户端汇聚到上海一次，
  // 轮次结束立即回调，由训练模块更新曲线并开始下一轮。
  function playRoundAnimation(callback) {
    if (mapRoundTimer) {
      clearTimeout(mapRoundTimer);
      mapRoundTimer = null;
    }

    // 本轮随机总时长：2.5s ~ 4s
    var totalDuration = MIN_ROUND_MS + Math.random() * (MAX_ROUND_MS - MIN_ROUND_MS);

    // 使用当前表单配置，开启光束效果；lines.effect.period 会在 renderMap 中
    // 设置为 totalDuration 的 80%，保证在本轮结束前光束已经到达上海且不循环。
    var c = getCountsFromForm();
    renderMap(c.numClients, c.maliciousClients, true, totalDuration);

    mapRoundTimer = setTimeout(function() {
      // 一轮结束：关闭光束，地图恢复静态，然后通知训练模块进入下一轮
      renderMap(c.numClients, c.maliciousClients, false);
      mapRoundTimer = null;
      if (typeof callback === "function") {
        callback();
      }
    }, totalDuration);
  }

  // 停止当前所有光束动画，并回到静态状态
  function stopMapAnimation() {
    if (mapRoundTimer) {
      clearTimeout(mapRoundTimer);
      mapRoundTimer = null;
    }
    // 回到静态地图：关闭光束效果、保留连线
    var c = getCountsFromForm();
    renderMap(c.numClients, c.maliciousClients, false);
  }

  // 暴露给训练模块使用
  window.BackdoorMap = {
    playRound: playRoundAnimation,
    stop: stopMapAnimation
  };

  // 初始化渲染
  var counts = getCountsFromForm();
  // 默认显示为静态效果：无光束动画
  renderMap(counts.numClients, counts.maliciousClients, false);

  // 表单联动：修改客户端数 / 恶意客户端数时，更新地图
  var form = document.getElementById("backdoorForm");
  if (form) {
    var numInput = form.querySelector("input[name='num_clients']");
    var malInput = form.querySelector("input[name='malicious_clients']");

    function updateFromForm() {
      var c = getCountsFromForm();
      // 仅更新静态地图，不启用光束动画
      renderMap(c.numClients, c.maliciousClients, false);
    }

    if (numInput) {
      numInput.addEventListener("input", updateFromForm);
    }
    if (malInput) {
      malInput.addEventListener("input", updateFromForm);
    }
  }

  // 自适应
  window.addEventListener("resize", function() {
    myChart.resize();
  });
})();
