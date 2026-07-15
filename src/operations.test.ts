import { afterEach, describe, expect, it, vi } from "vitest";
import { buildFigmaUrl, requestJson } from "./client.js";
import { exportImages, getComponents, getFile, listComments } from "./operations.js";
import {
  exportImagesInputSchema,
  figmaSecretSchema,
  getFileInputSchema,
} from "./schemas.js";

const secrets = {
  accessToken: "figma-test-token",
  baseUrl: "https://api.figma.com",
};

const jsonResponse = (body: unknown, status = 200, statusText = "OK") =>
  new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" },
  });

afterEach(() => vi.restoreAllMocks());

describe("Figma schemas and URL construction", () => {
  it("requires a token and applies safe defaults", () => {
    expect(() => figmaSecretSchema.parse({ accessToken: "" })).toThrow();
    expect(figmaSecretSchema.parse({ accessToken: "token" })).toEqual({
      accessToken: "token",
      baseUrl: "https://api.figma.com",
    });
    expect(getFileInputSchema.parse({ fileKey: "abc" })).toMatchObject({ fileKey: "abc", timeoutMs: 30000 });
    expect(exportImagesInputSchema.parse({ fileKey: "abc", nodeIds: ["1:2"] })).toMatchObject({
      format: "png",
      scale: 1,
      useAbsoluteBounds: false,
    });
  });

  it("keeps the access token out of the URL", () => {
    const url = buildFigmaUrl(secrets.baseUrl, "/v1/files/abc", { depth: "2" });
    expect(url.toString()).toBe("https://api.figma.com/v1/files/abc?depth=2");
    expect(url.searchParams.get("token")).toBeNull();
    expect(() => buildFigmaUrl("https://api.figma.com?token=bad", "/v1/files/abc")).toThrow(/query string/);
  });

  it("does not allow the token to be sent to an unapproved host", () => {
    expect(() => buildFigmaUrl("https://attacker.example", "/v1/files/abc")).toThrow(/https:\/\/api\.figma\.com/);
    expect(() => buildFigmaUrl("http://api.figma.com", "/v1/files/abc")).toThrow(/https:\/\/api\.figma\.com/);
    expect(() => buildFigmaUrl("https://api.figma.com.evil.example", "/v1/files/abc")).toThrow(/https:\/\/api\.figma\.com/);
    expect(() => buildFigmaUrl("https://api.figma.com/proxy", "/v1/files/abc")).toThrow(/origin/);
  });
});

describe("Figma operations", () => {
  it("reads a file with the depth query and secret header", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ name: "Design file" }));

    await expect(getFile({ ...secrets, fileKey: "abc123", depth: 2, timeoutMs: 5000 })).resolves.toEqual({
      success: true,
      data: { name: "Design file" },
    });

    const [requestUrl, init] = fetchMock.mock.calls[0] ?? [];
    expect(new URL(String(requestUrl)).pathname).toBe("/v1/files/abc123");
    expect(new URL(String(requestUrl)).searchParams.get("depth")).toBe("2");
    expect(init?.method).toBe("GET");
    expect(init?.headers).toMatchObject({ Accept: "application/json", "X-Figma-Token": secrets.accessToken });
    expect(String(requestUrl)).not.toContain(secrets.accessToken);
  });

  it("calls component and comment endpoints", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ meta: { components: [{ key: "component-key" }] } }))
      .mockResolvedValueOnce(jsonResponse({ comments: [{ id: "comment-1", message: "Review" }] }));

    await expect(getComponents({ ...secrets, fileKey: "file-key", timeoutMs: 5000 })).resolves.toMatchObject({ success: true });
    await expect(listComments({ ...secrets, fileKey: "file-key", timeoutMs: 5000 })).resolves.toMatchObject({ success: true });
    expect(new URL(String(fetchMock.mock.calls[0]?.[0])).pathname).toBe("/v1/files/file-key/components");
    expect(new URL(String(fetchMock.mock.calls[1]?.[0])).pathname).toBe("/v1/files/file-key/comments");
  });

  it("maps image export URLs for each requested node", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({
      images: { "1:2": "https://figma.example/export.png", "3:4": null },
    }));

    await expect(exportImages({
      ...secrets,
      fileKey: "file-key",
      nodeIds: ["1:2", "3:4"],
      format: "png",
      scale: 2,
      useAbsoluteBounds: true,
      timeoutMs: 5000,
    })).resolves.toEqual({
      success: true,
      fileKey: "file-key",
      format: "png",
      images: [
        { nodeId: "1:2", url: "https://figma.example/export.png" },
        { nodeId: "3:4", url: null },
      ],
    });

    const parsedUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(parsedUrl.pathname).toBe("/v1/images/file-key");
    expect(parsedUrl.searchParams.get("ids")).toBe("1:2,3:4");
    expect(parsedUrl.searchParams.get("format")).toBe("png");
    expect(parsedUrl.searchParams.get("scale")).toBe("2");
    expect(parsedUrl.searchParams.get("use_absolute_bounds")).toBe("true");
  });

  it("reports API failures without exposing the access token", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ err: `invalid token ${secrets.accessToken}` }, 403, "Forbidden"),
    );

    await expect(requestJson(secrets, "/v1/files/abc", {}, 5000)).rejects.toThrow(/invalid token/);
    await expect(requestJson(secrets, "/v1/files/abc", {}, 5000)).rejects.not.toThrow(secrets.accessToken);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
