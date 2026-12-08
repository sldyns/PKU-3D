<div align="center">

# PKU-3D

**北京大学三维校园**

由 **GPT-6 Astra** 构建，全部基础数据与建模参考均来自公开来源。

**[在线演示](https://sldyns.github.io/PKU-3D/)** · [English](README.md) · [版本发布](https://github.com/sldyns/PKU-3D/releases) · [贡献指南](CONTRIBUTING.zh-CN.md)

[![Version](https://img.shields.io/badge/version-2.1.0-8b302c)](https://github.com/sldyns/PKU-3D/releases/tag/v2.1.0)
[![WebGL 2](https://img.shields.io/badge/rendering-WebGL%202-2f6555)](https://sldyns.github.io/PKU-3D/)

</div>

本项目为非官方校园可视化作品。

[![未名湖与博雅塔周边的校园全景](docs/media/campus.jpg)](https://sldyns.github.io/PKU-3D/)

从未名湖畔出发，可以过桥登岛、沿燕南园的长坡进园，也可以到农园食堂搭室外扶梯上二楼。PKU-3D 2.1 把道路、院落和地标做进同一个可步行的燕园。打开下列入口就能从现场视角开始探索。

[观看《在燕园》横版与竖版](https://sldyns.github.io/PKU-3D/films/)，或在 [PKU-GTA](https://sldyns.github.io/PKU-GTA/) 里步行、骑行或驾驶直升机探索同一座校园。

[燕南园西北长坡](https://sldyns.github.io/PKU-3D/?place=838&walk=northwest-slope) · [农园室外扶梯](https://sldyns.github.io/PKU-3D/?place=133&walk=escalator) · [贝公楼北麒麟](https://sldyns.github.io/PKU-3D/?place=105&walk=north-qilin&hour=15.5) · [从岛岸登石舫](https://sldyns.github.io/PKU-3D/?place=143&walk=deck)

<table>
<tr>
<td width="50%"><img src="docs/media/west-gate.jpg" alt="北大西门"><br><b>西校门</b></td>
<td width="50%"><img src="docs/media/courtyards.jpg" alt="全斋及周边院落"><br><b>校园院落</b></td>
</tr>
<tr>
<td colspan="2"><img src="docs/media/evening.jpg" alt="傍晚的未名湖"><br><b>未名湖夜景</b></td>
</tr>
</table>

## 功能

- 搜索、点选建筑，切换正面、侧面和屋顶视角。
- 三维与平面视图使用统一坐标；卫星图与标准地图可跳转官网查看。
- 调整时刻、季节和天气，观察云层、湖面倒影、晚间窗光和季节植被。在「望西山」取景中，可从未名湖向西远眺按地表高程还原的山脊。
- 第一人称步行漫游，支持键盘、触屏和沿校园道路自动行走。
- 默认使用高画质，可在光影面板中手动选择中、低画质。

五四运动场内有足球、篮球和排球比赛。想从地面走一段，可以切到第三人称，在湖岸、桥面、台阶和各处入口间自由行走。地点卡可生成带地点和步行机位的分享链接。

高画质下，湖区绕行仍是开销较大的视角。版本说明记录了场景变化和渲染取舍。[2.1 更新记录](CHANGELOG.md#210) · [性能说明](docs/development/performance.md)

## 操作

| 操作方式 | 效果 |
| --- | --- |
| 按住鼠标左键拖动 | 三维视图中旋转；平面布局中平移 |
| 按住鼠标右键拖动，或 `Shift` + 左键拖动 | 平移视角 |
| 滚动鼠标滚轮 | 向上放大，向下缩小 |
| 左键单击建筑或地点名称 | 查看建筑详情 |
| 方向键 `↑` `↓` `←` `→` | 平移视角 |
| `+` / `−` | 放大 / 缩小 |
| `/` | 打开地点搜索 |
| 步行时按 `V` | 切换第一人称与第三人称 |
| `Esc` | 退出步行或关闭当前面板 |

在触屏上，单指拖动可旋转三维视角。点「平移」切换为单指平移，再点一次恢复旋转。双指一起拖动可平移，捏合或张开可缩放，两种手势可以同时使用。平面布局中，单指拖动即可平移。点击四角框图标返回全校视角，右下角的「操作指南」可随时查阅。

点击右下角「步行」或地点详情中的「在附近步行」进入第一人称。`WASD` 或方向键移动，按住 `Shift` 加快，拖动画面环顾。触屏上可以按住方向键移动，同时用另一指拖动画面环顾。按 `Esc` 或「退出」恢复之前的视角。「沿路探索」支持规划路线、自动步行、暂停继续和调整进度。自由步行使用建模的地面，自动路线沿地图道路行进。

建议使用支持 WebGL 2 的电脑浏览器。

## 数据来源

**全部基础数据与建模参考均来自公开来源**，包括 OpenStreetMap、Esri World Imagery，以及公开的学校、院系和建筑资料。具体署名见[数据来源](docs/SOURCES.zh-CN.md)。

模型仍在校对，部分尺寸与建筑细节为近似。

## 本地运行

```sh
git clone https://github.com/sldyns/PKU-3D.git
cd PKU-3D
npm ci
npm run setup
npm run build
npm run dev
```

环境要求、场景构建与目录说明见[开发文档](docs/DEVELOPMENT.zh-CN.md)。

## 贡献

欢迎提交建筑纠错、模型改进和交互修复。反馈空间问题时，请附上建筑名称、圈注的场景截图，以及可用的公开来源链接。具体说明见[贡献指南](CONTRIBUTING.zh-CN.md)。

## 许可

软件与原创文档采用 [MIT](LICENSE)；OSM 衍生地理数据库采用 [ODbL 1.0](DATA_LICENSE.md)。第三方内容的权利归各自权利人所有，详见[许可说明](docs/LICENSING.md)。

## 校园短片《在燕园》

<table>
<tr>
<td width="76%" valign="top"><a href="https://sldyns.github.io/PKU-3D/films/?play=landscape"><img src="docs/films/landscape.jpg" width="100%" alt="从柳枝下隔着未名湖望向博雅塔"><br><strong>▶ 横版 · 16∶9</strong></a></td>
<td width="24%" valign="top"><a href="https://sldyns.github.io/PKU-3D/films/?play=portrait"><img src="docs/films/portrait.jpg" width="100%" alt="北京大学西校门"><br><strong>▶ 竖版 · 9∶16</strong></a></td>
</tr>
</table>

50 秒，60 fps。从西门出发，在未名湖畔望向博雅塔，飞过图书馆、百讲与新太阳，再从五四操场拉高俯瞰燕园。

## 当前模型状态

已完成的地标及仍待实测的建筑细节见[模型现状](docs/development/model-status.md)，未通过指标见[性能说明](docs/development/performance.md)。
