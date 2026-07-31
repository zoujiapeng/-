# Kuro Desk · 程序化三维桌面宠物

Kuro Desk 是一个面向 Windows 10/11 的实时三维桌面宠物。角色是原创的“绒陶狸”：短绒身体、陶瓷面部、玻璃眼睛和带微光结构的环纹尾巴。

它不播放视频、GIF 或固定序列帧。模型、表情、呼吸、眨眼、注视、耳朵、尾巴、动作过渡和交互反应均由 Three.js、骨骼层级、阻尼弹簧与本地行为系统实时生成。

## 已实现

- 透明、无边框、始终置顶的 Windows 桌面窗口。
- 宠物外透明区域自动点击穿透，不阻挡桌面操作。
- 原创程序化 3D 角色，无外部模型和网络资源。
- PBR 材质、ACES 色调映射、环境反射、克制的冷暖三点光、软接触阴影。
- 程序化短绒轮廓、胡须、玻璃眼睛、耳朵和九节动态尾巴。
- 呼吸、眨眼、眼神跟随、重心变化和微小非对称动作。
- 单击、双击、右键、拖动、快速甩动和不同身体部位的差异化反应。
- 行为记忆、动作冷却、最近五次动作抑制、情绪、精力、好奇与烦躁状态。
- 自动散步、梳理、伸懒腰、观察、追尾巴、打喷嚏等自主行为。
- 右键径向菜单：玩耍、睡觉、散步、设置、隐藏、退出。
- 尺寸、动作速度、低动态、声音、置顶、开机启动等设置持久化。
- 不依赖音频文件的 Web Audio 程序化轻反馈音。
- 系统托盘控制、单实例、隐藏而不退出、重置位置。
- GitHub Actions 自动生成 Windows 安装版和便携版 EXE。

## 交互

| 操作 | 行为 |
| --- | --- |
| 单击头、耳、鼻子、身体、爪子或尾巴 | 按部位、情绪和历史选择不同轻反应 |
| 双击 | 跳跃、庆祝、扑鼠标或装死等高能动作 |
| 右键 | 先做观察/鞠躬/推菜单动作，再展开径向菜单 |
| 拖动 | 身体倾斜，四肢抓握或下垂，耳朵和尾巴出现惯性 |
| 快速甩动后释放 | 翻滚或落地后回头表达不满 |
| 长时间不操作 | 自主观察、梳理、伸展、散步或睡眠式微动作 |

相同输入不会简单对应唯一动画。行为选择考虑：

```text
交互类型 + 身体部位 + 当前情绪 + 精力 + 最近动作
+ 动作冷却 + 重复惩罚 + 小幅随机扰动
```

## 直接运行

需要 Windows 10/11、Node.js 22 或更高版本。

```powershell
git clone https://github.com/zoujiapeng/-.git kuro-desktop-pet
cd kuro-desktop-pet
npm install
npm start
```

首次启动后，Kuro 默认出现在主屏幕右下角。关闭主窗口会隐藏到系统托盘，不会退出；可从托盘菜单彻底退出。

## 生成 EXE

```powershell
npm install
npm run dist:win
```

输出位于 `release/`：

- `Kuro-Desk-1.0.0-x64.exe`：安装程序。
- `Kuro-Desk-1.0.0-x64-portable.exe`：无需安装即可运行。

仓库每次推送到 `main` 后，也会通过 `.github/workflows/windows-build.yml` 构建。进入 GitHub 仓库的 **Actions → Build Windows App → 最新运行 → Artifacts**，下载 `Kuro-Desk-Windows`。

## 项目结构

```text
src/
├─ main/
│  ├─ main.cjs                 透明窗口、点击穿透、拖动、托盘、多屏和 IPC
│  └─ settings.cjs             本地设置持久化
├─ preload/
│  └─ preload.cjs              最小权限安全桥接
└─ renderer/
   ├─ app.js                   Three.js 场景、输入、渲染和桌面行为循环
   ├─ index.html
   ├─ styles.css
   ├─ pet/
   │  ├─ PetCreature.js        角色入口与模块装配
   │  ├─ PetCreatureRig.js     程序化模型、PBR 材质、毛发和命中区
   │  ├─ PetCreatureRuntime.js 连续姿态、注视、眨眼、拖动惯性与尾巴
   │  ├─ PetCreatureSupport.js 几何、阴影与毛发生成工具
   │  ├─ BehaviorBrain.js      Utility AI、情绪、记忆、冷却与自主行为
   │  ├─ actions.js            可组合动作配方
   │  ├─ Spring.js             连续阻尼弹簧
   │  └─ random.js             可复现随机工具
   └─ ui/
      ├─ RadialMenu.js
      └─ SoundEngine.js
```

## 动作系统

`actions.js` 中的动作不是关键帧文件，而是随时间输出姿态偏移的函数。每一帧先计算呼吸、注视、眨眼和微动作，再叠加当前行为、拖动惯性与睡眠姿态，最终通过阻尼弹簧过渡到骨架。

新增动作只需声明事件、身体部位、持续时间、权重、冷却和姿态函数：

```js
action('example', 'single', 1.4, (t, context) => ({
  headRoll: context.side * Math.sin(Math.PI * t) * 0.3,
  tailSwing: Math.sin(t * Math.PI * 4) * 0.4,
  eyeSquint: Math.sin(Math.PI * t) * 0.25
}), {
  zones: ['head'],
  cooldown: 8,
  weight: 1.2
});
```

## 设计取舍

当前角色采用完全程序化几何，保证仓库克隆后不需要寻找模型授权或下载资源即可运行。视觉方向是克制、原创的高品质半生物角色，而不是用低质量素材冒充照片级真实浣熊。

代码已经将角色创建、行为、动作和桌面窗口分离。后续可在保持行为系统不变的情况下，将 `PetCreature` 替换为高精度 GLB/Groom 资产适配器，进一步提升毛发密度和解剖真实性。

## 验证

```powershell
npm test
npm run build
```

行为测试验证点击反应具有多样性、尾巴部位反应正确、睡眠状态不会触发自主动作。

## 隐私与权限

- 不读取屏幕内容。
- 不截图、不录音、不联网。
- 不使用远程分析或遥测。
- 只保存本地显示设置和行为开关。
- 透明区域通过 Electron 原生点击穿透交还给下方窗口。

## License

MIT
