"use client";
import { ReactNode } from "react";

export default function AuthShell({ title, subtitle, children }:{ title:string; subtitle?:string; children:ReactNode }){
  return (
    <div className="page">
      <main className="card" role="region" aria-labelledby="title">
        <header className="header">
          <h1 id="title" className="title">{title}</h1>
          {subtitle && <p className="subtitle">{subtitle}</p>}
        </header>
        {children}
      </main>
      <style jsx>{`
        :global(html, body) { height: 100%; }
        .page{ min-height:100vh; display:grid; place-items:center; padding:24px; color:#e5e7eb; background:
          radial-gradient(1200px 600px at 10% -10%, rgba(99,102,241,.35), transparent 60%),
          radial-gradient(1000px 500px at 90% 0%, rgba(34,211,238,.25), transparent 60%),
          linear-gradient(180deg, #0b1020 0%, #0f172a 60%);
          font-family: "Yu Gothic Medium","Meiryo","MS Gothic",system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif; }
        .card{ width:min(520px, 92vw); background:#0b1220dd; backdrop-filter: blur(10px);
          border-radius:18px; border:1px solid rgba(148,163,184,.18); box-shadow:0 10px 30px rgba(2,6,23,.35); overflow:hidden; }
        .header{ padding:24px 28px 6px; }
        .title{ font-weight:800; letter-spacing:.01em; line-height:1.1; font-size:clamp(20px,3vw,28px); margin:0 }
        .subtitle{ color:#94a3b8; margin:8px 0 0 0; font-size:14px }
      `}</style>
    </div>
  );
}