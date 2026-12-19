const path = require("node:path");
const assetRepository = require("../repositories/assets.repository");

function getAllAssets(req, res) {
    try {
        const assets = assetRepository.getAllAssets();

        res.json(assets);

    } catch (error) {
        console.error("Failed to retrieve assets:", error);

        res.status(500).json({
            error: "Failed to retrieve assets"
        });
    }
}

function getAssetsByCategoryAndTag(req, res) {
    try {
        const category = String(req.query.category ?? "").trim();
        const tag = String(req.query.tag ?? "").trim();
        if (!category || !tag) {
            return res.status(400).json({
                error: "Both category and tag are required"
            });
        }

        res.json(assetRepository.getAssetsByCategoryAndTag(category, tag));
    } catch (error) {
        console.error("Failed to search assets:", error);
        res.status(500).json({
            error: "Failed to search assets"
        });
    }
}

function getAssetByTitle(req, res) {
    try {
        const { title } = req.params;

        const asset = assetRepository.getAssetByTitle(title);

        if (!asset) {
            return res.status(404).json({
                error: "Asset not found"
            });
        }

        res.json(asset);

    } catch (error) {
        console.error("Error retrieving asset:", error);
        res.status(500).json({
            error: "Failed to retrieve asset"
        });
    }
}

function saveSensorPhoto(req, res) {
    try {
        const { size, photoType, fileName } = req.params;

        if (!["full", "thumbnail"].includes(size) || !["close_up", "context"].includes(photoType)) {
            return res.status(400).json({
                error: "Size must be full or thumbnail and photo type must be close_up or context"
            });
        }

        // Stops file names like "../../x" from writing outside the sensor_photos folder
        if (fileName !== path.basename(fileName) || fileName.startsWith(".")) {
            return res.status(400).json({
                error: "File name is not valid"
            });
        }

        // express.raw only fills the body with bytes when the Content-Type is an image
        if (!req.is("image/*") || !Buffer.isBuffer(req.body) || req.body.length === 0) {
            return res.status(400).json({
                error: "Request body must be an image"
            });
        }

        const assetId = assetRepository.saveSensorPhoto(size, photoType, fileName, req.body);

        // Only the full sized image gets an asset id. The thumbnail response is an empty object.
        res.status(201).json(assetId === undefined ? {} : { asset_id: assetId });

    } catch (error) {
        console.error("Failed to save sensor photo:", error);
        res.status(500).json({
            error: "Failed to save sensor photo"
        });
    }
}

function getSensorPhotoThumbnail(req, res) {
    try {
        const assetId = Number(req.params.assetId);
        if (!Number.isInteger(assetId) || assetId <= 0) {
            return res.status(400).json({
                error: "Asset id must be a positive integer"
            });
        }

        const thumbnail = assetRepository.getSensorPhotoThumbnail(assetId);
        if (!thumbnail) {
            return res.status(404).json({
                error: "Sensor photo not found"
            });
        }

        res.json(thumbnail);

    } catch (error) {
        console.error("Failed to retrieve sensor photo thumbnail:", error);
        res.status(500).json({
            error: "Failed to retrieve sensor photo thumbnail"
        });
    }
}

module.exports = {
    getAllAssets,
    getAssetsByCategoryAndTag,
    getAssetByTitle,
    saveSensorPhoto,
    getSensorPhotoThumbnail
};