import { spawn } from "node:child_process";

const port = 3106;
const base = `http://127.0.0.1:${port}`;
const server = spawn("node.exe", ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  stdio: "ignore",
});

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`${base}/api/products`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Server did not become ready in time");
}

try {
  await waitForServer();

  const routes = [
    "/",
    "/explore",
    "/how-it-works",
    "/for-startups",
    "/trust-safety",
    "/about",
    "/faq",
    "/legal",
    "/auth/login",
    "/dashboard",
    "/founder",
    "/admin",
    "/products/kiran-mini-solar-ups",
  ];
  for (const r of routes) {
    const res = await fetch(`${base}${r}`);
    if (res.status !== 200) throw new Error(`${r} returned ${res.status}`);
    console.log(`${r} => ${res.status}`);
  }

  const productsJson = await (await fetch(`${base}/api/products`)).json();
  console.log(`API /api/products => ${productsJson.items.length} approved campaigns`);

  const anonAdmin = await fetch(`${base}/api/admin/overview`);
  console.log(`RBAC unauth /api/admin/overview => ${anonAdmin.status}`);
  if (anonAdmin.status !== 401) throw new Error("Expected 401 for unauthenticated admin overview");

  // Superadmin login
  const saLogin = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "arnavaashu7@gmail.com", password: "AvsarX@Super2027!" }),
  });
  const saCookie = saLogin.headers.get("set-cookie")?.split(";")[0] || "";
  const saJson = await saLogin.json();
  console.log(`Superadmin login => ${saLogin.status} role=${saJson.user?.role} email=${saJson.user?.email}`);
  if (saJson.user?.role !== "SUPERADMIN") throw new Error("Superadmin role check failed");

  const ov = await (await fetch(`${base}/api/admin/overview`, { headers: { cookie: saCookie } })).json();
  console.log(`Admin overview => users=${ov.metrics.totalUsers} products=${ov.products.length} confirmedUnits=${ov.metrics.confirmedUnits}`);

  // Customer login cannot assign admin role or override posts
  const custLogin = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "customer@avsarx.demo", password: "Customer@2027!" }),
  });
  const custCookie = custLogin.headers.get("set-cookie")?.split(";")[0] || "";

  const roleDeny = await fetch(`${base}/api/admin/users/role`, {
    method: "PATCH",
    headers: { cookie: custCookie, "content-type": "application/json" },
    body: JSON.stringify({ userId: "x", newRole: "ADMIN", reason: "unauthorized test" }),
  });
  console.log(`RBAC customer -> role change => ${roleDeny.status}`);
  if (roleDeny.status !== 403) throw new Error("Expected 403 for customer attempting role change");

  const editDeny = await fetch(`${base}/api/admin/posts/${ov.products[0].id}`, {
    method: "PATCH",
    headers: { cookie: custCookie, "content-type": "application/json" },
    body: JSON.stringify({ title: "Hacked", reason: "unauthorized test" }),
  });
  console.log(`RBAC customer -> superadmin post edit => ${editDeny.status}`);
  if (editDeny.status !== 403) throw new Error("Expected 403 for customer attempting post edit");

  console.log("ALL SMOKE TESTS PASSED!");
} finally {
  server.kill();
}
