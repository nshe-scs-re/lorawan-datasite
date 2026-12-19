export interface WebAsset {
    asset_id: number;
    title: string;
    description: string | null;
    file_path: string;
    file_type: string;
    categories: string[];
    tags: string[];
}

const assetSearchCache = new Map<string, Promise<WebAsset[]>>();

/*
JACOB, THE ASSETS SHOULD BE ABLE TO HAVE MULTIPLE CATEGORIES TOO, ALSO YOU DIDN'T CHANGE THE DATABASE TO HAVE ASSETS CALLED BY TITLE RATHER THAN ID
*/

// Search by category and tag, then return the asset with the requested name.
export async function getAsset(category: string, tag: string, name: string): Promise<WebAsset> {
    const query = new URLSearchParams({ category, tag });
    const cacheKey = `${category.toLowerCase()}\u0000${tag.toLowerCase()}`;
    let assetsPromise = assetSearchCache.get(cacheKey);

    if (!assetsPromise) {
        assetsPromise = fetch(`/api/assets/search?${query.toString()}`).then(async (response) => {
            if (!response.ok) {
                throw new Error(`Failed to search website assets: ${response.status}`);
            }

            const payload: unknown = await response.json();
            if (!Array.isArray(payload) || !payload.every(isWebAsset)) {
                throw new Error("The web asset API returned an invalid asset list.");
            }
            return payload;
        });
        assetSearchCache.set(cacheKey, assetsPromise);
        void assetsPromise.catch(() => {
            if (assetSearchCache.get(cacheKey) === assetsPromise) {
                assetSearchCache.delete(cacheKey);
            }
        });
    }

    const assets = await assetsPromise;
    const asset = assets.find((candidate) => candidate.title.toLowerCase() === name.toLowerCase());
    if (!asset) {
        throw new Error(`Website asset not found: ${category}/${tag}/${name}`);
    }
    return asset;
}

// Takes the asset id of a full sized sensor photo, confirms it is a sensor photo,
// and returns the same asset with file_path pointing at its thumbnail.
export async function getSensorPhotoThumbnail(assetId: number): Promise<WebAsset> {
    if (!Number.isInteger(assetId) || assetId <= 0) {
        throw new Error(`Asset ID is not valid. Was ${assetId}, should be a positive integer`);
    }

    const response = await fetch(`/api/assets/sensor-photos/thumbnail/${assetId}`);
    if (!response.ok) {
        throw new Error(`Sensor photo thumbnail not found for asset ${assetId}: ${response.status}`);
    }

    const payload: unknown = await response.json();
    if (!isWebAsset(payload) || !payload.categories.includes("sensor_photo")) {
        throw new Error(`Asset ${assetId} is not a sensor photo.`);
    }
    return payload;
}

function isWebAsset(value: unknown): value is WebAsset {
    if (typeof value !== "object" || value === null) return false;
    const asset = value as Record<string, unknown>;
    return typeof asset.asset_id === "number"
        && typeof asset.title === "string"
        && (typeof asset.description === "string" || asset.description === null)
        && typeof asset.file_path === "string"
        && typeof asset.file_type === "string"
        && Array.isArray(asset.categories)
        && asset.categories.every((category) => typeof category === "string")
        && Array.isArray(asset.tags)
        && asset.tags.every((tag) => typeof tag === "string");
}
