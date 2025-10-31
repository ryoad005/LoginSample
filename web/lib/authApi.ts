export type LoginResp = { login: { accessToken: string } };
export type SignupResp = { signup: { accessToken: string } };
export type GqlApi = {
  login: (email: string, password: string) => Promise<LoginResp>;
  signup: (email: string, password: string) => Promise<SignupResp>;
  __mock?: true;
};

export function resolveGql(): GqlApi {
  const injected = (typeof window !== "undefined" && (window as any).__gql) as GqlApi | undefined;
  if (injected && typeof injected.login === "function" && typeof injected.signup === "function") return injected;
  return createMockGql();
}

function createMockGql(): GqlApi {
  const users = new Map<string, string>();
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