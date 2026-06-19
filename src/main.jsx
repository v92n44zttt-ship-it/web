import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import backdoorDocument from "../myEcharts/index.html?raw";
import modelDocument from "../myEcharts/model_poison.html?raw";
import dataDocument from "../myEcharts/data_poison.html?raw";
import backdoorScript from "../myEcharts/js/index.js?raw";
import modelScript from "../myEcharts/js/model_poison.js?raw";
import dataScript from "../myEcharts/js/data_poison.js?raw";
import "./react-app.css";

const modules = {
  backdoor: {
    title: "联邦后门攻击与防御实验",
    document: backdoorDocument,
    script: backdoorScript,
  },
  model: {
    title: "模型投毒防御实验",
    document: modelDocument,
    script: modelScript,
  },
  data: {
    title: "数据投毒防御实验",
    document: dataDocument,
    script: dataScript,
  },
};

function getPage() {
  const page = new URLSearchParams(location.search).get("page");
  return modules[page] ? page : "login";
}

function extractMainbox(documentText) {
  const parsed = new DOMParser().parseFromString(documentText, "text/html");
  return parsed.querySelector(".mainbox")?.outerHTML || "";
}

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="showTime">
      当前时间：{now.getFullYear()}年{now.getMonth() + 1}月{now.getDate()}-
      {now.getHours()}时{now.getMinutes()}分{now.getSeconds()}秒
    </div>
  );
}

function Header({ page, title }) {
  const links = [
    ["backdoor", "后门攻击"],
    ["model", "模型投毒"],
    ["data", "数据投毒"],
  ];
  return (
    <header>
      <nav className="header-nav" aria-label="研究模块">
        {links.map(([key, label]) => (
          <a key={key} className={`header-nav-btn ${page === key ? "active" : ""}`} href={`?page=${key}`}>
            {label}
          </a>
        ))}
      </nav>
      <h1>{title}</h1>
      <Clock />
    </header>
  );
}

function ExperimentPage({ page }) {
  const config = modules[page];
  const markup = useMemo(() => extractMainbox(config.document), [config.document]);

  useEffect(() => {
    document.body.className = "experiment-page";
    document.title = config.title;
    const source = config.script.replaceAll('"images/', '"./assets/images/').replaceAll("'images/", "'./assets/images/");
    const timer = setTimeout(() => {
      try {
        Function(`${source}\n//# sourceURL=${page}-experiment.js`)();
      } catch (error) {
        console.error(`无法初始化${config.title}`, error);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [config, page]);

  return (
    <>
      <Header page={page} title={config.title} />
      <div dangerouslySetInnerHTML={{ __html: markup }} />
    </>
  );
}

function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    document.body.className = "login-page";
    document.title = "电力AI安全交互实验平台";
  }, []);

  function submit(event) {
    event.preventDefault();
    if (username.trim() === "admin" && password.trim() === "admin") {
      location.href = "?page=backdoor";
      return;
    }
    setError("账号或密码错误，请输入 admin / admin");
    setPassword("");
  }

  return (
    <div className="login-shell">
      <div className="login-brand">电力AI安全交互实验平台</div>
      <form className="login-card glass-card" onSubmit={submit}>
        <div className="login-card-title">登录账号</div>
        <label className="login-field">
          <span className="login-icon">👤</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="请输入账号" autoComplete="username" />
        </label>
        <label className="login-field">
          <span className="login-icon">🔒</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="请输入密码" autoComplete="current-password" autoFocus={Boolean(error)} />
        </label>
        <div className="login-links"><span>注册用户</span><span>Forgot Password</span></div>
        {error && <div className="react-login-error" role="alert">{error}</div>}
        <button className="login-btn" type="submit">登录</button>
      </form>
    </div>
  );
}

function App() {
  const page = getPage();
  return page === "login" ? <LoginPage /> : <ExperimentPage page={page} />;
}

createRoot(document.getElementById("root")).render(<App />);
