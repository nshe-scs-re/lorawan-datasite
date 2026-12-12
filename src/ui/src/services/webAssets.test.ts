import { afterEach, expect, test, vi } from "vitest";
import { getAsset } from "./webAssets";

afterEach(() => {
    vi.unstubAllGlobals();
});

test("gets an asset using its category, tag, and name", async () => {
    const asset = {
        asset_id: 5,
        title: "LoRaWAN-TCC",
        description: "Site Title",
        file_path: "assets/site-title",
        file_type: "plain/text",
        categories: ["global"],
        tags: ["project_name"],
    };
    const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [asset],
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAsset("global", "project_name", "LoRaWAN-TCC")).resolves.toEqual(asset);
    await expect(getAsset("global", "project_name", "LoRaWAN-TCC")).resolves.toEqual(asset);
    expect(fetchMock).toHaveBeenCalledWith(
        "/api/assets/search?category=global&tag=project_name",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
});
