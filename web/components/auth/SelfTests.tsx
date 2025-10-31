"use client";
import { useState } from "react";
import type { GqlApi } from "../../lib/authApi";
export default function SelfTests({ api }:{ api: GqlApi }){
  const usingMock = !!api.__mock;
  const [log, setLog] = useState<string[]>([]);
  const push = (s:string)=>setLog((p)=>[...p, `${new Date().toLocaleTimeString()}  ${s}`]);
  const clear = ()=>setLog([]);

  const smoke = async ()=>{
    clear();
    if(!usingMock){ push("外部API使用中のためセルフテストは無効"); return; }
    try{
      const e = `user+${Math.random().toString(36).slice(2,6)}@example.com`;
      const p = "abcdefgh";
      push("[SMOKE] サインアップ成功を期待");
      const s = await api.signup(e,p); if(!s.signup.accessToken) throw new Error("トークン欠落"); push("  ✅ signup token OK");
      push("[SMOKE] ログイン成功を期待");
      const l = await api.login(e,p); if(!l.login.accessToken) throw new Error("トークン欠落"); push("  ✅ login token OK");
      sessionStorage.setItem("access", l.login.accessToken); if(!sessionStorage.getItem("access")) throw new Error("保存失敗"); push("  ✅ sessionStorage OK");
      push("🎉 SMOKE PASSED");
    }catch(err:any){ push("❌ SMOKE FAILED: "+(err?.message??err)); }
  };

  const edge = async ()=>{
    if(!usingMock){ push("外部API使用中のためエッジテストは無効"); return; }
    try{
      push("[EDGE] 短いパスワードでサインアップは失敗する");
      await api.signup("edge@example.com","short").then(()=>{ throw new Error("想定外の成功"); },(e)=>push("  ✅ 失敗: "+e.message));
      push("[EDGE] 未登録ユーザーはログイン失敗");
      await api.login("nobody@example.com","abcdefgh").then(()=>{ throw new Error("想定外の成功"); },(e)=>push("  ✅ 失敗: "+e.message));
      push("[EDGE] 重複サインアップは失敗");
      const e2="dup@example.com", p2="abcdefgh"; await api.signup(e2,p2);
      await api.signup(e2,p2).then(()=>{ throw new Error("想定外の成功"); },(e)=>push("  ✅ 失敗: "+e.message));
      push("🧪 EDGE PASSED");
    }catch(err:any){ push("❌ EDGE FAILED: "+(err?.message??err)); }
  };

  return (
    <section className="tests">
      <details>
        <summary>🧪 セルフテスト {usingMock ? "(モック有効)" : "(外部API使用中: 無効)"}</summary>
        <div className="test-actions">
          <button className="btn small" type="button" onClick={smoke} disabled={!usingMock}>Smoke</button>
          <button className="btn small" type="button" onClick={edge} disabled={!usingMock}>Edge</button>
          <button className="btn small secondary" type="button" onClick={clear}>Clear</button>
        </div>
        <pre className="log" aria-live="polite">{log.join("\n") || "(ログなし)"}</pre>
      </details>
      <style jsx>{`
        .tests{ border-top:1px solid rgba(148,163,184,.15); background:rgba(2,6,23,.25); }
        .test-actions{ display:flex; gap:8px; padding:12px 28px 0 }
        .btn{ appearance:none; border:0; cursor:pointer; font-weight:800; padding:12px 16px; border-radius:12px; background:linear-gradient(135deg,#6366f1,#22d3ee); color:white; box-shadow:0 6px 20px rgba(34,211,238,.25); }
        .btn.small{ padding:8px 12px; font-weight:700 }
        .btn.secondary{ background:#0b1220; color:#e5e7eb; border:1px solid rgba(148,163,184,.35); box-shadow:none }
        .log{ margin:10px 28px 20px; max-height:160px; overflow:auto; background:#0b1220; border:1px solid rgba(148,163,184,.25); border-radius:10px; padding:10px; }
      `}</style>
    </section>
  );
}