"use client";
import { useMemo, useState } from "react";

/**
 * NOTE: The previous build error came from alias import "@/lib/gql" not resolving
 * in the sandbox. This version removes that static import and resolves the API at runtime.
 * If a real implementation exists, set `window.__gql = { login, signup }` before rendering.
 * Otherwise, a safe in-memory mock is used (and self-tests are available).
 */

type LoginResp = { login: { accessToken: string } };
type SignupResp = { signup: { accessToken: string } };

type GqlApi = {
  login: (email: string, password: string) => Promise<LoginResp>;
  signup: (email: string, password: string) => Promise<SignupResp>;
  /** present only on the mock */
  __mock?: true;
};

function resolveGql(): GqlApi {
  // Use injected real API if present
  const injected = (typeof window !== "undefined" && (window as any).__gql) as GqlApi | undefined;
  if (injected && typeof injected.login === "function" && typeof injected.signup === "function") {
    return injected;
  }
  // Fallback to mock for sandbox/demo
  return createMockGql();
}

function createMockGql(): GqlApi {
  const users = new Map<string, string>(); // email -> password
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const gen = (email: string) => `mock_${Math.random().toString(36).slice(2)}_${Date.now()}_${email}`;

  return {
    __mock: true,
    async signup(email: string, password: string): Promise<SignupResp> {
      await sleep(300);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("メールアドレスが不正です");
      if (password.length < 8) throw new Error("パスワードは8文字以上");
      if (users.has(email)) throw new Error("既に登録されています");
      users.set(email, password);
      return { signup: { accessToken: gen(email) } };
    },
    async login(email: string, password: string): Promise<LoginResp> {
      await sleep(250);
      if (!users.has(email)) throw new Error("ユーザーが見つかりません");
      if (users.get(email) !== password) throw new Error("パスワードが違います");
      return { login: { accessToken: gen(email) } };
    },
  };
}

export default function Page() {
  const api = useMemo(resolveGql, []);
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("pass1234");
  const [msg, setMsg] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const canSubmit = useMemo(() => email.length > 3 && password.length >= 8 && !loading, [email, password, loading]);

  const submit = async (m: "login" | "signup") => {
    try {
      setLoading(true);
      setMsg("");
      const { accessToken } = (m === "login"
        ? (await api.login(email, password)).login
        : (await api.signup(email, password)).signup);
      sessionStorage.setItem("access", accessToken);
      setMsg("✅ 成功。/protected へ");
    } catch (e: any) {
      setMsg("❌ 失敗: " + (e?.message ?? "不明なエラー"));
    } finally {
      setLoading(false);
    }
  };

  // --- Self Tests (only enabled when using the mock API) ---
  const usingMock = !!api.__mock;
  const [testLog, setTestLog] = useState<string[]>([]);
  const log = (s: string) => setTestLog((p) => [...p, `${new Date().toLocaleTimeString()}  ${s}`]);
  const clearLog = () => setTestLog([]);

  const runSmoke = async () => {
    clearLog();
    if (!usingMock) { log("外部API使用中のためセルフテストは無効"); return; }
    try {
      const e = `user+${Math.random().toString(36).slice(2, 6)}@example.com`;
      const p = "abcdefgh";
      log("[SMOKE] サインアップ成功を期待");
      const s = await api.signup(e, p);
      if (!s.signup.accessToken) throw new Error("トークン欠落");
      log("  ✅ signup token OK");

      log("[SMOKE] ログイン成功を期待");
      const l = await api.login(e, p);
      if (!l.login.accessToken) throw new Error("トークン欠落");
      log("  ✅ login token OK");

      log("[SMOKE] セッション保存を確認");
      sessionStorage.setItem("access", l.login.accessToken);
      if (!sessionStorage.getItem("access")) throw new Error("保存失敗");
      log("  ✅ sessionStorage OK");
      log("🎉 SMOKE PASSED");
    } catch (err: any) {
      log("❌ SMOKE FAILED: " + (err?.message ?? err));
    }
  };

  const runEdge = async () => {
    if (!usingMock) { log("外部API使用中のためエッジテストは無効"); return; }
    try {
      log("[EDGE] 短いパスワードでサインアップは失敗する");
      await api.signup("edge@example.com", "short").then(
        () => { throw new Error("想定外の成功"); },
        (e) => log("  ✅ 失敗を検出: " + e.message)
      );

      log("[EDGE] 未登録ユーザーはログイン失敗");
      await api.login("nobody@example.com", "abcdefgh").then(
        () => { throw new Error("想定外の成功"); },
        (e) => log("  ✅ 失敗を検出: " + e.message)
      );

      log("[EDGE] 重複サインアップは失敗");
      const e2 = "dup@example.com"; const p2 = "abcdefgh";
      await api.signup(e2, p2);
      await api.signup(e2, p2).then(
        () => { throw new Error("想定外の成功"); },
        (e) => log("  ✅ 失敗を検出: " + e.message)
      );
      log("🧪 EDGE PASSED（想定した失敗を適切に検出）");
    } catch (err: any) {
      log("❌ EDGE FAILED: " + (err?.message ?? err));
    }
  };

  return (
    <div className="page">
      <main className="card" role="region" aria-labelledby="title">
        <header className="header">
          <h1 id="title" className="title">ログイン / サインアップ</h1>
          <p className="subtitle">メールとパスワードを入力してください。</p>
        </header>

        <nav className="tabs" role="tablist" aria-label="auth mode">
          <button
            role="tab"
            aria-selected={mode === "login"}
            className={`tab ${mode === "login" ? "selected" : ""}`}
            onClick={() => setMode("login")}
          >ログイン</button>
          <button
            role="tab"
            aria-selected={mode === "signup"}
            className={`tab ${mode === "signup" ? "selected" : ""}`}
            onClick={() => setMode("signup")}
          >サインアップ</button>
        </nav>

        <form
          onSubmit={(e) => { e.preventDefault(); if (canSubmit) submit(mode); }}
          aria-live="polite"
        >
          <label className="field">
            <span>メールアドレス</span>
            <div className="input">
              <MailIcon />
              <input
                required
                type="email"
                value={email}
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
          </label>

          <label className="field">
            <span>パスワード</span>
            <div className="input">
              <LockIcon />
              <input
                required
                type="password"
                value={password}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8文字以上"
                minLength={8}
              />
            </div>
            <small className="hint">最低 8 文字</small>
          </label>

          <div className="actions">
            {mode === "signup" ? (
              <button type="submit" disabled={!canSubmit} className="btn">
                {loading ? "Creating…" : "Sign up"}
              </button>
            ) : (
              <button type="submit" disabled={!canSubmit} className="btn">
                {loading ? "Checking…" : "Login"}
              </button>
            )}
            <button
              type="button"
              className="btn secondary"
              onClick={() => submit(mode === "login" ? "signup" : "login")}
              disabled={!canSubmit}
              title={mode === "login" ? "サインアップを実行" : "ログインを実行"}
            >
              {mode === "login" ? "Sign up" : "Login"}
            </button>
          </div>

          {msg && <p className={`msg ${msg.startsWith("✅") ? "ok" : msg.startsWith("❌") ? "err" : ""}`}>{msg}</p>}
        </form>

        <section className="tests">
          <details>
            <summary>🧪 セルフテスト {usingMock ? "(モック有効)" : "(外部API使用中: 無効)"}</summary>
            <div className="test-actions">
              <button className="btn small" type="button" onClick={runSmoke} disabled={!usingMock}>Smoke</button>
              <button className="btn small" type="button" onClick={runEdge} disabled={!usingMock}>Edge</button>
              <button className="btn small secondary" type="button" onClick={clearLog}>Clear</button>
            </div>
            <pre className="log" aria-live="polite">{testLog.join("\n") || "(ログなし)"}</pre>
          </details>
        </section>
      </main>

      <style jsx>{`
        :global(html, body) { height: 100%; }
        .page{
          min-height:100vh;
          display:grid; place-items:center; padding:24px;
          color:#e5e7eb; background:
            radial-gradient(1200px 600px at 10% -10%, rgba(99,102,241,.35), transparent 60%),
            radial-gradient(1000px 500px at 90% 0%, rgba(34,211,238,.25), transparent 60%),
            linear-gradient(180deg, #0b1020 0%, #0f172a 60%);
          font-family: "Yu Gothic Medium","Meiryo","MS Gothic",system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;
        }
        .card{
          width:min(520px, 92vw);
          background:#0b1220dd; backdrop-filter: blur(10px);
          border-radius:18px; border:1px solid rgba(148,163,184,.18);
          box-shadow:0 10px 30px rgba(2,6,23,.35);
          overflow:hidden;
        }
        .header{ padding:24px 28px 6px; }
        .title{ font-weight:800; letter-spacing:.01em; line-height:1.1; font-size:clamp(20px,3vw,28px); margin:0 }
        .subtitle{ color:#94a3b8; margin:8px 0 0 0; font-size:14px }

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
        .btn.small{ width:auto; padding:8px 12px; font-weight:700 }
        .btn:active{ transform:translateY(1px) }
        .btn[disabled]{ opacity:.6; cursor:not-allowed }
        .btn.secondary{ background:#0b1220; color:#e5e7eb; border:1px solid rgba(148,163,184,.35); box-shadow:none }
        .btn.secondary:hover{ filter:brightness(1.08) }

        .msg{ margin:6px 2px 0; font-size:14px }
        .msg.ok{ color:#10b981 }
        .msg.err{ color:#ef4444 }

        .tests{ border-top:1px solid rgba(148,163,184,.15); background:rgba(2,6,23,.25); }
        .test-actions{ display:flex; gap:8px; padding:12px 28px 0 }
        .log{ margin:10px 28px 20px; max-height:160px; overflow:auto; background:#0b1220; border:1px solid rgba(148,163,184,.25); border-radius:10px; padding:10px; }

        @media (max-width:360px){ .actions{ flex-direction:column } }
      `}</style>
    </div>
  );
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 6h16v12H4z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="10" width="18" height="10" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 10V8a5 5 0 0 1 10 0v2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
