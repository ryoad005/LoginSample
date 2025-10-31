# 認証フロー シーケンス図（Mermaid）

このファイルは GitHub でも VS Code の Markdown プレビュー拡張（Markdown Preview Mermaid Support / Markdown Preview Enhanced）でも表示できます。

---

## 1) サインアップ / ログイン（Access発行 + Refresh配布）
```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (Next.js)
  participant A as API (Express / GraphQL)
  participant P as Prisma
  participant D as PostgreSQL

  B->>A: Mutation login/signup(email, password)
  A->>P: findUserByEmail / createUser
  P->>D: SELECT/INSERT User
  D-->>P: row(s)
  P-->>A: user
  A->>A: bcrypt.compare / hash
  A->>A: sign access JWT (15m)
  A->>P: rotateRefresh(old?, userId)
  P->>D: INSERT RefreshToken (expires 7d)
  D-->>P: ok
  A-->>B: Set-Cookie refresh_token (HttpOnly)<br/>JSON { access }
```

---

## 2) 保護ページアクセス（Refresh→Access再発行→/me）
```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (Next.js)
  participant A as API (Express / GraphQL)
  participant P as Prisma
  participant D as PostgreSQL

  B->>A: Mutation refresh()  (Cookie: refresh_token)
  A->>P: get RefreshToken & user
  P->>D: SELECT RefreshToken, User
  D-->>P: row(s)
  A->>A: validate (not revoked & not expired)
  A->>A: sign NEW access JWT
  A->>P: rotateRefresh(old, userId) (revoke old, insert new)
  P->>D: UPDATE/INSERT
  A-->>B: Set-Cookie refresh_token (new)<br/>JSON { access }
  B->>A: Query me (Authorization: Bearer access)
  A->>A: verify access JWT
  A->>P: findUserById
  P->>D: SELECT User
  D-->>P: row
  A-->>B: { me: { id, email } }
```

---

## 3) ログアウト（Refresh無効化 + Cookie削除）
```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (Next.js)
  participant A as API (Express / GraphQL)
  participant P as Prisma
  participant D as PostgreSQL

  B->>A: Mutation logout() (Cookie: refresh_token)
  A->>P: revoke refresh token
  P->>D: UPDATE RefreshToken.revokedAt = now()
  A-->>B: Clear-Cookie refresh_token<br/>{ ok: true }
```

---

## 4) エラー時の代表パス（フローチャート）
```mermaid
flowchart TD
  A[refresh() 呼び出し] -->|Cookieなし| E1[401 no refresh]
  A --> B{DBにトークンあり?}
  B -- いいえ --> E2[401 invalid refresh]
  B -- はい --> C{revoked/expired?}
  C -- はい --> E3[401 invalid refresh]
  C -- いいえ --> D[access発行 + rotate]
```
