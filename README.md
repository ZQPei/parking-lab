# 泊车练习场

[在线试玩](https://zqlab.top/game/parking-lab/) · [选择车型](https://board.zqlab.top/parking-lab/?garage=1) · [返回桌游小馆](https://board.zqlab.top/)

由 [游戏目录](https://github.com/ZQPei/game) 的 Deploy game catalog 工作流发布。更新本仓库的 main 分支后，重新运行目录工作流即可上线。

在本目录运行 `python3 serve.py`，在浏览器访问 <http://127.0.0.1:4173/>。按 Ctrl+C 可停止前台服务。也可以指定端口，如 `python3 serve.py 8080`。Three.js r170 随项目提供（许可见 vendor/LICENSE），运行时不依赖外网。

## 玩法

将所选车辆完全停进目标车位，朝向偏差不超过 6°，静止 0.56 秒。默认没有参考路线、预测轨迹和数字对齐提示。

- **教学模式**覆盖倒车入库、侧方停车和斜列停车。先看「图解」或「看演示」，再跟随七步提示。先按 W 向前开，右镜里蓝桶到中央附近时停下。接着按 S 直退，橙桶移动到刚才蓝桶的位置时向右打满。跟随实时镜像观察库线、后车和路沿，学习回正或反打。默认开启分步停车，到点先松开行驶键，再调整方向。可关闭分步停车，自行判断时机。
- **自由练习**可选车型、车位宽度和邻车停法。标准练习车还可调车宽。用「换个起点」改变距离和横向位置，按 R 可在相同位置重来。没有分步停车，不限时，不计排名。
- **关卡挑战**有十二关，可以任选或按顺序通关。前九关目标是 08 号位。第 7、9 关有后方来车，首次移动后红车开始通过。保持原车道并让行，等它通过再转向。任何碰撞都会结束本次挑战。禁用辅助线、分步停车、演示和撤回。

### 开放路线

| 关卡 | 出发点 | 目标 |
| --- | --- | --- |
| 10 进场找车位 | 露天停车场入口 | 在两条车道中寻找空位，五个空位任选其一 |
| 11 公路入地库 | 地面公路 | 从蓝色 P 牌处右转，沿坡道下至 B1，停到 B1-11 |
| 12 绕行寻位 | 地面公路 | 进入 B1 后绕过中央隔离带，停进第二条车道旁的 B1-23 |

开放路线可正向或倒车入位。小地图上黄色是本车，绿色是附近空位或指定目标。第三人称和俯视采用剖视效果，驾驶座视角可看到地下车库的顶棚。驶入其他空位可以再开出来，驶到正确车位停稳才会结束。

每关从首次移动计时，到满足停车条件停止。浏览器切后台、打开菜单也会计时。每关按车型分别保存最快的 10 次零碰撞通关，相同成绩先完成者在前。可更换车手名。记录保存在当前浏览器和网址的 localStorage 中。更换浏览器、域名或端口会使用另一份记录。清除站点数据会丢失记录。

## 车型与尺寸参考

点击场地上方的「换车」或按 G，可在教学、自由练习和关卡挑战中选车。点击卡片查看长宽高和轴距，再点「使用这辆车」从当前场景的起点重新出发。浏览器会记住上次用车。标准练习车保留原来各关的宽度和排行榜。品牌车型采用各自的车宽，成绩按车型和关卡分别保存。

下表的长宽高和轴距以毫米为单位，宽度不含后视镜。车型名称链接到参考版本的厂商资料，不同市场、年款和配置可能有差异。

| 参考车型 | 长 × 宽 × 高 | 轴距 |
| --- | --- | --- |
| 标准练习车 | 4440 × 1860 × 1410 | 2650 |
| [本田 Jazz](https://www.honda.co.uk/cars/new/jazz-hybrid/specifications.html) | 4089 × 1694 × 1526 | 2517 |
| [大众高尔夫](https://www.volkswagen.co.uk/en/new/golf/golf-dimensions.html) | 4282 × 1789 × 1483 | 2620 |
| [宝马 3 系](https://www.bmw.co.uk/content/bmw/marketGB/bmw_co_uk/en/all-models/3-series/saloon/bmw-3-series-saloon-technical-data.html) | 4765 × 1850 × 1455 | 2860 |
| [丰田 RAV4](https://media.toyota.co.uk/wp-content/uploads/sites/5/2021/03/1611678326210126MRAV4TechSpec.pdf#page=2) | 4600 × 1855 × 1685 | 2690 |
| [特斯拉 Model 3](https://www.tesla.com/ownersmanual/model3/zh_tw/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html) | 4720 × 1850 × 1440 | 2875 |
| [丰田埃尔法](https://www.toyota.com.my/content/dam/malaysia/model-brochures/brochures/alphard-and-vellfire/november-2026/vellfire-alphard-e-brochure.pdf) | 5010 × 1850 × 1950 | 3000 |
| [奔驰 AMG G 63](https://www.mercedes-benz.com.hk/en/passengercars/models/suv/g-class/amg.html)（[车宽和轴距换算](https://media.mbusa.com/news/2025-mercedes-amg-g-63-quick-reference-guide)） | 4873 × 1984 × 1976 | 2890 |
| [理想 L9](https://ir.lixiang.com/static-files/14e38a9f-8f95-429f-b385-f0696b69620f#page=5) | 5218 × 1998 × 1800 | 3105 |
| [马自达 MX-5](https://www.mazda.com.au/4a8dfe/globalassets/brochures/mx-5-digital-brochure.pdf#page=12) | 3915 × 1735 × 1230 | 2310 |
| [保时捷 911 Carrera](https://newsroom.porsche.com/dam/jcr%3A11fe5f1d-78a9-4b2f-8fe5-590255ba2379/pag-911-carrera-es.pdf#page=3) | 4542 × 1852 × 1302 | 2450 |
| [宝马 M4](https://www.bmw.co.uk/en/all-models/m-models/bmw-4-series-m-models/bmw-m4-coupe-technical-data.html) | 4801 × 1887 × 1398 | 2857 |

车辆外形为游戏自行建模，座舱共用简化仪表布局，驾驶视点、后视镜和车头会随车型调整。车轮半径、视点高度和部分前后悬为近似值。所有车型使用相同的最大前轮转角，游戏按轴距计算转弯半径。长车侧方停车时，前方邻车的位置会随车长略微调整。教学锥桶和转向时机仅供游戏练习。

## 操作

- 按住 A / D 或左右箭头转向，松开保持转角。转回中点时短暂停留，松手即可回正，继续按住可以反打。分步教学中要求回正时会停在正中。拖动方向盘后靠近中点松手也会吸附回正。随时可以点方向盘或按 C 一键回正。
- 按住 W / S 或上下箭头前进、倒车，松开减速。空格立即刹车。自由练习和挑战可按 Shift 切换慢行。
- R 重来。教学和自由练习中，Z 撤回最近一次移动并保留碰撞记录。辅助线开关可显示绿色参考路线、黄色车角轨迹和对齐提示。
- 在右下角或用 1、2、3 切换俯视、驾驶座和第三人称。驾驶座中 Q / E 放大左右外后视镜，B 回头看，再按相同按键返回。车内后视镜和中控屏均显示实时镜像。按 M 切换倒车影像小窗，点击小窗画面可放大或缩小，顶部可以切换左右镜与倒车影像。教学默认打开小窗，其他模式可点「看镜」打开。
- 第一、第三人称可拖动环顾，第三人称支持滚轮缩放。按 V 或双击场景恢复默认镜头。三维模式需要 WebGL 2，不支持时会切换为二维俯视。

## 实现和验证

`physics.mjs` 使用以后轴中点为基准的低速自行车模型。标准练习车车长 4.44 米、轴距 2.65 米，后轴中心最小转弯半径为 3.70 米。碰撞检测使用车身矩形，不含后视镜。镜头、锥桶位置、角度与车辆参数都针对本模拟场景，未模拟真实轮胎动力学。

`vehicles.mjs` 保存车型参数，`bodywork.mjs` 生成不同车身与车轮，`previews/` 保存同一批模型的预览图。`practice.mjs` 处理行驶、教学节点与提示。`lesson-diagrams.mjs` 根据同一条几何路线生成四步图解。`challenges.mjs` 定义关卡与本机排行榜。`routes.mjs` 定义开放路线的布局和任务，`district.mjs` 生成道路、下坡和车库，`floor.mjs` 绘制地坪和小地图。`app.mjs` 连接输入、计时和界面。`render3d.mjs` 管理相机和渲染，`environment.mjs`、`model.mjs` 与 `cockpit.mjs` 分别生成场地、车辆和座舱。`paint.mjs` 绘制地面纹理、辅助线并提供二维兼容模式。

用 Node.js 运行 `node --test *.test.mjs` 检查十二款车型、三种教学、自由练习、转向回正、十二关可达性、动态碰撞和排行榜。
