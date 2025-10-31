"use client";
import { useState } from "react";
import { login, signup } from "@/lib/gql";

export default function Page() {
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("pass1234");
  const [msg, setMsg] = useState("");

  const submit = async (mode: "login" | "signup") => {
    try {
      const { accessToken } = (mode === "login"
        ? (await login(email, password)).login
        : (await signup(email, password)).signup);
      sessionStorage.setItem("access", accessToken);
      setMsg("成功。/protected へ");
    } catch (e: any) {
      setMsg("失敗: " + e.message);
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <h1>ログイン / サインアップ</h1>
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="email" /><br/>
      <input value={password} onChange={e=>setPassword(e.target.value)} placeholder="password" type="password" /><br/>
      <button onClick={()=>submit("signup")}>Sign up</button>
      <button onClick={()=>submit("login")}>Login</button>
      <p>{msg}</p>
    </div>
  );
}
