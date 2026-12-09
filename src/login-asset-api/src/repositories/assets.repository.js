const db = require("../../web_db");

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
};