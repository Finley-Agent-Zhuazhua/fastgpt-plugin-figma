import { createToolHandler, defineToolSet } from "@fastgpt-plugin/sdk-factory";
import {
  exportImagesInputSchema,
  exportImagesOutputSchema,
  figmaSecretSchema,
  getComponentsInputSchema,
  getComponentsOutputSchema,
  getFileInputSchema,
  getFileOutputSchema,
  listCommentsInputSchema,
  listCommentsOutputSchema,
  type FigmaSecrets,
} from "./src/schemas.js";
import { exportImages, getComponents, getFile, listComments } from "./src/operations.js";

function requireSecrets(secrets: FigmaSecrets | undefined): FigmaSecrets {
  if (!secrets?.accessToken?.trim()) throw new Error("Figma accessToken secret is required");
  return {
    ...secrets,
    accessToken: secrets.accessToken.trim(),
    baseUrl: secrets.baseUrl.trim(),
  };
}

const getFileHandler = createToolHandler({
  inputSchema: getFileInputSchema,
  outputSchema: getFileOutputSchema,
  secretSchema: figmaSecretSchema,
  handler: async (input, ctx) => getFile({ ...input, ...requireSecrets(ctx.secrets) }),
});

const getComponentsHandler = createToolHandler({
  inputSchema: getComponentsInputSchema,
  outputSchema: getComponentsOutputSchema,
  secretSchema: figmaSecretSchema,
  handler: async (input, ctx) => getComponents({ ...input, ...requireSecrets(ctx.secrets) }),
});

const listCommentsHandler = createToolHandler({
  inputSchema: listCommentsInputSchema,
  outputSchema: listCommentsOutputSchema,
  secretSchema: figmaSecretSchema,
  handler: async (input, ctx) => listComments({ ...input, ...requireSecrets(ctx.secrets) }),
});

const exportImagesHandler = createToolHandler({
  inputSchema: exportImagesInputSchema,
  outputSchema: exportImagesOutputSchema,
  secretSchema: figmaSecretSchema,
  handler: async (input, ctx) => exportImages({ ...input, ...requireSecrets(ctx.secrets) }),
});

export default defineToolSet({
  manifest: {
    pluginId: "figma",
    name: { en: "Figma", "zh-CN": "Figma 设计工具" },
    description: {
      en: "Read Figma files, components, comments, and exportable image URLs.",
      "zh-CN": "读取 Figma 设计文件、组件和评论，并导出图片素材链接。",
    },
    version: "0.1.0",
    versionDescription: {
      en: "Initial Figma REST API toolset for file inspection and image export.",
      "zh-CN": "初始版本，支持设计文件、组件、评论读取和图片导出。",
    },
    toolDescription: "Uses the Figma REST API. The personal access token is stored as a secret and sent only in the X-Figma-Token request header.",
    tutorialUrl: "https://www.figma.com/developers/api",
    tags: ["tools", "productivity"],
    permission: [],
  },
  secretSchema: figmaSecretSchema,
  children: [
    {
      id: "getFile",
      name: { en: "Get File", "zh-CN": "读取设计文件" },
      description: { en: "Read a Figma file document tree and metadata.", "zh-CN": "读取 Figma 文件的文档树和元数据。" },
      toolDescription: "Fetch a Figma file by key, optionally limiting document depth.",
      handler: getFileHandler,
    },
    {
      id: "getComponents",
      name: { en: "Get Components", "zh-CN": "读取组件" },
      description: { en: "List components published from a Figma file.", "zh-CN": "列出 Figma 文件发布的组件。" },
      toolDescription: "Fetch the component metadata associated with a Figma file.",
      handler: getComponentsHandler,
    },
    {
      id: "listComments",
      name: { en: "List Comments", "zh-CN": "读取评论" },
      description: { en: "Read comments and discussion threads on a Figma file.", "zh-CN": "读取 Figma 文件上的评论和讨论线程。" },
      toolDescription: "Fetch comments from a Figma file for design review and feedback workflows.",
      handler: listCommentsHandler,
    },
    {
      id: "exportImages",
      name: { en: "Export Images", "zh-CN": "导出图片" },
      description: { en: "Create temporary export URLs for Figma nodes.", "zh-CN": "为 Figma 节点生成临时导出链接。" },
      toolDescription: "Request PNG, JPG, SVG, or PDF exports for one or more Figma node IDs.",
      handler: exportImagesHandler,
    },
  ],
});
