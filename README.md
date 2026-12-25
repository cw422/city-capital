# 城际富豪 · City Capital

**简体中文** | [English](README.en.md)

[在线试玩（GitHub Pages）](https://cw422.github.io/city-capital/) · [备用入口](https://city-tycoon-cn.celestialgeranium64.chatgpt.site) · [提交问题](https://github.com/cw422/city-capital/issues) · [MIT 许可证](LICENSE)

原创中文城市地产策略桌游。64 格城市环线（44 个城市、11 个省份，每省 4 城），支持 2–6 人在线房间、单人 AI、同设备多人对战。

## v3.0.2 省份版

- 扩大棋盘：11 个省份、44 座城市、4 个机遇格、4 个惊喜格、4 座车站、2 个公用事业及其他特殊格。
- 建设费用：每次升级至下一建筑级别需要支付地块原价的 100%（原为约 50%）；出售返还该级实际成本的一半，旧建筑按原实际成本计价。棋盘显示高对比度房屋数量（1–4）及金色商业中心（5）。
- 火车站组合：同一玩家持有 1、2、3、4 座未抵押站点时，每座的租金分别为 ¥25、¥50、¥100、¥200；抵押站不收租且不计入倍增。点击车站可查看阶梯和当前租金。
- 地产省份使用顶部色条标识，购买后整格显示所有者的玩家颜色；抵押使用斜纹。
- 交易协商：双方可发送协商消息、修改地产和现金报价、反复还价；仅接受最新报价才完成交易。暂时关闭窗口不取消交易，可回到棋盘或查看资产，再继续协商。
- 选择 16 种棋子之一，可在大厅和对局中更换，避免同房间重复。
- 手机视图：全图/放大、滑动、定位、快捷操作、地块详情弹窗。
- 手动托管：电脑代替玩家完成掷骰、购买、竞价、交易回应、建设及债务处理，可随时取消。

**升级说明：** v2 房间/本地存档与新棋盘不兼容，需要重新开局。前后端使用版本标记防止错配。

## 快速开始

需要 **Node.js 22 或更新版本**，不需要安装 npm 依赖。

```bash
npm start
```

浏览器访问 http://localhost:3000 。在局域网内，朋友可以通过运行服务器的设备 IP 与 3000 端口访问同一站点。创建在线房间并分享邀请码即可对战。

```bash
npm test
```

运行规则和联机接口自动化测试。可使用 PORT、HOST、DATA_DIR 环境变量配置 Node 的监听地址、端口与房间数据目录。默认数据目录是 `.runtime/`。

## 项目结构

- `public/`：原生 HTML、CSS、浏览器 ES modules；棋盘、房间大厅、动画、交易、资产和聊天 UI。
- `src/engine.mjs`：共享游戏规则、64 格地图、拍卖、抵押、交易、债务处理、AI。
- `src/api.mjs`：联机房间 API，凭证验证、房间版本并发校验、服务器计算骰子与动作。
- `server.mjs`：独立 Node HTTP 服务器，房间记录持久化到本地 JSON。
- `src/worker.mjs`、`drizzle/`、`scripts/build.mjs`：Cloudflare Worker / D1 部署适配。
- `test/`：自动化测试。

## 开源发布

项目采用 MIT 许可证，你可以修改、再发布和部署。项目代码不依赖 Richup.io 的源码、素材或品牌。

将源码压缩包解压到一个新目录。可在 GitHub 创建自己的空仓库，随后：

```bash
git init
git add .
git commit -m "Initial City Capital release"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/city-capital.git
git push -u origin main
```

运行时房间数据和环境变量不应提交。请保留许可证。

## 公网部署

### 通用 Node 服务器
在有 Node 22+ 的服务器运行 `npm start`，通过 HTTPS 反向代理对外提供访问。多人模式需要常驻服务端。静态文件托管（例如纯 GitHub Pages）只能承载静态资源，并不能提供持久的在线房间 API。

Node 适配器默认是单进程部署；不要让多个独立进程同时写同一 JSON 文件目录。公开大规模部署前，应配置反向代理、访问速率限制、房间清理策略与备份。

### GitHub Pages 网页部署

游戏前端支持通过 GitHub Pages 发布。仓库管理员需在 Settings → Pages 中将 Source 设为 GitHub Actions，然后运行 Deploy GitHub Pages 工作流。

发布后，项目页地址为 `https://cw422.github.io/city-capital/`。前端通过 HTTPS 连接已部署联机 API，邀请链接保留 GitHub Pages 项目路径。单机和本地模式无需后端。

使用 `npm run build:pages` 构建静态文件（输出 `pages-build/`）。自行部署其他后台时，可设置 `CITY_CAPITAL_API` 为后台 HTTPS origin，并在 Worker 中通过 `PAGES_ORIGIN` 环境变量允许对应前端 origin。

### Cloudflare Workers + D1
执行 `npm run build`，生成 `dist/server/index.js`。创建自己的 D1 数据库、应用 `drizzle/0000_rooms.sql`，将 D1 绑定为 `DB`。使用支持 Workers 的部署工具发布该入口（示例配置见 `wrangler.example.toml`，需替换数据库 ID 后使用）。 
Worker 将 Web 界面与共享引擎打包为独立 ES module，无需静态资源外部依赖。

## 联机协议与当前限制

客户端以约 1.1 秒间隔同步房间状态。房间凭证在客户端和服务器保存，不广播给其他玩家；服务器检验玩家身份及动作合法性，以版本号防止竞态覆盖。AI 与手动托管在房间至少有一个客户端同步时推进；所有客户端离线时暂停，重新连接后继续。

此版本适合好友私房和原型部署，不是正式的大规模公共匹配平台：尚无账号系统、公共房间列表、断线自动托管、旁观模式、断线超时踢人、聊天审核以及大规模压力测试。 Node 本地数据需妥善保护，勿公开运行时目录。房间邀请码与会话凭证应仅由相应玩家持有。

## 后续开发方向

- 持续优化移动端体验、动画和交互测试。
- 公共房间、自动匹配与旁观模式。
- 自动断线/超时托管与 AI 策略改进。
- 多地图支持、房间设置及游戏平衡。
- 服务器限流、房间生命周期管理和压力测试。

欢迎通过 Issue 报告问题、讨论玩法或提交 Pull Request。

## 许可证

MIT。见 LICENSE。
