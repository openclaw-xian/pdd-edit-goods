# Changelog

## 0.3.42 — 2026-12-01

- 并发文档补齐：参数表、并发产物、job_timeout/rate_limited 退出码；README 加 run-concurrent 入口；示例补 staggerMs/jobTimeoutSec。无代码逻辑变更。

## 0.3.41 — 2026-11-30

- resolver 合并到 `product-ledger.mjs`，`stores.mjs` 改为 re-export；索引更新共享锁。

## 0.3.40 — 2026-11-30

- 索引 `updateIndex` 加共享锁，避免并发丢更新。

## 0.3.39 — 2026-11-30

- 新增 `discover-goods.mjs`：只读商品列表按 goodsId 反查店铺；不点编辑、不保存；未找到 exit 3。

## 0.3.38 — 2026-11-30

- `goodsIds` 只给 ID 时按账本索引自动分店；`--check` 同步解析；并发汇总补 `requested/before/after/message`；新增 `index.mjs add` 建档。

## 0.3.37 — 2026-11-30

- `--check` 输出 stores 候选路径；未给 shops 且无映射时给 `stores_not_configured` warning。

## 0.3.36 — 2026-11-30

- `storesConfig` 读取错误不再静默：显式来源报 `stores_config_invalid` exit 3；默认来源只 warning。

## 0.3.35 — 2026-11-30

- 退出码统一：同批既有 failed 又有 needs 时，failed=5 优先。

## 0.3.34 — 2026-11-30

- 新增 `stores.mjs`：`shops` 可只写店名，按 `storesConfig` 等显式映射精确解析 profile；未知店名 exit 3。新增 `check.mjs` 与 `node run.mjs --check`；补 `examples/quickstart.json`。

## 0.3.33 — 2026-11-30

- `saveMode:fill` 只读模式不再强制 `ledgerRoot`：缺失时 warning 并跳过记账/锁；draft/submit 仍 exit 3。`readConfig` 区分 ENOENT。主示例补 `ledgerRoot`。实测无共享账本跑 fill exit 0。

## 0.3.32 — 2026-11-30

- 配置读取去 BOM；缺文件/JSON 错误改为单行提示 exit 2。补 `examples/run-concurrent.example.json` 和恢复文档链接。登录失效统一返回 `login_required`，不再误报 `shop_mismatch`；实测登出 profile 返回 `login_required:.../login/...`。

## 0.3.31 — 2026-11-30

- 新增 `watchdog-self-test.mjs`：fake 父进程强杀和 `run.done` 两种场景，验证登记表读取、清理请求、`attempts=1`。

## 0.3.30 — 2026-11-30

- 修复活锁误删：同机持有 PID 活着时不再按 TTL/年龄过期。run-concurrent 执行 jobTimeoutSec；超时杀进程树、清理登记 space、返回 job_timeout。

## 0.3.29 — 2026-11-30

- 新增 `cleanup-self-test.mjs`：不打开商品页，只验证死锁回收、临时 space 创建/清理。

## 0.3.28 — 2026-11-30

- 新增 `space.mjs`：list / clean / sweep；补 `references/concurrency-recovery.md`。

## 0.3.27 — 2026-11-30

- run-concurrent 商品锁写入 pid/host；强杀后下一次同商品任务立即回收，不再等 180 秒。watchdog 首次清理成功即退出；无 owner 的旧锁 60 秒视为残留。

## 0.3.26 — 2026-11-30

- 商品锁增加持有者 pid/host；冲突时若持有进程已死立即回收，不再等 10 分钟 TTL；活进程仍阻塞。实测死 PID 立即回收、活 PID 仍 blocked。

## 0.3.25 — 2026-11-30

- 并发异常恢复：run-concurrent 为每个临时 space 写登记表；独立 watchdog 在父进程被强杀后按登记清理；启动时清扫超过 15 分钟的僵尸 space。实测两 job fill 20 秒 SIGTERM 强杀后两个 space 均清理。

## 0.3.24 — 2026-11-30

- 公开 CHANGELOG 脱敏：真实商品 ID 替换为占位符。

## 0.3.23 — 2026-11-30

- 新增 run-concurrent：job 级并发，一 job 一 space + 一 page。
- worker 支持并发 spaceName、按 profile 创建锁、page 就绪校验、cleanupSpace 清理。
- run.mjs 支持 CFG.runId，避免并发 job 结果目录撞车。
- 同 goodsId 并发 job 加文件锁串行。
- 实测同 profile 两个商品 fill 并发：2/2 done，未保存。

## 0.3.22 — 2026-11-28

- 文档补批量方式与退出码 0/3/4/5。

## 0.3.21 — 2026-11-28

- B1：`saveMode:draft/submit` 会保存图片；新增 `confirmSaveImages:true` 硬门，未确认直接 `save_images_not_confirmed`。
- B4：`images.skuAll` 加入预检，不再误报 action_missing；文档补 skuAll。
- 文档不再写“图片默认不保存”。

## 0.3.20 — 2026-11-27

- 脱敏：真实店铺名/商品 ID 改为 `<店铺>`/`<商品ID>`。
- 默认路径从 `<旧默认路径>` 改为 `process.cwd()/pdd-edit-goods`。
## 0.3.19 — 2026-11-27

- 读取共享账本配置；一个 skill 指定 `ledgerRoot` 后其他 skill 自动复用。
- 未配置时仍返回 `ledger_root_required`。

## 0.3.18 — 2026-11-27

- 首次使用必须指定 `ledgerRoot`，未配置返回 `ledger_root_required`，不再默认 C 盘。

## 0.3.17 — 2026-11-27

- 未知提交错误统一 `platform_submit_blocked`，读取并输出平台弹窗原文。
- 已知 price/SKU 锁定仍保留细分错误码，但不再是唯一识别方式。
- 任何 blocked 都输出平台原文，避免只给 submit_failed。

## 0.3.16 — 2026-11-27

- 提交/保存后等待「提交中/保存中/处理中」消失，最多 60 秒，再读取结果弹窗。
- 避免提交还在处理中就被误判 submit_failed。
- 实测 <商品ID>：仍先触发 price_locked_by_activity（页面有历史 +2% 价格草稿）。

## 0.3.15 — 2026-11-27

- 编辑入口按商品加锁，拿不到锁直接失败，不并发写。
- pending intent 任何未完成操作都拦截。

## 0.3.14 — 2026-11-27

- 轮播图删除前先把轮播区滚到视口中央，再取删除按钮坐标。
- 修复轮播区未滚动导致删除点空、数量不降的问题。

## 0.3.13 — 2026-11-27

- 轮播图删除后数量不下降立即停止，不再重复 15 次无效点击。
- 与详情图一样加入 no-progress 保护。

## 0.3.12 — 2026-11-27

- 识别「文本暂无预览」占位图，firstEmpty 正确为 true。
- 删除后 imgs 不下降立即停止，不再重复 80 次无效点击。
- 占位图保留第一张，上传后删第 2 张旧图。

## 0.3.11 — 2026-11-27

- 详情图当前为 2 张时，上传前绝不删除；先上传新图，再尝试删一张旧图。
- 识别「文本暂无预览」为占位图，保留第一张占位。
- 避免占位图 + 最后一张真实图被删到空。

## 0.3.10 — 2026-11-27

- 详情图占位图改为动态处理：能删到 1 张就删到 1；第一张锁定删不掉时保留，最终至少 2 张。
- 删除循环按实际 imgs 递减，不再按固定最小 2 张。
- 删除后仍 >2 张才报 detail_delete_incomplete。

## 0.3.9 — 2026-11-27

- 详情图最小保留改为 2 张：第一张平台占位/锁定图不可删。
- 删到 2 张即停，不再把 2 张判成 incomplete。
- 页面出现「详情编辑图区不能为空」但实际有 2 张图时不再误判为空；只有 imgs=0 才报 detail_area_empty。
- 上传后至少保留 max(2, 新图数)。

## 0.3.8 — 2026-11-27

- 修复详情图删除 bug：原逻辑最多删 12 次，原图多时删不干净。
- 改为删到只剩 1 张；删不干净抛 `detail_delete_incomplete`，不再继续上传/提交。
- 验证待补：task space 被结束时正在重跑 fill。

## 0.3.7 — 2026-11-27

- 提交被平台拦截时输出中文原因，不再只给 submit_failed。
- 映射 price_locked_by_activity / sku_image_locked_by_activity / product_delisted，并附平台原文。
- 账本记录 blocked，退出码 4。

## 0.3.6 — 2026-11-27

- 提交/保存后读取平台弹窗文本，不再只报通用 submit_failed。
- 识别 `price_locked_by_activity`：大促搜索池资源位上规格拼单价不能增加。
- 识别 `sku_image_locked_by_activity`：大促资源位期间 SKU 图被锁定。
- 图片上传后等待“上传中”消失且数量稳定 3 秒，再保存/提交。
- blocked 结果落账为 `result=blocked`，状态 needs，退出码 4。
- 实测 <商品ID>：+2% 价格被 20981 大促搜索池拦截，未提交，线上不变。

## 0.3.5 — 2026-11-27

- 同步加固版商品主档：未知状态/pending 拦截、原子写、事件重建、商品锁。

## 0.3.4 — 2026-11-27

- 接入商品主档 `product-ledger.mjs`：保存/提交前 `assertCan`，已下架商品阻止编辑。
- 保存/提交后写 `商品/<店铺>/<商品ID>/`，更新价格/库存/状态。
- 未知状态允许编辑但带 `state_stale`；已下架直接 `product_delisted`。
- `fill` 模式不落账。

## 0.3.3 — 2026-11-27

- 接入店铺运营日志：保存/提交/驳回后按商品写账本。
- 账本路径：`店铺运营日志/商品编辑/<店铺>/<YYYY-MM>/操作记录.jsonl`。
- 商品历史：`商品编辑/<店铺>/商品历史/<年>/<商品ID>.md`。
- `fill` 模式不落账；只有实际保存/提交才记录。

## 0.3.2 — 2026-11-27

- 图片提交平台驳回不再列为 skill 缺口：`verifyImageSubmitOutcome` 已检测「新版本已驳回/审核不通过/审核驳回」，返回 `rejected` 或 `needs`，提示用户先处理驳回版本。
- 平台未给具体驳回原因，不尝试绕过审核。

## 0.3.1 — 2026-11-26

- 补充图片提交实测结论：轮播测试图提交后新版本被平台驳回，图片 submit 不可用。

## 0.3.0 — 2026-11-23

- 编辑前检测商品列表行：出现「新版本已驳回 / 审核不通过」立即停止，status=`needs`，exit 4，并带出原因。
- 提交后检测商品列表：出现驳回标记 status=`rejected`。
- 点击提交后无 success URL/无成功提示 status=`submit_failed`，exit 5。
- 实测当前驳回商品：11.7s 检测到 `product_rejected_version`，未再点编辑/提交，线上不变。
## 0.2.9 — 2026-11-23

- 提交后增加结果状态：`submitted` / `rejected` / `submit_failed`。
- 提交成功后再读商品列表：出现「新版本已驳回 / 审核不通过」标 `rejected`。
- 点击提交后无 success URL/无成功提示标 `submit_failed`。
- 当前商品处于「新版本已驳回」状态时，编辑页不再能正常打开，导致该逻辑未能完成 live 验证。
- 待办：处理驳回版本入口，再复测提交结果检测。
## 0.2.7 — 2026-11-23

- 加图片预检：≤3MB、PNG/JPEG 头解析、轮播 1:1 或 3:4 且 ≥480、区域数量上限。
- 专用空间 page budget 满时，关闭本空间旧页并新建页，不再无限新建空间。
- 全量 runner 图片：488.8s，轮播 2、详情 2、SKU 72/72，未保存。
- 预检拒绝：bad-ratio（600x200）、4MB 文件；有效 4 图通过。
- draft 保存点击后返回未确认成功（无 success URL/无 toast），仍待查。
## 0.2.5 — 2026-11-23

- run.mjs 图片冒烟通过：按名字使用 space 9，轮播 2、详情 2，80.6s，exit 0，未保存。
- 记录更新；仍不提交。

## 0.2.4 — 2026-11-23

- 空间定位改为按**名字**持久化到 `~/.pdd-edit-goods-spaces.json`，不依赖 spaceId 或列表顺序。
- 只使用 `pdd-edit-goods-*` 自己的空间；其他空间被删/顺序变化不影响。
- 实测：runner 按名字找到 space 9，no-op fill 72 SKU，26.4s，exit 0。

## 0.2.3 — 2026-11-23

- 修 run.mjs 启动：worker wrapper URL 改正斜杠，不再用 PowerShell 包一层。
- 专用空间选择：只用 `pdd-edit-goods-*` 命名空间；不碰用户 `店铺-*` 空间；handOff 后仍可 takeOver 自己的空间。
- runner smoke 通过：space 9，no-op fill 72 SKU，25.9s，exit 0。

## 0.2.2 — 2026-11-21

- 最终全量冒烟：轮播 2/10（首图为测试图）、详情 2/50、SKU 72/72；全部未保存。
- 轮播改为删到 0 再上传，保证第一张为新图。

## 0.2.1 — 2026-11-21

- SKU 预览图全量自动替换实测 **72/72**；每行按规格编码滚动定位，删旧→行内上传→background 恢复。
- 换图全量冒烟（未保存）：轮播 10→0→2（首图为测试图）、详情 12→2、SKU 72/72。
- 修复 SKU 虚拟表只在当前滚动位置查找、导致大量漏行的问题；每次查找先回表头。
- 已知：run.mjs 的 ego 子进程启动在当前环境有卡住记录，直接 worker 可用。

## 0.2.0 — 2026-11-21

- 换图自动化落地：轮播图、详情图、SKU 预览图。
- 轮播首图冒烟：10/10 → 删到 0 → 上传 2 → 2/10，第一张为新图。
- 详情图冒烟：12/50 → 留 1 → 上传 2 → 3 → 删开头旧图 → 2。
- SKU 预览冒烟：按规格编码匹配行，删旧 → 行内上传 → background-image 恢复。
- 全部未保存；线上商品不变。
- 已知：run.mjs 的 ego 子进程启动在当前环境有卡住记录，直接 worker 可用。

## 0.1.1 — 2026-11-21

- 合并原 pdd-edit-images 的换图能力：轮播图/详情图/SKU 预览图操作手册与判据保留在 `references/images.md`。
- SKILL 描述/范围扩为“编辑页商品操作：换图 + 改价 + 库存”。
- 换图默认不保存；改价/库存保留 fill/draft/submit。
- 明确换图自动化执行层尚未写入 worker，当前按手册操作。

## 0.1.0 — 2026-11-21

- 从 pdd-edit-images 升级为 pdd-edit-goods：聚焦编辑页改价/库存。
- CDP 一次性滚动+填值（参考 pdd-ego-listing），72 SKU 约 100–145s。
- 默认 fill 不保存；支持 draft/submit；submit 需 confirmSubmit。
- 实测：fill 72/72；submit 线上生效；restore 回原值 13.50～47.50 / 719928。
