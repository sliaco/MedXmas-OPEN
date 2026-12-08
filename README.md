# MedXmas-OPEN

把这一年的医学知识挂上圣诞树。MedXmas 是一个医学生主题的互动网页：选教材、玩八幕小剧场、生成趣味人格与 3D 教材圣诞树，再保存海报。

> 原作与作者署名：小红书 / GitHub **@SLIACO**

## 在线体验

**[打开 MedXmas-OPEN 网页演示](https://sliaco.github.io/MedXmas-OPEN/)**（GitHub Pages）

首次部署后，GitHub Actions 会自动构建并发布 `main` 分支的更新。若链接暂时显示 404，请稍等部署完成，并确认仓库的 Pages 来源设置为 **GitHub Actions**。

## 功能

- 移动端优先的医学教材书库，可搜索、筛选、收藏与自由加购。
- 八幕情境问答；人格结果带轻随机，仅供娱乐。
- Three.js 3D 教材圣诞树、可旋转场景、雪花与灯光互动。
- 静态 PNG 海报与浏览器端 MP4 导出；视频使用本地合成的原创铃声音型。
- 自定义教材封面存储在本机浏览器，不上传到服务器。
- 可部署为 Cloudflare Pages 静态站点，无需后端。

书库中的书名及部分书目信息带有来源链接供核对；它们不构成任何出版社背书。页数和版本请以具体教材版权页及官方资料为准。人格报告是圣诞娱乐内容，不是心理测评或医学建议。

## 本地运行

需要 Node.js 20.19+ 或 22.12+。

```bash
npm ci
npm run dev
```

生产构建及检查：

```bash
npm test
npm run build
npm run preview
```

构建结果写入 `dist/`。

## 配置站点地址

复制 `.env.example` 为 `.env.local`，将地址改为实际部署的 HTTPS URL：

```dotenv
VITE_SITE_URL=https://your-site.example
```

不要把密钥放进 `VITE_*` 环境变量；这类变量会进入浏览器构建产物。

## Cloudflare Pages 部署

连接 GitHub 仓库后使用以下设置：

- Build command：`npm ci && npm run build`
- Build output directory：`dist`
- Environment variable：`VITE_SITE_URL`，设为正式站点 URL

项目包含 `public/_redirects`，可用于 Pages 的单页路由回退。

## 隐私

项目没有自带账号系统或后端数据收集。答题、选书与自定义教材保存在浏览器的本地存储或 IndexedDB；用户选取的自定义封面不会自动上传。分享、保存海报或系统原生分享由用户主动触发，具体行为受浏览器或承载平台控制。

## 素材与许可证

仓库中的教材封面为程序生成的示意图，没有再分发受版权保护的出版社或豆瓣封面。用户可以在本地自行上传封面。字体和代码依赖的许可信息见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

项目代码按 [MIT License](LICENSE) 发布。你可以使用、修改、再发布，也可用于商业项目；分发时须保留版权与许可证声明，并注明原作：**小红书 / GitHub @SLIACO**。第三方组件、字体和素材仍适用其各自许可证。

## 贡献

欢迎提交修复与改进，详见 [`CONTRIBUTING.md`](CONTRIBUTING.md)。安全问题请看 [`SECURITY.md`](SECURITY.md)。
