const API = "http://localhost:4000/graphql";

async function gql<T>(query: string, variables?: any, access?: string): Promise<T> {
  const res = await fetch(API, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(access ? { Authorization: `Bearer ${access}` } : {}),
    },
    credentials: "include",
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data as T;
}

export async function login(email: string, password: string) {
  return gql<{ login: { accessToken: string } }>(
    `mutation($email:String!,$password:String!){ login(email:$email,password:$password){ accessToken } }`,
    { email, password }
  );
}

export async function signup(email: string, password: string) {
  return gql<{ signup: { accessToken: string } }>(
    `mutation($email:String!,$password:String!){ signup(email:$email,password:$password){ accessToken } }`,
    { email, password }
  );
}

export async function refresh() {
  return gql<{ refresh: { accessToken: string } }>(`mutation{ refresh{ accessToken } }`);
}

export async function me(access: string) {
  return gql<{ me: { id: string; email: string } | null }>(`query{ me{ id email } }`, undefined, access);
}
