# FastGPT Figma Plugin

通过 Figma REST API 将设计文件信息接入 FastGPT，适合设计评审、素材入库和协作通知工作流。

## 工具

- `getFile`：按 file key 读取设计文件元数据和文档树，可设置 `depth` 限制深度。
- `getComponents`：读取文件发布的组件元数据。
- `listComments`：读取文件评论和讨论线程。
- `exportImages`：为一个或多个 node ID 创建 PNG、JPG、SVG 或 PDF 临时导出链接。

`fileKey` 是 Figma 文件 URL 中 `/design/<fileKey>/`（旧 URL 中 `/file/<fileKey>/`）的部分，不是完整 URL。导出接口返回 Figma 临时 URL，不会下载并持久化文件。

## Secrets

在 FastGPT 中配置：

- `accessToken`：必填 Figma Personal Access Token，作为 secret 保存，并只通过 `X-Figma-Token` 请求头发送。
- `baseUrl`：可选，默认为 `https://api.figma.com`；安全原因只允许填写这个 HTTPS origin，不接受其他主机、路径、query string、fragment 或 token。

不要把 token 写入输入、README、测试快照或 Git。插件不调用 shell、不创建本地进程，也不会把 token 放进 URL 或输出。

## 开发与验证

```bash
pnpm install --ignore-workspace
pnpm run type-check
pnpm test
pnpm build
pnpm check
pnpm run pack
```

测试使用 mock `fetch` 覆盖请求路径、查询参数、认证头、响应解析、图片 URL 映射、错误和 token 脱敏路径；未进行真实 Figma 凭证集成测试。

参考：[Figma REST API](https://www.figma.com/developers/api)
