const pool = require("../../scsre_db");

// Shared SELECT; each function appends its own WHERE / ORDER BY.
// NUMERIC columns come back from Postgres as strings.
const SENSOR_SELECT_SQL = `
    SELECT d.device_id,
        d.device_type,
        -- The kind of data a sensor reports comes from which data table its dev_eui appears in.
        -- NULL if the sensor has never reported.
        CASE
            WHEN EXISTS (SELECT 1 FROM soil_moisture   WHERE dev_eui = sm.dev_eui) THEN 'soil_moisture'
            WHEN EXISTS (SELECT 1 FROM air_temperature WHERE dev_eui = sm.dev_eui) THEN 'air_temperature'
            WHEN EXISTS (SELECT 1 FROM tilt            WHERE dev_eui = sm.dev_eui) THEN 'tilt'
        END AS data_type,
        sm.dev_eui,
        ph.device_name AS name,
        p.project_name,
        ph.contact_first_name,
        ph.contact_last_name,
        ph.email,
        ph.deployment_datetime,
        ph.latitude,
        ph.longitude,
        close_up.device_image_id AS close_up_image_id,
        context.device_image_id  AS context_image_id,
        COALESCE(c.comments, '[]'::JSON) AS comments -- returns an empty array if no comments
    FROM device d
    JOIN sensor_metadata sm ON sm.sensor_metadata_id = d.device_id

    -- current deployment (removed devices have a removal_datetime and are skipped)
    JOIN LATERAL (
        SELECT *
            FROM project_history
        WHERE device_id = d.device_id AND removal_datetime IS NULL
        ORDER BY deployment_datetime DESC
        LIMIT 1
    ) ph ON TRUE
    JOIN project p ON p.project_id = ph.project_id

    -- newest close-up and context images
    -- assumes the image_type text contains close_up or context => may need to change
    LEFT JOIN LATERAL (
        SELECT device_image_id
            FROM device_image
        WHERE device_id = d.device_id AND image_type = 'close_up'
        ORDER BY datetime DESC
        LIMIT 1
    ) close_up ON TRUE
    LEFT JOIN LATERAL (
        SELECT device_image_id
            FROM device_image
        WHERE device_id = d.device_id AND image_type = 'context'
        ORDER BY datetime DESC
        LIMIT 1
    ) context ON TRUE

    -- all comments
    LEFT JOIN LATERAL (
        SELECT JSON_AGG(
            JSON_BUILD_OBJECT('datetime', dc.datetime, 'comment', dc.comment)
            ORDER BY dc.datetime
        ) AS comments
        FROM device_comment dc
        WHERE dc.device_id = d.device_id
    ) c ON TRUE
`;

// Retrieve every sensor
async function getAllSensors() {
    const result = await pool.query(`
        ${SENSOR_SELECT_SQL}
        ORDER BY ph.device_name
    `);

    return result.rows;
}

// Retrieve a specific sensor by dev_eui
async function getSensorByDevEUI(devEUI) {
    const result = await pool.query(`
        ${SENSOR_SELECT_SQL}
        WHERE sm.dev_eui = $1
    `, [devEUI]);

    return result.rows[0];
}

// Retrieve sensors whose deployment coordinates fall inside the box (bounds inclusive)
async function getSensorsWithinRange(longMin, longMax, latMin, latMax) {
    const result = await pool.query(`
        ${SENSOR_SELECT_SQL}
        WHERE ph.longitude BETWEEN $1 AND $2 AND ph.latitude BETWEEN $3 AND $4
        ORDER BY ph.device_name
    `, [longMin, longMax, latMin, latMax]);

    return result.rows;
}

module.exports = {
    getAllSensors,
    getSensorByDevEUI,
    getSensorsWithinRange
};
