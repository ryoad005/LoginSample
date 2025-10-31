"use client";
import { useMemo, useState } from "react";
import type { GqlApi } from "../../lib/authApi";
import { MailIcon, LockIcon } from "./Icons";

export default function AuthForm({ api }:{ api: GqlApi }){
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("pass1234");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const canSubmit = useMemo(() => email.length > 3 && password.length >= 8 && !loading, [email, password, loading]);

  const submit = async (m: "login" | "signup") => {
    try {
      setLoading(true); setMsg("");
      const { accessToken } = (m === "login"
        ? (await api.login(email, password)).login
        : (await api.signup(email, password)).signup);
      sessionStorage.setItem("access", accessToken);
      setMsg("✅ 成功。/protected へ");
    } catch (e: any) {
      setMsg("❌ 失敗: " + (e?.message ?? "不明なエラー"));
    } finally { setLoading(false); }
  };

  return (
    <>
      <nav className="tabs" role="tablist" aria-label="auth mode">
        <button role="tab" aria-selected={mode === "login"} className={`tab ${mode === "login" ? "selected" : ""}`} onClick={() => setMode("login")}>ログイン</button>
        <button role="tab" aria-selected={mode === "signup"} className={`tab ${mode === "signup" ? "selected" : ""}`} onClick={() => setMode("signup")}>サインアップ</button>
      </nav>

      <form onSubmit={(e)=>{ e.preventDefault(); if (canSubmit) submit(mode); }} aria-live="polite">
        <label className="field">
          <span>メールアドレス</span>
          <div className="input">
            <MailIcon />
            <input required type="email" value={email} autoComplete="email" onChange={(e)=>setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
        </label>
        <label className="field">
          <span>パスワード</span>
          <div className="input">
            <LockIcon />
            <input required type="password" value={password} autoComplete={mode === "login" ? "current-password" : "new-password"} onChange={(e)=>setPassword(e.target.value)} placeholder="8文字以上" minLength={8} />
          </div>
          <small className="hint">最低 8 文字</small>
        </label>
        <div className="actions">
          <button type="submit" disabled={!canSubmit} className="btn">{loading ? (mode === "login" ? "Checking…" : "Creating…") : (mode === "login" ? "Login" : "Sign up")}</button>
          <button type="button" className="btn secondary" onClick={()=>submit(mode === "login" ? "signup" : "login")} disabled={!canSubmit}>
            {mode === "login" ? "Sign up" : "Login"}
          </button>
        </div>
        {msg && <p className={`msg ${msg.startsWith("✅") ? "ok" : msg.startsWith("❌") ? "err" : ""}`}>{msg}</p>}
      </form>

      <style jsx>{`
        .tabs{ display:flex; gap:6px; padding:10px 12px 0 12px }
        .tab{ flex:1; position:relative; text-align:center; cursor:pointer; border-radius:12px; padding:10px 12px; color:#94a3b8; border:1px dashed transparent; background:transparent; font-weight:700 }
        .tab.selected{ color:#e5e7eb }
        .tab.selected::after{ content:""; position:absolute; inset:auto 16px 0; height:3px; border-radius:2px; background:linear-gradient(90deg,#6366f1,#22d3ee) }
        form{ padding:10px 28px 24px; display:grid; gap:14px }
        .field{ display:grid; gap:6px }
        .input{ display:flex; align-items:center; gap:10px; border:1px solid rgba(148,163,184,.35); background:#0b1220; color:#e5e7eb; border-radius:12px; padding:12px 14px; outline:none; transition:.2s }
        .input:focus-within{ border-color:#6366f1; box-shadow:0 0 0 4px rgba(99,102,241,.12) }
        .input input{ all:unset; flex:1 }
        .hint{ font-size:12px; color:#94a3b8 }
        .actions{ display:flex; gap:10px; margin-top:6px }
        .btn{ appearance:none; border:0; cursor:pointer; font-weight:800; padding:12px 16px; border-radius:12px; width:100%; background:linear-gradient(135deg,#6366f1,#22d3ee); color:white; box-shadow:0 6px 20px rgba(34,211,238,.25); transition:transform .06s ease, filter .2s ease }
        .btn[disabled]{ opacity:.6; cursor:not-allowed }
        .btn.secondary{ background:#0b1220; color:#e5e7eb; border:1px solid rgba(148,163,184,.35); box-shadow:none }
        .btn.secondary:hover{ filter:brightness(1.08) }
        .msg{ margin:6px 2px 0; font-size:14px }
        .msg.ok{ color:#10b981 } .msg.err{ color:#ef4444 }
        @media (max-width:360px){ .actions{ flex-direction:column } }
      `}</style>
    </>
  );
}