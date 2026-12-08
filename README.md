<div align="center">

# PKU-3D

**Peking University in 3D**

Built with **GPT-6 Astra**. All source data and modeling references are publicly available.

**[Demo](https://sldyns.github.io/PKU-3D/)** · [中文](README.zh-CN.md) · [Releases](https://github.com/sldyns/PKU-3D/releases) · [Contributing](CONTRIBUTING.md)

[![Version](https://img.shields.io/badge/version-2.1.0-8b302c)](https://github.com/sldyns/PKU-3D/releases/tag/v2.1.0)
[![WebGL 2](https://img.shields.io/badge/rendering-WebGL%202-2f6555)](https://sldyns.github.io/PKU-3D/)

</div>

An unofficial campus visualization.

[![PKU campus overlooking Weiming Lake and Boya Pagoda](docs/media/campus.jpg)](https://sldyns.github.io/PKU-3D/)

Start beside Weiming Lake, cross the bridge to the island, or take the outdoor escalator to lunch at Nongyuan Dining Hall. PKU-3D 2.1 connects the streets, slopes and courtyards of Peking University’s Yanyuan campus in one walkable browser scene.

Watch [the campus film in landscape or portrait](https://sldyns.github.io/PKU-3D/films/), or explore Yanyuan on foot or by air in [PKU-GTA](https://sldyns.github.io/PKU-GTA/).

[Yannan Garden’s northwest approach](https://sldyns.github.io/PKU-3D/?place=838&walk=northwest-slope) · [Nongyuan escalator](https://sldyns.github.io/PKU-3D/?place=133&walk=escalator) · [Beigong Hall’s north qilin](https://sldyns.github.io/PKU-3D/?place=105&walk=north-qilin&hour=15.5) · [Board the Stone Boat](https://sldyns.github.io/PKU-3D/?place=143&walk=deck)

<table>
<tr>
<td width="50%"><img src="docs/media/west-gate.jpg" alt="West Gate"><br><b>West Gate</b></td>
<td width="50%"><img src="docs/media/courtyards.jpg" alt="Quan Zhai and surrounding courtyards"><br><b>Courtyards</b></td>
</tr>
<tr>
<td colspan="2"><img src="docs/media/evening.jpg" alt="Weiming Lake at dusk"><br><b>Weiming Lake at dusk</b></td>
</tr>
</table>

## Features

- Building search and selection, with front, side and roof views.
- 3D and plan views in the same coordinate system, with links to satellite and standard maps.
- Time of day, seasons and weather, with photographed cloud structure, lake reflections and evening windows. A westward lake bookmark shows the Beijing hills from regional elevation data.
- First-person walking, with keyboard/touch controls and automatic routes along the campus road network.
- High quality by default, with optional Medium and Low presets in the lighting panel.

Football, basketball and volleyball games run on the May Fourth sports grounds. Switch to a third-person view to walk the lakeshore, bridges and steps. Place cards link directly to the approaches, so another visitor can open the same view.

Orbiting the lake on High remains one of the more demanding views. The release notes describe the scene changes and rendering tradeoffs. [2.1 changelog](CHANGELOG.md#210) · [Rendering performance](docs/development/performance.md)

## Controls

| Input | Action |
| --- | --- |
| Left-button drag | Orbit in 3D; pan in plan view |
| Right-button drag, or `Shift` + left-button drag | Pan |
| Mouse wheel | Scroll up to zoom in, down to zoom out |
| Left click on a building or place label | Show building details |
| Arrow keys | Pan |
| `+` / `−` | Zoom in / out |
| `/` | Open building search |
| `V` while walking | Switch between first-person and third-person views |
| `Esc` | Leave walking mode or close the open panel |

On a touchscreen, drag with one finger to orbit in 3D. Tap **平移** to pan with one finger, and tap it again to return to orbit. Drag with two fingers to pan, pinch or spread to zoom, or combine both gestures. In plan view, a one-finger drag pans the map. The corner-frame button returns to the campus overview. **操作指南** opens the controls guide.

Choose **步行** in the bottom-right dock or **在附近步行** in place details for a first-person view. Move with `WASD` or arrow keys, hold `Shift` to move faster, and drag to look around. On a touchscreen, hold a directional button to walk while dragging the scene with another finger to look around. `Esc` or **退出** restores the previous view. **沿路探索** plans a route with automatic walking, pause/resume and a progress slider. Free walking follows the modeled ground. Automatic routes use the mapped roads.

A desktop browser with WebGL 2 support is recommended. The interface currently uses Chinese.

## Data

**All source data and modeling references come from public sources:** OpenStreetMap, Esri World Imagery, and publicly accessible university, department and architectural materials. Source attribution is documented in [Data sources](docs/SOURCES.md).

The model is being refined; some dimensions and architectural details are approximate.

## Development

```sh
git clone https://github.com/sldyns/PKU-3D.git
cd PKU-3D
npm ci
npm run setup
npm run build
npm run dev
```

See [Development](docs/DEVELOPMENT.md) for requirements, scene builds and the repository layout.

## Contributing

Building corrections, modeling improvements and interface fixes are welcome. For a spatial correction, include the building name, a marked scene screenshot and a public source link when available. See [Contributing](CONTRIBUTING.md) for details.

## License

[MIT](LICENSE) for software and original documentation; [ODbL 1.0](DATA_LICENSE.md) for the OSM-derived geographic database. Third-party rights remain with their holders. See [Licensing notes](docs/LICENSING.md).

## Campus film

<table>
<tr>
<td width="76%" valign="top"><a href="https://sldyns.github.io/PKU-3D/films/?play=landscape"><img src="docs/films/landscape.jpg" width="100%" alt="Willow branches framing Boya Pagoda across Weiming Lake"><br><strong>▶ Landscape · 16∶9</strong></a></td>
<td width="24%" valign="top"><a href="https://sldyns.github.io/PKU-3D/films/?play=portrait"><img src="docs/films/portrait.jpg" width="100%" alt="The West Gate of Peking University"><br><strong>▶ Portrait · 9∶16</strong></a></td>
</tr>
</table>

50 seconds at 60 fps. From the West Gate to Weiming Lake and Boya Pagoda, past the library and the two halls, then up over the May Fourth sports grounds.

## Current model status

For completed landmarks and details still awaiting measurements, see [model scope and reference gaps](docs/development/model-status.md) and [performance status](docs/development/performance.md).
