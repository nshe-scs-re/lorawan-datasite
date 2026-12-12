const db = require("../../onboard_db");

// Asset ids of the default "not found" images. Store in test sensor file
const DEFAULT_CLOSE_UP_ASSET_ID = 3;
const DEFAULT_CONTEXT_ASSET_ID = 4;

// Store a new onboard request with a pending status (0). Returns the new request_id.
// Everything is written in one transaction so a failed insert leaves nothing behind.
// `request` is from OnboardSensorRequest.convertToJson().
const createRequest = db.transaction((request) => {
    const { request_id: requestId } = db.prepare(`
        INSERT INTO onboard_requests (status_id)
        VALUES (0)
        RETURNING request_id
    `).get();

    // Sensor type is shared between requests, only add it if new
    db.prepare(`
        INSERT OR IGNORE INTO sensor_type (make, model)
        VALUES (?, ?)
    `).run(request.devMake, request.devModel);

    db.prepare(`
        INSERT INTO device_metadata (
            request_id,
            sensor_type_id,
            name,
            device_type,
            dev_eui,
            dev_address,
            join_eui,
            nws_key,
            app_s_key,
            otaa_app_key,
            at_pin,
            ota_pin,
            serial_no
        )
        VALUES (
            ?,
            (SELECT sensor_type_id
                FROM sensor_type
                WHERE make = ? AND model = ?
            ),
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
    `).run(
        requestId,
        request.devMake,
        request.devModel,
        request.devName,
        request.deviceType,
        request.devEUI,
        request.devAddr,
        request.joinEUI,
        request.devNwsKey,
        request.devAppsKey,
        request.appKey,
        request.atPin,
        request.otaPin,
        request.serialNo
    );

    // Project is shared between requests, only add it if new
    db.prepare(`
        INSERT OR IGNORE INTO project (name)
        VALUES (?)
    `).run(request.projectAssociation);

    db.prepare(`
        INSERT INTO project_history (
            request_id,
            project_id,
            deployment_datetime,
            longitude,
            latitude,
            contact_first_name,
            contact_last_name,
            contact_email
        )
        VALUES (
            ?,
            (SELECT project_id
                FROM project
                WHERE name = ?
            ),
            ?, ?, ?, ?, ?, ?
        )
    `).run(
        requestId,
        request.projectAssociation,
        request.deploymentDate,
        request.longitude,
        request.latitude,
        request.contactFName,
        request.contactLName,
        request.email
    );

    // One row per comment
    const insertComment = db.prepare(`
        INSERT INTO device_comment (request_id, datetime, comment)
        VALUES (?, ?, ?)
    `);
    for (const comment of request.comments ?? []) {
        insertComment.run(requestId, comment.postedDate, comment.comment);
    }

    // image_path stores "asset:<id>"
    const insertImage = db.prepare(`
        INSERT INTO device_image (request_id, image_type, image_path)
        VALUES (?, ?, ?)
    `);
    const images = [
        { imageType: "close_up", assetId: request.imageCloseUpAssetId, defaultId: DEFAULT_CLOSE_UP_ASSET_ID },
        { imageType: "context", assetId: request.imageContextAssetId, defaultId: DEFAULT_CONTEXT_ASSET_ID }
    ];
    for (const { imageType, assetId, defaultId } of images) {
        if (Number.isInteger(assetId) && assetId > 0 && assetId !== defaultId) {
            insertImage.run(requestId, imageType, `asset:${assetId}`);
        }
    }

    return requestId;
});

// Set a request's status: 0 pending, 1 approved, 2 denied.
// Returns the number of rows changed (0 if the request doesn't exist).
function updateRequestStatus(requestId, statusValue) {
    return db.prepare(`
        UPDATE onboard_requests
        SET status_id = ?
        WHERE request_id = ?
    `).run(statusValue, requestId).changes;
}

// Retrieve everything needed to register an approved (status 1) request with SCS-RE.
// Comments and images come back as JSON array strings. Returns undefined if not found or not approved.
function getApprovedRequest(requestId) {
    return db.prepare(`
        SELECT
            dm.name,
            dm.device_type,
            dm.dev_eui,
            dm.dev_address,
            dm.join_eui,
            dm.nws_key,
            dm.app_s_key,
            dm.otaa_app_key,
            dm.at_pin,
            dm.ota_pin,
            dm.serial_no,
            st.make,
            st.model,
            p.name AS project_name,
            ph.contact_first_name,
            ph.contact_last_name,
            ph.contact_email,
            ph.deployment_datetime,
            ph.latitude,
            ph.longitude,
            (SELECT json_group_array(json_object(
                    'datetime', dc.datetime,
                    'comment', dc.comment
                ))
                FROM device_comment dc
                WHERE dc.request_id = r.request_id
            ) AS comments,
            (SELECT json_group_array(json_object(
                    'datetime', di.datetime,
                    'image_type', di.image_type,
                    'image_path', di.image_path
                ))
                FROM device_image di
                WHERE di.request_id = r.request_id
            ) AS images
        FROM onboard_requests r
        JOIN device_metadata dm ON dm.request_id = r.request_id
        JOIN sensor_type st ON st.sensor_type_id = dm.sensor_type_id
        JOIN project_history ph ON ph.request_id = r.request_id
        JOIN project p ON p.project_id = ph.project_id
        WHERE r.request_id = ? AND r.status_id = 1
    `).get(requestId);
}

module.exports = {
    createRequest,
    updateRequestStatus,
    getApprovedRequest
};
