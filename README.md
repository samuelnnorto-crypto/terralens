# TerraLens · Cold Springs

[Live demo](https://samuelnnorto-crypto.github.io/terralens/) · [中文说明](#中文说明)

Where did greenness change between 7 and 23 July 2016? Switch between NDVI layers, drag the swipe control and draw a rectangle on the map. One click inspects a pixel. **Full extent** returns to the whole grid. The CSV uses the selected region and exports valid pairs only. PNG exports the full current raster without the selection.

### Reproduce the scene

From the [Earth Lab archive](https://ndownloader.figshare.com/files/10960109), read the two Landsat 8 Collection 1 surface reflectance crops for path 034 row 032. Run `python prepare.py cold-springs-fire.zip > landsat.json` with NumPy, Pillow and TIFF support in a UTF-8 shell. The conversion checks alignment (246 × 177 cells, 30 m, EPSG:32613, corner 455655 E / 4428465 N). It keeps only pixel_qa = 322 and radsat_qa = 0 with nonnegative bands and a positive sum. This deliberately conservative rule is specific to the teaching archive.

NDVI = (B5 − B4) / (B5 + B4). Change is later minus earlier. With both dates valid, mean NDVI moves from 0.594833 to 0.580923 over 34,524 cells. At a drop of 0.20 or more, 1,225 cells cover 110.25 ha. Hatched cells are excluded. Vegetation change alone cannot establish burn severity or cause. The palette saturates at the legend endpoints. Histogram tails include values outside ±1.

### Use another grid

Download the example under **Open grid**. The JSON object contains positive integer width and height, metres per square pixel edge in `metres`, and four row-major arrays `aRed`, `aNir`, `bRed`, `bNir`. Start at the northwest corner. Use aligned, calibrated bands with the same scale and no additive offset. Mark invalid cells as −1. Cloud masking and co-registration are your responsibility. Maximum 500,000 cells and 2,048 per side. The browser reads normalized JSON, not raw GeoTIFFs.

![Desktop preview](docs/preview.png)

### Run and verify

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/). Run `node tests/core.mjs` with Node 20 or newer. No install step for the web app. Inputs stay in browser memory and are discarded on refresh.

Independent portfolio study developed and tested with Codex assistance. Inter and IBM Plex Mono are bundled under the OFL. See the license files in `fonts/`.

## 中文说明

[打开在线演示](https://samuelnnorto-crypto.github.io/terralens/)

在两幅真实 Landsat 8 影像间滑动，圈选区域或点击单个像元，调节植被指数下降阈值。CSV 导出选区有效像元，PNG 导出整幅当前图层。数据来自 2016 年 7 月 7 日和 23 日美国科罗拉多州的同一片区域。

指数采用（近红外−红光）/（近红外＋红光）。仅保留两个时相都通过质量筛选的像元，斜纹代表掩膜。默认阈值 0.20 下有 1,225 个像元达到下降阈值，合计 110.25 公顷。不能据此认定受灾面积或变化原因。

打开 Open grid 下载示例格式。自备数据需先完成空间配准、反射率校正和云掩膜，按从左上角开始的行序导入四组波段数组，缺失值用 −1 表示。浏览器只读取规范化的 JSON。

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地页面](http://127.0.0.1:8000/)。使用 Node 20 或更新版本运行 `node tests/core.mjs`。输入仅在浏览器内处理，刷新后清空。个人作品由 Codex 辅助开发和测试。字体许可见 fonts 目录。

### Data credits / 数据来源

Landsat imagery courtesy of the U.S. Geological Survey. Cropped data via [Earth Lab, University of Colorado Boulder](https://github.com/earthlab/earthpy/blob/main/docs/earthpy-data-subsets.rst), [EarthPy dataset index](https://github.com/earthlab/earthpy/blob/v0.9.4/earthpy/io.py), cold-springs-fire. Only the filtered red and near-infrared samples are included. [USGS NDVI method](https://www.usgs.gov/landsat-missions/landsat-normalized-difference-vegetation-index).

