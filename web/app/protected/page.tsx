"use client";
import { useEffect, useState } from "react";
import { refresh, me } from "@/lib/gql";

export default function Page() {
  const [who, setWho] = useState<string>("");
  const [err, setErr] = useState<string>("");

  useEffect(() => {
    (async () => {
      try {
        const { accessToken } = (await refresh()).refresh;
        sessionStorage.setItem("access", accessToken);
        const res = await me(accessToken);
        setWho(res.me ? `${res.me.email}` : "未ログイン");
      } catch (e: any) {
        setErr("未ログイン。/login へ");
      }
    })();
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h1>保護ページ</h1>
      {who ? <p>こんにちは {who}</p> : <p>{err}</p>}
    </div>
  );
}
