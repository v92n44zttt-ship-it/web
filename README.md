# 电力 AI 安全交互实验平台（React）

## 本地运行

```bash
npm install --cache .npm-cache
npm run dev
```

根据终端提示打开本地地址。登录账号和密码均为 `admin`。

## 生产构建

```bash
npm run build
npm run preview
```

构建结果位于 `dist`。

## 工程结构

- `src/main.jsx`：React 入口、登录页、模块导航和三个实验页面。
- `src/react-app.css`：React 层补充样式。
- `public/assets`：字体、图片、公共样式及 ECharts 运行库。
- `myEcharts`：原实验页面与实验算法脚本，作为迁移期间的兼容数据源保留。

当前采用渐进式迁移：页面生命周期、登录和模块切换已经由 React 管理；复杂的 ECharts 实验逻辑通过兼容适配层加载，以保持原实验效果和参数交互不变。
