# 数据来源

[English](SOURCES.md)

**PKU-3D 使用的全部基础数据与建模参考均来自公开来源。** 场景也包含开发中的近似建模与空间校对。公开可访问不等于属于公有领域。

| 来源 | 用途 | 权利说明 |
| --- | --- | --- |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | 建筑占地、道路、水系与地点信息 | © OpenStreetMap 贡献者；[ODbL 1.0](../DATA_LICENSE.md) |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) | 布局与屋顶轮廓的影像参考 | Esri 及影像提供方所有，受各自服务与内容条款约束 |
| [学校公开信息](https://www.pku.edu.cn/visit.html)、院系网站与建筑出版资料 | 核对楼名、外观及空间关系 | 权利归相应作者与出版方所有 |
| Poly Haven | [晴空](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)由 Greg Zaal 拍摄、Jarod Guest 处理，[阴天](https://polyhaven.com/a/kloofendal_overcast_puresky)由 Greg Zaal 拍摄。[灰泥](https://polyhaven.com/a/grey_plaster)与[混凝土](https://polyhaven.com/a/concrete_floor_02)来自 Rob Tuytel，[木纹](https://polyhaven.com/a/wood_table_001)来自 Dimitrios Savva、Rico Cilliers。 | [CC0](https://polyhaven.com/license) |
| [Copernicus GLO-90 地表高程](https://doi.org/10.5270/ESA-c5d3d65) | 取北纬 39–41°、东经 115–118° 的六块栅格，从项目坐标原点计算各方位的天际线、地形距离和坡向。 | [数据署名与许可](../DATA_LICENSE.md#geographic-horizon) |
| 项目生成素材 | 程序生成的表面纹理、标牌、界面图形与场景截图 | 项目原创内容，见[许可说明](LICENSING.md) |

参考照片、视频和研究资料不进入源码仓库或发布包。README 图片来自本项目渲染，没有直接使用参考照片。界面不使用北大校徽。

部分高度、尺寸、遮挡立面与细节为近似；场景不是实测建筑模型。反馈时请在 [Issue](https://github.com/sldyns/PKU-3D/issues/new/choose) 中附上楼名、圈注截图和公开来源链接。

发布网页通过链接在提供方官网查看卫星图与标准地图；下载的地图拼图不进入源码仓库或发布包。

界面使用的「墨燕」项目标志由图像生成工具创作，采用燕子与环形笔势的抽象图形。

天空使用实拍云层结构，建筑保留模型的配色，材质扫描提供细部起伏。远山按四档观察高度和地球曲率，从 4 至 100 千米范围内计算山脊及可见山坡。西门石板的排布、各房间的灯光与天气为场景模拟。

校园遮蔽图取自 PKU-3D 已有的屋顶、墙面等静态建筑构件。每个网格边长两米，记录上方结构的高度，以及地面和十二米高处可以接收的天空漫射光比例。它用于模拟门洞、檐下和院落的光照与雨雪覆盖。生成工具为 `app/tools/bake-campus-shelter.cjs`，数值属于模型估算。

## 校园树带与湖岸

树带采用 Meta 与世界资源研究所（WRI）的 2026 年版 CHMv2 米级树冠高度估计。覆盖燕园的影像采集于 2019 年 10 月 1 日。模型在校园米制坐标中按 2 米网格采样，用连续的高冠层校正已有树群并补充冠群。树高以 0.25 米为数据存储步长，单株位置和树种仍为景观近似。屋面、道路、场地、静园草坪中央和湖心岛桥下水道均有单独的排除范围。[数据登记与许可](https://registry.opendata.aws/dataforgood-fb-forestsv2/) · [数据方法](https://arxiv.org/abs/2603.06382)

未名湖的岸形、岛上林地和博雅塔的遮挡关系还参照了校园底图、校方导览和航拍片段。湖景相机位于未名湖北路，从岸边隔水望塔。水面波纹随主波方向上的连续水面长度变化，岛后和近岸更平静。风浪与水色为光照模拟。[校园导览](https://www.pku.edu.cn/visit.html) · [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) · [未名湖航拍](https://www.youtube.com/watch?v=HEXhNWX_B_k&t=108s) · [湖畔望塔](https://www.youtube.com/watch?v=phPLwla1cx4&t=117s)
