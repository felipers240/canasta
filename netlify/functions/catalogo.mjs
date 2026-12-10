import { getStore } from "@netlify/blobs";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

function clean(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 300) return null;
  const out = [];
  for (const i of items) {
    const n = typeof i?.n === "string" ? i.n.trim().slice(0, 80) : "";
    const pr = Array.isArray(i?.pr)
      ? i.pr.map(Number).filter((v) => Number.isFinite(v) && v >= 0 && v <= 100000).slice(0, 3)
      : [];
    if (n && pr.length) out.push({ n, pr, fix: i.fix === true });
  }
  return out.length ? out : null;
}

export default async (req) => {
  const store = getStore("lista-compras");
  if (req.method === "GET") {
    return json((await store.get("catalogo", { type: "json" })) ?? null);
  }
  if (req.method === "POST") {
    const body = await req.json().catch(() => null);
    const secret = process.env.ADMIN_PASSWORD;
    if (!secret || !body || body.password !== secret) return json({ error: "No autorizado" }, 401);
    if (body.check) return json({ ok: true });
    const items = clean(body.items);
    if (!items) return json({ error: "Lista vacía o inválida" }, 400);
    await store.setJSON("catalogo", { items, actualizado: Date.now() });
    return json({ ok: true });
  }
  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: "/api/catalogo" };
