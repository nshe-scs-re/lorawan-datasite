const fs = require("node:fs");
const path = require("node:path");
const db = require("../../web_db");

// Folder sensor photos are written to. In Docker this is a volume of src/ui/src/features/sensor_photos.
const sensorPhotosDir = process.env.SENSOR_PHOTOS_DIR || path.resolve(__dirname, "../../../ui/src/features/sensor_photos");

function getAllAssets() {
    return db.prepare(`
        SELECT
            asset_id,
            title,
            description,
            file_path,
            file_type,
            created_at,
            updated_at,
            (
                SELECT json_group_array(category.name)
                FROM asset_category
                JOIN category ON category.category_id = asset_category.category_id
                WHERE asset_category.asset_id = asset.asset_id
            ) AS categories,
            (
                SELECT json_group_array(tag.name)
                FROM asset_tag
                JOIN tag ON tag.tag_id = asset_tag.tag_id
                WHERE asset_tag.asset_id = asset.asset_id
            ) AS tags
        FROM asset
        ORDER BY asset_id
    `).all().map(parseAssetRelationships);
}

// Retrieve a specific website asset
function getAssetByTitle(title) {
    const asset = db.prepare(`
        SELECT
            asset_id,
            title,
            description,
            file_path,
            file_type,
            created_at,
            updated_at,
            (
                SELECT json_group_array(category.name)
                FROM asset_category
                JOIN category ON category.category_id = asset_category.category_id
                WHERE asset_category.asset_id = asset.asset_id
            ) AS categories,
            (
                SELECT json_group_array(tag.name)
                FROM asset_tag
                JOIN tag ON tag.tag_id = asset_tag.tag_id
                WHERE asset_tag.asset_id = asset.asset_id
            ) AS tags
        FROM asset
        WHERE title = ?
    `).get(title);
    return asset ? parseAssetRelationships(asset) : undefined;
}

function getAssetsByCategoryAndTag(category, tag) {
    return db.prepare(`
        SELECT
            asset.asset_id,
            asset.title,
            asset.description,
            asset.file_path,
            asset.file_type,
            asset.created_at,
            asset.updated_at,
            (
                SELECT json_group_array(category.name)
                FROM asset_category
                JOIN category ON category.category_id = asset_category.category_id
                WHERE asset_category.asset_id = asset.asset_id
            ) AS categories,
            (
                SELECT json_group_array(tag.name)
                FROM asset_tag
                JOIN tag ON tag.tag_id = asset_tag.tag_id
                WHERE asset_tag.asset_id = asset.asset_id
            ) AS tags
        FROM asset
        WHERE EXISTS (
            SELECT 1
            FROM asset_category
            JOIN category ON category.category_id = asset_category.category_id
            WHERE asset_category.asset_id = asset.asset_id AND category.name = ?
        )
        AND EXISTS (
            SELECT 1
            FROM asset_tag
            JOIN tag ON tag.tag_id = asset_tag.tag_id
            WHERE asset_tag.asset_id = asset.asset_id AND tag.name = ?
        )
        ORDER BY asset.title
    `).all(category, tag).map(parseAssetRelationships);
}

// Writes the image to sensor_photos/<size>/<photoType>/<fileName>.
// Only the full sized image is added to the asset db, with the sensor_photo category and the photoType tag,
// and its asset id is returned. The thumbnail is only written, since getSensorPhotoThumbnail finds it from the full image.
// Saving the same file again replaces the old image and keeps the same asset id.
function saveSensorPhoto(size, photoType, fileName, image) {
    fs.mkdirSync(path.join(sensorPhotosDir, size, photoType), { recursive: true });
    fs.writeFileSync(path.join(sensorPhotosDir, size, photoType, fileName), image);

    if (size !== "full") {
        return undefined;
    }

    const { name, ext } = path.parse(fileName);
    const title = `${name}_${photoType}`;
    const filePath = `src/ui/src/features/sensor_photos/full/${photoType}/${fileName}`;
    const fileType = ext.slice(1);

    const saveAsset = db.transaction(() => {
        const { asset_id } = db.prepare(`
            INSERT INTO asset (title, description, file_path, file_type)
            VALUES (?, ?, ?, ?)
            ON CONFLICT (title) DO UPDATE SET file_path = excluded.file_path, file_type = excluded.file_type
            RETURNING asset_id
        `).get(title, `${photoType} photo of sensor ${name}`, filePath, fileType);

        db.prepare(`
            INSERT OR IGNORE INTO asset_category (asset_id, category_id)
            SELECT ?, category_id FROM category WHERE name = 'sensor_photo'
        `).run(asset_id);

        db.prepare(`
            INSERT OR IGNORE INTO asset_tag (asset_id, tag_id)
            SELECT ?, tag_id FROM tag WHERE name = ?
        `).run(asset_id, photoType);

        return asset_id;
    });

    return saveAsset();
}

// Takes the asset id of a full sized sensor photo and returns the same asset with its file path
// pointing at the thumbnail. Returns undefined if the asset does not exist or is not a sensor photo.
function getSensorPhotoThumbnail(assetId) {
    const asset = db.prepare(`
        SELECT
            asset_id,
            title,
            description,
            file_path,
            file_type,
            created_at,
            updated_at,
            (
                SELECT json_group_array(category.name)
                FROM asset_category
                JOIN category ON category.category_id = asset_category.category_id
                WHERE asset_category.asset_id = asset.asset_id
            ) AS categories,
            (
                SELECT json_group_array(tag.name)
                FROM asset_tag
                JOIN tag ON tag.tag_id = asset_tag.tag_id
                WHERE asset_tag.asset_id = asset.asset_id
            ) AS tags
        FROM asset
        WHERE asset_id = ?
    `).get(assetId);

    if (!asset) {
        return undefined;
    }

    const parsed = parseAssetRelationships(asset);
    if (!parsed.categories.includes("sensor_photo")) {
        return undefined;
    }

    return {
        ...parsed,
        file_path: parsed.file_path.replace("/sensor_photos/full/", "/sensor_photos/thumbnail/"),
    };
}

function parseAssetRelationships(asset) {
    return {
        ...asset,
        categories: JSON.parse(asset.categories || "[]"),
        tags: JSON.parse(asset.tags || "[]"),
    };
}

module.exports = {
    getAllAssets,
    getAssetByTitle,
    getAssetsByCategoryAndTag,
    saveSensorPhoto,
    getSensorPhotoThumbnail,
};