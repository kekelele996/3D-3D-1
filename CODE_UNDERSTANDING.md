# CODE_UNDERSTANDING — 3D 地下管廊巡检沙盘只读代码走查

> 走查日期：2026-08-25
> 走查方式：静态代码分析，未运行业务代码，未修改任何业务文件
> 判定基准：仅以仓库中可被 `import` 追溯到的代码为证据；无法从代码证明的内容标注为 **[未知]**，不按产品描述（`ld-617.md`）或 README 推断。

---

## 0. 执行摘要

应用实际运行路径极其狭窄。入口 [main.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx) 内联了一个统一的 `Page` 组件，四个导航按钮只切换标题文字，不切换页面组件。唯一的 3D 可视化组件 [TunnelScene.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx) 内部所有几何体、材质、位置均为硬编码，不消费任何 store/API/mock 数据。

`pages/`、`stores/`、`hooks/`、`constructors/`、`api/` 五个目录以及 `constants/`、`utils/`、`types/` 中的绝大部分文件构成**大规模死代码岛**——它们在彼此之间互相引用（stores → api → types），但没有任何一个被活跃渲染路径 import。

| 用户链路 | 真实接通 | 静态占位 | 完全缺失 |
|---|---|---|---|
| 导航切换 | 侧边栏高亮 + 标题文字切换 | 路由表 `routes.ts` 存在但不驱动页面 | 真正的页面组件挂载、URL 路由、浏览器历史 |
| 数据导入与持久化 | 无 | `database/init.sql` 建表语句存在但无数据库服务 | JSON 导入/导出、IndexedDB、localStorage、后端写入、`save*` 调用 |
| 传感器告警定位 | 无 | 3D 场景内 1 个硬编码脉动红球 | 告警列表、告警→3D 定位、点击拾取、传感器弹窗、处理状态变更 |
| 巡检路线播放 | 无 | 3D 场景内 9 个硬编码白色球体沿正弦曲线排列 | 路线选择、播放/暂停/停止、机器人沿路径动画、时间轴、巡检记录 |

---

## 1. 实际运行时架构（活代码路径）

### 1.1 模块可达性分析

通过对 `frontend/src` 全量 import 关系的追踪，活跃模块与死代码的边界如下：

```
main.tsx  [活]
  ├── router/routes.ts           [活] 仅被 main.tsx 引用，提供 4 个导航按钮元数据
  ├── mocks/seedData.ts          [活] 仅被 main.tsx 直接引用，用于统计卡片数字
  ├── components/common/
  │     ├── StatusBadge.tsx      [活] 展示纯文本 badge
  │     ├── StatCard.tsx         [活] 展示纯文本数字
  │     └── TunnelScene.tsx      [活] 唯一含 Three.js 逻辑的组件，数据全部硬编码
  └── styles.css                 [活]

以下模块在整个 src 中无任何活跃 import 路径可达：
  pages/*.tsx                    [死] 4 个空壳页面
  stores/*.ts                    [死] 5 个 Zustand store（仅互相引用 api）
  api/*.ts                       [死] 5 个 API 模块（仅被死 stores 引用）
  hooks/*.ts                     [死] 3 个 hook（无任何引用）
  constructors/*.ts              [死] 5 个构造器（无任何引用）
  constants/*.ts                 [死] 7 个常量文件（无任何活跃引用）
  utils/formatters.ts            [死] 无任何引用
  types/*.ts                     [死] 仅被死代码（stores/api/constructors）引用
  components/common/
    AlarmPanel.tsx               [死]
    EmptyState.tsx               [死]
    LayerToggle.tsx              [死]
    PlaybackControls.tsx         [死]
    RouteTimeline.tsx            [死]
    SceneViewport.tsx            [死]
```

**验证方法**：对 `from.*pages/`、`from.*stores/`、`from.*hooks/`、`from.*constructors/`、`from.*constants/`、`from.*utils/` 执行全量 grep，结果均为零命中（stores 内部对 api 的引用除外）。

### 1.2 活跃渲染树

[main.tsx#L45-L55](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L45-L55) 中的 `App` 组件：

- 使用 `useState<string>` 维护 `active`，初始值 `routes[0]?.route ?? "/dashboard"`。
- 侧边栏按钮 `onClick={() => setActive(route.route)}` 切换 `active`。
- 始终渲染同一个内联 `Page` 组件，传入 `name={current?.name ?? "工作台"}`。

[main.tsx#L10-L43](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L10-L43) 中的 `Page` 组件：

- 直接 `import { mockData }` 并在组件内 `Object.entries(mockData)` 计算统计数字。
- `isScene = name.includes("3D")` 决定是否渲染 `<TunnelScene />`。
- 业务数据表格遍历 `mockData` 的 5 个 key，显示实体名、条数和一个状态 badge。

**关键结论**：不存在路由库。`package.json` 中未声明 `react-router` 或任何路由依赖。`routes.ts` 只是一个静态 JSON 数组，被当作导航菜单配置使用，不参与组件挂载决策。

---

## 2. 四条用户链路逐条追踪

### 2.1 导航切换链路

| 维度 | 证据 |
|---|---|
| **入口** | [main.tsx#L51](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L51) `<button onClick={() => setActive(route.route)}>` |
| **数据源** | [routes.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/router/routes.ts) 导出 4 条 `{name, route}` 记录 |
| **状态流转** | `App` 内 `useState` → `setActive(route.route)` → `routes.find(r => r.route === active)` → 传入 `Page name` |
| **最终渲染** | 同一个 `Page` 组件接收不同 `name` 字符串；标题文字变化；当 `name.includes("3D")` 时挂载 `TunnelScene` |

**真实接通部分**：

- 侧边栏按钮的 `active` CSS 类切换正常（[main.tsx#L51](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L51)）。
- 页面标题 `<h1>{name}</h1>` 随导航变化（[main.tsx#L19](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L19)）。
- "3D 沙盘"导航项因名称含 "3D" 会额外渲染 Three.js 画布，其余三个页面不渲染。

**静态占位部分**：

- [routes.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/router/routes.ts) 中的 `route` 字段（如 `/alarms`、`/data`）不对应任何 URL 路径，不驱动浏览器历史，也不被用于条件渲染不同组件。

**完全缺失部分**：

- [ScenePage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/ScenePage.tsx)、[AlarmsPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/AlarmsPage.tsx)、[RoutesPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/RoutesPage.tsx)、[DataPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/DataPage.tsx) 四个页面组件均为 `return <section>标题</section>` 空壳，且**从未被任何文件 import**。
- 无 URL 路径变化、无 `history.pushState`、无 `popstate` 监听、无 `<Route>` 组件、无路由守卫。
- 浏览器刷新后始终回到默认页（`useState` 初始值），无法深链到某个"页面"。

---

### 2.2 数据导入与持久化链路

| 维度 | 证据 |
|---|---|
| **入口** | 无。代码中不存在 `<input type="file">`、`FileReader`、拖拽上传、导入按钮或导出按钮 |
| **数据源** | 仅 [seedData.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/mocks/seedData.ts) 一个 `as const` 静态对象，被 `main.tsx` 直接 import |
| **状态流转** | 无状态写入。`mockData` 是编译时常量，`api` 层返回其浅拷贝，`stores` 存在但从未被调用 |
| **最终渲染** | `Page` 组件读取 `mockData` 计算 5 个实体的条数显示在统计卡片和表格中 |

**真实接通部分**：

- 无。

**静态占位部分**：

- [api/TunnelSegment.ts#L6-L16](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/TunnelSegment.ts#L6-L16) 等 5 个 API 模块中存在 `fetch(endpoint)` 代码，但第 7 行条件为 `typeof fetch !== "undefined" && endpoint.startsWith("/api") && false`。末尾的 `&& false` 使该分支成为**不可达死代码**，运行时永远走 `return [...mockData.xxx]`。
- [api/TunnelSegment.ts#L18-L21](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/TunnelSegment.ts#L18-L21) 等 5 个 `save*` 函数仅执行 `console.info` 后 `return payload`，不发起任何写入，且**从未被任何代码调用**。
- [hooks/useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useIndexedDbStore.ts) 名称暗示 IndexedDB 持久化，但实现是纯内存分页（`useState` + `slice`），不含任何 IndexedDB API 调用，且从未被 import。
- [database/init.sql](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/database/init.sql) 定义了 6 张表的 DDL，但 [docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/docker-compose.yml) 只编排了 `frontend` 一个服务，没有数据库容器、没有命名卷、没有初始化脚本挂载。

**完全缺失部分**：

- JSON 导入：全量 grep `FileReader|JSON\.parse|import.*json|<input.*file` 在 `src/` 下零命中。
- JSON 导出：全量 grep `JSON\.stringify|Blob|download|export.*json` 零命中。
- 浏览器持久化：全量 grep `indexedDB|localStorage|sessionStorage` 在 `src/` 下仅在 `useIndexedDbStore.ts` 的函数名中出现字符串 "IndexedDb"，无实际 API 调用。
- 后端持久化：无后端服务，`fetch` 被 `&& false` 硬禁用。
- 数据校验/拓扑校验：不存在校验逻辑或 `ValidationList` 组件。
- 重置示例数据功能：不存在重置入口。

---

### 2.3 传感器告警定位链路

| 维度 | 证据 |
|---|---|
| **入口** | 无。3D 画布上的红球不可点击，无告警列表项，无"定位"按钮 |
| **数据源** | [seedData.ts#L133-L161](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/mocks/seedData.ts#L133-L161) 中 `alarmEvent` 数组含 3 条记录，但这些数据从未流入 3D 场景 |
| **状态流转** | 不存在。`useAlarmEventStore` 从未被组件调用，`AlarmEvent` 类型仅在死代码间传递 |
| **最终渲染** | [TunnelScene.tsx#L60-L63](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L60-L63) 创建 1 个硬编码红色球体，位置 `(2.8, 0.9, -0.72)`，在动画循环中做正弦脉动 |

**真实接通部分**：

- 无。

**静态占位部分**：

- 3D 场景中存在一个视觉上的"告警球"：
  - [TunnelScene.tsx#L60](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L60) `alarmMaterial` 定义了红色自发光材质。
  - [TunnelScene.tsx#L61-L63](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L61-L63) 创建半径 0.18 的球体并加入场景。
  - [TunnelScene.tsx#L73](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L73) `alarm.scale.setScalar(1 + Math.sin(Date.now() / 220) * 0.18)` 实现脉动动画。
  - 但该球体不绑定任何 `sensor_id`、`alarmEvent.id` 或 3D 坐标数据，位置是手写魔数。
- [AlarmPanel.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/AlarmPanel.tsx) 是一个占位组件，接收 `title` 和 `value` 两个 props，渲染 `<div className="shared-widget"><strong>{title}</strong><StatusBadge value={value} /></div>`，默认显示 "AlarmPanel" 和 "READY"。该组件**从未被 import**。
- [useObjectPicking.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useObjectPicking.ts) 名称暗示 3D 对象拾取，但实现是纯分页逻辑（与 `useIndexedDbStore`、`useThreeScene` 完全相同的代码副本），不含 `THREE.Raycaster`，且从未被 import。

**完全缺失部分**：

- 告警列表/告警中心 UI：[AlarmsPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/AlarmsPage.tsx) 是空壳且未被挂载。
- 告警→3D 定位联动：无代码将告警记录的 `sensor_id` 关联到 `SensorNode.position_xyz` 再驱动相机移动。
- 鼠标拾取/点击 3D 物体：全量 grep `Raycaster|intersect|onClick|onPointer` 在 `TunnelScene.tsx` 中零命中；该组件没有给任何 mesh 添加事件监听。
- 传感器悬浮弹窗/信息卡：不存在。
- 告警级别筛选、处理状态变更：不存在。
- 传感器节点本身在 3D 场景中不可见——场景中只有管廊盒子、地板、3 根管道、9 个路线球和 1 个告警球，没有代表 `SensorNode` 的几何体。

**数据质量问题**：

- [seedData.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/mocks/seedData.ts) 中 `alarmEvent[].level` 使用 `"LOW" | "MEDIUM" | "HIGH"`，但 [constants/AlarmLevel.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/constants/AlarmLevel.ts) 定义的合法值为 `["INFO","WARNING","MAJOR","CRITICAL"]`。两套值域不相交。
- `alarmEvent[].handled_status` 使用 `"OFFLINE" | "WARNING" | "NORMAL"`，这些值来自 `SensorStatus` 枚举，不是告警处理状态（应为"未处理/处理中/已处理"等）。代码中未定义 `HandledStatus` 枚举。

---

### 2.4 巡检路线播放链路

| 维度 | 证据 |
|---|---|
| **入口** | 无。不存在播放/暂停/停止按钮，无路线选择下拉框，无时间轴拖拽 |
| **数据源** | [seedData.ts#L98-L132](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/mocks/seedData.ts#L98-L132) 中 `inspectionRoute` 含 3 条记录，未流入 3D 场景 |
| **状态流转** | 不存在。`useInspectionRouteStore` 从未被组件调用 |
| **最终渲染** | [TunnelScene.tsx#L53-L58](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L53-L58) 创建 9 个硬编码白色球体，沿 x 轴从 -4 到 4 均匀分布，z 轴按 `Math.sin(i * 0.7) * 0.45` 偏移 |

**真实接通部分**：

- 无。

**静态占位部分**：

- 3D 场景中存在一串视觉上的"路径标记点"：
  - [TunnelScene.tsx#L53](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L53) `routeMaterial` 定义白色自发光材质。
  - [TunnelScene.tsx#L54-L58](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L54-L58) `for` 循环创建 9 个 `SphereGeometry(0.08)` 小球。
  - 但这些点的数量和位置完全硬编码，不读取 `InspectionRoute.segment_ids`，也不根据 `TunnelSegment` 的空间坐标生成。
- [PlaybackControls.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/PlaybackControls.tsx) 是占位组件，默认显示 "PlaybackControls" / "READY"，无任何按钮或交互逻辑，从未被 import。
- [RouteTimeline.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/RouteTimeline.tsx) 同上，占位组件，从未被 import。
- [useThreeScene.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useThreeScene.ts) 名称暗示 Three.js 场景管理，但实现是纯分页逻辑，不 import `three`，从未被 import。

**完全缺失部分**：

- 机器人模型或巡检代理在 3D 场景中不存在。
- 沿路径移动的动画：`TunnelScene` 的 `animate` 循环（[L70-L76](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L70-L76)）只做两件事：整个场景绕 Y 轴旋转 `scene.rotation.y += 0.0035`，以及告警球脉动。没有任何物体沿路径插值移动。
- 播放控制（play/pause/stop/seek）：无状态机、无按钮、无事件处理。
- 路线选择/切换 UI：不存在。
- 巡检记录/历史回放：不存在。
- 路线编辑器：不存在。
- `InspectionRoute.robot_speed`、`route_status`、`last_run_at` 字段在渲染层无任何消费。

---

## 3. 关键断点（按影响排序）

### BP-01 [阻断级] 页面组件与导航完全断开

- **触发条件**：用户点击侧边栏任意导航按钮（"告警中心"、"巡检路线"、"数据管理"）。
- **用户表现**：URL 不变，页面主体内容不变（始终显示同一个统计面板和业务数据表格），仅左上角标题文字变化。"3D 沙盘"以外的三个导航项看起来"什么都没发生"。
- **受影响模块**：
  - 活跃代码：[main.tsx#L45-L55](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L45-L55) `App` 组件
  - 死代码：[pages/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages) 全部 4 个页面
  - 死代码：[router/routes.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/router/routes.ts) 的 `route` 字段
- **根因**：`main.tsx` 没有使用 pages 目录中的组件，也没有引入路由库，而是内联了一个万能 `Page` 组件。
- **最小验证步骤**：
  1. `cd frontend && npm install && npm run dev`
  2. 浏览器打开 `http://localhost:20117`
  3. 依次点击侧边栏"告警中心"、"巡检路线"、"数据管理"
  4. 观察到主体区域除标题外完全相同，浏览器地址栏不变

### BP-02 [阻断级] 全部 Zustand Store 从未被组件消费

- **触发条件**：应用启动后任何时刻。
- **用户表现**：所有依赖 store 的 UI（如果存在）将永远显示初始空状态；store 的 `load()` 永远不被调用，API 层永远不被触发（即使移除 `&& false` 也无济于事）。
- **受影响模块**：
  - [stores/AlarmEventStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/AlarmEventStore.ts)
  - [stores/InspectionRouteStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/InspectionRouteStore.ts)
  - [stores/PipelineStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/PipelineStore.ts)
  - [stores/SensorNodeStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/SensorNodeStore.ts)
  - [stores/TunnelSegmentStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/TunnelSegmentStore.ts)
- **根因**：grep 确认 `useAlarmEventStore|useInspectionRouteStore|usePipelineStore|useSensorNodeStore|useTunnelSegmentStore` 仅出现在各自定义文件中，无任何 import 语句。
- **最小验证步骤**：在任意 store 的 `load()` 方法首行添加 `console.trace("store load called")`，启动应用并操作所有导航，观察控制台无输出。

### BP-03 [阻断级] API 层 `&& false` 硬编码禁用所有 fetch

- **触发条件**：任何尝试通过 API 模块获取后端数据的代码路径。
- **用户表现**：即使后端服务存在，前端也永远不会发起 HTTP 请求；永远返回 `mockData` 的浅拷贝。
- **受影响模块**：
  - [api/AlarmEvent.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/AlarmEvent.ts#L7)
  - [api/InspectionRoute.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/InspectionRoute.ts#L7)
  - [api/Pipeline.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/Pipeline.ts#L7)
  - [api/SensorNode.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/SensorNode.ts#L7)
  - [api/TunnelSegment.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/TunnelSegment.ts#L7)
- **根因**：条件表达式 `typeof fetch !== "undefined" && endpoint.startsWith("/api") && false` 中末尾的 `&& false` 是人为硬编码。
- **最小验证步骤**：阅读上述 5 个文件第 7 行，确认 `&& false` 存在。由于 stores 本身也未被调用，运行时无法观察到网络请求；需先接通 store→component 调用链才能验证。

### BP-04 [严重] 3D 场景与数据模型完全解耦

- **触发条件**：3D 沙盘页面加载时。
- **用户表现**：场景中显示的管廊、管道、路径点、告警球均为硬编码魔数，与 `mockData` 中的 5 个实体无任何数据绑定。修改 `seedData.ts` 中的任何字段（位置、状态、数量）对 3D 画面零影响。
- **受影响模块**：[TunnelScene.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx) 全文（95 行）
- **根因**组件不接受任何 props，不 import 任何 store/api/mock，所有几何体在 `useEffect` 内以字面量创建。
- **最小验证步骤**：
  1. 打开 [seedData.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/mocks/seedData.ts)，将 `tunnelSegment` 数组改为空 `[]`
  2. 刷新页面
  3. 3D 场景中的管廊和管道依然显示（但统计卡片数字会变化）

### BP-05 [严重] 无任何持久化机制

- **触发条件**：用户刷新页面、重启容器或清除内存后。
- **用户表现**：所有"操作"（如果有）丢失。`save*` 函数仅 `console.info`，不写入任何存储。
- **受影响模块**：
  - 5 个 `api/*.ts` 的 `save*` 函数（[L18-L21](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/TunnelSegment.ts#L18-L21)）
  - [hooks/useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useIndexedDbStore.ts)（名不副实）
  - [docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/docker-compose.yml)（无数据库服务）
- **最小验证步骤**：全项目搜索 `indexedDB|localStorage|sessionStorage|fetch\(.*method.*POST|INSERT|UPDATE`，确认无持久化写入代码。

### BP-06 [严重] 3D 场景无交互能力

- **触发条件**：用户尝试点击、悬停 3D 场景中的任何物体。
- **用户表现**：鼠标点击无反应，无弹窗，无高亮，无相机动画。场景仅自动旋转，用户无法控制视角（无 OrbitControls）。
- **受影响模块**：[TunnelScene.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx)
- **根因**：组件未引入 `THREE.Raycaster`、未监听 canvas 的 `click`/`pointermove` 事件、未引入 `OrbitControls`。
- **最小验证步骤**：阅读 [TunnelScene.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx)，确认只有 `window.addEventListener("resize", resize)` 一个 DOM 事件监听。

### BP-07 [严重] 枚举值域与 mock 数据不一致

- **触发条件**：任何消费 mock 数据并依赖枚举常量做条件判断/样式映射的代码。
- **用户表现**：如果接通了 store→组件链路，`AlarmLevel` 相关的筛选器、颜色映射、文案映射将无法匹配 mock 数据中的 level 值，导致告警级别显示为原始字符串或 fallback 值。
- **受影响模块**：
  - [constants/AlarmLevel.ts#L1](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/constants/AlarmLevel.ts#L1)：`["INFO","WARNING","MAJOR","CRITICAL"]`
  - [mocks/seedData.ts#L138](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/mocks/seedData.ts#L138)：`level: "LOW"` / `"MEDIUM"` / `"HIGH"`
  - [constructors/AlarmEventConstructor.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/constructors/AlarmEventConstructor.ts#L7)：默认值 `level: "LOW"` 也与常量矛盾
  - [utils/formatters.ts#L4](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/utils/formatters.ts#L4)：`formatRisk` 映射表包含 `LOW/MEDIUM/HIGH/CRITICAL/EXTREME`，混用了两套值域
- **最小验证步骤**：对比 `constants/AlarmLevel.ts` 的数组与 `mocks/seedData.ts` 中 `alarmEvent[*].level` 的值，确认无交集。

### BP-08 [中等] 三个自定义 Hook 为相同分页逻辑的副本

- **触发条件**：无（hook 从未被调用）。
- **用户表现**：无直接用户影响，但严重误导维护者。
- **受影响模块**：
  - [hooks/useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useIndexedDbStore.ts)
  - [hooks/useThreeScene.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useThreeScene.ts)
  - [hooks/useObjectPicking.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useObjectPicking.ts)
- **根因**：三个文件的函数体逐字符相同（`useState(1)` + `pageSize=8` + `slice`），仅函数名和泛型参数不同。
- **最小验证步骤**：`diff` 三个文件，确认除函数名外完全一致。

### BP-09 [中等] 6 个共享组件为同一占位模板的副本

- **触发条件**：无（组件从未被实例化）。
- **用户表现**：无直接用户影响。
- **受影响模块**：
  - [SceneViewport.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/SceneViewport.tsx)
  - [AlarmPanel.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/AlarmPanel.tsx)
  - [LayerToggle.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/LayerToggle.tsx)
  - [PlaybackControls.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/PlaybackControls.tsx)
  - [RouteTimeline.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/RouteTimeline.tsx)
- **根因**：5 个组件结构完全相同：`<div className="shared-widget"><strong>{title}</strong><StatusBadge value={value} /></div>`，仅默认 title 字符串不同。`LayerToggle` 不含任何 toggle 交互，`PlaybackControls` 不含任何播放按钮。
- **最小验证步骤**：阅读上述 5 个文件，确认 JSX 结构一致。

### BP-10 [低] 声明的重型依赖未被使用

- **触发条件**：构建/安装时。
- **用户表现**：增加 `npm install` 时间和 bundle 体积（若被 tree-shaking 排除则不影响运行时）。
- **受影响模块**：[package.json#L16-L20](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/package.json#L16-L20)
- **详情**：
  - `antd`：全量 grep `from "antd"` 零命中。
  - `@mui/material`、`@emotion/react`、`@emotion/styled`：零命中。
  - `echarts`：零命中。
  - `zustand`：仅在 5 个死 store 中被 import。
- **最小验证步骤**：在 `frontend/src` 中搜索上述包名，确认无 import。

---

## 4. README 与实现不一致清单

| # | README / 需求文档声称 | 代码实际情况 | 证据位置 |
|---|---|---|---|
| 1 | "数据本地模拟并**可导入 JSON**"（README 第 3 行） | 无任何 JSON 导入逻辑，无文件上传控件，无 FileReader 调用 | 全量 grep 零命中 |
| 2 | 技术栈表格列出 "**Zustand**"（README 第 27 行） | Zustand 仅在 5 个从未被组件消费的 store 中使用，活跃渲染路径不经过任何 store | [stores/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores) |
| 3 | 技术栈表格列出 "**IndexedDB**"（README 第 27 行） | 无任何 IndexedDB API 调用；`useIndexedDbStore` 是分页 hook 的误名 | [useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useIndexedDbStore.ts) |
| 4 | "数据库 \| 本地模拟数据"（README 第 29 行） | [database/init.sql](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/database/init.sql) 定义了 6 张表，但 docker-compose 无数据库服务，SQL 文件未被任何脚本引用 | [docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/docker-compose.yml) |
| 5 | README "枚举/常量出现位置清单"声称枚举在"筛选器、展示组件/控制器均有引用"（第 53-55 行） | 三个枚举常量文件**从未被任何文件 import**（`statusText.ts` 引用了它们，但 `statusText.ts` 本身也未被 import） | grep `from.*constants/(PipelineType\|AlarmLevel\|SensorStatus)` 零命中 |
| 6 | README "Docker 部署说明"提到"数据库使用命名卷"（第 48 行） | docker-compose.yml 中无 `volumes:` 顶层键，无数据库服务，无命名卷 | [docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/docker-compose.yml) |
| 7 | README "需要重置数据时执行 `docker compose down -v`"（第 49 行） | 由于无数据库服务和命名卷，`-v` 标志不清除任何持久化数据；前端数据是编译时内联的 mock，容器重建即"重置" | 同上 |
| 8 | 需求文档 [ld-617.md](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/ld-617.md) 第 48 行要求 3D 沙盘页使用 `SceneViewport`、`LayerToggle` 共享组件 | 实际 3D 页面由内联 `Page` + `TunnelScene` 渲染，不使用 `SceneViewport` 或 `LayerToggle`；后两者是未被引用的占位组件 | [main.tsx#L27](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L27) |
| 9 | 需求文档第 53 行要求告警中心有"告警过滤、定位到 3D 节点、处理状态" | [AlarmsPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/AlarmsPage.tsx) 仅返回 `<section>告警中心</section>`，无任何交互 | [AlarmsPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/AlarmsPage.tsx) |
| 10 | 需求文档第 58 行要求巡检路线页有"路线编辑、播放机器人动画、巡检记录" | [RoutesPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/RoutesPage.tsx) 仅返回 `<section>巡检路线</section>` | [RoutesPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/RoutesPage.tsx) |
| 11 | 需求文档第 63 行要求数据管理页有"导入/导出 JSON、校验拓扑、重置示例数据"，使用 `ImportPanel`、`ValidationList` 组件 | [DataPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/DataPage.tsx) 是空壳；`ImportPanel`、`ValidationList` 组件文件不存在 | [DataPage.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages/DataPage.tsx)，`components/common/` 目录列表 |
| 12 | 需求文档第 99 行要求"状态管理必须使用独立 store，禁止全部写在组件内部 state" | 活跃代码中唯一的状态管理是 [main.tsx#L46](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L46) 的 `useState`，独立 stores 全部死代码 | [main.tsx#L46](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L46) |

---

## 5. 未知事项

以下内容无法从静态代码中证实或证伪，标注为 **[未知]**：

1. **[未知]** `&& false` 是临时调试残留还是有意为之的交付状态——代码中无注释说明，无 feature flag 环境变量控制。
2. **[未知]** `database/init.sql` 是否计划在未来版本中配合后端服务使用——当前仓库无后端代码、无数据库连接配置、无 ORM/查询构建器依赖。
3. **[未知]** `pages/` 目录下的空壳页面是否曾被预期由开发者后续填充——它们与 `ld-617.md` 需求文档中的页面名称和路由路径对应，但从未被 `main.tsx` 引入。
4. **[未知]** `mockData` 中的占位文本（如 `"segment code 1"`、`"length m 1"`）是否为数据脱敏处理——从代码形态看更像是脚手架自动生成的测试桩数据，但无注释确认。
5. **[未知]** 生产构建（`npm run build`）是否能通过 TypeScript 编译——走查期间未执行构建。从代码来看，死代码中的类型使用了 `as never` 强制断言（如 [AlarmEventConstructor.ts#L4-L10](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/constructors/AlarmEventConstructor.ts#L4-L10)），可能绕过类型检查，但未实际验证。

---

## 6. 文件符号索引

### 活跃符号

| 符号 | 文件 | 说明 |
|---|---|---|
| `App` | [main.tsx#L45](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L45) | 根组件，管理导航 active state |
| `Page` | [main.tsx#L10](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/main.tsx#L10) | 内联万能页面组件 |
| `TunnelScene` | [TunnelScene.tsx#L4](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/TunnelScene.tsx#L4) | 唯一 Three.js 组件，硬编码场景 |
| `StatusBadge` | [StatusBadge.tsx#L1](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/StatusBadge.tsx#L1) | 纯展示 badge |
| `StatCard` | [StatCard.tsx#L1](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common/StatCard.tsx#L1) | 纯展示数字卡片 |
| `routes` | [routes.ts#L1](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/router/routes.ts#L1) | 导航菜单配置数组 |
| `mockData` | [seedData.ts#L1](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/mocks/seedData.ts#L1) | 编译时静态数据对象 |

### 死代码符号（存在但不可达）

| 符号 | 文件 | 断开点 |
|---|---|---|
| `useAlarmEventStore` | [AlarmEventStore.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/AlarmEventStore.ts#L7) | 无组件 import |
| `useInspectionRouteStore` | [InspectionRouteStore.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/InspectionRouteStore.ts#L7) | 无组件 import |
| `usePipelineStore` | [PipelineStore.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/PipelineStore.ts#L7) | 无组件 import |
| `useSensorNodeStore` | [SensorNodeStore.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/SensorNodeStore.ts#L7) | 无组件 import |
| `useTunnelSegmentStore` | [TunnelSegmentStore.ts#L7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/stores/TunnelSegmentStore.ts#L7) | 无组件 import |
| `listAlarmEvent` / `saveAlarmEvent` | [api/AlarmEvent.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/AlarmEvent.ts) | 仅被死 store 引用；fetch 被 `&& false` 禁用 |
| `listInspectionRoute` / `saveInspectionRoute` | [api/InspectionRoute.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/InspectionRoute.ts) | 同上 |
| `listPipeline` / `savePipeline` | [api/Pipeline.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/Pipeline.ts) | 同上 |
| `listSensorNode` / `saveSensorNode` | [api/SensorNode.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/SensorNode.ts) | 同上 |
| `listTunnelSegment` / `saveTunnelSegment` | [api/TunnelSegment.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/api/TunnelSegment.ts) | 同上 |
| `useIndexedDbStore` | [useIndexedDbStore.ts#L3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useIndexedDbStore.ts#L3) | 无任何 import |
| `useThreeScene` | [useThreeScene.ts#L3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useThreeScene.ts#L3) | 无任何 import |
| `useObjectPicking` | [useObjectPicking.ts#L3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/hooks/useObjectPicking.ts#L3) | 无任何 import |
| `ScenePage` / `AlarmsPage` / `RoutesPage` / `DataPage` | [pages/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/pages) | 无任何 import |
| `AlarmPanel` / `LayerToggle` / `PlaybackControls` / `RouteTimeline` / `SceneViewport` / `EmptyState` | [components/common/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/components/common) | 无任何 import |
| `createDefault*` 系列构造器 | [constructors/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/constructors) | 无任何 import |
| `PipelineType` / `AlarmLevel` / `SensorStatus` 常量 | [constants/](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/constants) | 仅被死代码 `statusText.ts` 引用 |
| `formatDate` / `formatStatus` / `formatNumber` / `formatRisk` | [formatters.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Athena/frontend/src/utils/formatters.ts) | 无任何 import |
