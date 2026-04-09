import { publicMediaSrc } from "@/lib/media-url";

describe("publicMediaSrc", () => {
  const prevApi = process.env.NEXT_PUBLIC_API_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_API_URL = prevApi;
  });

  it("returns undefined for empty input", () => {
    expect(publicMediaSrc(undefined)).toBeUndefined();
    expect(publicMediaSrc("   ")).toBeUndefined();
  });

  it("returns absolute http(s) URLs unchanged when no API base maps them", () => {
    process.env.NEXT_PUBLIC_API_URL = "";
    expect(publicMediaSrc("https://example.com/img.png")).toBe("https://example.com/img.png");
  });

  it("builds public file URL for storage key under products/", () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:3000";
    const url = publicMediaSrc("products/kit-1.png");
    expect(url).toContain("storage/public/file");
    expect(url).toContain(encodeURIComponent("products/kit-1.png"));
  });

  it("passes through paths that start with slash", () => {
    process.env.NEXT_PUBLIC_API_URL = "";
    expect(publicMediaSrc("/static/x.png")).toBe("/static/x.png");
  });
});
