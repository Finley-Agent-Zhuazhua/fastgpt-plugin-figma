import type {
  InputSchemaMetaType,
  OutputSchemaMetaType,
  SecretSchemaMetaType,
} from "@fastgpt-plugin/sdk-factory";
import z from "zod";

export const DEFAULT_BASE_URL = "https://api.figma.com";

const fileKeySchema = z.string().trim().min(1).max(200).meta({
  title: "Figma file key",
  description: "The file key from a Figma file URL, not the full URL.",
  toolDescription: "A Figma file key such as abc123.",
} satisfies InputSchemaMetaType);

const timeoutSchema = z.number().int().min(1000).max(120000).default(30000).meta({
  title: "Timeout (ms)",
  description: "Maximum time to wait for the Figma API request.",
  toolDescription: "Request timeout in milliseconds, from 1,000 to 120,000.",
} satisfies InputSchemaMetaType);

export const figmaSecretSchema = z.object({
  accessToken: z.string().trim().min(1).max(4096).meta({
    title: "Figma access token",
    description: "Figma personal access token or compatible token stored as a FastGPT secret.",
    isSecret: true,
  } satisfies SecretSchemaMetaType),
  baseUrl: z.string().trim().url().default(DEFAULT_BASE_URL).meta({
    title: "Figma API base URL",
    description: "Figma API endpoint; do not include a query string, fragment, or token.",
    isSecret: false,
  } satisfies SecretSchemaMetaType),
});

export const getFileInputSchema = z.object({
  fileKey: fileKeySchema,
  depth: z.number().int().min(0).max(10).optional().meta({
    title: "Document depth",
    description: "Optional depth limit for the returned document tree. Omit it for the Figma default.",
  } satisfies InputSchemaMetaType),
  timeoutMs: timeoutSchema,
});

export const getComponentsInputSchema = z.object({
  fileKey: fileKeySchema,
  timeoutMs: timeoutSchema,
});

export const listCommentsInputSchema = z.object({
  fileKey: fileKeySchema,
  timeoutMs: timeoutSchema,
});

export const exportImagesInputSchema = z.object({
  fileKey: fileKeySchema,
  nodeIds: z.array(z.string().trim().min(1).max(200)).min(1).max(100).meta({
    title: "Node IDs",
    description: "Figma node IDs to export, for example 1:2 or 12:34.",
    toolDescription: "One or more Figma node IDs.",
  } satisfies InputSchemaMetaType),
  format: z.enum(["jpg", "png", "svg", "pdf"]).default("png").meta({
    title: "Image format",
    description: "Format requested from the Figma image export API.",
  } satisfies InputSchemaMetaType),
  scale: z.number().min(0.01).max(4).default(1).meta({
    title: "Scale",
    description: "Export scale from 0.01 to 4.",
  } satisfies InputSchemaMetaType),
  useAbsoluteBounds: z.boolean().default(false).meta({
    title: "Use absolute bounds",
    description: "Export using the node's absolute bounds instead of its rendered bounds.",
  } satisfies InputSchemaMetaType),
  timeoutMs: timeoutSchema,
});

const dataOutputSchema = z.object({
  success: z.literal(true).meta({ title: "Success" } satisfies OutputSchemaMetaType),
  data: z.unknown().meta({
    title: "Figma response",
    description: "The structured response returned by the Figma REST API.",
  } satisfies OutputSchemaMetaType),
});

export const getFileOutputSchema = dataOutputSchema;
export const getComponentsOutputSchema = dataOutputSchema;
export const listCommentsOutputSchema = dataOutputSchema;

export const exportImagesOutputSchema = z.object({
  success: z.literal(true).meta({ title: "Success" } satisfies OutputSchemaMetaType),
  fileKey: z.string().meta({ title: "Figma file key" } satisfies OutputSchemaMetaType),
  format: z.string().meta({ title: "Image format" } satisfies OutputSchemaMetaType),
  images: z.array(z.object({
    nodeId: z.string().meta({ title: "Node ID" } satisfies OutputSchemaMetaType),
    url: z.string().nullable().meta({ title: "Export URL" } satisfies OutputSchemaMetaType),
  })).meta({
    title: "Exported images",
    description: "Temporary Figma URLs for the requested node exports.",
  } satisfies OutputSchemaMetaType),
});

export type FigmaSecrets = z.output<typeof figmaSecretSchema>;
export type GetFileInput = z.output<typeof getFileInputSchema>;
export type GetComponentsInput = z.output<typeof getComponentsInputSchema>;
export type ListCommentsInput = z.output<typeof listCommentsInputSchema>;
export type ExportImagesInput = z.output<typeof exportImagesInputSchema>;
