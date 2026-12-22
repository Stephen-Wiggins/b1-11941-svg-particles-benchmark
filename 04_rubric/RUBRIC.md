# 验收 Rubric（#11941 AetherField 粒子效果 · 36 项二元判定条款）

每条均为 **是 / 否** 二元判定，由 `node 04_rubric/evaluate.mjs` 在 headless Chromium 实测，重点依据 **固定随机种子 + 分时刻坐标采样** 验证确定性粒子运动，零硬编码 `true` 断言。

## 一、视觉效果 Visual (V-01 ~ V-12)
- **V-01**：深海实验室顶栏 `rgb(8, 18, 33)` 渲染正确。
- **V-02**：悬浮 HUD 完整展示当前时间与活跃图层计数（`4.0s / 8.0s`, `3 / 3`）。
- **V-03**：主物理力场舞台 `#particle-stage-svg` 正常渲染。
- **V-04**：默认 `48` 粒 SVG `<circle data-particle-id>` 全部渲染到位。
- **V-05**：`Emitter Core` 与 `Resonator` 两个力场热点均正常渲染并可交互。
- **V-06**：开启 `Reduced Motion` 后根节点标记 `data-reduced-motion="true"`。
- **V-07**：关闭全部 3 个 `<g>` 渲染图层（`grid`、`trails`、`halo`）后对应 SVG 节点全部卸载。
- **V-08**：DOM 实测检视框左侧装饰边为青绿 `rgb(13, 148, 136)`。
- **V-09**：5 个命名阶段书签按钮全部渲染。
- **V-10**：桌面 `1440×900` 零横向溢出。
- **V-11**：移动端 `390×844` 零横向溢出。
- **V-12**：DOM `getComputedStyle` WCAG 2.1 对比度实测顶栏与正文均 `>= 4.5:1`。

## 二、功能交互 Functional (F-01 ~ F-14)
- **F-01**：点击播放后时间轴向前推进且时间读数变化。
- **F-02**：点击重置恢复至 `0.0s / 8.0s`。
- **F-03**：切换 `2x` 速率后按钮激活状态生效。
- **F-04**：切换至 `8.0s Equilibrium` 阶段进度到达 `100%`。
- **F-05**：阶段书签从 `Emission` 成功跳转 `Equilibrium`。
- **F-06**：点击 `Resonator` 热点切换检视面板标题至 `Resonator Ring`。
- **F-07**：点击 `Emitter Core` 热点切换回 `Emitter Core`。
- **F-08**：开关 `Vector Grid` 图层成功卸载 `[data-layer="grid"]`。
- **F-09**：开关 `Trails` 图层成功卸载 `[data-layer="trails"]`。
- **F-10**：开关 `Halo Glow` 图层成功卸载 `[data-layer="halo"]`。
- **F-11**：点击「导出当前帧 .svg」捕获真实下载并校验 SVG 字节与内容。
- **F-12**：开启 `Reduced Motion` 后禁用播放按钮（`disabled=true`）。
- **F-13**：切换随机种子（`Seed #42` -> `Seed #108`）改变粒子空间坐标分布。
- **F-14**：固定 `Seed #42`，分别于 **`t=0.0s`、`t=2.0s`、`t=4.0s`、`t=8.0s` 分时刻采样**全部粒子 `(cx, cy)`，验证粒子真实显著位移（位移 `> 20px`）且重新切回 `t=2.0s` 坐标 **比特级一致（100% 确定性复现）**。

## 三、定量结果 Quantitative (Q-01 ~ Q-10)
- **Q-01**：全流程无 `console.error` 与 `pageerror`。
- **Q-02**：默认 `4.0s` 阶段 `Resonance (58%)`、活跃粒子 `48`、图层 `3 / 3`。
- **Q-03**：`0.0s` 阶段 `Emission (10%)`。
- **Q-04**：`8.0s` 阶段 `Equilibrium (100%)`。
- **Q-05**：粒子总数可按按钮动态切换为 `72` 颗。
- **Q-06**：全关 3 个图层后 HUD 图层计数精确为 `0 / 3`。
- **Q-07**：下载 `.svg` 文件体积 `> 2000` 字节，含 `<svg`、`SEED=42` 与 `PHASE=EQUILIBRIUM`。
- **Q-08**：桌面端与移动端零溢出。
- **Q-09**：显式执行 `npm run typecheck && npm run build` 退出码 `0` 且 `dist/index.html` 存在。
- **Q-10**：`02_assets/diagrams/storyboard.svg` 存在且 `02_assets/tokens.json` 配色与 `03_reference_solution` 一致。
