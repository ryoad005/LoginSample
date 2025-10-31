# Next.js + Express(GraphQL Yoga) + Prisma + PostgreSQL + JWT

## 起動手順
```bash
docker compose up -d

cd server
npm i
npm run prisma:generate
npm run prisma:migrate
npm run dev   # http://localhost:4000/graphql

cd ../web
npm i
npm run dev   # http://localhost:3000
```

- /login でサインアップ or ログイン
- /protected でリフレッシュ→/me の流れを確認
