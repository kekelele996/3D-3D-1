# 代码走查报告：3D 地下管廊巡检沙盘（tunnel-3d）

> 走查方式：只读静态分析，未修改任何业务代码，未实际启动服务。
> 结论分级：**真实接通**（代码链路完整、UI 可触达）/ **静态占位**（代码存在但无数据或无人调用）/ **完全缺失**（代码库中不存在）。
> 路径均以仓库根目录为基准；行号为走查时的快照。

## 总体结论

这是一个"骨架完整、血肉缺失"的纯前端工程：目录分层（api/stores/types/constants/constructors/hooks/pages）齐全，但真正被 UI 消费的只有 `main.tsx` 一个通用 `Page` 组件 + 硬编码的 `TunnelScene` 3D 画布 + `mocks/seedData.ts` 静态数据。四个业务页面、全部共享业务组件、全部自定义 hooks、全部 zustand store、全部构造器/常量/工具函数均无任何调用方。

---

## 链路 1：导航切换

**结论：导航交互本身真实接通，但四个目标页面全部为静态占位（且 pages/ 下的页面组件完全缺失于调用图）。**

- **入口**：`frontend/src/main.tsx` 中 `App` 组件（L45-55）。侧边栏 `<nav>` 渲染 `routes.map(...)` 生成 `<button>`，`onClick={() => setActive(route.route)}`。
- **数据源**：`frontend/src/router/routes.ts` 导出的 `routes` 常量（4 条：`/scene`、`/alarms`、`/routes`、`/data`），仅被 `main.tsx` 引用。
- **状态流转**：`active` 为 `App` 内 `useState`（main.tsx L46），点击 → `setActive` → `current = routes.find(r => r.route === active)`（L47）。**没有使用任何路由库**，不读写 `location.pathname` / `history`，URL 恒不变。
- **最终渲染**：所有路由渲染同一个 `Page` 组件（main.tsx L10-43），仅传入 `name`。差异只有一处：`isScene = name.includes("3D")`（L13）为真时额外挂载 `<TunnelScene />`（L27）。即"告警中心 / 巡检路线 / 数据管理"三页内容（标题、三张 StatCard、同一张 mock 数据表）与"3D 沙盘"页除 3D 画布外完全一致。
- **佐证**：`frontend/src/pages/` 下 `ScenePage.tsx`、`AlarmsPage.tsx`、`RoutesPage.tsx`、`DataPage.tsx` 均只返回 `<section>页面名</section>`，且全仓库 grep 无任何 import 它们的位置——它们是死代码。
- **边界行为**：直接访问 `/alarms` 等路径时，前端没有任何代码读取当前 URL，`active` 永远初始化为 `routes[0]`（"/scene"），用户看到的仍是 3D 沙盘页。

## 链路 2：数据导入与持久化

**结论：导入完全缺失；持久化完全缺失；"读取 mock"链路真实接通但仅 main.tsx 直连，store/api 分层链路静态占位。**

- **入口**：无。`pages/DataPage.tsx` 是未被挂载的 stub；全仓库 grep `FileReader` / `JSON.parse` / `download` / `导入` 无任何实现命中（仅 `logTemplates.ts` 中的日志文案和 lock 文件匹配）。需求文档 ld-617.md 提到的 `ImportPanel`、`ValidationList` 组件不存在。
- **数据源**：`frontend/src/mocks/seedData.ts` 的 `mockData`（5 实体 × 3 行；数值字段均为占位字符串，如 `"length_m": "length m 1"`）。`main.tsx` L4 直接 import 并在 `Page` 中渲染行数统计。
- **api 层**：`frontend/src/api/` 下 5 个文件（`AlarmEvent.ts`、`InspectionRoute.ts`、`SensorNode.ts`、`Pipeline.ts`、`TunnelSegment.ts`）结构相同：
  - `listXxx()` 中网络分支被 `endpoint.startsWith("/api") && false`（如 api/AlarmEvent.ts L7）**编译期恒假**短路，永远走 `return [...mockData.xxx]`；
  - `saveXxx()` 只有 `console.info` 并原样返回 payload（如 api/AlarmEvent.ts L18-21），**无任何写入**。
- **store 层**：`frontend/src/stores/` 下 5 个 zustand store（如 `useAlarmEventStore`，stores/AlarmEventStore.ts L7-14）提供 `rows/loading/load()`，`load()` 调用 `listXxx()`。但 grep 证明 5 个 store **没有任何组件 import**——整条 `页面 → store → api → mock` 链路在 api→mock 段是通的，但没有任何 UI 触发它。
- **持久化**：`frontend/src/hooks/useIndexedDbStore.ts` 名为 IndexedDB，实际内容是 `useState` 分页 + `rows.slice()`（L3-8），全文件无 `indexedDB` / `localStorage` 调用；同样无人引用。刷新页面后任何"修改"不存在（也无可修改的 UI），数据永远回到 seedData。
- **渲染**：`Page` 组件（main.tsx L31-34）遍历 `mockData` 渲染每类实体一行：实体名、条数、以及 `Object.values(rows[0])[1]` 作为 `StatusBadge` 的 value——即每行徽章显示的是该实体第一条记录的第二个字段值（如 tunnelSegment 显示 "segment code 1"、alarmEvent 显示 "1"），无语义。

## 链路 3：传感器告警定位

**结论：告警列表为静态占位（通用表格顺带显示）；3D 告警标记为静态装饰；告警→3D 定位与鼠标拾取完全缺失。**

- **入口**：应为"告警中心"页。实际该路由渲染的是通用 `Page`（见链路 1），`pages/AlarmsPage.tsx` stub 未挂载。告警数据仅在"业务数据"表中作为 `alarmEvent` 一行出现（显示条数和一个无意义徽章），**没有告警列表、没有过滤、没有处理状态操作**。
- **共享组件**：`components/common/AlarmPanel.tsx` 只渲染 `<strong>{title}</strong><StatusBadge value="READY"/>`，默认参数写死，无任何 props 接收告警数据；grep 证明无人引用。`EmptyState.tsx` 同样无人引用。
- **3D 定位**：`components/common/TunnelScene.tsx` 中唯一与告警相关的是 L60-63 硬编码的红色球体 `alarm`（`position.set(2.8, 0.9, -0.72)`），L73 在 `animate` 循环中对其做 `scale` 脉动。它不读取 `mockData.alarmEvent` / `mockData.sensorNode`，与 `sensor_id`、`position_xyz` 无任何绑定；`TunnelScene` 组件不接收任何 props。
- **拾取**：`hooks/useObjectPicking.ts` 内容与 `useIndexedDbStore` 完全相同（`useState` 分页 hook），无 `THREE.Raycaster`、无事件监听，且无人引用。`TunnelScene` 的 canvas 上没有任何 click/pointer 事件处理。
- **传感器数据源**：`api/SensorNode.ts` 的 `listSensorNode()` 同链路 2 模式返回 mock；`useSensorNodeStore` 无消费者。告警与传感器的关联字段（`alarmEvent.sensor_id` → `sensorNode.id` → `sensorNode.position_xyz`）在类型和 mock 中存在，但**没有任何代码执行这层 join**。

## 链路 4：巡检路线播放

**结论：路线数据读取链路同链路 2（真实但无消费者）；路线 3D 展示为静态装饰点；播放控制与机器人动画完全缺失。**

- **入口**：应为"巡检路线"页。`pages/RoutesPage.tsx` stub 未挂载，实际渲染通用 `Page`，路线数据仅作为 `inspectionRoute` 一行统计显示。
- **共享组件**：`PlaybackControls.tsx`、`RouteTimeline.tsx` 与 `AlarmPanel` 同构——只渲染标题 + `StatusBadge("READY")`，无播放/暂停/进度任何 props 或回调，grep 证明无人引用。
- **3D 路线**：`TunnelScene.tsx` L53-58 用 `for` 循环硬编码 9 个发光小球（`marker.position.set(-4 + i, -0.88, sin(i*0.7)*0.45)`）作为"路线"视觉，不读取 `inspectionRoute.segment_ids`，也不读 `tunnelSegment` 的空间数据。
- **播放逻辑**：`TunnelScene` 的 `animate`（L70-76）只做两件事：整场景 `rotation.y += 0.0035` 自转、告警球脉动。没有沿路径移动的对象、没有时间轴、没有播放状态机。`InspectionRoute.robot_speed`、`last_run_at` 字段无任何消费者。
- **store**：`useInspectionRouteStore.load()`（stores/InspectionRouteStore.ts L10-13）可调通到 mock，但无人调用。

---

## 关键断点（按影响排序）

### 1. 四个业务页面全部缺失（导航有交互、无目的地）
- **触发条件**：点击侧边栏任意导航按钮。
- **用户表现**：除"3D 沙盘"页多一个 3D 画布外，四个页面内容（指标卡、数据表）完全相同；告警中心没有告警列表，巡检路线页没有路线列表，数据管理页没有任何数据操作入口。
- **受影响模块**：`frontend/src/pages/*`（4 个 stub）、`frontend/src/main.tsx`（通用 `Page` 代替页面）、`router/routes.ts`。
- **最小验证步骤**：`cd frontend && npm install && npm run dev`，依次点击四个导航按钮对比 DOM；或 grep `AlarmsPage|RoutesPage|DataPage|ScenePage`，确认仅定义处命中、无 import。

### 2. 数据导入与持久化整体缺失
- **触发条件**：用户在"数据管理"页寻找导入/导出按钮；或代码调用任意 `saveXxx()`。
- **用户表现**：页面无任何导入入口；即使程序化调用 `saveAlarmEvent()` 等，仅控制台打印一行，刷新后数据不变（本就是静态 mock）。
- **受影响模块**：`pages/DataPage.tsx`、`api/*`（save 空壳）、`hooks/useIndexedDbStore.ts`（名不符实）、README 宣称的 JSON 导入与 IndexedDB。
- **最小验证步骤**：grep `FileReader|JSON\.parse|indexedDB|localStorage` 于 `frontend/src`，仅命中 `useIndexedDbStore` 的函数名，无实现。

### 3. 3D 场景与业务数据零绑定、无交互
- **触发条件**：打开"3D 沙盘"页；或修改 `mocks/seedData.ts` 后刷新。
- **用户表现**：3D 画布（管廊盒体、3 根管线、9 个路线点、1 个告警球）永远相同，数据改动不反映；鼠标点击/悬停任何物体无响应；无图层开关、无视角切换按钮。
- **受影响模块**：`components/common/TunnelScene.tsx`（全部硬编码）、`hooks/useThreeScene.ts` / `useObjectPicking.ts`（实为分页 hook）、`components/common/LayerToggle.tsx`（占位未用）。
- **最小验证步骤**：删除/修改 `mockData.alarmEvent` 后刷新页面，3D 告警球位置与数量不变；检查 `TunnelScene` 函数签名无 props、函数体内无 mockData import。

### 4. API 层网络请求被永久关闭
- **触发条件**：任何代码调用 `listTunnelSegment()` 等 5 个 list 函数。
- **用户表现**：当前无用户可感知差异（因为无人调用），但若将 store 接入 UI，任何环境（含部署后端时）都只会得到 3 条占位 mock。
- **受影响模块**：`frontend/src/api/` 全部 5 个文件（如 api/AlarmEvent.ts L7 `&& false`）。
- **最小验证步骤**：阅读任一 api 文件的 `if (typeof fetch !== "undefined" && endpoint.startsWith("/api") && false)` 条件；或在浏览器断点验证 fetch 分支不可达。

### 5. store / hooks / 构造器 / 常量层整体悬空
- **触发条件**：代码层面；用户无直接感知。
- **用户表现**：无（间接表现为上述 1-4）。
- **受影响模块**：`stores/*`（5 个 zustand store）、`hooks/*`（3 个）、`constructors/*`（5 个，如 `createDefaultAlarmEvent` 用 `as never` 强转写死值）、`constants/*`（`LOG_TEMPLATES`、`ERROR_MESSAGES`、`ERROR_CODES`、`STATUS_TEXT`）、`utils/formatters.ts`——grep 证明全部只有定义、无引用。
- **最小验证步骤**：grep `useAlarmEventStore|createDefaultAlarmEvent|LOG_TEMPLATES|formatRisk` 于 `frontend/src`，确认仅定义文件命中。

### 6. 枚举与 mock 数据不一致（潜在断点）
- **触发条件**：若未来把告警数据接入基于 `constants/AlarmLevel` 的筛选/展示。
- **用户表现**：当前无；接入后筛选将失配。
- **受影响模块**：`mocks/seedData.ts`（alarm `level` 为 `LOW/MEDIUM/HIGH`）、`constants/AlarmLevel.ts`（定义为 `INFO/WARNING/MAJOR/CRITICAL`）、`constructors/AlarmEventConstructor.ts`（默认 `level: "LOW"`）。同类问题：`alarmEvent.handled_status` 复用了 `OFFLINE/WARNING/NORMAL`（本属 SensorStatus 语义的词表）。
- **最小验证步骤**：对比 seedData.ts L138-157 与 constants/AlarmLevel.ts L1。

### 7. 导航与 URL 脱节
- **触发条件**：刷新页面，或直接访问 `http://localhost:20117/alarms`。
- **用户表现**：无论之前在哪个页，刷新后都回到"3D 沙盘"页；直链路径同样落在沙盘页（`App` 初始 `active = routes[0]`，无代码读取 `location.pathname`）。nginx 的 `try_files ... /index.html`（frontend/nginx.conf L8）虽保证了直链不 404，但前端无路由接管。
- **受影响模块**：`main.tsx`、`router/routes.ts`。
- **最小验证步骤**：dev server 下切到"告警中心"，刷新浏览器，观察回到沙盘页且 URL 始终为 `/`。

---

## README 与实现的不一致

1. **"数据本地模拟并可导入 JSON"（README L3）**：全仓库无任何导入/导出实现（无 FileReader/JSON.parse/download 代码，`ImportPanel`/`ValidationList` 不存在）。**不一致**。
2. **技术栈表 "Zustand + IndexedDB"（L27）**：zustand 已安装且 5 个 store 文件存在，但无任何组件使用；IndexedDB 完全未使用，`useIndexedDbStore` 是名不符实的分页 hook。**部分不一致**。
3. **"数据库使用命名卷，避免绑定中文路径"、"docker compose down -v 重置数据"（L48-49）**：`docker-compose.yml` 只编排 `frontend` 一个服务，**无数据库服务、无任何 volume 定义**；`database/init.sql` 存在但没有任何服务/代码引用它，是悬空文件。**不一致**（且与技术栈表"数据库：本地模拟数据"自相矛盾）。
4. **"枚举/常量出现位置清单"（L51-55）**：README 称 PipelineType/AlarmLevel/SensorStatus 在"构造器、logTemplates、errorMessages、筛选器、展示组件/控制器均有引用"。实际：`logTemplates.ts`/`errorMessages.ts` 中并未出现枚举值本体；**筛选器不存在**；三个枚举常量文件、类型文件均无任何组件/store/页面引用（grep 仅定义处与 `statusText.ts` 聚合处命中）。**不一致**。
5. **README 目录结构（L34-36）**未提及 `database/`，但仓库根存在 `database/init.sql`。**轻微不一致**。
6. README 未声称但需求文档 ld-617.md 要求的关键交互（鼠标拾取、视角切换、管线显隐、传感器弹窗、告警定位、路线播放、导入校验、IndexedDB 持久化）——对照实现**全部未达成**，仅列出供参考，不作为 README 不一致项。

---

## 未知项（无法从代码证明）

- **Docker 构建是否成功**：未实际执行 `docker compose up -d` / `npm run build`。仓库提交了 `frontend/tsconfig.tsbuildinfo`，暗示本地跑过 `tsc -b`，但当前源码能否通过编译未验证（如 `Object.values(rows[0] ?? {})[1] as string ?? "READY"` 这类写法依赖转译期行为）。
- **`.env` 与 `.env.example` 一致性以外的环境差异**：两者当前内容一致（均 `COMPOSE_PROJECT_NAME=tunnel-3d`、`FRONTEND_PORT=20117`），但部署机的实际端口占用情况未知。
- **antd / @mui / echarts 的用途**：package.json 声明了这三个依赖，但 `frontend/src` 内无任何 import；声明它们的意图（预留还是误加）无法从代码判断。
- **`ld-617.md` 与本仓库的关系**：从内容看是生成该项目的需求提示词，但这一点无法仅从代码证明。
- **`tsconfig.tsbuildinfo` 被提交是否有意**：`.gitignore` 未覆盖它，属于仓库卫生问题，不影响运行结论。
