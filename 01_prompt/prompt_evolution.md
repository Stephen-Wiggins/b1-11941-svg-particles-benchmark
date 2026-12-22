# 原始需求与三轮演进（#11941 AetherField 确定性 SVG 粒子力场实验室 · 专家）

## Turn 1 — 确定性种子 PRNG 粒子引擎与 5 阶段时间线舞台
请构建 **AetherField Particle Lab**（基于纯 SVG 与固定随机种子 PRNG 的粒子力场可视化作品），核心要求：
1. 纯 `<svg viewBox="0 0 860 440">` 舞台，内置 Mulberry32 确定性伪随机生成器（支持切换随机种子 `42` / `108` / `777`，默认 `42`）、力场模式（`Vortex` / `Attractor` / `Wave`）与粒子总数（`24` / `48` / `72`，默认 `48`）。
2. `0.0s – 8.0s` 时间轴支持 Play/Pause、Reset 至 `0.0s`、`0.5x` / `1x` / `2x` 速率切换、5 个阶段书签直达（`0.0s Emission`、`2.0s Acceleration`、`4.0s Resonance`、`6.0s Dispersion`、`8.0s Equilibrium`）与连续滑块定位。
3. 顶部深海实验室栏与悬浮 HUD 实时展示当前时间、活跃阶段、平均动能密度（`mJ`）与活跃粒子数。

## Turn 2 — 力场热点检视、三组 `<g>` 图层切换与分时刻确定性轨迹
1. 点击 SVG 舞台内的交互力场热点（如 `Emitter Core` 与 `Resonator Ring`）更新右侧检视面板，展示真实 `borderLeftColor` 高亮条、物理参数与阶段说明。
2. 提供 3 个独立 `<g>` 渲染图层独立显隐开关：`场向量网格 (Vector Grid)`、`粒子尾迹链 (Trails)`、`能量光晕 (Halo Glow)`。
3. 在相同种子（如 `seed=42`）下，不同时间点（`0.0s`、`2.0s`、`4.0s`、`8.0s`）必须产生严格确定且可复现的粒子坐标演化，重置或切回同一时刻坐标比特一致，切换种子则分布改变。

## Turn 3 — Reduced Motion、`.svg` 帧导出与窄屏无障碍
1. 提供 **Reduced Motion** 开关：开启后标记 `data-reduced-motion="true"`、冻结粒子脉动动画并禁用自动播放按钮。
2. 「导出当前帧 .svg」调用 `XMLSerializer` 导出带 `SEED=` 与 `PHASE=` 元数据注释的可独立打开 SVG 文件（真实下载检验）。
3. 满足 WCAG AA（`>= 4.5:1`）对比度，桌面 `1440px` 与移动端 `390px` 零横向溢出。
