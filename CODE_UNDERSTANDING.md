# CODE_UNDERSTANDING — 3D 地下管廊巡检沙盘只读代码走查

> 走查方式：只读静态分析，未修改任何业务代码，未执行构建/运行。所有结论均给出代码符号与调用关系证据；无法从代码证明的内容在第 6 节明确标为「未知」。
> 判定口径：**真实接通** = 存在从用户入口到渲染的完整调用链；**静态占位** = 有视觉/代码外壳但数据或行为硬编码、不与业务数据联动；**完全缺失** = 无任何可执行实现。

---

## 0. 运行时真实调用图（先给结论）

应用入口 [main.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx) 中 `createRoot(...).render(<App />)`（[main.tsx:57](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L57)）。打包后**实际执行**的调用图只有：

```text
index.html
└── main.tsx  App()                         [main.tsx:45-55]
    ├── routes (router/routes.ts)           仅作为导航文案/state key 使用
    ├── mockData (mocks/seedData.ts)        被 main.tsx 直接 import 计数       [main.tsx:4,11]
    ├── Page(name)                          [main.tsx:10-43]
    │   ├── StatusBadge / StatCard          纯展示
    │   └── <TunnelScene/>  (仅 name 含 "3D" 时)  [main.tsx:13,27]
    │       └── three.js 硬编码场景（无 props、无 store、无事件）[TunnelScene.tsx:4-95]
    └── 导航按钮 onClick → setActive()      [main.tsx:51]
```

以下代码**在仓库中存在但全仓无任何 import 调用方**（经全量引用搜索证实，搜索命中位置均为其自身定义处）：

| 悬空模块 | 证据 |
|---|---|
| 四个页面 [ScenePage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/ScenePage.tsx)、[AlarmsPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/AlarmsPage.tsx)、[RoutesPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/RoutesPage.tsx)、[DataPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/DataPage.tsx) | 全仓搜索 `ScenePage|AlarmsPage|RoutesPage|DataPage` 仅命中各文件自身的定义行；[main.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx) 未 import pages 目录 |
| 五个 zustand store（[SensorNodeStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/stores/SensorNodeStore.ts) 等） | 搜索 `useSensorNodeStore|useAlarmEventStore|...` 仅命中 5 个 store 文件自身的 `create` 定义行，无组件消费 |
| 三个 hook [useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useIndexedDbStore.ts)、[useThreeScene.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useThreeScene.ts)、[useObjectPicking.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useObjectPicking.ts) | 搜索仅命中定义行；且三者实现完全相同，都是分页切片（`rows.slice(...)`，[useIndexedDbStore.ts:3-8](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useIndexedDbStore.ts#L3-L8)），与名字承诺的 IndexedDB / Three 场景 / 拾取无关 |
| 六个共享组件 [AlarmPanel.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/AlarmPanel.tsx)、[PlaybackControls.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/PlaybackControls.tsx)、[RouteTimeline.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/RouteTimeline.tsx)、[LayerToggle.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/LayerToggle.tsx)、[SceneViewport.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/SceneViewport.tsx)、[EmptyState.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/EmptyState.tsx) | 搜索仅命中定义行；实现均为「标题 + StatusBadge」占位块（如 [AlarmPanel.tsx:3-5](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/AlarmPanel.tsx#L3-L5)） |
| 五个构造器 [constructors/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constructors) | `createDefault* / create*Form / create*Response` 全仓无调用方 |
| 常量与工具 [constants/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constants)（[errorCodes.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constants/errorCodes.ts)、[errorMessages.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constants/errorMessages.ts)、[logTemplates.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constants/logTemplates.ts) 等）、[utils/formatters.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/utils/formatters.ts) | 搜索 `from "../constants"` / `formatters` 无业务引用；仅 [statusText.ts:1-3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constants/statusText.ts#L1-L3) 在 constants 目录内部互相引用 |
| API 写函数 `saveSensorNode/saveAlarmEvent/saveInspectionRoute/savePipeline/saveTunnelSegment` | 仅定义于各 [api/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api) 文件，全仓无调用；函数体仅 `console.info(...)` 后 `return payload`（[api/SensorNode.ts:18-21](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api/SensorNode.ts#L18-L21)） |
| [database/init.sql](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/database/init.sql) | [docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/docker-compose.yml) 仅编排 `frontend` 一个服务（[docker-compose.yml:2-11](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/docker-compose.yml#L2-L11)），无数据库服务、无卷挂载、无任何入口执行该 SQL |

数据层唯一「在运行时被读到」的路径是：[main.tsx:11](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L11) 直接 `Object.entries(mockData)` 做计数展示。api → store 这条链（[SensorNodeStore.ts:12](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/stores/SensorNodeStore.ts#L12) 调 `listSensorNode()`）代码完整，但因 store 无消费者而**永不执行**。

---

## 1. 链路一：导航切换

### 1.1 入口 → 状态 → 渲染追踪

| 环节 | 代码位置 | 事实 |
|---|---|---|
| 入口 | 侧边栏按钮 `onClick={() => setActive(route.route)}` | [main.tsx:51](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L51) |
| 数据源 | `routes` 常量，4 项：`/scene`、`/alarms`、`/routes`、`/data` | [routes.ts:1-18](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/router/routes.ts#L1-L18) |
| 状态 | `const [active, setActive] = useState(routes[0]?.route ?? "/dashboard")`；`current = routes.find(r => r.route === active)` | [main.tsx:46-47](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L46-L47) |
| 渲染分发 | `<Page name={current?.name ?? "工作台"} />`；Page 内 `isScene = name.includes("3D")`，为真才渲染 `<TunnelScene/>` | [main.tsx:53](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L53)、[main.tsx:13](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L13)、[main.tsx:27](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L27) |
| 页面主体 | 所有 tab 共用同一个 `Page`：三张 StatCard（核心模型 5 / 本地记录 15 / 共享枚举 3）+ 「业务数据」计数表 + 「联动检查」说明文字 | [main.tsx:22-41](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L22-L41) |

### 1.2 接通度判定

- **真实接通（仅外壳级）**：点击按钮 → `active` 变更 → 高亮样式切换（`className={active === route.route ? "active" : ""}`）、标题 `<h1>{name}</h1>` 变更；「3D 沙盘」tab 挂载/卸载 [TunnelScene](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx)（切走时 useEffect cleanup 取消动画帧并移除 canvas，[TunnelScene.tsx:86-91](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L86-L91)）。
- **静态占位**：四个 tab 的页面主体是同一份 `mockData` 计数表，与当前 tab 语义无关；pages 目录下的 [ScenePage](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/ScenePage.tsx) 等四个页面组件各自只 `return <section>标题</section>`（如 [AlarmsPage.tsx:1-3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/AlarmsPage.tsx#L1-L3)），且**从未被 import**。
- **完全缺失**：
  - 无 URL 路由。全仓搜索 `pushState|popstate|history.|location.pathname|hashchange` **零命中**；依赖中无 react-router（见 [package.json:11-22](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/package.json#L11-L22)）。`routes` 里的 `"/scene"` 等字符串仅用作 React state key 与 button key，从不写入地址栏。
  - 后果：刷新页面永远回到默认 tab（`/scene`）；无法深链接；浏览器前进/后退无效。
  - [nginx.conf:8](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/nginx.conf#L8) 配置了 `try_files $uri $uri/ /index.html`（SPA fallback），但前端没有任何消费路径的代码，该配置无实际服务对象。

---

## 2. 链路二：数据导入与持久化

### 2.1 追踪

| 环节 | 代码位置 | 事实 |
|---|---|---|
| 声称的存储技术 | README 技术栈表 | [README.md:27](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/README.md#L27) 写明 `React 18 + TypeScript + Vite + Three.js + Zustand + IndexedDB` |
| 数据读取链（存在但悬空） | store `load()` → api `listX()` | 如 [SensorNodeStore.ts:10-13](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/stores/SensorNodeStore.ts#L10-L13) → [api/SensorNode.ts:6-16](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api/SensorNode.ts#L6-L16) |
| HTTP 分支 | `if (typeof fetch !== "undefined" && endpoint.startsWith("/api") && false)` | 五个 api 文件同一写法，条件末尾**硬编码 `&& false`**（[api/SensorNode.ts:7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api/SensorNode.ts#L7)、[api/AlarmEvent.ts:7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api/AlarmEvent.ts#L7) 等），`fetch(endpoint)` 是**不可达死代码**；函数恒返回 `[...mockData.x]`（[api/SensorNode.ts:15](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api/SensorNode.ts#L15)） |
| 写入链 | `saveX(payload)` | 五个文件同构：仅 `console.info("save X", payload); return payload;`（[api/Pipeline.ts:18-21](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api/Pipeline.ts#L18-L21)），无任何存储动作，且无调用方 |
| IndexedDB hook | [useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useIndexedDbStore.ts) | 函数体为 `useState` 页码 + `rows.slice((page-1)*8, page*8)` 分页（[useIndexedDbStore.ts:3-8](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useIndexedDbStore.ts#L3-L8)），**无一行 IndexedDB API**；且无调用方 |
| 导入/导出 UI | [DataPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/DataPage.tsx) | 仅 `<section>数据管理</section>`，未挂载；全仓搜索 `FileReader|input type="file"|JSON.parse|localStorage|indexedDB|Blob` **零命中** |
| 数据库 | [init.sql](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/database/init.sql) 定义 6 张表 | compose 无 db 服务、无 volume（[docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/docker-compose.yml)）；nginx 与 vite 均无 `/api` 代理（[nginx.conf](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/nginx.conf)、[vite.config.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/vite.config.ts)） |

### 2.2 接通度判定

- **真实接通**：无。运行时唯一的数据消费是 [main.tsx:11-12](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L11-L12) 直接 import `mockData` 常量做条数统计——这是「读常量」，不是数据链路。
- **静态占位**：api 层（async 签名、endpoint 常量、try/catch fallback 注释）与 zustand store 层代码形态完整，像一条可切换的数据源，但 fetch 被 `&& false` 永久关闭、store 无消费者，属于**结构性占位**。
- **完全缺失**：JSON 导入、JSON 导出、数据校验、拓扑校验、重置示例数据、IndexedDB 持久化、localStorage、后端持久化——全部无实现、无入口。`mockData` 本身也是占位文案（`"segment code 1"`、`"length m 1"`、`position_xyz: "position xyz 1"`，见 [seedData.ts:5-6](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L5-L6)、[seedData.ts:74](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L74)），`position_xyz` 是字符串而非坐标，无法支撑 3D 定位。

---

## 3. 链路三：传感器告警定位

### 3.1 追踪

| 环节 | 代码位置 | 事实 |
|---|---|---|
| 告警列表页 | [AlarmsPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/AlarmsPage.tsx) | 静态桩 `<section>告警中心</section>`，未被任何文件 import |
| 告警面板组件 | [AlarmPanel.tsx:3-5](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/AlarmPanel.tsx#L3-L5) | 仅渲染 `title + StatusBadge`，无告警数据 props、无列表、无过滤、无处理按钮；无调用方 |
| 告警数据 | `mockData.alarmEvent` 3 条 | [seedData.ts:133-161](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L133-L161)；`level` 取值为 `LOW/MEDIUM/HIGH`（[seedData.ts:138](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L138)、[147](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L147)、[156](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L156)），而枚举 [constants/AlarmLevel.ts:1](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constants/AlarmLevel.ts#L1) 定义为 `INFO/WARNING/MAJOR/CRITICAL`——**两套值域互不相交** |
| 场景中的告警表达 | 单个红色发光球体 | `alarm` 球位置硬编码 `(2.8, 0.9, -0.72)`（[TunnelScene.tsx:60-63](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L60-L63)）；动画中 `alarm.scale.setScalar(1 + Math.sin(Date.now()/220)*0.18)` 做脉冲（[TunnelScene.tsx:73](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L73)） |
| 传感器节点 | `mockData.sensorNode` | 场景中**没有任何传感器几何体**；TunnelScene 全文件无 props、无 store import、无 id 映射（[TunnelScene.tsx:1-95](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L1-L95)） |
| 拾取/定位交互 | — | 全仓搜索 `Raycaster|OrbitControls|onPointerDown|addEventListener("click"` 在 src 下**零命中**（唯一 onClick 是导航按钮）；[useObjectPicking.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useObjectPicking.ts) 为分页占位且无调用方；相机位姿固定（[TunnelScene.tsx:14-16](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L14-L16)），动画只旋转整个 scene（[TunnelScene.tsx:72](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L72)） |

### 3.2 接通度判定

- **真实接通**：无。
- **静态占位**：场景内 1 个硬编码脉冲红球，提供「有告警在闪」的视觉暗示，但数量、位置、级别与 `alarmEvent`/`sensorNode` 数据无任何映射关系；`AlarmPanel` 是标题+徽章占位块。
- **完全缺失**：告警列表、告警过滤、处理状态流转、点击告警→相机/视角定位到节点、节点悬浮信息、传感器渲染。数据侧还存在枚举值域不一致（`LOW/MEDIUM/HIGH` vs `INFO/WARNING/MAJOR/CRITICAL`），即使未来接线也会在类型/展示层断裂。

---

## 4. 链路四：巡检路线播放

### 4.1 追踪

| 环节 | 代码位置 | 事实 |
|---|---|---|
| 路线页 | [RoutesPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/RoutesPage.tsx) | 静态桩 `<section>巡检路线</section>`，未被 import |
| 播放控制/时间轴组件 | [PlaybackControls.tsx:3-5](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/PlaybackControls.tsx#L3-L5)、[RouteTimeline.tsx:3-5](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/RouteTimeline.tsx#L3-L5) | 均为 `title + StatusBadge` 占位块，无播放状态、无按钮事件；无调用方 |
| 路线数据 | `mockData.inspectionRoute` 3 条 | [seedData.ts:98-132](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L98-L132)；`name: "name 1"` 等占位文案；`segment_ids: [1,2]` 从未被几何化 |
| 场景中的路线表达 | 9 个白色发光小球 | 循环 `for (let i=0;i<9;i++)`，位置 `(-4+i, -0.88, sin(i*0.7)*0.45)` 硬编码（[TunnelScene.tsx:53-58](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L53-L58)），与 `inspectionRoute.segment_ids` / `tunnelSegment` 无映射 |
| 播放动画 | `animate()` 循环 | 每帧只做两件事：`scene.rotation.y += 0.0035`（整个场景自转）与红球脉冲（[TunnelScene.tsx:69-76](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L69-L76)）；**无沿路径运动的机器人/相机对象、无播放进度、无播放/暂停状态** |
| 场景 hook | [useThreeScene.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useThreeScene.ts) | 与 useIndexedDbStore 逐字相同的分页切片实现，无 Three 相关逻辑，无调用方 |

### 4.2 接通度判定

- **真实接通**：无。
- **静态占位**：9 个硬编码发光球构成一条「路线样」的装饰点列；3D 画布本身真实可渲染（容器 `.tunnel-scene` 有 `height:min(52vh,520px); min-height:360px` 样式，见 [styles.css](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/styles.css) 中 `.tunnel-scene` 规则）。
- **完全缺失**：路线选择/编辑、机器人沿路径动画、播放/暂停/进度控制、时间轴、巡检记录展示。`PlaybackControls`/`RouteTimeline`/`RoutesPage` 全部悬空。

---

## 5. 关键断点清单（按影响排序）

| # | 断点 | 严重度 | 触发条件 | 用户表现 | 受影响模块 | 最小验证步骤 |
|---|---|---|---|---|---|---|
| B1 | **四个页面组件从未挂载**，main.tsx 用内联 `Page` 替代路由页 | P0 | 点击任意导航按钮 | 「告警中心」「巡检路线」「数据管理」三个 tab 主体内容完全相同（都是 mockData 计数表），仅标题变化；找不到任何告警列表/播放器/导入入口 | [main.tsx:10-55](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L10-L55)、[pages/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages) | 启动应用后依次点击 4 个导航按钮，对比页面主体；或在源码中搜索 `from "./pages` / `from "../pages`，应零命中 |
| B2 | **数据导入与持久化整体不存在**（README 承诺「可导入 JSON」、技术栈写 IndexedDB） | P0 | 进入「数据管理」tab，或刷新页面 | 无导入/导出/重置按钮；`useIndexedDbStore` 无 IndexedDB；全仓无 `FileReader/localStorage/indexedDB/JSON.parse`；数据永远是硬编码常量 | [useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useIndexedDbStore.ts)、[api/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api)、[DataPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/DataPage.tsx) | 全仓搜索 `indexedDB|localStorage|FileReader|JSON.parse` 零命中；数据管理 tab 无任何表单/按钮 |
| B3 | **告警→3D 定位链路缺失** | P0 | 想从告警定位传感器，或在场景中找传感器 | 无告警列表、无点击拾取（无 Raycaster/指针事件）、场景中无传感器几何体，仅有 1 个位置硬编码的闪烁红球；无法交互 | [TunnelScene.tsx:60-63](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L60-L63)、[AlarmPanel.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/AlarmPanel.tsx)、[useObjectPicking.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useObjectPicking.ts) | 在 3D 画布上移动/点击鼠标无任何反应；搜索 `Raycaster` 零命中 |
| B4 | **巡检路线播放链路缺失** | P0 | 进入「巡检路线」tab 或想播放动画 | 无路线列表、无播放控件、无时间轴；场景只有整体自转 + 9 个静态装饰球，没有沿路径移动的对象 | [TunnelScene.tsx:53-58](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L53-L58)、[PlaybackControls.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/PlaybackControls.tsx)、[RoutesPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/pages/RoutesPage.tsx) | 「巡检路线」tab 无任何可操作控件；观察画布无沿轨运动物体 |
| B5 | **3D 场景与业务数据零绑定** | P1 | 修改 seedData 或未来接通 store | 管廊/3 根管线/9 个路线点/1 个告警球全部为硬编码几何体（[TunnelScene.tsx:28-63](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx#L28-L63)），组件无 props；数据任何变化不影响画面；`position_xyz` 为字符串占位无法解析为坐标 | [TunnelScene.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx)、[seedData.ts:74](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L74) | 临时把 `mockData.sensorNode` 改成空数组（验证后还原），画布无任何变化 |
| B6 | **数据访问层被双重断开**：api fetch 条件硬编码 `&& false`；5 个 store 无消费者 | P1 | 任何未来尝试通过 store/api 取数的开发 | `listX()` 恒返回 mock 副本且永不发请求；`saveX()` 仅 console.info；store 的 `load()` 无人调用，`loading/rows` 永不变化 | [api/SensorNode.ts:7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api/SensorNode.ts#L7)、[stores/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/stores) | 打开浏览器 Network 面板操作全应用，应看不到任何 `/api/*` 请求；在 `listSensorNode` 内打断点，运行时不会命中 |
| B7 | **无 URL 路由**，刷新/深链接/前进后退失效 | P2 | 刷新页面、粘贴链接、用浏览器后退 | 永远回到默认「3D 沙盘」tab；地址栏无变化；nginx 的 SPA fallback 无消费方 | [main.tsx:46](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L46)、[routes.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/router/routes.ts) | 在「告警中心」tab 按 F5，刷新后回到沙盘页；地址栏始终是根路径 |
| B8 | **告警枚举值域不一致**：mock 用 `LOW/MEDIUM/HIGH`，常量定义 `INFO/WARNING/MAJOR/CRITICAL` | P2 | 任何按枚举渲染告警级别的逻辑接通时 | 级别筛选/着色/文案映射全部失配；`handled_status` 还使用了 `OFFLINE/WARNING/NORMAL`（[seedData.ts:140](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L140)）语义错位 | [seedData.ts:133-161](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/mocks/seedData.ts#L133-L161)、[constants/AlarmLevel.ts:1](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constants/AlarmLevel.ts#L1) | 对比两处取值；用 STATUS_TEXT.AlarmLevel 映射 mock 的 `"LOW"` 将得到 `undefined` |
| B9 | **数据库制品悬空**：init.sql 定义 6 表但 compose 无数据库服务 | P2 | 按 README 执行 `docker compose down -v`「重置数据」 | 没有任何卷被创建/删除（compose 中无 volumes），数据也不在数据库里；重置命令对应用数据无作用 | [docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/docker-compose.yml)、[init.sql](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/database/init.sql) | `docker compose config` 输出中无 db 服务与 named volume；grep compose 文件无 `image:.*postgres\|mysql\|sqlite` |
| B10 | **业务数据表的状态徽章传入占位字符串** | P3 | 查看「业务数据」表每行右侧徽章 | `Object.values(rows[0] ?? {})[1]` 取到的是 `"segment code 1"` 之类文案（[main.tsx:33](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L33)），徽章显示原始占位文本，CSS 类 `badge-segment-code-1` 无对应样式 | [main.tsx:33](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/main.tsx#L33)、[StatusBadge.tsx:2](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/StatusBadge.tsx#L2) | 目视检查计数表右侧徽章文案 |

---

## 6. README 与实现不一致清单

| # | README 表述 | 位置 | 代码事实 |
|---|---|---|---|
| R1 | 「数据本地模拟**并可导入 JSON**」 | [README.md:3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/README.md#L3) | 无任何文件输入/JSON 解析/导出代码（全仓搜索零命中），DataPage 为未挂载的静态桩 |
| R2 | 技术栈「Three.js + **Zustand + IndexedDB**」 | [README.md:27](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/README.md#L27) | Zustand store 存在但**无任何组件消费**；IndexedDB **零行实现**，[useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/hooks/useIndexedDbStore.ts) 名不副实（实为分页逻辑） |
| R3 | 「数据库使用命名卷，避免绑定中文路径」「需要重置数据时执行 `docker compose down -v`」 | [README.md:48-49](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/README.md#L48-L49) | [docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/docker-compose.yml) 只有 frontend 服务，**无 db 服务、无 volumes**；`down -v` 不删除任何应用数据；[init.sql](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/database/init.sql) 无执行入口 |
| R4 | 枚举清单称 PipelineType/AlarmLevel/SensorStatus 在「constructors、logTemplates、errorMessages、**筛选器**、**展示组件/控制器**均有引用」 | [README.md:53-55](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/README.md#L53-L55) | constants 目录**无任何业务文件 import**（仅 statusText.ts 内部聚合）；不存在筛选器/控制器文件；constructors 中枚举值是以字符串字面量 + `as never` 硬编码（[SensorNodeConstructor.ts:6-10](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constructors/SensorNodeConstructor.ts#L6-L10)），并未引用常量；logTemplates/errorMessages/errorCodes/formatters 全部零引用 |
| R5 | 目录结构列出 `api, stores, ..., pages, router` 暗示分层参与运行 | [README.md:35](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/README.md#L35) | 目录确实存在，但 pages/stores/hooks/多数 components/constructors/constants/utils 在运行时均不可达（见第 0 节悬空表） |
| R6 | 技术栈表「后端：-」「数据库：本地模拟数据」 | [README.md:28-29](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/README.md#L28-L29) | 与 R3 的「数据库命名卷」表述自相矛盾；且 [init.sql](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/database/init.sql) 的存在暗示有数据库设计 |
| R7 | 「交互沙盘」定位（标题与概述） | [README.md:1-3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/README.md#L1-L3) | 3D 画布无任何指针/拾取/视角交互（无 Raycaster、无 OrbitControls、相机固定），唯一动态是场景整体自转与红球脉冲 |

---

## 7. 未知项（代码无法证明，不作产品推断）

1. **仓库外是否存在后端服务**：代码中 endpoint 为相对路径 `/api/*`（[api/SensorNode.ts:4](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/api/SensorNode.ts#L4)）但被 `&& false` 禁用，nginx/vite 均无代理，compose 无后端——从代码看无后端，但其他仓库/部署环境是否提供服务**未知**。
2. **构建是否通过**：未执行 `npm run build`/`tsc`（本次为只读走查，避免产生 dist/ 构建产物）。构造器中大量 `as never` 断言（[AlarmEventConstructor.ts:4-10](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/constructors/AlarmEventConstructor.ts#L4-L10)）在 `strict: true`（[tsconfig.json:14](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/tsconfig.json#L14)）下语法上可编译，但未实际验证。
3. **运行时视觉效果**：未启动 dev server 截图确认；Three.js 场景的可渲染性系根据 [TunnelScene.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/frontend/src/components/common/TunnelScene.tsx) 代码与 `.tunnel-scene` 容器固定高度样式推断，未做运行时验证。
4. **[ld-617.md](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D地下管廊巡检沙盘-代码理解-代码理解-1/Odysseus/ld-617.md) 的性质**：该文件为项目生成需求说明（含「鼠标拾取、视角切换、导入/导出 JSON、机器人动画」等预期功能）。本报告仅以仓库代码为证据；该文档描述的预期功能在代码中均未实现，其是否代表最终产品需求**未知**，不据此推断任何「应有」行为。

---

## 8. 总体结论

- **真实接通**的仅有：侧边栏 tab 的视觉切换（标题/高亮/3D 画布挂载）、一个完全硬编码、自动旋转的 Three.js 展示动画、以及对 `mockData` 常量的条数统计展示。
- **静态占位**：pages 四桩、六个共享组件桩、三个名不副实的 hooks、api/store 完整但断开的数据层、场景中的装饰管线/路线点/告警球。
- **完全缺失**：URL 路由、JSON 导入/导出、IndexedDB/任何持久化、告警列表与定位、3D 拾取交互、巡检播放动画、后端与数据库接线。
- 四条用户链路中，**导航切换仅外壳接通**，**数据导入与持久化、传感器告警定位、巡检路线播放三条链路无可用端到端实现**。
