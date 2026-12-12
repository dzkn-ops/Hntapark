# HentaiPark 第三方站点插件

## 安装目目小说

在 HentaiPark 打开「我的 → 站点 → 添加站点」，粘贴以下仓库地址，点击「预览」，选择「目目小说」，核对域名后安装并启用。

```text
https://raw.githubusercontent.com/enenZs/HentaiPark-Sources/main/index.json
```

也可以直接添加 [mumu.js 脚本直链](https://raw.githubusercontent.com/enenZs/HentaiPark-Sources/main/mumu.js)。推荐使用仓库地址，客户端可根据索引中的 SHA-256 校验脚本。

## 功能与限制

- 版本 `0.1.4`，使用 [HentaiPark 插件协议](https://github.com/twobirdsfly/Hentai-Park/blob/main/docs/SOURCE_API.md) API v2。
- 推荐、书库和搜索结果的标题只显示书名。支持作者行的客户端在下方显示「作者：作者名 · 53.73 万字」。没有作者时，字数放在简介前。推荐只补充同页已有的信息，不逐本请求详情。
- 列表与详情的总字数以万为单位，四舍五入至最多两位小数，不足一万时显示原字数。
- 列表作者字段包含字数，可能影响按作者精确匹配的屏蔽规则。详情页保留原始作者名并单独显示字数。
- 支持首页推荐、分类和连载状态筛选、按人气或字数等排序、关键词搜索、目录去重和章节内分页合并。
- 站点使用手机 UA 和 GBK 编码，插件已内置相应设置。若返回 404，请检查是否在站点设置中覆盖了桌面 UA。
- 如遇滑块验证，请在应用内选择「去确认」，按原站提示手动完成后返回重试。无需向他人提供 Cookie 或账号信息。
- 长篇小说首次加载完整目录可能较慢。尚未识别的图片字以 `□` 标示。

这是独立维护的第三方插件，不属于 HentaiPark 官方仓库。仓库不存储小说正文或用户会话。
