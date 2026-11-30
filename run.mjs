// run.mjs — 编辑页改价/库存调度（默认 fill，不保存）
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { resolveShops, groupGoodsIdsByShop } from "./stores.mjs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { resolveLedgerRoot, saveLedgerRoot, assertCan, recordResult, acquireLock, releaseLock } from "./product-ledger.mjs";

if (process.argv.includes("--check")) {
  const checkArg = process.argv.slice(2).find((x) => x !== "--check" && !x.startsWith("--")) || "";
  const { runCheck } = await import("./check.mjs");
  process.exit(await runCheck(checkArg));
}
const CFG_PATH = process.argv[2];
if (!CFG_PATH) { console.error("用法: node run.mjs edit-config.json"); process.exit(2); }
async function readConfig(file) {
  let text;
  try { text = await fs.readFile(file, "utf8"); }
  catch (e) { console.error((e && e.code === "ENOENT" ? "配置文件不存在: " : "配置读取失败: ") + file + (e && e.code !== "ENOENT" ? " | " + e.message : "")); process.exit(2); }
  text = text.replace(/^﻿/, "");
  try { return JSON.parse(text); }
  catch (e) { console.error("配置 JSON 解析失败: " + file + " | " + e.message); process.exit(2); }
}
const CFG = await readConfig(CFG_PATH);
const SELF_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKER = String(CFG.worker || path.join(SELF_DIR, "worker-edit-goods.mjs")).replace(/\\/g, "/");
const RECORD_ROOT = String(CFG.recordRoot || path.join(process.cwd(), "pdd-edit-goods")).replace(/\\/g, "/").replace(/\/$/, "");
const LEDGER_ROOT = resolveLedgerRoot(CFG);
try { if (CFG.ledgerRoot && CFG.persistLedgerRoot !== false) saveLedgerRoot(LEDGER_ROOT); } catch {}
const EGO = String(CFG.ego || path.join(os.homedir(), ".local", "share", "ego", "active_version_dir", "ego-browser.exe")).replace(/\\/g, "/");
const RUN_ID = String(CFG.runId || ("edit-goods-" + new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14)));
const RUN_DIR = path.join(RECORD_ROOT, "_runs", RUN_ID);
const RESULT_DIR = path.join(RUN_DIR, "results");
const LOG_DIR = path.join(RUN_DIR, "logs");
const RUNTIME = path.join(os.tmpdir(), "pdd-edit-goods-runtime", RUN_ID);
const saveMode = String(CFG.saveMode || "fill");
const pricePercent = CFG.pricePercent === undefined ? null : Number(CFG.pricePercent);
const stockSet = CFG.stockSet === undefined ? null : Number(CFG.stockSet);
const images = CFG.images || {};
let shops = (CFG.shops || []).map((s) => typeof s === "string" ? { shop: s } : s).filter((s) => s && s.shop);
const issues = [];
const addIssue = (code, q) => issues.push({ code, question: q });
if (!shops.length) {
  const ids = Array.isArray(CFG.goodsIds) && CFG.goodsIds.length ? CFG.goodsIds : (CFG.goodsId ? [CFG.goodsId] : []);
  if (ids.length) {
    const g = await groupGoodsIdsByShop(LEDGER_ROOT, ids);
    if (g.unknown.length) addIssue("unknown_shop", "未建档/索引缺失：" + g.unknown.join(", ") + "；先跑 node index.mjs add --shop <店铺> --goods-id " + g.unknown.join(","));
    else shops = [...g.byShop].flatMap(([shop, list]) => list.map((goodsId) => ({ shop, goodsId })));
  }
}
const storeRes = await resolveShops(shops, { cfg: CFG, recordRoot: RECORD_ROOT });
shops = storeRes.shops;
for (const e of storeRes.errors) {
  const q = "storesConfig 读取失败：" + e.path + " | " + e.message;
  if (e.explicit) addIssue("stores_config_invalid", q); else console.error("WARN " + q);
}
if (storeRes.unresolved.length) addIssue("stores_not_found", "未解析 profile：" + storeRes.unresolved.join(", ") + "；可用映射：" + (storeRes.mapping.map((x) => x.shop + " → " + x.profile).join("; ") || "无") + "；请配置 storesConfig 或 <recordRoot>/_stores.json");
if (!LEDGER_ROOT && saveMode !== "fill") addIssue("ledger_root_required", "首次使用请指定运营日志目录 ledgerRoot，不要默认 C 盘");
if (!LEDGER_ROOT && saveMode === "fill") console.error("WARN ledgerRoot 未配置（只读 fill 跳过记账）");

if (!shops.length) addIssue("shops_missing", "config 需要 shops");
if (!["fill", "draft", "submit"].includes(saveMode)) addIssue("saveMode_invalid", "saveMode 只能是 fill/draft/submit");
const hasImages = Array.isArray(images.carousel) || Array.isArray(images.detail) || Array.isArray(images.sku) || (typeof images.skuAll === "string" && images.skuAll);
if (CFG.discoverOnly !== true && pricePercent === null && stockSet === null && !hasImages) addIssue("action_missing", "需要 pricePercent/stockSet 或 images.carousel/detail/skuAll");
if (hasImages && saveMode !== "fill" && CFG.confirmSaveImages !== true) addIssue("save_images_not_confirmed", "saveMode 会保存已替换图片；如确认，设 confirmSaveImages:true");
if ((pricePercent !== null && !Number.isFinite(pricePercent)) || (stockSet !== null && !Number.isFinite(stockSet))) addIssue("value_invalid", "pricePercent/stockSet 必须是数字");
if (saveMode === "submit" && CFG.confirmSubmit !== true) addIssue("submit_not_confirmed", "submit 生效需显式 confirmSubmit:true；先用 fill 检查");
if (!shops.some((s) => s.goodsId || CFG.goodsId)) addIssue("goods_missing", "需要 goodsId（全局或每个 shop）");
if (saveMode !== "fill") {
  for (const s of shops) {
    const id = String(s.goodsId || CFG.goodsId || "");
    if (!id) continue;
    const chk = await assertCan({ root: LEDGER_ROOT, shop: s.shop, goodsId: id, action: "edit-goods-" + saveMode, targetId: id, allowUnknown: true });
    if (!chk.allowed) addIssue(chk.blocked, `商品 ${id} 当前状态 ${chk.state.lifecycleStatus}，不能编辑`);
  }
}
if (!existsSync(EGO)) addIssue("ego_not_found", "ego-browser 不可用");
if (issues.length) { console.log("PREFLIGHT=needs_user_input"); console.log(JSON.stringify({ status: "needs_user_input", issues }, null, 1)); process.exit(3); }

await fs.mkdir(RESULT_DIR, { recursive: true });
await fs.mkdir(LOG_DIR, { recursive: true });
await fs.mkdir(RUNTIME, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runOne(store, i) {
  const goodsId = String(store.goodsId || CFG.goodsId || "");
  const job = {
    shop: store.shop, profile: store.profile || null, goodsId,
    spaceName: CFG.spaceName,
    cleanupSpace: CFG.cleanupSpace === true, discoverOnly: CFG.discoverOnly === true,
    pricePercent, stockSet, saveMode, images,
    recordRoot: RECORD_ROOT,
    resultPath: path.join(RESULT_DIR, store.shop + ".json"),
    logPath: path.join(LOG_DIR, store.shop + ".log"),
  };
  const wrapper = path.join(RUNTIME, "job-" + i + ".mjs");
  await fs.writeFile(wrapper, "globalThis.__JOB = " + JSON.stringify(job) + ";\nawait import('file:///" + WORKER + "');\n", "utf8");
  const started = Date.now();
  const wrapperUrl = "file:///" + wrapper.replace(/\\/g, "/");
  const child = spawn(EGO, ["nodejs", "-e", "await import('" + wrapperUrl + "')"], { stdio: "inherit", windowsHide: true });
  child.on("error", (e) => { try { console.error("SPAWN_ERROR=" + e.message); } catch (_) {} });
  let result = null;
  const deadline = started + Number(CFG.jobTimeoutSec || 600) * 1000;
  while (!result && Date.now() < deadline) {
    try { result = JSON.parse(await fs.readFile(job.resultPath, "utf8")); } catch (e) { await sleep(500); }
  }
  if (!result) result = { ok: false, status: "failed", error: "no_result_file" };
  try { if (!child.killed) child.kill(); } catch (e) {}
  return { shop: store.shop, goodsId, result, wallSec: Number(((Date.now() - started) / 1000).toFixed(1)) };
}

async function recordEdit(r) {
  if (saveMode === "fill" || !r.result || !r.result.saved) return;
  const blocked = r.result.saved.blocked || null;
  if (!r.result.saved.ok && !blocked) return;
  const status = r.result.status || "done";
  await recordResult({ root: LEDGER_ROOT, skill: "pdd-edit-goods", shop: r.shop, action: "edit-goods-" + saveMode, goodsId: r.goodsId, targetId: r.goodsId, target: "商品编辑", before: "编辑前", after: blocked ? { status: "blocked", reason: blocked } : { price: r.result.summary && r.result.summary.priceRange || null, stock: r.result.summary && r.result.summary.totalStock || null, lifecycleStatus: status === "rejected" ? "未知" : "在售" }, result: blocked ? "blocked" : (status === "rejected" ? "rejected" : "success"), runId: RUN_ID, evidence: path.join(RESULT_DIR, r.shop + ".json") });
}
const done = [];
for (let i = 0; i < shops.length; i++) {
  const goodsId = String(shops[i].goodsId || CFG.goodsId || "");
  const lock = LEDGER_ROOT && goodsId ? await acquireLock({ root: LEDGER_ROOT, shop: shops[i].shop, goodsId }) : null;
  if (lock && !lock.ok) {
    const result = { status: "failed", error: "product_locked:" + goodsId };
    done.push({ shop: shops[i].shop, goodsId, result, wallSec: 0 });
    console.log("DONE " + shops[i].shop + " goodsId=" + goodsId + " status=failed err=" + result.error);
    continue;
  }
  try {
    const r = await runOne(shops[i], i);
    done.push(r);
    try { await recordEdit(r); } catch (e) { console.error("RECORD_FAILED " + (e && e.message || e)); }
    console.log("DONE " + r.shop + " goodsId=" + r.goodsId + " status=" + (r.result.status || "?") + " changed=" + ((r.result.changed && r.result.changed.length) || 0) + " wall=" + r.wallSec + "s" + (r.result.error ? " err=" + r.result.error : ""));
  } finally {
    if (lock && lock.ok) await releaseLock(lock);
  }
}
const report = { runId: RUN_ID, saveMode, pricePercent, stockSet, recordRoot: RECORD_ROOT, stores: done.map((d) => ({ shop: d.shop, goodsId: d.goodsId, wallSec: d.wallSec, ...d.result })) };
await fs.writeFile(path.join(RUN_DIR, "report.json"), JSON.stringify(report, null, 1), "utf8");
console.log("REPORT=" + path.join(RUN_DIR, "report.json"));
if (report.stores.some((s) => s.status === "failed" || s.status === "submit_failed")) process.exit(5);
const needs = report.stores.filter((s) => s.status === "needs" || s.needs);
if (needs.length) {
  console.log("NEEDS_USER_INPUT");
  const msgMap = {
    price_locked_by_activity: "商品在大促资源位上，规格拼单价不能增加；请取消活动后再编辑",
    sku_image_locked_by_activity: "商品在大促资源位上，SKU 图被锁定；请等资源位结束或换商品",
    product_delisted: "商品已下架，不能编辑；请先重新上架",
    platform_submit_blocked: "平台提交被拦截，原因见平台原文",
  };
  for (const s of needs) {
    const blocked = s.saved && s.saved.blocked;
    const detail = s.needs && s.needs.question ? s.needs.question : "";
    const platform = s.saved && s.saved.dialogText ? String(s.saved.dialogText).split(/\n| \| /).filter(Boolean).slice(-1)[0] : "";
    console.log("NEEDS " + s.shop + ": " + (msgMap[blocked] || detail || blocked || "需要用户确认") + (platform ? " | 平台原文：" + platform : ""));
  }
  process.exit(4);
}
