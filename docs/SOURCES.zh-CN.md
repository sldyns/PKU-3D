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

## 燕园地形、水岸与林相

规划资料将燕园分为西北侧原河道低地（海拔 44.50–45.50 米）和东南侧原河岸台地（48.60–50.56 米）。毕琼《朗润园东、中、西三所考》的图一及正文记录了湖区南侧的 46 米等高线。模型用两幅约 30 米间距的 Copernicus 地表高程瓦片估计区域趋势，排除水面、屋面和浓密树冠后保留 1,296 个样点。模型中未名湖的相对水面对应名义海拔 45 米。局部丘顶、坡长、驳岸和建筑散水高程按影像拟合。[北大保护规划](https://zys.pku.edu.cn/web_zys/htmlsub/h30.html) · [《朗润园东、中、西三所考》](https://ccj.pku.edu.cn/Article/DownLoad?id=271012924&type=ArticleFile) · [Copernicus GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)

钟亭土山、博雅塔东南岸高地及临湖轩的坡地位置按校方文物记录建模。慈济寺山门前的石铺平台取自《航拍燕园》第三集 1 分 25 秒至 1 分 29 秒，平面沿用地图中的弧形岸线。钟亭六开间的透空花格依据校方照片，石块尺度、花格截面和被树遮挡的边缘为拟合。[钟亭](https://fdcb.pku.edu.cn/yyww/wwxx/a2eee7429a1a414980df8cbd041a6196.htm) · [博雅塔](https://fdcb.pku.edu.cn/yyww/wwxx/0322a24e16a748928a26e260ff721b76.htm) · [临湖轩](https://fdcb.pku.edu.cn/yyww/wwxx/d62e3420935d45dc98ed70558ee302f8.htm) · [山门航拍镜头](https://www.youtube.com/watch?v=phPLwla1cx4&t=85s)

西北岸垂柳、东北岸银杏、湖心岛东侧红枫和石舫一带白蜡的形态来自当地观察和秋季影像。按可辨树冠选择代表树，树位和树种关系仍有推定。11 月新闻视频提供同季水面、秋叶和逆光下的轮廓。图集日期为发布日期，航拍原片的拍摄日未标明。[北大新闻网《未名湖六题》](https://news.pku.edu.cn/info/2991/270501.htm) · [校方 10 月图集](https://photo.pku.edu.cn/detail/277.html) · [11 月 6 日银杏视频](https://www.bjnews.com.cn/detail/1793952886129545.html) · [11 月 9 日塔影视频](https://www.bjnews.com.cn/detail/1794225439129814.html) · [11 月 15 日校方图文](https://www.bjnews.com.cn/detail/1794719271019784.html)

黄喆拍摄、校方于 2026 年 11 月 17 日展示的湖岸照片中，近岸低垂的柳冠仍呈深绿，对岸树冠已转为橙红和赭黄。模型保留秋柳大部分底色，只让部分枝梢泛黄。11 月 13 日高子涵的照片提供了银杏叶与彩绘檐口的近景参照。影像色彩也受光线和相机处理影响。[北大首页摄影档案](https://www.pku.edu.cn/close-up_pku2026.html)

卫星底图中心点的 World Imagery 元数据标注为 2026 年 1 月 11 日的 Vantor Vivid Advanced（WV02）影像，源分辨率 0.5 米，报告平面精度 8.47 米。该日期和精度对应中央查询点。[Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)

2026 年 10 月 23 日，北大校园服务中心的植物观察路线从廖凯原楼经未名湖南岸通向西侧门花境。当天照片可见低垂的柳枝、步道路缘和花境的不同种植层次。报道给出了路线，两张照片的确切机位仍待定位。[校方现场记录](https://news.pku.edu.cn/info/7921/3324241.htm)

## 理科三号楼东门

地球与空间科学学院于 2026 年 11 月 4 日在理科三号楼东门前广场举行大楼启用仪式。正面照片可见三开间浅石门廊、石材横带、圆形院徽和金色院名。按中间两柱的净宽拟合门楣、文字与徽章的比例。院名采用开源马善政字体近似，徽章内纹仍待核。广场红毯为当日活动布置。6 月和 8 月未铺红毯的入口照片可见浅石踏步和前场深灰铺装。铺装范围按照片、门廊和现有地图拟合。[北大新闻网现场照片](https://news.pku.edu.cn/info/7921/3325621.htm) · [马善政字体](https://github.com/google/fonts/tree/main/ofl/mashanzheng) · [6 月入口照片](https://sess.pku.edu.cn/info/1033/31531.htm) · [8 月入口照片](https://sess.pku.edu.cn/info/1033/32161.htm)

## 湖心岛北侧西式平桥

北京大学房地产管理部记载，这座桥长七米多，桥石呈青灰、灰白两色，旧石栏已经消失。档案照片能辨认出桥石下的卷纹、五孔平桥的石墩分层，以及两端水边的叠石。模型沿用原有桥长和台阶位置，按照片拟合各孔装饰的外轮廓。卷纹的出挑深度、岸坡高度和单块石头的位置仍是估计。校方网页发布于 2017 年，照片拍摄日期未注明。[校方文物档案](https://fdcb.pku.edu.cn/yyww/wwxx/4b711084e58d45b2a986f907a9f24fdc.htm) · [档案原图](https://fdcb.pku.edu.cn/images/2025-08/cce417009f144e8d841109fde2809d6f.jpg)

白山黑水翁记录了 2026 年 11 月 16 日上午从东门到未名湖的步行。连续照片中可以辨认登岛平桥、两岸叠石、临水步道和石舫。石舫旁湖心岛步道约 30 米的灰色不规则拼石按这些照片拟合。步道中心线与宽度取自现有地图，单块石板的形状与个别拍摄点均为近似。[11 月 16 日步行图文与视频](https://www.meipian.cn/5r2oek9x)

### 湖心岛临水步道两侧

11 月 16 日的步行照片从两个方向记录了临水步道。靠岛内一侧可见露出坡面的叠石和向路上伸展的落叶树冠，靠水一侧有低木与禾草，路肩可见枯叶。模型沿这段步道拟合高低两侧的植被、岩面与林下土层，保留地图中的步道与石舫登船口。用附近原有的代表树拟合树冠。具体树根、倾角、岩层断面、林下树种及密度均为近似。[现场照片第 20 至 25 项](https://www.meipian.cn/5r2oek9x)
