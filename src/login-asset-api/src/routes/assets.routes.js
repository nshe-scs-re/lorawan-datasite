const express = require("express");
const router = express.Router();

const assetController = require("../controllers/assets.controller");

// Retrieve all website assets
router.get("/", assetController.getAllAssets);

// Retrieve assets tagged within a category. The frontend resolves the exact asset name.
router.get("/search", assetController.getAssetsByCategoryAndTag);

// Save a sensor photo to sensor_photos/<size>/<photoType>/<fileName> and the asset db. The body is the raw image.
router.put(
    "/sensor-photos/:size/:photoType/:fileName",
    express.raw({ type: "image/*", limit: "25mb" }),
    assetController.saveSensorPhoto
);

// Retrieve the thumbnail of a full sized sensor photo by the full photo's asset id
router.get("/sensor-photos/thumbnail/:assetId", assetController.getSensorPhotoThumbnail);

// Retrieve a specific website asset
router.get("/:title", assetController.getAssetByTitle);

module.exports = router;