# 3D 地下管廊巡检沙盘 — 只读代码走查

> 走查范围：`frontend/`、`database/`、根 `docker-compose.yml`、`README.md`。
> 本文只读分析，未修改任何业务代码。所有结论均引用具体符号与调用关系；无法从代码证明的内容标记为 **未知**，不按产品描述推断。
> 走查日期：2026-08-25。

## 0. 结论速览

应用的实际渲染入口是 [main.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx) 中内联定义的 `App` + `Page` 组件。它只做三件事：

1. 用 `routes` 数组渲染左侧导航按钮，`useState` 记录当前 route 名称；
2. 把当前 route 名字传给内联 `Page`，`Page` 永远渲染同一套「指标卡 + 业务数据表 + 联动检查」静态布局；
3. 当 route 名称包含字符串 `"3D"` 时额外挂载 `<TunnelScene />`（一个固定几何体的自转动画）。

四条用户链路里，**只有「3D 场景渲染动画」是真实存在的运行代码**（但与业务数据无关），其余「导航切换到不同页面、数据导入与持久化、传感器告警定位、巡检路线播放」在渲染路径上**完全缺失或仅为静态占位**。

`src/pages/*`、`src/stores/*`、`src/api/*`、`src/hooks/*`、`src/constructors/*`、`src/components/common/*`（除 `StatusBadge`、`StatCard`、`TunnelScene` 外）均为**未被渲染入口引用的死代码**。下文逐条给出证据。

---

## 1. 模块接线全景（谁真正被渲染）

渲染根：[main.tsx:57](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L57) `createRoot(...).render(<App />)`。

`App` / `Page` 实际 import（[main.tsx:1-8](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L1-L8)）：

- `routes`（[router/routes.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/router/routes.ts)）
- `mockData`（[mocks/seedData.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/mocks/seedData.ts)）
- `StatusBadge`、`StatCard`、`TunnelScene`

用导入图验证（`rg` 结果）：

- `src/pages/*` 从**无人 import**（`rg pages/ --glob '*.ts*'` 无命中）。
- `src/hooks/*` 从**无人 import**（`rg hooks/` 无命中）。
- `src/components/common/*` 仅被 `main.tsx` import；且 `main.tsx` 只用到 `StatusBadge`/`StatCard`/`TunnelScene`。
- `src/stores/*` 无任何 `.tsx` 调用（`rg 'useAlarmEventStore|useSensorNodeStore|...' --glob '*.tsx'` 无命中）。
- `src/api/*` 只被对应 `stores/*` import（而 stores 又无人用），形成 `api → store → 无出口` 的悬空链。

**因此下述所有 pages / stores / api / hooks / 大部分 common 组件都不在运行路径上。**

---

## 2. 四条用户链路逐条追踪

### 链路 A：导航切换 —— 静态占位（切换只换标题，不换页面）

**入口**：[main.tsx:51](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L51) 的 `<nav>`，每个 route 渲染一个 `<button onClick={() => setActive(route.route)}>`。

**状态流转**：`active`（[main.tsx:46](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L46)）→ `current = routes.find(...)`（[L47](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L47)）→ `<Page name={current?.name} />`（[L53](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L53)）。

**最终渲染**：`Page` 对所有 route **渲染完全相同的内容**（[main.tsx:14-42](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L14-L42)），唯一差异：
- `<h1>{name}</h1>` 标题文字变化；
- `isScene = name.includes("3D")`（[L13](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L13)），仅当标题含 `"3D"` 时挂 `<TunnelScene />`（[L27](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L27)）。

**判定：静态占位。** 「告警中心 / 巡检路线 / 数据管理」三个 route 切换后展示的是同一张业务数据总表，没有各自的告警/路线/导入界面。
- 注意 `isScene` 判断依赖 route **name** 含 `"3D"`。当前 `routes[0].name = "3D 沙盘"`（[routes.ts:3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/router/routes.ts#L3)）命中；其余三个 name 不含 `"3D"`，故只有第一个页签显示 3D 画布。
- `src/pages/ScenePage.tsx`、`AlarmsPage.tsx`、`RoutesPage.tsx`、`DataPage.tsx` 全部是一行占位（如 [ScenePage.tsx:1-3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/pages/ScenePage.tsx#L1-L3) `return <section>3D 沙盘</section>`），且**从未被 `App` 引用**——路由 name 与这些页面组件之间没有任何映射代码。
- 无 `react-router`（`package.json` 依赖列表无该库，`rg react-router` 无命中）；导航是纯 `useState`。

---

### 链路 B：数据导入与持久化 —— 完全缺失

**README 声称**（[README.md:3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L3)）：「数据本地模拟并可导入 JSON」，技术栈标注 `IndexedDB`（[README.md:27](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L27)）。

**代码事实**：
- **无文件导入 UI / 逻辑**：全仓 `rg 'FileReader|input.*file|JSON.parse|indexedDB|IDBDatabase'` **零命中**。没有 `<input type="file">`、没有 JSON 解析、没有 IndexedDB 打开/读写。
- **`useIndexedDbStore` 名不副实**：[hooks/useIndexedDbStore.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/hooks/useIndexedDbStore.ts) 实际只是一个内存分页器（`rows.slice(...)` 分页），与 IndexedDB 无关，且**无人调用**。`useThreeScene`、`useObjectPicking` 三个 hook 内容逐字相同（都是同一段分页代码），均为死代码。
- **"持久化"实为常量返回**：`listAlarmEvent`（[api/AlarmEvent.ts:6-16](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/api/AlarmEvent.ts#L6-L16)）内 `fetch` 分支的条件是 `endpoint.startsWith("/api") && false`——**恒为 false，永远走 mock**，直接 `return [...mockData.alarmEvent]`。五个 api 文件（`AlarmEvent/InspectionRoute/Pipeline/SensorNode/TunnelSegment`）结构一致。
- `saveAlarmEvent`（[api/AlarmEvent.ts:18-21](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/api/AlarmEvent.ts#L18-L21)）只 `console.info` 后原样返回 payload，**不落任何存储**。且无人调用。
- **数据管理页无导入控件**：链路 A 已证明 `DataPage` 未被渲染；实际渲染的 `Page` 里也没有任何导入按钮或表单（[main.tsx:28-41](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L28-L41) 只有只读表格 + 一段说明文字）。

**判定：数据导入完全缺失；持久化完全缺失。** 页面数据来源是编译进包的静态常量 `mockData`（[seedData.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/mocks/seedData.ts)），刷新即复位，无任何写回。

---

### 链路 C：传感器告警定位 —— 静态占位（无数据关联、无定位）

**预期**：从告警/传感器数据定位到 3D 场景中的对应位置。

**代码事实**：
- **3D 场景与业务数据零关联**：[TunnelScene.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx) 不接收任何 props，不 import `mockData`/store/传感器数据。场景内几何体全是硬编码：一个隧道 Box、一个地板、3 根管线（[L46-51](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx#L46-L51)）、9 个路线球（[L54-58](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx#L54-L58)）、**1 个固定坐标的红色告警球**（[L60-63](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx#L60-L63)，`alarm.position.set(2.8, 0.9, -0.72)`）。告警球坐标与 `mockData.alarmEvent`/`sensorNode.position_xyz` 无任何映射。
- **告警球只有脉动动画，无定位交互**：[L73](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx#L73) `alarm.scale.setScalar(1 + Math.sin(...))` 呼吸缩放；无射线拾取、无点击、无相机聚焦。
- **`useObjectPicking`（拾取 hook）是死代码**：内容为分页器（见链路 B），与 raycasting 无关，无人调用。
- **传感器数据本身是占位串**：`mockData.sensorNode[*].position_xyz` 全部是 `"position xyz N"` 这类字面量（[seedData.ts:76,84,92](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/mocks/seedData.ts#L76)），不是可解析的坐标。
- **`AlarmPanel` 未被渲染**：[components/common/AlarmPanel.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/AlarmPanel.tsx) 只是 `<div><strong>{title}</strong><StatusBadge/></div>` 的通用占位，且不在渲染路径。

**判定：告警定位完全缺失（3D 侧为静态占位）。** 唯一与"告警"沾边的是一个坐标写死、不响应数据、不可点击的红球。

---

### 链路 D：巡检路线播放 —— 完全缺失（仅有装饰性静态球）

**README 声称**展示「巡检路线」（[README.md:3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L3)）。

**代码事实**：
- **无播放控制逻辑**：[components/common/PlaybackControls.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/PlaybackControls.tsx) 只是 `<div><strong>{title}</strong><StatusBadge/></div>`，没有 play/pause/进度/时间轴 state，且不在渲染路径。`RouteTimeline.tsx` 同样是通用占位，未被渲染。
- **3D 里的"路线"不动、不与数据关联**：[TunnelScene.tsx:53-58](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx#L53-L58) 用固定循环画 9 个发光球（位置由 `Math.sin(i*0.7)` 决定），是静态装饰。动画循环 [L70-75](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx#L70-L75) 只做整场景 `scene.rotation.y += 0.0035` 自转和告警球脉动——**没有任何沿路线移动的机器人/相机播放**。
- **路线数据未被消费**：`mockData.inspectionRoute`（含 `segment_ids`、`robot_speed`、`route_status`）仅出现在只读表格计数里，无播放消费者。`robot_speed` 值是 `"robot speed N"` 字符串，非数值。

**判定：巡检路线播放完全缺失。** 场景内的发光球是与路线数据无关的静态装饰。

---

## 3. 静态数据与展示细节（辅助证据）

- 实际渲染的业务表格（[main.tsx:31-35](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L31-L35)）遍历 `Object.entries(mockData)`，对每个实体显示条数，并用 `Object.values(rows[0])[1]` 取**第 2 个字段**当状态传给 `StatusBadge`。这是脆弱的按位取值：例如 `tunnelSegment` 第 2 字段是 `segment_code="segment code 1"`，会被当作 badge 文本渲染，而非真正的状态枚举。
- `StatusBadge`（[StatusBadge.tsx:2](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/StatusBadge.tsx#L2)）把任意字符串小写、`_`→`-` 作为 CSS class，无枚举校验。
- `constructors/*`（如 [InspectionRouteConstructor.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/constructors/InspectionRouteConstructor.ts)）用大量 `as never` 绕过类型，返回写死的默认值，无人调用。
- `constants/*`（`logTemplates`、`errorMessages`、`statusText` 等）、`types/*` 未被渲染路径引用（`statusText` 仅聚合其他常量，见 [statusText.ts](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/constants/statusText.ts)）。

---

## 4. 关键断点（按影响排序）

### 断点 1（最高）：整套业务页面未接入，导航切换不换页面
- **触发条件**：点击左侧「告警中心 / 巡检路线 / 数据管理」任一页签。
- **用户表现**：仅顶部大标题变化，主体内容始终是同一张"业务数据总表 + 联动检查"；只有「3D 沙盘」页签额外显示自转的 3D 画布。
- **受影响模块**：[main.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx)（`App`/`Page`）、全部 `src/pages/*`（未接线）、`router/routes.ts`（只有 name/route，无组件映射）。
- **根因**：`routes` 与 `pages/*` 组件之间没有任何映射；`Page` 无视 route 渲染同一内容。
- **最小验证**：`npm run dev` 后依次点击四个页签，观察主体区域是否变化（预期：只有标题和是否显示 3D 画布变化）。

### 断点 2（高）：数据导入功能不存在
- **触发条件**：尝试导入 JSON（README 承诺的能力）。
- **用户表现**：界面上找不到任何导入入口。
- **受影响模块**：无导入代码；`DataPage` 为占位且未渲染。
- **根因**：仓库中无 `FileReader`/`<input type=file>`/`JSON.parse`（`rg` 零命中）。
- **最小验证**：`rg -n 'FileReader|type="file"|JSON.parse' frontend/src` → 无结果。

### 断点 3（高）：无持久化，数据为编译期常量
- **触发条件**：刷新页面 / 期望修改被保存。
- **用户表现**：任何"保存"都不生效；刷新后数据复位。
- **受影响模块**：`api/*`（`fetch && false` 恒走 mock）、`saveXxx`（仅 `console.info`）、`useIndexedDbStore`（实为分页器，且无人用）。
- **根因**：[api/AlarmEvent.ts:7](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/api/AlarmEvent.ts#L7) 条件含字面量 `&& false`；无 IndexedDB 实现。
- **最小验证**：`rg -n 'indexedDB|&& false' frontend/src` → 命中 `&& false`，无 IndexedDB。

### 断点 4（中）：告警定位无数据关联、无交互
- **触发条件**：期望点击告警/传感器在 3D 中定位。
- **用户表现**：3D 场景中只有一个固定位置的红色脉动球，不可点击、不随数据变化。
- **受影响模块**：[TunnelScene.tsx](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx)（硬编码几何体、无 props）、`useObjectPicking`（死代码）、`AlarmPanel`（占位、未渲染）。
- **根因**：场景不接收数据、无 raycaster；告警坐标写死 [L62](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/components/common/TunnelScene.tsx#L62)。
- **最小验证**：在 3D 画布上点击红球，无任何响应；`rg -n 'Raycaster|onClick' frontend/src/components/common/TunnelScene.tsx` → 无结果。

### 断点 5（中）：巡检路线播放不存在
- **触发条件**：期望播放巡检路线动画。
- **用户表现**：无播放控件；场景内发光球静止（仅整场景缓慢自转）。
- **受影响模块**：`PlaybackControls`/`RouteTimeline`（占位、未渲染）、`TunnelScene`（发光球为静态装饰）。
- **根因**：无播放状态机、无沿路径运动逻辑；`inspectionRoute` 数据未被消费。
- **最小验证**：`rg -n 'requestAnimationFrame' frontend/src/components/common/TunnelScene.tsx` 查看动画循环，确认只有 `scene.rotation.y` 与告警脉动，无路径插值。

### 断点 6（低）：业务表格按字段位置取状态，易错配
- **触发条件**：查看主表格的状态徽章。
- **用户表现**：徽章可能显示非状态文本（如 `segment code 1`）。
- **受影响模块**：[main.tsx:33](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/frontend/src/main.tsx#L33) `Object.values(rows[0])[1]`。
- **根因**：按下标 `[1]` 取字段，而各实体第 2 字段语义不同。
- **最小验证**：运行后查看"tunnelSegment"行徽章文字是否为状态枚举。

---

## 5. README 与实现不一致清单

| README 声称 | 位置 | 实现事实 |
|---|---|---|
| 「可导入 JSON」 | [README.md:3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L3) | 无任何导入代码（断点 2） |
| 技术栈含 `IndexedDB` | [README.md:27](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L27) | 无 IndexedDB 调用；`useIndexedDbStore` 实为分页器且死代码（断点 3） |
| 「展示……传感器、告警和巡检路线」并暗示可交互 | [README.md:3](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L3) | 3D 场景硬编码、与数据无关；无告警定位、无路线播放（断点 4、5） |
| 目录含 `pages, router`（暗示多页面路由） | [README.md:35](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L35) | 无路由库；`pages/*` 全为占位且未接线（断点 1） |
| Docker「数据库使用命名卷」「`docker compose down -v` 重置数据」 | [README.md:48-49](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L48-L49) | [docker-compose.yml](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/docker-compose.yml) **只有 frontend 一个服务，无数据库服务、无 volumes**；`database/init.sql` 未被任何容器加载 |
| 环境变量 `COMPOSE_PROJECT_NAME` 说明 | [README.md:40](file:///Users/gaobo/repositories/gitlab/评审项目/project/gdb-0825/3D可视化-3D地下管廊巡检沙盘-代码理解-代码理解-1/Poseidon/README.md#L40) | compose 用到 `${COMPOSE_PROJECT_NAME:-tunnel-3d}`；但 `.env.example` 内容**未确认包含该变量**（见"未知"） |

---

## 6. 未知 / 无法从代码证明

- **`.env.example` / `.env` 具体内容**：本次未读取其正文（仅从 compose 推断使用了 `COMPOSE_PROJECT_NAME`、`FRONTEND_PORT`），是否真的定义这两个变量**未知**。
- **`database/init.sql` 的运行方**：SQL 定义了 6 张表（含 `audit_log`），但 compose 无数据库服务加载它，也无后端读取。谁执行这段 SQL、是否有外部数据库，**未知**（代码内无证据）。
- **`package.json` 声明的 `antd / @mui/material / echarts` 用途**：这些依赖在 `src` 中均无 import（渲染路径只用到 `react`/`three`/`zustand`(间接)）。是历史遗留还是计划使用，**未知**。
- **运行时实际画面**：本走查为静态分析，未启动 dev server 截图验证；断点的"用户表现"是基于代码推断，建议按各断点"最小验证"实测确认。
