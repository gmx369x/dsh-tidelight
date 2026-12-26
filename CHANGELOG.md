# TideLight changes

## 1.4.1 (2026-12-27)

- Fixed the opening in the desktop app. It gave up after 1.5 seconds, while the app was still starting its plugins, so the whale never appeared. It now waits until the app runs smoothly.
- A window that is still hidden no longer uses up the opening. It plays when the window appears.

## 1.4.0 (2026-12-26)

- The pixel pets jump around by themselves every few seconds. They wait while you type or while DeepSeek is working, and fall asleep when nothing happens. Moving the mouse or typing keeps them awake.
- New "Jumping pets" switch in the Interaction settings, next to the pet chooser. It needs Motion to be on.
- Fixed the command menu on the home screen. The workspace and mode buttons no longer cover it when you type `/`.

## 1.3.0 (2026-12-26)

- New opening for dark themes: a rendered film of a humpback whale surfacing under the aurora. It lasts about 3 seconds and still ends with the water draining away to show the app. Skipping and the on/off switch work as before.
- Light themes keep the live sunrise opening. Dark themes fall back to the live opening if the film cannot load.
- The film is part of the plugin and loads from your own computer. It adds about 4 MB to the download.

## 1.2.1 (2026-12-26)

- Fixed the activity strip being squeezed when another plugin, such as Paper Reading, also adds a button at the bottom of the sidebar. The strip now has its own row, and the two stack when the sidebar is collapsed.

## 1.2.0 (2026-12-26)

- Opening animation. A tide rises under an aurora, a whale surfaces and blows, and the water drains away to show the app. It plays once when the app opens and lasts just under 3 seconds. Click or press a key to skip it. Light themes get a sunrise version.
- Sidebar glow. Aurora light runs along the sidebar edge and gathers beside the open chat.
- Activity strip. Your last 14 days and day streak at the bottom of the sidebar. Click it to go to the home screen.
- Project colours. Chats and folders in the sidebar match the colours in the home charts.
- New "Sidebar and opening" switches in the Home settings, with a "Play now" button for the opening.

## 1.1.0 (2026-12-26)

- Breakable glass on the activity card. Click empty glass once to crack it and again to break it. A different chart is underneath. Cracks heal after a few seconds. The Break button does it in one click.
- Five new charts under the glass: time of day, weekly mix by project, projects through the day, busiest weekdays and the last 14 days.
- New Projects tab.
- The pixel pets jump when glass breaks.
- New "Breakable glass" switch in the Home settings. With Motion off, the charts swap without any effect.

## 1.0.0 (2026-12-25)

First version, based on LumaTide 0.3.6.

- Translated the interface to English. Translation tools now translate to English.
- Added quick-start cards, a clickable activity map, recent chats, a day streak, a time-of-day greeting and tips.
- Added a Home tab in the settings.
- Replaced the preview pictures.
- Renamed the package to `dsh-tidelight`. Settings from LumaTide carry over.

---

The original LumaTide change log follows, unchanged.

# LumaTide · 光汐 版本说明

## v0.3.6 · 2026-12-14

- **项目更名。** Obsidian-Prism4DSH 更名为 LumaTide · 光汐，仓库及插件包名改为 `dsh-lumatide`。更新安装标识、设置入口和图标，保留 Obsidian Prism 上游署名。
- **旧版迁移。** 在同一客户端停用本项目的旧版后添加新包，原有偏好、桌宠、按模型保存的推理等级、本机 Chat、旁聊和壁纸继续使用。光汐同时接受新旧两种配置 JSON。[查看迁移步骤](README.md#从旧版迁移)
- **新版 DSH 支持。** 更新模型服务与 React 的版本声明，适配 Windows 版 DeepSeek Harness 0.3.0-rc.1。Chat、旁聊和翻译使用新版宿主的身份校验。保留对 DSH 0.2.2-rc.5 的旧接口支持。
- **会话切换。** 适配新版主会话容器，让流光织纹和四边极光继续覆盖主对话区。切换新旧会话时保留桌宠位置，恢复输入框过渡和正文淡入。
- **输入框与滚动。** 正文的可见范围随输入框高度变化，避免滚动历史消息或输入多行草稿时文字与输入框重叠。修正首页提示语重影和上下文占用环的位置。开启桌宠时，正文和「回到底部」按钮会为桌宠留出空间。
- **模型选择。** 调整推理等级再切换模型后，焦点留在模型菜单中，按一次 Esc 即可收起。

## v0.3.5 · 2026-12-04

- **模型选择。** 列表与推理滑块一起轻弹展开，对齐模型按钮左缘，间距为 8 像素。切换长短模型名或有无推理档位的模型时，卡片持续展开，列表调整可见行数。按 Esc、再次点击按钮或点击卡片外部即可收起。
- **流光织纹。** 打开空白新会话就能看到相邻字符依次泛光，对话页沿用同一纹理。点击和打字会让亮纹随涟漪弯折。首页开关和对话页强度可分别设置。
- **发送与任务极光。** 发送消息后，底部极光从按钮下方带动字符向上亮起，波面抵达侧边和顶部后接成四边光带。三道波峰在思考、调用工具和输出时沿内缘流动，任务结束后光带收细淡出。边框强度和流速可在「外观」中调整。
- **会话切换。** 在首页点选历史会话时，输入框随点击开始移动，底部极光平滑收低。恢复多行草稿、中途切回首页或发出首条消息时，输入框从当前位置继续过渡到新的宽高。
- **桌宠避让。** 模型卡片弹出时，挡住卡片的桌宠会错开起跳，沿弧线落到一旁，再继续走动。开启系统「减少动态效果」时，桌宠直接让位，输入框直接就位。

## v0.3.4 · 2026-11-26

首个 GitHub 公开发行版，适配 Windows 版 DeepSeek Harness 0.2.2-rc.5。安装包沿用插件标识 `dsh-obsidian-prism`。

### 本版体验

- 新会话页的鲸鱼问候和活动卡片在对话面板内居中。首页字符波纹和对话底纹可以分别设置，底部极光支持两种材质和三档浓度。
- 可选 60、120、180 FPS 或原生满帧。前台静置时，字符和光晕按所选档位缓慢起伏。思考、调用工具和输出期间，底纹通过明暗和颜色变化呈现呼吸效果。
- 打字、中文组词确认和粘贴都会从新增文字的可见中心激起涟漪。切换会话时正文轻轻淡入，桌宠和底纹留在原位。
- 模型菜单按提供方和模型记住推理等级。输入框紧凑排版、平滑光标、回到底部动效、右键菜单、代码字体和连字都可在设置里调整。

### 性能实测

同一台 Windows 设备使用 1320 × 820 窗口、125% 缩放、180 FPS 档、双桌宠和本地测试模型。每版两轮，表中为中位数，单位是渲染主线程每秒执行任务的毫秒数，包含宿主、插件和采样开销。

| 场景 | 0.3.3（ms/s） | 0.3.4（ms/s） | 下降幅度 |
| --- | ---: | ---: | ---: |
| 对话页静置 | 199.5 | 118.5 | 40.6% |
| 连续输入 | 342.5 | 225.0 | 34.3% |
| 模型思考 | 548.0 | 428.0 | 21.9% |
| 连续切换会话 | 806.5 | 751.0 | 6.9% |

静置场景中字符场向 GPU 提交帧的速率为 180.1 FPS。连续切换 20 次会话后，渲染进程私有内存由 240.3 MiB 变为 240.2 MiB，差异很小。主要收益来自减少每帧计算，以及减少长对话更新时对历史节点的扫描和临时复制。上述数字仅代表该测试配置。

### 上游来源与移植范围

原项目为 RMvdesi 与贡献者开发的 Obsidian Prism。移植以 1.0.8-beta.2 为基础，极光与波纹核心采用 1.0.8-beta.3。仓库保留上游渲染器，抽取了部分样式、模型图标和推理滑块逻辑。DSH 的界面绑定、会话与输入交互在 `src/` 中，针对宿主的渲染器构建调整在 `scripts/build.mjs` 中。设置页「配置与关于」保留上游作者与贡献者署名。整体按 GPL-3.0-only 发布。[原项目许可声明](NOTICE) · [第三方组件及致谢](THIRD_PARTY_NOTICES.md)
