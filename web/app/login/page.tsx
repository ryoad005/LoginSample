"use client";
import AuthShell from "../../components/auth/AuthShell";
import AuthForm from "../../components/auth/AuthForm";
import SelfTests from "../../components/auth/SelfTests";
import { resolveGql } from "../../lib/authApi";

export default function Page() {
  const api = resolveGql();
  return (
    <AuthShell title="ログイン / サインアップ" subtitle="メールとパスワードを入力してください。">
      <AuthForm api={api} />
      <SelfTests api={api} />
    </AuthShell>
  );
}