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

## 新太阳东门下沉台阶

步行实拍的 5 分与 5 分 04 秒分别从地下外廊和楼梯侧面拍到北侧采光井。窄梯尽端接灰色平台，旁边的短梯通往浅绿色井底，浅色方柱落入井内，栏杆后有一只深色长花箱。模型按可见踏鼻拟合三处踢面，共下降 0.45 米。覆面材质、植株品种和井底实测标高尚待核对。[地下外廊回望](https://www.youtube.com/watch?v=cTxfMnKBB6I&t=300s) · [窄梯侧面](https://www.youtube.com/watch?v=cTxfMnKBB6I&t=304s)

校基建工程部记录新太阳学生中心于 2014 年建成，这组建筑采用灰色清水砖和四坡屋顶。五四路旧街景拍摄于 2013 年 9 月，当时工地仍有脚手架。东门和语录碑的细部取自建成后的影像。[基建工程部竣工项目记录](https://jjgcb.pku.edu.cn/gcjs/jgxmly/1059jjgcb42045.htm)

国关学院 2019 年 12 月的指路记录说明，从东门室外大台阶向下可到地下二层的北大书店。2021 年校内服务名录将书店列为 B201，2026 年教师手册第 112 页把文创燕园店列为 B203。北侧可从街面下到中层平台，再折向下一层公共外廊。两层实际标高、书店与文创店内部的平面仍待测绘。[东门室外台阶指引](https://www.sis.pku.edu.cn/docs/20200429125501418760.pdf) · [总务部服务名录](https://zwb.pku.edu.cn/docs/2021-01/20210121152841010836.pdf) · [2026 年教师手册](https://hr.pku.edu.cn/docs/2026-09/ae78f38e870e46338ff521605b8d4c32.pdf#page=129)

2025 年 9 月校方东门原照和 FEI Architects 发表的正面照能交叉定位院底的四处开口。尽端两侧转角各有一樘上带亮窗的双扇玻璃门，往主桥方向各有一处更高的石砌凹口。北侧回墙的窗和红褐色双扇门可与步行影像交叉定位。南侧照片可见的回墙为浅色分缝石材。门窗进深、石板尺寸和门前铺装按照片拟合。中层平台接至玻璃门前，门后房号仍待核。[校方东门原照](https://scc.pku.edu.cn/userfiles/22e90345830e61cc01831266fda405f6/images/cms/article/2025/09/image-20250901104041-1.jpeg) · [设计方东门照片](https://archello.com/project/stand-installation-of-new-sun-student-center)

Nikolai Madlener 于 2023 年 9 月发布的校园实拍中，4 分 40 秒起从五四路拍摄主桥北侧。宽梯朝西下到浅灰铺石平台，排水沟在栏杆尽端附近转折。四根浅石柱围合采光井，较窄的一跑沿井边接到下层。5 分 05 秒的回望可辨石踏鼻和两侧扶手。5 分 15 秒转到百讲广场。模型两跑各十八级，分别下降 2.87 米和 2.82 米。级数、净宽、槽孔间距和地下标高均按影像比例拟合。南侧沿用校方正面照能辨认的下行入口，其后续走向尚待同等清晰的记录。[新太阳外梯与下层](https://www.youtube.com/watch?v=cTxfMnKBB6I&t=280s) · [百讲广场](https://www.youtube.com/watch?v=cTxfMnKBB6I&t=315s)

2023 年步行影像的 5 分 06 秒可见，宽梯靠主桥的一面石墙上并排挂着“北大文创”和“北大书店”两块红牌，书店牌下方为“经典瞬间照相馆”。北大 2026 年 9 月《教师手册》印刷页 112 仍将文创燕园店列在新太阳 B203。模型按当时的位置拟合三块暗红色牌面，文字重新排印，前两块沿用校徽，照相机图形为近似。手册可核对店址，牌面是否于 2026 年换新尚待同期影像。[台阶实拍](https://www.youtube.com/watch?v=cTxfMnKBB6I&t=306s) · [教师手册第 112 页](https://hr.pku.edu.cn/docs/2026-09/ae78f38e870e46338ff521605b8d4c32.pdf#page=129) · [马善政字体](https://github.com/google/fonts/tree/main/ofl/mashanzheng) · [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)

新太阳东入口南翼语录碑的三行红字和右下落款取自 2025 年 6 月 7 日北京大学发布的现场照片。碑文节录毛泽东 1957 年 11 月在莫斯科会见中国留学生和实习生时的讲话，模型字形、断行和标点按碑面照片描摹。[北京大学发布的碑照](https://www.bjnews.com.cn/detail/174926315819294.html) · [外交部历史图片展所录讲话](https://www.fmprc.gov.cn/other/premade/9099/wjb_zt_a06.htm)

东入口北翼的另一块碑位于临街低窗下。2023 年校园实拍 4 分 40 秒可辨两行正文与右下短款。校方访谈记录了这段讲话的前后两句，教育学院毕业生回忆另引了新太阳墙上的第一句。北碑据现场观察者确认采用“世界是你们的，也是我们的，但是归根结底是你们的。”字形以马善政楷书拟排，断行、碑宽及台高按影像估计。南碑近照可见外挑石沿、石板竖缝、台上草木及前缘砖砌挡墙。北碑底部被遮挡，台座细部参照南侧对应做法。[校园实拍，4 分 40 秒](https://www.youtube.com/watch?v=cTxfMnKBB6I&t=280s) · [教育学院毕业生回忆](https://www.gse.pku.edu.cn/syxw/xwdt/1051jyxy114035.htm) · [北京大学访谈记录](https://news.pku.edu.cn/info/12521/3236991.htm) · [马善政字体及授权](https://github.com/google/fonts/tree/main/ofl/mashanzheng)

碑照中，碑顶与浅石窗台几乎齐平。两侧窗洞有灰砖侧壁、深色横梃和平直石过梁。照片上中央砖垛的竖缝间距中位数为 33 像素，皮数间距为 11 像素。模型用碑宽换算砖的尺度，窗洞进深和两侧墙身长度按透视拟合。北大 2025 年开学典礼讲话也将这段寄语明确定位在新太阳学生中心。[北京大学发布的碑照](https://www.bjnews.com.cn/detail/174926315819294.html) · [开学典礼讲话](https://www.igcu.pku.edu.cn/info/1026/7461.htm)

碑文按原照的透视校正，沿红色颜料与石面的连续色差描出笔锋、字内留白及右下落款。碑面浅色底和深色细点参照同一照片的三块无字石面。粒度以模型中 4.12 米的拟合碑宽换算，石材成分及实际尺寸仍待测定。[北京大学现场照片](https://www.bjnews.com.cn/detail/174926315819294.html)

新太阳主桥在临街四级踏步与靠门两级踏步之间有一段石铺平台，门前还有第二段平台。设计方照片可辨沿桥轴延伸的细缝和横向石板分缝，校方东门照片可复核两段平台的位置。模型按照片拟合板幅和接缝深度，步行高度直接取自石面及灰缝。[设计方实拍](https://archello.com/project/stand-installation-of-new-sun-student-center) · [校方东门照片](https://scc.pku.edu.cn/userfiles/22e90345830e61cc01831266fda405f6/images/cms/article/2025/09/image-20250901104041-1.jpeg)

2023 年的东门步行实拍在 4 分 40 秒清楚拍到临街短柱的深色下沿、浅色金属底脚、内收的柱颈，以及侧面挂在短销上的提环。2025 年校方正面照可以复核梯口两侧的柱位。模型的底脚与柱身共用接地轮廓，提环留有透空。环径、朝向与金属表面按影像拟合。[步行实拍原镜头](https://www.youtube.com/watch?v=cTxfMnKBB6I&t=280s) · [校方正面照](https://scc.pku.edu.cn/userfiles/22e90345830e61cc01831266fda405f6/images/cms/article/2025/09/image-20250901104041-1.jpeg)

## 百周年纪念讲堂门楣

北大书法艺术研究所发布的广场照片可辨花池近端的两盏方灯。金属灯片向浅色灯罩收口，灯脚和压顶在日光下呈冷灰色。模型沿用照片拟合的五层灯片间距，用项目自绘的四视图生成 Rodin 样件，参考样件的截面拟合灯片边缘。折边厚度是建模估计。[书法艺术研究所现场原图](https://shufa.pku.edu.cn/images/2023-09/cb81ecfb-9bfa-4ed6-840e-8cf6a3ee1b96.jpeg)

2019 年 1 月 12 日，ICESat-2 在讲堂南广场记录了两段落在现版石铺地范围内的地面光子。南段 69 个光子的 EGM2008 高程中位数为 49.742 米。北段 38 个光子的中位数为 49.749 米，留作独立复核。恬园草坪西侧采用 2025 年 12 月 29 日两段地面回波，第三段及 2023 年 7 月 5 日的西侧路面用于复核。拟合采用实绘铺面厚度，在观测带以外向既有地形过渡。东侧草地、讲堂门槛和建筑室内均缺少同期实测标高。[地面光子原始数据 ATL03](https://nsidc.org/data/atl03/versions/7) · [陆地光子分类 ATL08](https://nsidc.org/data/atl08/versions/7) · [观测位置与原始数据行](../app/data/campus-laser-controls.json)

百周年纪念讲堂东南门楣的馆名、纪年、卷纹和外围纹带依据 2011、2012 年的斜拍原图校正。2023 年正面照片与北大计算机学院 2026 年 11 月 1 日在南广场拍摄的活动照片，都能辨认相同的石框和纹饰布局。石刻厚度与凹凸强度为照片拟合。[石刻图像署名与许可](../DATA_LICENSE.md#centennial-hall-carved-stone) · [2026 年 11 月现场照片](https://pkunews.pku.edu.cn/info/7921/3324781.htm)

北大教育基金会记载讲堂外墙饰面为花岗岩。南广场照片和设计方外观照可辨出入口并列石柱、浅暖灰色面板及深色窗洞。模型按这些照片拟合柱面、檐口石板的色调和近景颗粒。石材微纹理为照片推定。[北大教育基金会外观与建筑说明](https://www.pkuef.org/info/1034/4383.htm) · [设计单位项目档案](https://www.cctc.cn/szgc/ywzx/glgc/2022/74046.shtml)

讲堂西南翼的方形采光顶按 2026 年 1 月 11 日的 WorldView-2 影像配准。该点影像登记的采样间距为 0.30 米，标称平面精度为 8.47 米。北大百周年纪念讲堂的四季庭院内景可见中央八边形采光口和外围方格梁。模型按卫星影像拟合外框约 12.6 米见方，保留两端的翼廊，将中段退到玻璃顶外侧。梁距、玻璃颜色、起拱高度及翼廊转折均为估计。校方公布的约 120 平方米是庭院室内面积。[场馆说明](https://hall.pku.edu.cn/gyjt/cdyl/index.htm) · [四季庭院室内照片](https://hall.pku.edu.cn/images/2025-06/78731fd888804e7bbe934790d95cdc59.jpg) · [屋顶位置的影像元数据](https://metadata.maptiles.arcgis.com/arcgis/rest/services/World_Imagery_Metadata_2026_r07/MapServer/4/query?f=json&where=1%3D1&outFields=SRC_DATE2%2CNICE_DESC%2CSRC_DESC%2CSAMP_RES%2CSRC_ACC&geometry=%7B%22spatialReference%22%3A%7B%22wkid%22%3A4326%7D%2C%22x%22%3A116.30423283657281%2C%22y%22%3A39.98841517688237%7D&returnGeometry=false&geometryType=esriGeometryPoint&spatialRel=esriSpatialRelIntersects)

## 校园树带与湖岸

树带采用 Meta 与世界资源研究所（WRI）的 2026 年版 CHMv2 米级树冠高度估计。覆盖燕园的影像采集于 2019 年 10 月 1 日。模型在校园米制坐标中按 2 米网格采样，用连续的高冠层校正已有树群并补充冠群。树高以 0.25 米为数据存储步长，单株位置和树种仍为景观近似。屋面、道路、场地、静园草坪中央和湖心岛桥下水道均有单独的排除范围。[数据登记与许可](https://registry.opendata.aws/dataforgood-fb-forestsv2/) · [数据方法](https://arxiv.org/abs/2603.06382)

未名湖的岸形、岛上林地和博雅塔的遮挡关系还参照了校园底图、校方导览和航拍片段。湖景相机位于未名湖北路，从岸边隔水望塔。水面波纹随主波方向上的连续水面长度变化，岛后和近岸更平静。风浪与水色为光照模拟。[校园导览](https://www.pku.edu.cn/visit.html) · [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) · [未名湖航拍](https://www.youtube.com/watch?v=HEXhNWX_B_k&t=108s) · [湖畔望塔](https://www.youtube.com/watch?v=phPLwla1cx4&t=117s)

## 燕园地形、水岸与林相

规划资料将燕园分为西北侧原河道低地（海拔 44.50–45.50 米）和东南侧原河岸台地（48.60–50.56 米）。毕琼《朗润园东、中、西三所考》的图一及正文记录了湖区南侧的 46 米等高线。模型用两幅约 30 米间距的 Copernicus 地表高程瓦片估计区域趋势，排除水面、屋面和浓密树冠后保留 1,296 个样点。局部丘顶、坡长、驳岸和建筑散水高程按影像拟合。[北大保护规划](https://zys.pku.edu.cn/web_zys/htmlsub/h30.html) · [《朗润园东、中、西三所考》](https://ccj.pku.edu.cn/Article/DownLoad?id=271012924&type=ArticleFile) · [Copernicus GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)

2025 年 12 月 29 日，ICESat-2 在五四体育场三个开阔地段记录了 127 个通过筛选的光子。各段高程中位数为 50.88–50.90 米，采用 ATL03 同轨 EGM2008 无潮汐大地水准面。按体育场实际绘制表面校准后，五四运动区比原模型高 1.35 米。同次过境的北侧篮球场另有 18 个光子，该处留作检验，模型场面比观测中位数高 0.07 米。相邻场地沿用运动区的修正，外围与原有地形渐变衔接。[NASA ATL03 数据](https://nsidc.org/data/atl03/versions/7)

东操场 2022 年翻修后，2023 年 7 月有四个 ATL03 测段穿过球场。北场两段将草皮校准为 EGM2008 高程 46.25 米，另两段用于复核场间地面和南场。2019 年 1 月的两段观测将球场北侧的户外拓展平台约束在 46.0 米附近。二体网球场采用 2022 年 1 月观测，球场面为 47.63 米，2021 年 10 月的独立观测为 47.66 米。三处共用到 102 个光子。四个预留测段在各自坐标中点与渲染表面相差 0.04–0.09 米。场沿位置、岩壁垫与平台的衔接及周边坡度仍为拟合。一体与东操场之间的步道按两侧台地边缘的距离拟合横坡。东操场人工草皮的颜色和铺设条带参考校方竣工照片。2026 年 10 月的比赛照片可核对二体场地的近况。[光子行号与模型坐标](../app/data/campus-laser-controls.json) · [北大总务部竣工记录](https://zwb.pku.edu.cn/zwdt/xwdt/50120zwb366929.htm) · [二体网球场十月比赛照片](https://pkunews.pku.edu.cn/info/7921/3322981.htm)

未名湖采用 2025 年 4 月 2 日的开阔水面高程。两束激光共四段、145 个通过筛选的光子，各段中位数为 43.85–43.89 米。两束等权取值后，模型水面为 EGM2008 高程 43.87 米，湖心岛、桥下水道和近岸随湖面同步调整，向内陆过渡的坡度仍为拟合。2019 年 1 月 12 日的另一条轨道在湖内测得七段、157 个光子，各段中位数为 43.66–43.72 米。校方记载当冬湖面结冰。这次冬季观测可作高程参照，全年水位变化和园区水准基点仍待实测。[光子行号与模型坐标](../app/data/campus-laser-controls.json) · [校方当冬湖冰记录](https://news.pku.edu.cn/wyyd/wytd/76c559d7759540b0b674aaaee5d7c1b9.htm)

北大新闻网刊登的 2026 年 5 月 10 日首都大学生足球超级联赛照片和 10 月 30 日机关运动会照片，可核对五四体育场的草坪、白色球线、红色跑道以及场边看台。5 月的四张原片提供了四块日照草坪、两块跑道样本。各照片先分别取中位数，再按照片等权汇总，草坪和跑道的 sRGB 参考值约为（100，152，74）和（215，114，115）。模型在晴天上午的光照下校准足球草地、内场草地和跑道三块表面。南端单独标绘的铅球投掷区在模型中覆盖约 575 平方米，草坪沿投掷区边界收口，两块场面在同一高度衔接。相机曝光、白平衡和草况会影响跨季节对照。[5 月联赛现场](https://news.pku.edu.cn/info/2981/2635571.htm) · [10 月运动会现场](https://pkunews.pku.edu.cn/info/7921/3339781.htm)

钟亭土山、博雅塔东南岸高地及临湖轩的坡地位置按校方文物记录建模。慈济寺山门前的石铺平台取自《航拍燕园》第三集 1 分 25 秒至 1 分 29 秒，平面沿用地图中的弧形岸线。钟亭六开间的透空花格依据校方照片，石块尺度、花格截面和被树遮挡的边缘为拟合。[钟亭](https://fdcb.pku.edu.cn/yyww/wwxx/a2eee7429a1a414980df8cbd041a6196.htm) · [博雅塔](https://fdcb.pku.edu.cn/yyww/wwxx/0322a24e16a748928a26e260ff721b76.htm) · [临湖轩](https://fdcb.pku.edu.cn/yyww/wwxx/d62e3420935d45dc98ed70558ee302f8.htm) · [山门航拍镜头](https://www.youtube.com/watch?v=phPLwla1cx4&t=85s)

临湖轩的园景照片可辨弯曲的卵石路、间隔铺设的深色石板、园牌、矮灯和夹道的竹丛。2026 年 7 月的门前照片还能辨认浅色柱础上的两根朱柱、三扇八角格心气窗和梁枋彩画的阶形边界。园路走向、踏步高度和石盆落点按原有院落拟合。影像支持路西侧的树冠范围，单株树根和这处门面的具体堂屋归属仍属推定。[北大文物档案](https://fdcb.pku.edu.cn/yyww/wwxx/d62e3420935d45dc98ed70558ee302f8.htm) · [国际合作部](https://www.oir.pku.edu.cn/gywm.htm) · [2026 年 7 月 8 日校方报道](https://pkunews.pku.edu.cn/info/8081/2631611.htm)

2023 年从南侧拍摄的钟亭照片可辨石台、卵石台壁、柱间坐栏、钟外的金属围栏、圆形瓦檐和宝顶。模型依照可见的开间布置坐栏，外圈铺地随土山坡面起伏。亭心依据照片相机位置推定，约有 10 米平面不确定度。2026 年 1 月的影像在此处受树冠遮挡。亭心和山顶高程仍用既有拟合值。[南侧照片与相机信息](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E4%BA%AC%E5%A4%A7%E5%AD%B8%E9%90%98%E4%BA%AD.jpg) · [北大钟亭文物记录](https://fdcb.pku.edu.cn/yyww/wwxx/a2eee7429a1a414980df8cbd041a6196.htm)

《北大人》印刷页第 6 页的钟亭照片可辨坐栏一侧有两级条石踏步，上接石台。模型将这组踏步布置在东北开间，其方位、宽窄、级高和接坡铺地均为影像拟合。2025 年 4 月北大教职工参观钟亭的近照可辨钟身分格边框、水平叠线、铜锈色泽和金属护栏。校方文物记录确认钟口八瓣、十二对蛟龙戏珠、海涛旭日和八卦等纹样。模型中的轮廓和排列为示意，满汉铸文尚难辨读。[《北大人》钟亭照片，印刷页 6](https://www.pku.org.cn/__local/3/93/6C/BB6E28920E65FFC67605C2C3016_9C898438_1E87AA3.pdf?e=.pdf#page=7) · [北大工会参观钟亭，2025 年 4 月](https://gh.pku.edu.cn/info/1030/16408.htm) · [北大钟亭文物记录](https://fdcb.pku.edu.cn/yyww/wwxx/a2eee7429a1a414980df8cbd041a6196.htm)

北大雏鹰社 2025 年 4 月 27 日的亭内近照可辨钟身上下两层分格、中间数道凸棱，以及护栏上高出横杆的球头立柱。模型中的钟身纹样仍为简化拟合。[北大雏鹰社探访照片](https://gh.pku.edu.cn/info/1030/16408.htm)

西北岸垂柳、东北岸银杏、湖心岛东侧红枫和石舫一带白蜡的形态来自当地观察和秋季影像。按可辨树冠选择代表树，树位和树种关系仍有推定。11 月新闻视频提供同季水面、秋叶和逆光下的轮廓。图集日期为发布日期，航拍原片的拍摄日未标明。[北大新闻网《未名湖六题》](https://news.pku.edu.cn/info/2991/270501.htm) · [校方 10 月图集](https://photo.pku.edu.cn/detail/277.html) · [11 月 6 日银杏视频](https://www.bjnews.com.cn/detail/1793952886129545.html) · [11 月 9 日塔影视频](https://www.bjnews.com.cn/detail/1794225439129814.html) · [11 月 15 日校方图文](https://www.bjnews.com.cn/detail/1794719271019784.html)

北大外籍教师俱乐部 2026 年 9 月 10 日的第二张活动照片中，近岸柳条垂在拼石步道边，路旁可见长椅，对岸的博雅塔高出树冠。照片可用于比对绿叶季的垂枝长度和疏密，单株树位仍待核实。[北大国际合作部湖畔步行照片](https://www.oir.pku.edu.cn/gjxzzxfwpt/info/1031/1862.htm)

2026 年 11 月 6 日的现场视频将芦苇定位在未名湖北岸。同日刊出的摄影图集从骑行步道和水边两个角度拍到了博雅塔，近处可见下部尚绿的叶片、转黄的长叶和弯垂的浅褐色花序。模型沿北岸水线拟合了几段疏密不一的芦苇。丛带端点、宽度和单株高度均为影像估计。[新京报现场视频](https://www.bjnews.com.cn/detail/1793890335129147.html) · [京报网步道与芦穗近照](https://news.bjd.com.cn/2026/11/06/12019884.shtml)

湖心岛 11 月 16 日的步行照片可辨认土坡、树基、步道和石舫的位置关系。板根终点与树干底缘按模型的地表三角面贴合；根的条数、走向和地下形态均为建模近似。树皮使用 Poly Haven 的一米见方摄影样本，普通树与垂柳分别取材。它们提供纹理尺度，燕园单株的纹理仍待实地核验。[湖心岛步行记录](https://www.meipian.cn/5r2oek9x) · [通用粗树皮样本](https://polyhaven.com/a/bark_brown_01) · [柳树皮样本](https://polyhaven.com/a/bark_willow)

黄喆拍摄、校方于 2026 年 11 月 17 日展示的湖岸照片中，近岸低垂的柳冠仍呈深绿，对岸树冠已转为橙红和赭黄。模型保留秋柳大部分底色，只让部分枝梢泛黄。11 月 13 日高子涵的照片提供了银杏叶与彩绘檐口的近景参照。影像色彩也受光线和相机处理影响。[北大首页摄影档案](https://www.pku.edu.cn/close-up_pku2026.html)

卫星底图中心点的 World Imagery 元数据标注为 2026 年 1 月 11 日的 Vantor Vivid Advanced（WV02）影像，源分辨率 0.5 米，报告平面精度 8.47 米。该日期和精度对应中央查询点。[Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)

2026 年 10 月 23 日，北大校园服务中心的植物观察路线从廖凯原楼经未名湖南岸通向西侧门花境。当天照片可见低垂的柳枝、步道路缘和花境的不同种植层次。报道给出了路线，两张照片的确切机位仍待定位。[校方现场记录](https://news.pku.edu.cn/info/7921/3324241.htm)

## 理科三号楼东门

地球与空间科学学院于 2026 年 11 月 4 日在理科三号楼东门前广场举行大楼启用仪式。正面照片可见三开间浅石门廊、石材横带、圆形院徽和金色院名。按中间两柱的净宽拟合门楣、文字与徽章的比例。院名采用开源马善政字体近似，徽章内纹仍待核。广场红毯为当日活动布置。6 月和 8 月未铺红毯的入口照片可见浅石踏步和前场深灰铺装。铺装范围按照片、门廊和现有地图拟合。[北大新闻网现场照片](https://news.pku.edu.cn/info/7921/3325621.htm) · [马善政字体](https://github.com/google/fonts/tree/main/ofl/mashanzheng) · [6 月入口照片](https://sess.pku.edu.cn/info/1033/31531.htm) · [8 月入口照片](https://sess.pku.edu.cn/info/1033/32161.htm)

## 未名湖西岸翻尾石鱼

北大文物档案记载鱼身长 165 厘米、高 87 厘米，下部鱼肚宽 90 厘米，上部鱼嘴宽 42 厘米。鱼腹贴近底面、尾部内卷，鱼口向上。模型依照校方 2020 年公开的文物数字化侧视、俯视与斜视图调整鱼身截面、尾孔和鱼口，用馆藏照片估计临水位置。北京市文物局在 2024 年 11 月 26 日的复函中原则同意抢险加固方案，要求原位安装，桩基穿过淤泥。复函于 12 月 2 日公开。现状雕痕、水下基础和修缮进展仍待核实。[北大文物档案](https://zys.pku.edu.cn/wwbh/wwxx/6bazys332.htm) · [校方文物数字化记录](https://news.pku.edu.cn/info/7921/2928451.htm) · [市文物局修复批复](https://wwj.beijing.gov.cn/bjww/362679/362680/482911/543473285/index.html)

2026 年 1 月 11 日的 WorldView-2 影像可辨石鱼西侧伸入浅水的岸头。该点的源影像采样间距为 0.30 米，标称水平精度为 8.47 米。模型沿现有湖岸线拟合土坡与石滩，以当地水面裁出干燥可走的部分。岸石、草簇的位置、底座埋深和常年水线为近似。[该位置的影像元数据](https://metadata.maptiles.arcgis.com/arcgis/rest/services/World_Imagery_Metadata_2026_r07/MapServer/4/query?f=json&where=1%3D1&outFields=SRC_DATE2%2CNICE_DESC%2CSRC_DESC%2CSAMP_RES%2CSRC_ACC&geometry=%7B%22spatialReference%22%3A+%7B%22wkid%22%3A+4326%7D%2C+%22x%22%3A+116.30234010003853%2C+%22y%22%3A+39.99322859999364%7D&returnGeometry=false&geometryType=esriGeometryPoint&spatialRel=esriSpatialRelIntersects)

校方 2023 年更新文物数字博物馆时刊出了低空摄影测量的全校鸟瞰图，也再次刊出石鱼侧视模型。鸟瞰可用于辨认湖心岛、湖岸树冠带及周边屋顶的遮挡关系，原片采集日未注明。[燕园文物数字博物馆更新记录](https://news.pku.edu.cn/info/7921/2833511.htm)

## 西岸未名湖石

2026 年 11 月 16 日步行记录的第 11 张照片从湖石正面拍到三字红色题刻、左侧小款、左肩斜折面和近岸垂柳。2024 年校友网照片从另一角度显示石脚、临水石岸和向右延伸的不规则铺地。模型按前一张照片描摹笔画和刻槽，以两张照片约束可见轮廓。小款文字待考。背面厚度、刻槽深度、临水石块和石板位置均为拟合。石前柳冠沿用近旁已有树位及树高估计。[11 月 16 日步行照片](https://www.meipian.cn/5r2oek9x) · [北大校友网湖石照片](https://www.pku.org.cn/info/1210/5013.htm) · [湖石地图点](https://www.openstreetmap.org/node/10060807295)

## 湖心岛北侧西式平桥

北京大学房地产管理部记载，这座桥长七米多，桥石呈青灰、灰白两色，旧石栏已经消失。档案照片能辨认出桥石下的卷纹、五孔平桥的石墩分层，以及两端水边的叠石。模型沿用原有桥长和台阶位置，按照片拟合各孔装饰的外轮廓。卷纹的出挑深度、岸坡高度和单块石头的位置仍是估计。校方网页发布于 2017 年，照片拍摄日期未注明。[校方文物档案](https://fdcb.pku.edu.cn/yyww/wwxx/4b711084e58d45b2a986f907a9f24fdc.htm) · [档案原图](https://fdcb.pku.edu.cn/images/2025-08/cce417009f144e8d841109fde2809d6f.jpg)

白山黑水翁记录了 2026 年 11 月 16 日上午从东门到未名湖的步行。连续照片中可以辨认登岛平桥、两岸叠石、临水步道和石舫。石舫旁湖心岛步道约 30 米的灰色不规则拼石按这些照片拟合。步道中心线与宽度取自现有地图，单块石板的形状与个别拍摄点均为近似。[11 月 16 日步行图文与视频](https://www.meipian.cn/5r2oek9x)

### 湖心岛林地与北桥连翘

2019 年树冠高度图中可辨一处与鲁斯亭屋顶形状相符的八角形空隙。用 2026 年 1 月 11 日的冬季卫星影像和地图屋面核对后，岛内采样点取模型位置以西 9 米、以北 2 米处的原始树高。周边楼顶提供了方向复核。补充的冠群位于原模型缺冠、影像又有连续树冠的地段。林下土色参考 11 月 16 日步行照片，按树冠覆盖渐变。树种、树干位置与土色边界均为估计。[树冠数据与许可](https://registry.opendata.aws/dataforgood-fb-forestsv2/) · [卫星影像档案](https://livingatlas.arcgis.com/wayback/#active=26334&mapCenter=116.3033%2C39.9934%2C19) · [北大文物数字博物馆鸟瞰](https://news.pku.edu.cn/info/7921/2833511.htm) · [岛上地面照片](https://www.meipian.cn/5r2oek9x)

北大刊载的春日现场记录明确记载登岛石桥东侧有连翘。模型在岛侧桥头按坡脚和步道留出空间，春季沿旧枝开黄花，夏秋长出对生叶，冬季可见裸枝。每丛的位置、株数和冠幅待实测。2025 年 4 月 2 日岛东侧的部分 ICESat-2 回波虽被 ATL08 标为地面，所得高程却与湖面接近，同一束上还能见到更高回波。岛顶与坡脚高差保留原模型的估计值。[北大新闻网《春满燕园》](https://news.pku.edu.cn/info/2901/814961.htm) · [英国皇家植物园连翘形态](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A608900-1/general-information) · [ICESat-2 地表分类](https://nsidc.org/data/atl08/versions/7)

### 鲁斯亭西门与台地

2024 年 7 月 1 日航拍的公开三维漫游可辨八角屋顶、西侧石阶和门外铺地。以亭顶和石舫北端配准校园平面后，从六个斜视角匹配亭前露出的石板。87 个通过纹理与分组复核的采样点，对应的铺地中位高度比石舫北端两处甲板高约 1.94 米。原模型同位置相差约 3.06 米。台地按 0.1 米取整下调 1.1 米，向西侧脊部和近岸步道平滑收束。这个高差依赖模型配准，树冠遮挡处的坡形仍是估计。[航拍数据说明](https://doi.org/10.18170/DVN/TDWCE4) · [未名湖公开三维漫游](https://3d.explorerglobal.cn/model/4xd3go21) · [配准与相对高差记录](../app/data/island-terrace-observation.json)

北大场馆的外景原图可辨朝西的绿色门扇、灰色墙裙、直棂格窗、台基毛石、斜石帮、通风百叶、弧顶双扇木门和竹篱。11 月 16 日步行组图第 35 张可从进门方向复核。测绘图纸尚缺，模型中的阶数、栅栏间距、背面窗格与石块形状按可见比例拟合。[北大场馆外景](https://hall.pku.edu.cn/gyjt/cdyl/index.htm) · [鲁斯亭文物资料](https://fdcb.pku.edu.cn/yyww/wwxx/1038696418f74c3eaf89b10fdb3d729a.htm) · [11 月现场组图](https://www.meipian.cn/5r2oek9x)

### 湖心岛临水步道两侧

11 月 16 日的步行照片从两个方向记录了临水步道。靠岛内一侧可见露出坡面的叠石和向路上伸展的落叶树冠，靠水一侧有低木与禾草，路肩可见枯叶。模型沿这段步道拟合高低两侧的植被、岩面与林下土层，保留地图中的步道与石舫登船口。用附近原有的代表树拟合树冠。具体树根、倾角、岩层断面、林下树种及密度均为近似。[现场照片第 20 至 25 项](https://www.meipian.cn/5r2oek9x)

石舫沿湖心岛东岸原有的地图轴线放置，长、宽按北京市文物局记载的 22 米、6 米校准。11 月 16 日的第 25 张近照可辨北端叠砌、下部开口、较大的卷纹、甲板铺石与远端两座矮石柱。北大 11 月 24 日发布的湖面照片可辨侧面的分层、船端起翘和石舫北侧垂向水面的柳冠。石块分缝、石刻剖面、露出水面的高度及矮柱尺寸按照片估计。2026 年 1 月的冬季卫星影像用于核对船体与岸线的关系，2019 年卫星树高产品用于约束冠高。两者均不能定位单株树根。岸石与枝条的个体形状为拟合。[北京市文物局](https://wwj.beijing.gov.cn/bjww/wwjzzcslm/1737418/1738090/wwgs/623021/index.html) · [11 月 16 日湖心岛近照](https://www.meipian.cn/5r2oek9x) · [11 月 24 日北大图集](https://news.pku.edu.cn/info/7921/3342031.htm)

## 校史馆入口与荷花池畔广场

北大 2026 年 10 月 21 日参观活动的照片可以辨认出七个立体馆名字、右侧小字落款、深绿色上亮玻璃和金属收边。校史馆介绍记载馆名由江泽民题写，馆舍有地上一层、地下两层。模型沿用现有门廊，依据近照拟合字形与字距。室外平台高差、踏步高度和进深均为估计值。[北大新闻网活动照片](https://pkunews.pku.edu.cn/info/7921/3316181.htm) · [校史馆简介与外观照片](https://www.xsg.pku.edu.cn/about.html)

11 月 16 日的地面照片拍到了浅色小方砖、倾斜的石栏墙和柱廊前修剪成团的低木。校史馆位置的影像元数据记录了 2026 年 1 月 11 日的 WorldView-2 影像，原始分辨率 0.5 米，报告的水平精度为 8.47 米。影像上可以辨认浅色铺地和沿荷花池斜行的步道。模型按可辨的铺地边界接到原有入口平台，靠池一端顺应地形。树种、单株位置、砖块尺寸和台阶附近阴影遮挡处的轮廓仍为拟合。[现场照片第 86 项](https://www.meipian.cn/5r2oek9x) · [Esri 世界影像](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) · [馆址影像元数据](https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/10/query?geometry=116.30007590158708%2C39.99198699987852&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=%2A&returnGeometry=false&f=json)

## 勺园 7 号楼东门廊

北大基建工程部 2018 年 12 月的正面和斜向照片显示，横匾位于石屏一侧，门前铺浅色石材，临街有一块深色石边围合的草坪。模型按外侧门柱校准横匾的位置，并将前场接到勺园路西缘。该入口的 World Imagery 记录对应 2026 年 1 月 11 日的 WorldView-2 影像，源分辨率 0.5 米，标称平面精度 8.47 米。道路配准、草坪轮廓和石边高度均为估算。[北大竣工实拍](https://jjgcb.pku.edu.cn/gcjs/jgxmly/1059jjgcb159255.htm) · [入口处影像元数据](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/10/query?geometry=116.30033506%2C39.98911801&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=SRC_DATE%2CSRC_RES%2CSRC_ACC%2CSRC_DESC%2CNICE_NAME&returnGeometry=false&f=json)

2024 年 1 月，勺园 7、8 号楼完成新一轮改造。竣工报道所附照片为室内空间。模型沿用拟合的四级前阶和北侧通道，级数、尺寸和改造后的室外布置仍待近年实景核实。实拍中的南侧宽弧形坡道、内退门洞和部分窗墙分格还需校准。步行高度取自铺石、坡道和平台的实际渲染表面，抵达闭合的玻璃门即止。[北大改造工程竣工报道](https://jjgcb.pku.edu.cn/gcdt/1059jjgcb161792.htm)

2020 年 4 月 10 日的 ICESat-2 地面光子沿勺园路西侧经过七号楼。按现有路宽，第一段的 17 个光子位于路带内，EGM2008 高程中位数为 46.005 米。南面约 58 米处的 35 个光子位于西侧边带，中位数为 46.198 米。两段之间的 28 个光子留作复核。2021 年和 2022 年另有两次回波经过门前更靠西的位置，该处受树冠和建筑影响，仅用于对照。2026 年冬季卫星图用于辨认道路与停车带。七、八号楼沿用原有相对楼座高差，邻近地面在观测带以外的过渡为模型拟合。[逐段观测与原始行号](../app/data/campus-laser-controls.json) · [NASA 光子高程产品](https://nsidc.org/data/atl03/versions/7) · [NASA 陆地分类产品](https://nsidc.org/data/atl08/versions/7)

## 其他楼宇的实景资料

法学院题为“陈明楼秋色”的照片拍到了玻璃转角和挑出的檐口。教育基金会的黄廷方楼照片能辨认中英文楼名、砖墙和屋檐，两张照片均未标注拍摄日期。家园食堂 2020 年 11 月开业报道标注了落成时的外景，可以辨认主楼体量和入口。[法学院风景图集](https://www.law.pku.edu.cn/xygk/xyfj/index.htm) · [教育基金会黄廷方楼资料](https://www.pkuef.org/old/info/1025/6206.htm) · [家园食堂开业与建筑外景](https://news.pku.edu.cn/info/2861/60671.htm)

基建工程部 2026 年 7 月 30 日报道勺园 5 甲楼和 5 号楼完成交付，文内拼图展示了室内装修。暑期工程总结还记录了燕南园 65 号修缮验收。这三处修缮后的外立面仍缺带日期的现场照片。[勺园竣工记录](https://jjgcb.pku.edu.cn/gcdt/a2028f5edae04662b7eaa0ef0c9c0bf1.htm) · [暑期工程总结](https://jjgcb.pku.edu.cn/sylm/bmdt/cedb1c4e979d4d06a59820c7b27075bc.htm)

外文楼北侧日晷的位置采用 2026 年 10 月 15 日登记的地图点，周围环路沿用已映射的步道。校方文物档案记载汉白玉台座和近三米总高，也说明基座随庭院轴线偏转。2017 年档案记载晷针缺失，2026 年 11 月 6 日刊出的照片清楚拍到金属针贯穿倾斜的晷盘。模型按后者恢复穿针，并按照片拟合台座、莲瓣、西向碑面可辨的刻线和修剪绿篱。晷盘按北京纬度定向，针长、刻度、其余碑面及绿篱尺寸仍缺少实测。北大官网 3 月 5 日刊出的雪景补充了面向博物馆的正视角，可辨碑身两侧的常绿枝。两个季节的地面照片均未给出树干坐标。[北大燕园特写，摄影刘燕](https://www.pku.edu.cn/close-up_pku2026.html) · [地图具名点](https://www.openstreetmap.org/node/14285776653) · [北大文物档案](https://zys.pku.edu.cn/wwbh/wwxx/6bazys376.htm) · [北京日报现场图集](https://news.bjd.com.cn/2026/11/06/12019884.shtml)

## 燕南园虎皮墙与燕南路

燕南园保护研究的历史要素现状图标出东、西、南三段虎皮墙。用八处建筑中心配准图面，另四处检验点的平面均方根误差约为 4.25 米。图上三段与模型墙线的中位间距约为 2.6 至 4.3 米。模型沿用已映射墙段及为道路、入口所作的局部拟合。北段的建模依据见园墙资料，图上三处保护标记只用于核对对应的老墙。2018 年校方工程记录说明南墙参照东侧旧墙修整。完工照片可辨深灰压顶、灰褐色毛石和勾缝。[燕南园保护研究，图 2](https://whitrap.pku.edu.cn/info/1003/10681.htm) · [南墙工程记录](https://jjgcb.pku.edu.cn/gcdt/1059jjgcb62153.htm) · [南墙完工实拍](https://jjgcb.pku.edu.cn/images/content/2018-05/20180503161108721238.jpg)

2024 年 10 月北大总务部发布的燕南路改造影像可辨浅灰步道、黄色导向带、低矮石座和木条座面。模型按南墙与燕南路的相对位置铺设步道，在 29 楼对面表现这组街道家具。座位分段、材料色值、铺地横坡与盲道尺寸均为影像拟合。2026 年 1 月 11 日的 WorldView-2 底图可辅助核对道路和建筑的相对位置，此处元数据给出的分辨率为 0.5 米，标称平面精度为 8.47 米。[北大总务部现场影像](https://zwb.pku.edu.cn/zwdt/xwdt/50120zwb383579.htm) · [World Imagery 图层信息](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/10)


## 朗润园西桥和经济桥

2026 年 11 月 16 日的实地照片从西南岸拍下了西桥全侧面，可数出五孔、四座桥墩和近侧八根方头望柱。原片记录的机位距地图桥心约 14 米，相机朝向与桥心方位相差约 5°，设备给出的水平定位误差约 4.9 米。沿近侧栏柱校正透视后，可估计桥墩两侧在全桥中的相对位置。[11 月实地照片](https://www.meipian.cn/5r2oek9x)

岸边的毛石和灌木参照实地照片布置。2019 年树冠高度数据在西桥和经济桥附近的两处既有树位分别给出 16 米和 13 米。柳树形态、树干确切位置及各块岸石的位置按影像估计。[树冠高度数据](https://registry.opendata.aws/dataforgood-fb-forestsv2/)

经济桥南侧是“断桥残雪”石坊。校方文物照片能看见石坊后的两级踏步，校友年刊 PDF 第 100 页的图 10 可见起拱桥面下的石墩。桥面石板、瓶形望柱头和两端卷云形栏板参照另一侧的近照。两桥沿用地图中心线，桥下净空、桥宽、隐蔽基础与桥头的岸坡高程按照片比例拟合。[北大文物档案](https://fdcb.pku.edu.cn/yyww/wwxx/36caeacd342c40ef88013cb9eec5de99.htm) · [北大校友年刊](https://www.pku.org.cn/__local/3/50/28/6C764C278C0AEBB51AA376D0D1A_F2509985_152FB3F.pdf?e=.pdf) · [三座桥的实地照片](https://www.sohu.com/a/140816586_176400)

## 未名湖南岸慈济寺山门

海淀博物馆记载门身面阔 4.3 米、进深 3 米、高 3.9 米，记录未给出高度的测量端点。北大文物档案和南北两侧实拍可辨认石券、红墙、灰瓦屋顶、踏步与外围护栏。南面拱口可望见湖水，湖侧门额从右至左题“重修慈濟寺”。门前铺石与临湖平台相接。屋脊和踏步高程、花纹起伏、门址配准及每块铺石的位置均按照片拟合。[海淀博物馆](https://www.haidianmuseum.com/p-1077.html) · [北大文物档案](https://fdcb.pku.edu.cn/yyww/wwxx/42c4eac34a2f4b54bd050beda6d8e9b6.htm) · [2026 年 11 月 16 日南侧照片](https://www.meipian.cn/5r2oek9x) · [2021 年 6 月 18 日湖侧照片](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E4%BA%AC%E6%85%88%E6%B5%8E%E5%AF%BA%E9%81%97%E5%9D%80_2021-06-18.jpg)

北大新闻网 2026 年 11 月 24 日的图集中，隔湖和沿岸两个角度都能辨认慈济寺山门的石券与铁栏。画面可见两株向外倾的垂柳、刷白的干基、临水的长枝，以及错缝石岸上带铸铁脚的木条长椅。模型沿用已配准的岸线与根位，以门身宽度估算西柳、东柳的名义树高为 14.6 米和 13.6 米。两张长椅的位置、枝梢离水距离、铺地两端和高程均为拟合。图集标明了发布日期，未逐张注明拍摄时间。[北大新闻网《在燕园，捡起一个秋天》](https://news.pku.edu.cn/info/7921/3342031.htm) · [九月未名湖畔步行照片](https://www.oir.pku.edu.cn/gjxzzxfwpt/info/1031/1862.htm)

南侧通向山门的地图线标注为台阶。南侧步行入口落在这条线的铺装范围内，门前散石在路边和草地边分别接坡。踏步高差按当前地形拟合。[南侧台阶步道](https://www.openstreetmap.org/way/1098805616)

从湖侧拍摄的 2021 年照片中，可透过慈济寺山门看见沿坡而上的石阶和坡顶白色墓碑。北大文物档案将斯诺墓定位在正对山门的土丘上。模型沿约 9 米的地图踏步段拟合 15 级宽阶，高差约 2 米。高程、级数和坡后形态均为照片比例估计。中国人民抗日战争纪念馆实地走访的照片可辨墓碑旁的绿地与低矮石座。[山门与登坡石阶原图](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E4%BA%AC%E6%85%88%E6%B5%8E%E5%AF%BA%E9%81%97%E5%9D%80_2021-06-18.jpg) · [北大文物档案](https://fdcb.pku.edu.cn/yyww/wwxx/3b8e5521b222495a9d3d31ba6a1df58f.htm) · [抗战馆实地走访](https://peking.bjd.com.cn/content/s64d494bae4b0285efd6d9e7c.html)

五个蓝字取自湖侧原片，经分色、轮廓提取和三角化后置于门额上。重建脚本 `app/tools/bake-ciji-plaque.py` 记录原片摘要与取样窗口。[题字署名及许可](../DATA_LICENSE.md#ciji-temple-gate-inscription)

## 博雅塔西侧路口与石铺地

2019 年 1 月 12 日，ICESat-2 穿过塔西北的未名湖东路。匹配到 ATL08 地面分类的 11 个 ATL03 光子给出路面中位高程 46.03 米（EGM2008）。同轨另一个测段的 4 个回波留作复核。西侧步道边缘外还有 3 个地面回波，中位高程 46.01 米，用于拟合路口到干岸的短段。林地下其余位置缺少同等密度的地面观测。[光子行号及高程](../app/data/boya-road-survey.json) · [NASA ATL03](https://nsidc.org/data/atl03/versions/7) · [NASA ATL08](https://nsidc.org/data/atl08/versions/7)

2024 年 7 月 1 日的博雅塔航拍可见拓宽的柏油路口和临塔一侧的浅灰色乱石铺地。用塔心和两条道路配准平面后，在近俯视图与六个斜视角间匹配可见地表。铺地区域 91 个通过筛选的影像样点给出约 0.3 米的路面相对高差。模型在两者之间连续接坡。照片被树冠遮挡的边缘、逐块石形、塔基高程和土坡内部形状仍为拟合值。[公开航拍漫游](https://3d.explorerglobal.cn/model/8lypyzlm) · [北京大学校园数据集](https://doi.org/10.18170/DVN/TDWCE4)

## 钟亭山脚的乾隆御制诗碑

北大文物档案将诗碑定位在未名湖西南岸钟亭土山下，两面分别刻《种松戏题》和《土墙一首》。校方公开的正视图可辨认碑身边框与碑座云龙纹。市园林资料记载宽 227 厘米、高 110 厘米，模型依据正视图的比例将这组宽高用于碑身。碑座尺寸、碑厚和浮雕深度均按影像拟合。[北大文物档案](https://fdcb.pku.edu.cn/yyww/wwxx/e5e6d8fc280141d79db07cfe2db28485.htm) · [校方数字藏品图](https://news.pku.edu.cn/info/7921/2928451.htm) · [北京市园林绿化局](https://yllhj.beijing.gov.cn/ztxx/lhysh/st/202402/t20240205_3557574.shtml)

2021 年发布的山脚全景可见碑前菱纹铁栏、左侧石阶和坡面灌丛。模型沿地图步道拟合低段石阶，上端接回带横坡的园路。踏面、栏脚和灌木根部共用校园地形。阶数、灌木种类、诗碑精确点位和绝对高程仍待现场测量。[摄影者全景](https://www.flickr.com/photos/168761475@N07/51003992733/) · [上坡步道](https://www.openstreetmap.org/way/240825571) · [山脚小径](https://www.openstreetmap.org/way/272351551)

碑座两条主纹的圆肩参照项目原模四视图生成的 Rodin Medium 样件。沿两道浮雕取得 272 条横断面，八成高度处的纹宽约为半高处的 0.86 倍，据此拟合横断面与反光过渡。纹路的走向、原有宽度与起伏深度沿用校方图像拟合值，碑面刻文区保留风化外观。

## 静园六院西门的藤蔓与门牌

北大国际机器学习研究中心 2024 年 4 月的配图标注了静园六院。西门两侧的绿篱、沿门墩上攀并搭在瓦檐上的藤叶、向两旁垂下的淡紫花穗，以及一横一竖的两块门牌，均可由这张照片辨认。模型以既有门扇、门墩与门槛为定位基准，仅沿照片可见的短段布置植被。花穗随春季显示，枝叶数量、种植带纵深及背面枝条为视觉拟合。门牌小字未辨清。[校方原文与照片](https://cmlr.pku.edu.cn/Events/Conference/1b663e8ca8084981857d251842fb06c8.htm)
