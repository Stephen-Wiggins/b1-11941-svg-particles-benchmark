# 需求-源码-Rubric 追溯矩阵（#11941 AetherField SVG Particles）

| 演进轮次 | 需求要点 | 实现位置 (`03_reference_solution`) | 校验条款 (`04_rubric/evaluate.mjs`) |
| :--- | :--- | :--- | :--- |
| Turn 1 | 确定性 Mulberry32 种子 PRNG、5 阶段时间线与 HUD | `src/particles.ts`, `src/App.tsx` | `V-01`~`V-04`, `F-01`~`F-05`, `Q-02`~`Q-05` |
| Turn 2 | 热点交互检视、3 `<g>` 图层切换、固定种子分时刻坐标采样与复现 | `src/App.tsx`, `src/particles.ts` | `V-05`, `V-07`, `V-08`, `F-06`~`F-10`, `F-13`, `F-14`, `Q-06` |
| Turn 3 | Reduced Motion、XMLSerializer `.svg` 下载、WCAG 对比度、窄屏 | `src/App.tsx`, `src/styles.css` | `V-06`, `V-10`~`V-12`, `F-11`, `F-12`, `Q-01`, `Q-07`~`Q-10` |
