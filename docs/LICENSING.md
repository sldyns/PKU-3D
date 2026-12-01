# Licensing notes

| Component | License or rights boundary |
| --- | --- |
| Software and original documentation | [MIT](../LICENSE) |
| OSM-derived geographic database and project database modifications | [ODbL 1.0](../DATA_LICENSE.md), with © OpenStreetMap contributors attribution |
| Southwest Associated University memorial plinth front profile and traced inscriptions | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), adapted from a photograph by 如沐西风 |
| Procedural surface textures and original interface graphics | MIT, to the extent of the contributors' rights |
| Photographic bark textures | Poly Haven CC0. Rob Tuytel created Bark Brown 01. Dimitrios Savva photographed Bark Willow and Dario Barresi processed it. [Bark Brown 01](https://polyhaven.com/a/bark_brown_01) · [Bark Willow](https://polyhaven.com/a/bark_willow) · [License](https://polyhaven.com/license) |
| Reference photos, videos and third-party map imagery | Not covered by MIT or by the project's database license |
| Buildings, sculpture, inscriptions and marks depicted in the scene | Any underlying third-party rights remain with their holders |

The surface atlas was generated procedurally; it does not contain reference photographs. The model's editable data and generating code are supplied so that the OSM-derived database can be accessed alongside its rendered outputs.

## Southwest Associated University memorial

The front sectional profile in `app/src/lianda-stele-seat.js` is adapted from a Rodin reconstruction of 如沐西风’s photograph of the Peking University replica. The photograph was cropped to the memorial. Horizontal sections of the returned mesh supplied the relative widths of the two ledges and the waist. The project fitted those widths to the existing shaft and retained its modeled plinth depth. The adapted profile data are available under CC BY-SA 3.0. The source photograph and the generated texture are outside the published scene. The eleven-character seal-script heading and visible strokes in `app/src/lianda-inscription.js` are traced from the same photograph and distributed under the same license. [Original photograph and author](https://commons.wikimedia.org/wiki/File:The_Monument_of_National_Southwestern_Associated_University,_replica_in_Peking_University.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [Peking University monument inventory and independent photograph](https://fdcb.pku.edu.cn/yyww/wwxx/65ba81fba73d4d5ea303842a33be2925.htm)

## Cai Yuanpei bronze portrait

For the bust, the project isolated the bronze in Feng Cheng’s 1 June 2009 photograph, reconstructed its surface with Rodin, and fitted it to the recorded dimensions of Zeng Zhushao’s sculpture. The native model uses scene lighting and its own bronze material. The photographer explicitly dedicated the source photograph to the public domain. The work represents the campus sculpture by Zeng Zhushao. [Original photograph and permissions, Charlie fong (冯成)](https://commons.wikimedia.org/wiki/File:蔡元培雕像.JPG) · [PKU History Museum account of the sculpture](https://www.xsg.pku.edu.cn/details/1893.html)

## Maps and references

OSM's open database license is distinct from its [tile service policy](https://operations.osmfoundation.org/policies/tiles/), which restricts bulk downloading and offline tile packages. Esri's [content terms summary](https://goto.arcgis.com/termsofuse/viewsummary) restricts redistribution and self-hosting of its imagery. Attribution alone does not authorize either activity. Esri separately describes limited permission to derive and share vector data in [World Imagery permitted uses](https://www.arcgis.com/home/item.html?id=8e90a00a0a6845a49262e0b756f57a10); that permission is subject to its stated conditions and does not authorize distributing the imagery itself.

Field photographs and videos collected for reference stay in the development archive. The distributed site includes attributed photographic texture adaptations and existing museum survey textures, described in the [asset notices](../DATA_LICENSE.md). Each third-party source retains its own rights and terms.

## Scope of this review

This is an asset and licensing review, not a legal clearance of every modeled building or artwork. China's [Copyright Law](https://www.ncac.gov.cn/xxfb/flfg/flfg_532/202103/t20210309_50530.html) protects architectural and artistic works. Its public-place exceptions do not establish a blanket permission for every form of downloadable 3D reproduction. The project makes no claim that public-source material is automatically free of third-party rights.

For a rights concern, open an [issue](https://github.com/sldyns/PKU-3D/issues) with the affected file or building, the original source and the claimed rights.

---

软件与原创文档采用 MIT；OSM 衍生数据库采用 ODbL，地图服务另有使用规则。现场研究原片保存在开发档案中。成品里的摄影衍生纹理与既有博物馆扫描纹理见[资源署名](../DATA_LICENSE.md)。该检查没有对每座建筑、雕塑或题字作逐项法律认定，“公开来源”不等于“已获任意使用授权”。

The public site uses external links for satellite and standard maps. Downloaded provider map mosaics are excluded from the new release package.

## Optional lossless scene decoder

The optional `gzip-meshopt-attributes-v1` transport uses the unmodified meshoptimizer v1.3 decoder by Arseny Kapoulkine and contributors, under its MIT license. The local `meshopt_decoder.js` file retains the official ES-module contents and embedded WebAssembly from upstream commit `9e1f07b159d3cb777f1c67ed31fc11fd117986f4`; only the served filename suffix is adapted for JavaScript MIME handling. Its upstream license accompanies it as `meshoptimizer-LICENSE.md` in the scene asset directory and checksum-pinned asset archive. [Upstream source](https://github.com/zeux/meshoptimizer/tree/9e1f07b159d3cb777f1c67ed31fc11fd117986f4). The encoder is an offline build tool and is not shipped to the website. Geometry/database licensing is unchanged.

## Ciji Temple gate inscription

The traced lettering in `app/data/ciji-plaque.json` and its scene mesh carry the same CC BY-SA 4.0 license as StefanTsingtauer’s source photograph. The notice travels with the offline site. [Attribution and adaptations](../DATA_LICENSE.md#ciji-temple-gate-inscription) · [Original photograph](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E4%BA%AC%E6%85%88%E6%B5%8E%E5%AF%BA%E9%81%97%E5%9D%80_2021-06-18.jpg)
