// Regressão dos achados do pentest de 23/12/2026. Só roda contra um ambiente local.
// Com os serviços do docker compose e o app no ar (npm run build && npm start):
//   node --env-file=.env --test tests/security.test.mjs
import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import speakeasy from "speakeasy";
import { PrismaClient } from "../src/generated/prisma/index.js";

const BASE = process.env.BASE_URL || "http://localhost:3000";
for (const url of [BASE, process.env.DATABASE_URL]) {
    assert.ok(["localhost", "127.0.0.1"].includes(new URL(url).hostname), "este teste cria e altera dados: use só localhost");
}

const prisma = new PrismaClient();
after(() => prisma.$disconnect());

const run = Date.now().toString(36);
const password = randomUUID();
const wrongPassword = randomUUID();
const captcha = "XXXX.DUMMY.TOKEN.XXXX"; // aceito pelas chaves de teste do Turnstile
let ipCounter = 0;
const newIp = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${++ipCounter % 250}`;

async function call(method, path, { token, body, headers = {}, ip = newIp() } = {}) {
    const res = await fetch(BASE + path, {
        method,
        headers: {
            "Content-Type": "application/json",
            "cf-connecting-ip": ip,
            ...(token ? { Authorization: token } : {}),
            ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch { }
    return { status: res.status, body: json, headers: res.headers };
}

async function account(alias) {
    const email = `${alias}.${run}@example.invalid`;
    const reg = await call("POST", "/api/auth/register", { body: { email, password, turnstile: captcha } });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    const login = await call("POST", "/api/auth/login", { body: { email, password } });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    const user = await prisma.user.findUnique({ where: { email } });
    return { email, token: login.body.token, id: user.id };
}

// depois do login: o login de assinante consulta o Stripe de verdade
async function makePro(user) {
    await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: `cus_${user.id}` } });
    await prisma.subscription.create({
        data: { userId: user.id, stripeSubscriptionId: `sub_${user.id}`, stripePriceId: "price_test", status: "active", currentPeriodEnd: new Date(Date.now() + 86400000) },
    });
}

function makeLink(user, data) {
    return prisma.shortUrl.create({
        data: { slug: Math.random().toString(36).slice(2, 10), originalUrl: "https://example.com", userId: user.id, isURLChecked: true, urlCheckedAt: new Date(), ...data },
    });
}

function totp(user, offsetSeconds = 0) {
    const [iv, content] = user.twoFASecret.split(":").map((part) => Buffer.from(part, "hex"));
    const decipher = createDecipheriv("aes-256-cbc", Buffer.from(process.env.TWOFA_SECRET_ENCRYPTION_KEY, "hex"), iv);
    const secret = Buffer.concat([decipher.update(content), decipher.final()]).toString();
    return speakeasy.totp({ secret, encoding: "base32", time: Math.floor(Date.now() / 1000) + offsetSeconds });
}

const forge = (id) => [{ alg: "none", typ: "JWT" }, { id }].map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".") + ".";

describe("pentest", async () => {
    const free = await account("free");
    const pro = await account("pro");
    await makePro(pro);
    const group = await prisma.shortUrlGroups.create({ data: { name: "Grupo do pro", shortName: "PRO1", ownerId: pro.id } });

    it("V01: token forjado ou de outra finalidade não vale como sessão", async () => {
        const path = `/api/groups/update?id=${group.id}`;
        const resetToken = jwt.sign({ email: pro.email, id: pro.id }, process.env.JWT_SECRET);
        for (const token of [forge(pro.id), resetToken, undefined]) {
            assert.equal((await call("GET", path, { token })).status, 401);
        }
        assert.equal((await call("GET", path, { token: free.token })).status, 404);
        assert.equal((await call("GET", path, { token: pro.token })).status, 200);
    });

    it("V02/V07/V08: 2FA exige a senha, não repete código e não sai sem senha", async () => {
        const user = await account("twofa");
        assert.equal((await call("POST", "/api/auth/2fa/qrcode", { token: user.token })).status, 200);
        const stored = () => prisma.user.findUnique({ where: { id: user.id } });
        assert.equal((await call("POST", "/api/auth/2fa/verify", { token: user.token, body: { code: totp(await stored(), -30) } })).status, 200);

        // segredo não pode ser trocado com o 2FA ativo
        assert.equal((await call("POST", "/api/auth/2fa/qrcode", { token: user.token })).status, 409);

        const code = totp(await stored());
        assert.equal((await call("POST", "/api/auth/2fa/verify", { body: { email: user.email, code } })).status, 401);

        const login = await call("POST", "/api/auth/login", { body: { email: user.email, password } });
        const { challenge } = login.body;
        assert.ok(challenge && !login.body.token);
        assert.equal((await call("GET", "/api/user/fetch", { token: challenge })).status, 401);
        assert.equal((await call("POST", "/api/auth/2fa/verify", { body: { challenge, code } })).status, 200);
        assert.equal((await call("POST", "/api/auth/2fa/verify", { body: { challenge, code } })).status, 401, "replay");

        assert.equal((await call("POST", "/api/auth/2fa/deactivate", { token: user.token, body: {} })).status, 400);
        assert.equal((await call("POST", "/api/auth/2fa/deactivate", { token: user.token, body: { password: wrongPassword, code: totp(await stored(), 30) } })).status, 403);
        assert.equal((await call("POST", "/api/auth/2fa/deactivate", { token: user.token, body: { password, code: totp(await stored(), 30) } })).status, 200);
    });

    it("V02: força bruta do código é limitada", async () => {
        const user = await account("brute");
        await call("POST", "/api/auth/2fa/qrcode", { token: user.token });
        const statuses = [];
        for (let i = 0; i < 6; i++) {
            statuses.push((await call("POST", "/api/auth/2fa/verify", { token: user.token, body: { code: "abcdef" } })).status);
        }
        assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
    });

    it("V03: login bloqueia na 6ª senha errada", async () => {
        const ip = newIp();
        const statuses = [];
        let last;
        for (let i = 0; i < 6; i++) {
            last = await call("POST", "/api/auth/login", { ip, body: { email: `nobody.${run}@example.invalid`, password: wrongPassword } });
            statuses.push(last.status);
        }
        assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
        assert.ok(Number(last.headers.get("retry-after")) > 0);
    });

    it("V04: cron exige o CRON_SECRET", async () => {
        for (const path of ["/api/cron/delete-records", "/api/cron/delete-expired-reset-password-tokens"]) {
            assert.equal((await call("GET", path)).status, 401);
            assert.equal((await call("GET", path, { token: "Bearer errado" })).status, 401);
            assert.equal((await call("GET", path, { token: `Bearer ${process.env.CRON_SECRET}` })).status, 200);
        }
    });

    it("V05: javascript: é recusado na edição e não redireciona se já estiver no banco", async () => {
        const link = await makeLink(pro);
        const patch = (dataToUpdate) => call("PATCH", `/api/links/update?slug=${link.slug}`, { token: pro.token, body: { dataToUpdate } });
        assert.equal((await patch({ originalUrl: "javascript:alert(1)" })).status, 400);
        assert.equal((await patch({ userId: free.id })).status, 400, "campo interno");
        assert.equal((await patch({ isURLChecked: true, timesUsed: -5 })).status, 400, "campo interno");
        assert.equal((await patch({ originalUrl: "https://example.org", expDate: "" })).status, 200);
        const updated = await prisma.shortUrl.findUnique({ where: { id: link.id } });
        assert.equal(updated.isURLChecked, false, "destino novo volta a ser checado");
        assert.equal(updated.userId, pro.id);

        const legacy = await makeLink(pro, { originalUrl: "javascript:alert(1)" });
        const redirect = await call("POST", `/api/redirect?slug=${legacy.slug}`, { body: {} });
        assert.equal(redirect.status, 403);
        assert.equal(redirect.body.urlToRedirect, undefined);
    });

    it("V06: não cancela assinatura de terceiro", async () => {
        const res = await call("POST", "/api/subscription/cancel-subscription", { token: free.token, body: { subscriptionId: `sub_${pro.id}` } });
        assert.equal(res.status, 404);
        assert.equal((await prisma.subscription.findUnique({ where: { userId: pro.id } })).status, "active");
    });

    it("V09/V17/V18: recursos pagos saem do plano no banco, não do header", async () => {
        const filters = { period: "5d", type: "all", browsers: ["Chrome"], location: "all", os: ["Linux"] };
        const headers = { UserPlan: pro.id };
        assert.equal((await call("POST", "/api/data-analysis", { token: free.token, headers, body: filters })).status, 403);
        assert.equal((await call("POST", "/api/links/export?type=JSON", { token: free.token, headers })).status, 403);
        assert.equal((await call("POST", "/api/keys/create", { token: free.token, body: { name: "chave-free" } })).status, 403);
        assert.equal((await call("POST", "/api/data-analysis", { token: pro.token, body: filters })).status, 200);
    });

    it("V10: analytics ignora o que o cliente manda e limita repetição", async () => {
        const link = await makeLink(pro, { uses: 100 });
        const ip = newIp();
        const body = { country: "ZZ", city: "PENTEST-CITY", browser: "Opera", os: "Linux" };
        const headers = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0" };
        const statuses = [];
        for (let i = 0; i < 11; i++) statuses.push((await call("POST", `/api/redirect?slug=${link.slug}`, { ip, headers, body })).status);
        assert.equal(statuses.at(-1), 429);
        await new Promise((resolve) => setTimeout(resolve, 3000)); // a gravação é feita após a resposta
        const rows = await prisma.dataAnalytics.findMany({ where: { shortUrlId: link.id } });
        assert.equal(rows.length, 10);
        assert.ok(rows.every((row) => row.city !== "PENTEST-CITY" && row.browser === "Firefox" && row.os === "Windows"));
    });

    it("V11/V21: reset de senha não revela contas e é limitado", async () => {
        const ask = (email) => call("POST", "/api/auth/forgot-password", { body: { email, turnstile: captcha } });
        const exists = await ask(free.email);
        const missing = await ask(`nao-existe.${run}@example.invalid`);
        assert.equal(exists.status, 200);
        assert.deepEqual([missing.status, missing.body], [exists.status, exists.body]);
        await ask(free.email);
        await ask(free.email);
        assert.equal((await ask(free.email)).status, 429);
        assert.equal((await call("POST", "/api/auth/2fa/reset", { body: { email: free.email } })).status, 401);
    });

    it("V12: API key expirada é recusada", async () => {
        const created = await call("POST", "/api/keys/create", { token: pro.token, body: { name: "chave-regressao" } });
        assert.equal(created.status, 200, JSON.stringify(created.body));
        const key = created.body.key;
        assert.equal((await call("GET", "/api/links/list", { token: key })).status, 200);
        await prisma.apiKeys.update({ where: { key }, data: { expiresAt: new Date(Date.now() - 60000) } });
        assert.equal((await call("GET", "/api/links/list", { token: key })).status, 401);
    });

    it("V13/V19: headers de segurança e sem cache público", async () => {
        const page = await call("GET", "/login");
        const csp = page.headers.get("content-security-policy");
        assert.match(csp, /script-src 'self' 'nonce-/);
        assert.doesNotMatch(csp.match(/script-src[^;]*/)[0], /unsafe-inline/);
        assert.equal(page.headers.get("x-frame-options"), "DENY");
        assert.equal(page.headers.get("x-content-type-options"), "nosniff");
        assert.ok(page.headers.get("referrer-policy") && page.headers.get("permissions-policy"));
        const api = await call("GET", "/api/user/fetch", { token: free.token });
        assert.equal(api.headers.get("cache-control"), "private, no-store");
    });

    it("V14: import valida o destino e ignora campos internos", async () => {
        const send = (body) => call("POST", "/api/links/import", { token: pro.token, body });
        assert.equal((await send([{ originalUrl: "javascript:alert(1)" }])).status, 400);
        assert.equal((await send([{ originalUrl: "https://example.com/import", slug: "forjado", timesUsed: 999, userId: free.id, expDate: "" }])).status, 200);
        const link = await prisma.shortUrl.findFirst({ where: { originalUrl: "https://example.com/import", userId: pro.id } });
        assert.equal(link.timesUsed, 0);
        assert.notEqual(link.slug, "forjado");
    });

    it("V15: senha fraca é recusada", async () => {
        for (const weak of ["1", "password123"]) {
            const res = await call("POST", "/api/auth/register", { body: { email: `fraca.${run}@example.invalid`, password: weak, turnstile: captcha } });
            assert.equal(res.status, 400);
        }
    });

    it("V22: o middleware barra antes do handler", async () => {
        const res = await call("DELETE", "/api/keys/delete?keyId=x", { token: forge(pro.id) });
        assert.deepEqual([res.status, res.body], [401, { error: "Unauthorized" }]);
    });
});
