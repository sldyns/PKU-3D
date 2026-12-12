# Data license

The campus geographic database contains information from **© OpenStreetMap contributors**, available under the [Open Data Commons Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [OpenStreetMap's copyright page](https://www.openstreetmap.org/copyright) for attribution and contributor information.

This notice applies to the OSM-derived database and the project's database modifications, including `app/data/campus.json`, its runtime representation in `app/src/data.js`, and the corresponding geographic records in generated scene assets. The editable database and the code used to produce the scene are supplied in this repository. The project's rights in these database modifications are offered under ODbL 1.0; they are not relicensed under MIT.

When redistributing the database or an adapted database, follow ODbL's attribution and share-alike requirements. When publicly using a map or render produced from it, provide the required database credit and access to the corresponding database where required by ODbL.

The [MIT License](LICENSE) covers the project's software and original documentation. It does not replace database licensing or grant rights in third-party imagery, photographs, videos, trademarks, or architectural and artistic works depicted by the model. Public availability of a source is not permission to redistribute it. See [Sources](docs/SOURCES.md) and [Licensing notes](docs/LICENSING.md).

The campus shelter raster in `app/assets/appearance/campus-shelter.png` is generated from the campus scene, including its OSM-derived architecture. Campus renders and reuse of this raster carry the database credit above.

## Geographic horizon

The regional skyline is a derived product of Copernicus GLO-90. The following notice and the obligations in Article 6 apply to onward distribution of the derived profile. [Copernicus DEM licence, WorldDEM-90 section](https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf)

produced using Copernicus WorldDEM™-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM™-90.

The campus relief field also derives from Copernicus GLO-30. [WorldDEM-30 licence and attribution](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)

produced using Copernicus WorldDEM™-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM™-30.

## Surface and sky textures

The cloud-field and surface-relief textures derive from CC0 images provided by Poly Haven. The source documents credit each photographer and material author. [CC0 licence](https://polyhaven.com/license)

### Centennial Hall carved stone

The relief texture at `app/assets/appearance/centennial-carving.png` is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). PKU-3D rectified two photographs and fitted tangent slopes and cavity shading to the carved entrance panel. The photographs are “百年讲堂” by Jucember (2011, CC BY-SA 3.0) and “北京大学百年大讲堂 2012-05-27 062601” by David290 (2012, CC BY-SA 4.0). [Jucember's original](https://commons.wikimedia.org/wiki/File:%E7%99%BE%E5%B9%B4%E8%AE%B2%E5%A0%82.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [David290's original](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E4%BA%AC%E5%A4%A7%E5%AD%A6%E7%99%BE%E5%B9%B4%E5%A4%A7%E8%AE%B2%E5%A0%82_2012-05-27_062601.jpg)

### Alumni Spring stone

The diffuse surface variation in `app/assets/appearance/alumni-spring-stone.webp` derives from N509FZ's 3 December 2023 photograph of Centennial Hall. PKU-3D projected the photographed stone onto the fitted basin, removed broad illumination, masked the rim shadow and outlet, and filled unseen areas with a sample of the same stone. The derived texture is distributed under CC BY-SA 4.0. [Original photograph](https://commons.wikimedia.org/wiki/File:Peking_University_Centennial_Hall_%2820231203122217%29.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Canopy heights

Meta and World Resources Institute (WRI), 2026. *Version 2 High Resolution Canopy Height Maps (CHMv2)*. Source imagery for CHM © 2016 Vantor. Accessed 24 November and 12 December 2026. The CHMv2 values used for the height fits and approximate crown placements in `app/data/campus-canopy.json`, `app/data/west-canopy.json` and scene instances are adapted from the CC BY 4.0 dataset. The derivation registers the raster to campus coordinates, filters continuous cover, fits heights, selects locations and quantizes the output. Geographic masks use the campus database credited above. [Source and attribution](https://registry.opendata.aws/dataforgood-fb-forestsv2/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The lettering on the Science Building No. 3 entrance, two New Sun stair plaques and the north-wing quotation stone uses Ma Shan Zheng Regular, copyright 2018 The Ma Shan Zheng Project Authors. The smaller New Sun lettering uses Noto Sans SC, copyright 2014–2021 Adobe. Both typefaces use the SIL Open Font License 1.1. [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) · [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)

## West Gate door drums

The two small carved hinge stones beside the middle passage derive from two full-resolution crops of galaygobi’s 4 June 2008 photograph of the West Gate, licensed under CC BY 2.0. The Pro reconstruction was fitted to the photographed door opening, reduced to a single shared stone mesh and shaded with the campus stone material. Attribution covers the photograph and this geometric adaptation. [Original photograph](https://commons.wikimedia.org/wiki/File:PekingUniversityPic6.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

## Ciji Temple gate inscription

The five blue glyph outlines in `app/data/ciji-plaque.json` and their rendered mesh are an adaptation of StefanTsingtauer’s “北京慈济寺遗址 2021-06-18”. The blue strokes were isolated, traced, triangulated, and placed on the lake-facing stone tablet. These outlines and their adapted mesh are licensed under CC BY-SA 4.0. [Photograph and attribution](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E4%BA%AC%E6%85%88%E6%B5%8E%E5%AF%BA%E9%81%97%E5%9D%80_2021-06-18.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Painted landscape panels on the West Gate

The two landscape fields in `app/data/west-gate-painted-scenes.json` and the corresponding coloured areas of their baked meshes adapt two separately licensed photographs. The adaptations crop and rectify the photographed panels and simplify visible colour regions into geometry.

- The panel above the passage to the right of the central sign, viewed from outside the gate, adapts *PekingUniversityPic6.jpg* by galaygobi. The panel data and its rendered adaptation are provided under CC BY 2.0. [Photograph and attribution](https://commons.wikimedia.org/wiki/File:PekingUniversityPic6.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- The panel farther right, above the lattice window, adapts *Peking University West Gate.jpg* by Harryswordsman. The panel data and its rendered adaptation are provided under CC BY-SA 4.0. [Photograph and attribution](https://commons.wikimedia.org/wiki/File:Peking_University_West_Gate.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Campus sculpture and stonework

- **Southwest Associated University memorial.** The front profile of the double plinth adapts a photograph of the Peking University replica by 如沐西风. PKU-3D cropped the image, reconstructed the plinth with Rodin, sampled horizontal sections, and fitted the resulting widths to the existing inscription shaft and site depth. The profile data and the corresponding mesh are distributed under CC BY-SA 3.0. [Photograph](https://commons.wikimedia.org/wiki/File:The_Monument_of_National_Southwestern_Associated_University,_replica_in_Peking_University.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- **Cai Yuanpei bust, earlier front relief.** The front relief adapts photographs by Charlie fong 冯成 (public domain) and Mountain on the Chinese Wikipedia (CC BY-SA 3.0). PKU-3D isolated the bust, reconstructed it with Rodin, sampled the frontal surface, and fitted it to the existing bust and pedestal. The derived relief data and its rendered geometry are distributed under CC BY-SA 3.0. [Charlie fong's photograph](https://commons.wikimedia.org/wiki/File:蔡元培雕像.JPG) · [Mountain's photograph](https://commons.wikimedia.org/wiki/File:Caiyuanpei_statue.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- **Cai Yuanpei bust, 2.0 portrait.** The main bronze surface uses a reconstruction of Feng Cheng’s (Charlie fong) public-domain photograph, fitted to the documented dimensions of Zeng Zhushao’s sculpture. The pedestal and bronze material are modeled separately. [Source photograph and dedication](https://commons.wikimedia.org/wiki/File:蔡元培雕像.JPG) · [PKU History Museum](https://www.xsg.pku.edu.cn/details/1893.html)
- **Li Dazhao bust and inscription.** Fu Tianchou sculpted the campus bronze. Xu Deheng wrote the dedication and signature on its pedestal. The model represents the lettering as stroke outlines rectified from Jin Fang’s 2022 photograph. Rights in the original sculpture, calligraphy and photography remain with their respective holders. [Jin Fang’s photograph and account](https://www.maoyouhe.com/archives/17974) · [PKU History Museum](https://www.xsg.pku.edu.cn/details/1894.html)
- **Langrun Garden and History Museum inscriptions.** The garden name stone follows the stroke outlines visible in the PKU real estate department’s site photograph. The seven raised characters and dedication at the History Museum reproduce Jiang Zemin’s lettering using the university’s October 2026 photographs as references. Rights in the inscriptions and photographs remain with their respective holders. [Langrun Garden site record](https://fdcb.pku.edu.cn/yyww/wwxx/c401274a87d745978233d89e85f1a069.htm) · [Museum account](https://www.xsg.pku.edu.cn/about.html) · [University visit photographs](https://pkunews.pku.edu.cn/info/7921/3316181.htm)
- **Museum survey geometry and texture layers.** The West Gate lions and existing scanned stonework, including the textured stone archway fragment named Liulang Wenying (柳浪闻莺), incorporate survey data from the PKU Yanyuan Digital Museum. The stone heritage workshop and the archaeology virtual simulation teaching centre produced the source scans and photographs. Third-party rights in those data and textures remain with their holders. [Museum project and credits](https://hdipp.pku.edu.cn/info/1024/1400.htm)
- **Edgar Snow memorial plinth.** PKU-3D rendered its own existing plinth from four directions for a Rodin reconstruction. Thirteen cross-sections of the result inform the outward depth of the fractured front. The visible fracture heights were fitted to the [PKU Center for Edgar Snow Studies photograph](https://ccess.pku.edu.cn/page2.34.html). The hidden profile and dimensions are estimates.
- **Weiming Lake name stone.** The return of the stone's right edge follows sections of a Rodin reconstruction based on Charlie fong 冯成's public-domain photograph. PKU-3D isolated the stone and fitted the visible edge to the inscribed face. [Photograph and public-domain dedication](https://commons.wikimedia.org/wiki/File:未名湖及石刻.jpg)
- **Xiezhi at the Law School west entrance.** The animal mesh adapts *PKULAW statue.jpg* by Harryswordsman. PKU-3D isolated the sculpture from the photograph, reconstructed it with Rodin, simplified the surface and fitted the four feet to a separately modeled stone plinth. The adapted animal mesh is distributed under CC BY-SA 4.0. [Photograph](https://commons.wikimedia.org/wiki/File:PKULAW_statue.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- **South huabiao cloud plate.** The perforated disc and stepped scroll adapt photographs by storyvillegirl (CC BY-SA 2.0) and a_verdoy (CC BY 2.0). PKU-3D reconstructed the plate, extracted its outline and openings, and fitted these to the existing shaft. The derived plate and its rendered mesh are distributed under CC BY-SA 2.0. [storyvillegirl's photograph](https://commons.wikimedia.org/wiki/File:Peking_University_1.jpg) · [a_verdoy's photograph](https://commons.wikimedia.org/wiki/File:1_Peking_University.jpg) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- **North huabiao dragon shaft.** PKU-3D used photographs by kenner116 (CC BY 2.0) and DigiPub (CC BY-SA 2.0) to reconstruct the shaft. Radial samples through the carved surface shape the continuous dragon relief on the stone. The derived samples and shaft mesh are distributed under CC BY-SA 2.0. [kenner116's photograph](https://commons.wikimedia.org/wiki/File:13_Peking_University.jpg) · [DigiPub's photograph](https://commons.wikimedia.org/wiki/File:PekingUniversitycampus3.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)

## Building and garden details

- **Balcony above the entrance of Shaoyuan Building 2.** Two photographs by Randy Rambo show the parapet and railings from below. PKU-3D cropped the balcony and used the photographs and a Rodin reconstruction to fit the openings, panel height and panel thickness. The photographs are licensed under CC BY 3.0. [First photograph](https://commons.wikimedia.org/wiki/File:SHAO_YUAN,_Beida_(North_Big),_Peking_University,_May,_2010_-_panoramio.jpg) · [Second photograph](https://commons.wikimedia.org/wiki/File:Shao_Yuan,_Building_2,_Peking_University,_May_21,_2010_-_panoramio.jpg) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- **Jin Guang Life Sciences Building roof lights.** Huangdan2060's photograph shows the three opening lower sashes in the pitched roof. PKU-3D cropped the group and used a reconstruction to fit each sash to the existing roof. [Photograph and CC0 dedication](https://commons.wikimedia.org/wiki/File:Building_of_the_College_of_Life_Sciences,_Peking_University.jpg)
- **Ginkgo beside the south huabiao.** The pierced railing and the visible lower fork of the tree adapt Jing Ge's 2018 photograph *北大的秋天*. PKU-3D isolated the stone and timber details, fitted the pierced stone bays to the terrain and shaped the visible junctions of two limbs. The adapted profiles and their corresponding geometry are distributed under CC BY-SA 4.0. [Photograph](https://commons.wikimedia.org/wiki/File:北大的秋天.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

The Weixiu Garden east-bank range uses the centre and dimensions of East Asian Buildings by Qian Shi, Jiajun Zhu, Zhengyu Liu, Haonan Guo, Mengxi Liu, Zihong Liu and Xiaoping Liu (CC BY 4.0), from Overture Maps release 2026-11-18.0 (ODbL 1.0), GERS `697abb7a-6758-4369-be56-0fcf08e520ca`. Its orientation follows OpenStreetMap contributors’ way `1150087265`. The roof and wall mesh is an original approximation. [Source dataset](https://doi.org/10.5281/zenodo.8174931) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Overture attribution](https://docs.overturemaps.org/attribution/) · [OpenStreetMap copyright](https://www.openstreetmap.org/copyright)

## Campus pedestrians and sports participants

The Ethan, Mei and Kenji meshes and their original diffuse textures come from the Microsoft Rocketbox Avatar Library. Avatar Studio converted the models to glTF. PKU-GTA prepared the visitor, classmate and athlete outfits, reduced-distance index streams and canvas daypack. PKU-3D retains the source near meshes, combines skeletal weights for its route and match animation, and packs the original diffuse texels into offline atlases. The daypack comes from the separate student asset. Its geometry, shoulder straps, fabric and hardware are included. [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox) · [Avatar Studio source revision](https://github.com/memoriesrohit/avatar-studio/tree/2fd9ec82fbe1613d40ae38aadcca3f410725f740)

The third-person student uses PKU-GTA’s Kenji-based player mesh, its fitted expression, the original jacket and trousers, and the original five-material daypack. PKU-GTA painted a likeness of Eddie Peng (彭于晏) with a generative image tool using an am730 interview still as reference, then remapped the face to the player’s UV coordinates. PKU-3D reuses the resulting face texture in its offline atlas. Credit for the reference still and the corresponding adapted imagery belongs to am730 under CC BY 3.0. [am730 interview](https://www.youtube.com/watch?v=HhA84TjBlEQ) · [Reference still and attribution](https://commons.wikimedia.org/wiki/File:Eddie_Peng_(%E5%BD%AD%E4%BA%8E%E6%99%8F)_in_October_2018.png) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

The following MIT notice covers the Rocketbox models, Avatar Studio conversions and original PKU-GTA character work. The am730 reference and its adaptation retain the attribution above.

> MIT License
>
> Copyright (c) 2020 Microsoft
>
> Copyright (c) 2026 Rohit Biradar
>
> Copyright (c) 2026 PKU-GTA contributors
>
> Copyright (c) 2026 PKU-3D contributors
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
