import { requestJson } from "./client.js";
import type {
  ExportImagesInput,
  FigmaSecrets,
  GetComponentsInput,
  GetFileInput,
  ListCommentsInput,
} from "./schemas.js";

type WithSecrets<T> = T & FigmaSecrets;

export async function getFile(input: WithSecrets<GetFileInput>): Promise<{ success: true; data: unknown }> {
  return { success: true, data: await requestJson(input, `/v1/files/${encodeURIComponent(input.fileKey)}`, {
    depth: input.depth === undefined ? undefined : String(input.depth),
  }, input.timeoutMs) };
}

export async function getComponents(input: WithSecrets<GetComponentsInput>): Promise<{ success: true; data: unknown }> {
  return { success: true, data: await requestJson(input, `/v1/files/${encodeURIComponent(input.fileKey)}/components`, {}, input.timeoutMs) };
}

export async function listComments(input: WithSecrets<ListCommentsInput>): Promise<{ success: true; data: unknown }> {
  return { success: true, data: await requestJson(input, `/v1/files/${encodeURIComponent(input.fileKey)}/comments`, {}, input.timeoutMs) };
}

export async function exportImages(input: WithSecrets<ExportImagesInput>): Promise<{
  success: true;
  fileKey: string;
  format: string;
  images: Array<{ nodeId: string; url: string | null }>;
}> {
  const response = await requestJson(input, `/v1/images/${encodeURIComponent(input.fileKey)}`, {
    ids: input.nodeIds.join(","),
    format: input.format,
    scale: String(input.scale),
    use_absolute_bounds: input.useAbsoluteBounds ? "true" : undefined,
  }, input.timeoutMs);
  const imageMap = isRecord(response) && isRecord(response.images) ? response.images : null;
  if (!imageMap) throw new Error("Figma image export response did not contain an images object");

  return {
    success: true,
    fileKey: input.fileKey,
    format: input.format,
    images: input.nodeIds.map((nodeId) => ({
      nodeId,
      url: typeof imageMap[nodeId] === "string" ? imageMap[nodeId] as string : null,
    })),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
