# Sources

[中文](SOURCES.zh-CN.md)

**All source data and modeling references used by PKU-3D come from publicly available sources.** The scene also includes approximate modeling decisions and spatial corrections made during development. Public access to a source does not make it public domain.

| Source | Use | Rights |
| --- | --- | --- |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Building footprints, roads, water and place records | © OpenStreetMap contributors; [ODbL 1.0](../DATA_LICENSE.md) |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) | Aerial reference for layout and roof outlines | Esri and imagery providers; separate service and content terms apply |
| [Public university information](https://www.pku.edu.cn/visit.html), department websites and architectural publications | Building names, appearance and spatial checks | Rights remain with the respective authors and publishers |
| Poly Haven | [Partly cloudy sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal and Jarod Guest, [overcast sky](https://polyhaven.com/a/kloofendal_overcast_puresky) by Greg Zaal, [plaster](https://polyhaven.com/a/grey_plaster) and [concrete](https://polyhaven.com/a/concrete_floor_02) by Rob Tuytel, [wood grain](https://polyhaven.com/a/wood_table_001) by Dimitrios Savva and Rico Cilliers | [CC0](https://polyhaven.com/license) |
| [Copernicus DEM GLO-90](https://doi.org/10.5270/ESA-c5d3d65) | Directional ridgelines, terrain distance and slope from the campus coordinate origin. The six point rasters cover 39–41° N and 115–118° E. | [Source credit and terms](../DATA_LICENSE.md#geographic-horizon) |
| Project-generated materials | Procedural surface textures, signs, interface graphics and scene renders | Original project work; see [Licensing notes](LICENSING.md) |

Reference photographs, videos and research collections remain outside the source repository and release package. README images are renders of this project, not copies of reference photographs. No university crest is used in the interface.

Some heights, dimensions, concealed elevations and fine details are approximations. The scene is not a surveyed building model. For corrections, include a building name, marked screenshot and public source link in an [issue](https://github.com/sldyns/PKU-3D/issues/new/choose).

The published website links to satellite and standard maps on provider websites. Downloaded map mosaics are excluded from the source repository and release assets.

The interface uses the project-specific Ink Swallow mark, created with image generation from an abstract swallow and orbit concept.

The weather lighting uses two photographed skies as cloud structure. The surface scans supply grain and relief while the campus model supplies the colors. The regional ridges use four observer heights, Earth curvature and surface intersections between 4 and 100 km. The West Gate paving pattern, room lighting and weather are visual approximations.

The campus shelter texture is derived from static architectural surfaces in the prepared PKU-3D scene. Its two-metre grid stores the modeled overhead surface height and the fraction of diffuse skylight visible at ground level and at 12 m. The renderer uses it for sheltered stone, masonry and precipitation under eaves. Courtyard lighting and weather are approximations based on the model. The authoring tool is `app/tools/bake-campus-shelter.cjs`.

## Campus groves and the lake

The mature grove layout uses Meta and WRI's 2026 CHMv2 canopy height estimates. The satellite imagery covering campus dates to 1 October 2019. The derivation samples the campus metre frame on a 2 m grid, fits existing approximate trees and places crown groups in continuous tall cover. Heights are stored in quarter metres. Individual trunks and species are approximate. Placement excludes mapped structures, routes, playing fields, the central Jingyuan lawn and the island bridge channel. [Dataset and licence](https://registry.opendata.aws/dataforgood-fb-forestsv2/) · [Method](https://arxiv.org/abs/2603.06382)

Public campus imagery and aerial footage informed checks of the lake outline, the island groves and the tree line below Boya Pagoda. The lakeside camera looks across Weiming Lake from its mapped north-bank path. The primary ripple spectrum varies with upwind open-water distance around the mapped island. Wind and water colour are simulated. [PKU campus guide](https://www.pku.edu.cn/visit.html) · [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) · [Aerial lake view](https://www.youtube.com/watch?v=HEXhNWX_B_k&t=108s) · [Pagoda from the bank](https://www.youtube.com/watch?v=phPLwla1cx4&t=117s)

## Campus roads, crowns and facades

The university reported rebuilding the pedestrian corridor between the Wusi sports field and the Remote Sensing Building. The model fits paving and interrupted curbs to the mapped sections of Lijiao West Road and Erjiao West Road. The fit preserves mapped crossings and entrances. The two-metre-wide map representations of outdoor stairs carry no surveyed tread counts. Their fitted surfaces follow the existing model elevations. [University road works](https://news.pku.edu.cn/info/7881/891231.htm) · [General Affairs Department](https://zwb.pku.edu.cn/zwdt/xwdt/50120zwb373250.htm)

University photographs show pendulous willows along Weiming Lake. Seven existing crown groups represent this form. The registered CHMv2 height field also supports local crown widths and directions at 78 existing deciduous groups. Only three have a closed trace on all 32 bearings. The remaining 75 have consistent canopy edges on opposite sides of a continuous grove and receive a single transverse width fit. Individual trunks and species remain approximate. [University lake photographs](https://www.gsm.pku.edu.cn/accounting/pdf/2020-03.pdf) · [CHMv2 data](https://registry.opendata.aws/dataforgood-fb-forestsv2/)

Of the 332 building records, 325 have a distinct pickable representation. This includes a small unverified feature represented by its ground outline. Seven superseded footprints refer to their corresponding main buildings. For each footprint, the model checks the interior of its roof against the registered World Imagery export. Of 127 accepted samples, 86 apply to an identified roof material. Original building photographs inform 17 local finish palettes and ten buildings' sash, eave or entrance profiles. The small directional texture for windows is calculated from the campus geometry, its opaque wall surface colours and its modelled tree crowns. [Building evidence](development/campus-details.md) · [University heritage building record](https://fdcb.pku.edu.cn/yyww/wwxx/ff0e65a44821407caf0ef873f57c7163.htm) · [Wall and railing evidence](development/perimeter.md)

## Campus relief and lake vegetation

The conservation plan describes the former riverbed in the northwest at 44.50–45.50 m and the southeastern terrace at 48.60–50.56 m. Bi Qiong’s historical study of Langrun Garden locates the 46 m contour on the lake district’s southern edge. Two 30 m Copernicus DSM tiles contribute 1,296 filtered open-ground samples to the regional fit. Weiming Lake has a nominal model elevation of 45 m. Individual hill heights, foundation aprons and embankment dimensions remain estimates. [Campus conservation plan](https://zys.pku.edu.cn/web_zys/htmlsub/h30.html) · [Langrun Garden study and map](https://ccj.pku.edu.cn/Article/DownLoad?id=271012924&type=ArticleFile) · [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)

The university documents the pavilion mound, Boya Pagoda’s high ground and the slope at Linhuxuan. The mapped promontory frames the paved landing visible in the third aerial episode. A university photograph resolves the open stepped lattice below the bell pavilion beams. [Bell pavilion](https://fdcb.pku.edu.cn/yyww/wwxx/a2eee7429a1a414980df8cbd041a6196.htm) · [Boya Pagoda](https://fdcb.pku.edu.cn/yyww/wwxx/0322a24e16a748928a26e260ff721b76.htm) · [Linhuxuan](https://fdcb.pku.edu.cn/yyww/wwxx/d62e3420935d45dc98ed70558ee302f8.htm) · [Temple landing at 1 min 25 s](https://www.youtube.com/watch?v=phPLwla1cx4&t=85s)

Documented species include willows on the northwest bank, ginkgo on the northeast bank, maple on the eastern island and ash by the stone boat. Existing mapped and fitted crowns represent these groups. Individual tree identities remain approximate. Publication dates describe the sources. [University field account](https://news.pku.edu.cn/info/2991/270501.htm) · [October campus gallery](https://photo.pku.edu.cn/detail/277.html) · [November ginkgo footage](https://www.bjnews.com.cn/detail/1793952886129545.html) · [November lake and tower footage](https://www.bjnews.com.cn/detail/1794225439129814.html) · [November university photographs](https://www.bjnews.com.cn/detail/1794719271019784.html)

The university’s 17 November 2026 photograph by Huang Zhe shows a dark green, hanging willow crown beside russet and ochre trees across the water. The autumn willow shader keeps the underlying green and adds yellow toward a fraction of the sprays. The 13 November photograph frames deciduous foliage against a painted eave. Photographic colour also reflects lighting and camera processing. [Peking University photographic front pages](https://www.pku.edu.cn/close-up_pku2026.html)

The World Imagery record at the centre of the campus export identifies Vantor Vivid Advanced imagery from WV02 on 11 January 2026. It lists 0.5 m source resolution and 8.47 m horizontal accuracy. That query describes the centre sample. [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)

On 23 October 2026 the campus services team led a walk from the Leo KoGuan Building past the south shore of Weiming Lake to the flower border at the west side gate. The photographs show low willow branches, a path curb and layered planting. The university identifies the route and leaves the individual camera positions unspecified. [University field account](https://news.pku.edu.cn/info/7921/3324241.htm)

## Science Building No. 3 east entrance

The School of Earth and Space Sciences held its opening ceremony on the east forecourt on 4 November 2026. Frontal photographs show a recessed stone fascia above the three portals, a round emblem and gold lettering. Their proportions are fitted to the existing central clear span. The lettering uses Ma Shan Zheng as a typographic approximation. The inner emblem artwork remains unresolved. The red carpet belonged to the ceremony. June and August photographs taken before the ceremony show pale treads and a darker stone inset. The paving extent is fitted to the porch and mapped approach. [University photographs](https://news.pku.edu.cn/info/7921/3325621.htm) · [Ma Shan Zheng font](https://github.com/google/fonts/tree/main/ofl/mashanzheng) · [June entrance photographs](https://sess.pku.edu.cn/info/1033/31531.htm) · [August entrance photographs](https://sess.pku.edu.cn/info/1033/32161.htm)

## Western Style Flat Bridge, north side of the lake island

The university describes a bridge just over seven metres long, with grey and off-white feldspathic quartz sandstone and five openings. Its photograph shows a lobed stone lintel with shallow scrolls, coursed piers and exposed stones where the bridge meets the banks. The model fits these profiles to the existing deck and approaches. Carving depth, bank heights and individual stone positions are approximate. The registry entry was published in 2017 and gives no capture date for the photograph. [University heritage record](https://fdcb.pku.edu.cn/yyww/wwxx/4b711084e58d45b2a986f907a9f24fdc.htm) · [Original photograph](https://fdcb.pku.edu.cn/images/2025-08/cce417009f144e8d841109fde2809d6f.jpg)

The photographer 白山黑水翁 describes entering the east gate on the morning of 16 November 2026. The sequence identifies the island bridge, stone banks, lakeside path and Stone Boat. It guides the grey irregular paving along about 30 metres of the mapped eastern island path beside the boat. The centreline and width follow the map. Individual stones and camera positions are approximate. [16 November field photographs and videos](https://www.meipian.cn/5r2oek9x)

### Island path margins

The November 16 walk shows a wooded, rocky slope on the inland side of the paving and lower woody shrubs and grass toward the lake. The sequence covers both directions of travel and includes the Stone Boat. The local verge uses these observed growth forms, a feathered woodland floor, partly exposed rock ledges and a deciduous crown leaning across the path. The existing crown represents the group. The precise trunk position, lean, rock profiles, understory species and density are estimates. The mapped path and the boarding apron remain open. [Field photographs 20–25](https://www.meipian.cn/5r2oek9x)
