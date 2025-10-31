# 認証システム 図面パック（Mermaid）

このファイルは GitHub や VS Code の Markdown プレビュー（Mermaid対応拡張）で表示できます。

---

## A. システムコンテキスト（俯瞰）
```mermaid
flowchart LR
  user[End User (Browser/Next.js)] -->|HTTP(S)| web[Next.js App]
  web -->|GraphQL over HTTP| api[Express + GraphQL Yoga]
  api -->|ORM| prisma[Prisma]
  prisma -->|TCP 5432| db[(PostgreSQL)]
  api -.->|Sign/Verify| jwt[JWT (Access)]
  api -->|HttpOnly Cookie| refresh[Refresh Token (DB)]
  subgraph Secrets
    jwt --- secret[ACCESS/REFRESH Secrets\n(.env → 本番は Secret Manager)]
  end
  classDef svc fill:#eef,stroke:#88a;
  class web,api,prisma svc;
```

---

## B. コンポーネント図（アプリ内の責務）
```mermaid
flowchart TB
  subgraph Web/Next.js
    comp_login[Login Page (/login)]
    comp_protected[Protected Page (/protected)]
    comp_gql[lib/gql.ts\nfetch + credentials]
  end
  comp_login --> comp_gql
  comp_protected --> comp_gql

  subgraph API/Express
    yoga[GraphQL Yoga]
    res_query[Query.me]
    res_signup[Mutation.signup]
    res_login[Mutation.login]
    res_refresh[Mutation.refresh]
    res_logout[Mutation.logout]
    mw_cookie[cookie-parser]
    mw_cors[CORS (origin固定, credentials)]
  end
  comp_gql -->|POST /graphql| yoga
  yoga --> mw_cookie
  yoga --> mw_cors

  subgraph Domain/Prisma
    repo_user[User]
    repo_refresh[RefreshToken]
  end

  res_signup --> repo_user
  res_login --> repo_user
  res_refresh --> repo_refresh
  res_logout --> repo_refresh
  res_query --> repo_user

  subgraph Security
    bcrypt[bcryptjs]
    jwt[jsonwebtoken]
  end
  res_signup --> bcrypt
  res_login --> bcrypt
  res_login --> jwt
  res_refresh --> jwt
  res_query --> jwt
```

---

## C. ER 図（最小）
```mermaid
classDiagram
  class User {
    String id
    String email
    String passwordHash
    DateTime createdAt
  }
  class RefreshToken {
    String id
    String token
    DateTime createdAt
    DateTime expiresAt
    DateTime revokedAt?
    String userId
  }
  User "1" --> "0..*" RefreshToken : has
```

---

## D-1. デプロイ図（ローカル開発）
```mermaid
flowchart LR
  subgraph Host(Developer PC)
    subgraph Docker
      db[(PostgreSQL:5432)]
    end
    web[Next.js Dev Server :3000] -.env(WEB) .->|API URL| apiurl[http://localhost:4000/graphql]
    api[Express/GraphQL :4000] -->|TCP| db
    web <-- CORS + Cookie --> api
  end
```

---

## D-2. デプロイ図（GCP 本番例）
```mermaid
flowchart TB
  user[End User] --> lb[Cloud Load Balancer]
  lb --> run[Cloud Run (Express/GraphQL)]
  run --> sql[Cloud SQL for PostgreSQL]
  subgraph Security
    sm[Secret Manager\n(JWT/DB secrets)]
    idp[Identity Platform (任意)]
    apigw[API Gateway (任意, JWT検証)]
  end
  run -. env .-> sm
  user -. signIn .-> idp
  idp -. ID Token .-> user
  user -->|Authorization: Bearer| apigw --> run
  note over run,sql: Private IP または Cloud SQL Auth Proxy\nPrisma は DATABASE_URL で接続
```

---

## E. シーケンス（ダイジェスト）
```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant A as API
  participant P as Prisma
  participant D as PostgreSQL
  B->>A: signup/login
  A->>P: find/create user
  P->>D: SELECT/INSERT
  A->>A: sign access (15m)
  A->>P: insert refresh(7d)
  A-->>B: Set-Cookie refresh_token + {access}
  B->>A: refresh() (Cookie送信)
  A->>P: validate & rotate
  A-->>B: Set-Cookie refresh_token(new) + {access}
  B->>A: me (Bearer access)
  A-->>B: user
```
