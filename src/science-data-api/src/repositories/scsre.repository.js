const pool = require("../../scsre_db");

// True once the SCS-RE credentials are set (see scsre_db.js)
function isConfigured() {
    return pool !== null;
}

// Add an approved sensor to the SCS-RE database. Returns the new device_id.
// One statement, so it all commits or fails together.
// !!!! This SQL must be reviewed by SCS-RE before it is ever used !!!!

// `sensor` is a row from onboardingRepository.getApprovedRequest().
// Params:
//   $1 device_type          $2 make                    $3 model
//   $4 device_name          $5 dev_eui                 $6 dev_address
//   $7 nws_key              $8 app_s_key               $9 otaa_app_key
//   $10 at_pin              $11 ota_pin                $12 serial_no
//   $13 project_name        $14 contact_first_name     $15 contact_last_name
//   $16 contact_email       $17 deployment_datetime    $18 latitude
//   $19 longitude           $20 comments (JSON)        $21 images (JSON)
//   $22 join_eui
async function registerSensor(sensor) {
    const result = await pool.query(`
        WITH new_device AS (
            -- New sensors start active but not public
            INSERT INTO device (
                device_type,
                is_active,
                is_public)
            VALUES (
                $1,
                TRUE,
                FALSE
            )
            RETURNING device_id
        ),

        -- Since sensor types are shared between sensors, only add it if new
        new_sensor_type AS (
            INSERT INTO sensor_type (
                make,
                model)
            SELECT $2, $3
            WHERE NOT EXISTS (
                SELECT 1
                FROM sensor_type
                WHERE make = $2 AND model = $3
            )
            RETURNING sensor_type_id
        ),
        sensor_type_ref AS (
            SELECT sensor_type_id FROM new_sensor_type
            UNION ALL
            SELECT sensor_type_id FROM sensor_type WHERE make = $2 AND model = $3
            LIMIT 1
        ),

        -- Subce projects are shared between sensors, only add it if new
        new_project AS (
            INSERT INTO project (project_name)
            SELECT $13
            WHERE NOT EXISTS (
                SELECT 1
                FROM project
                WHERE project_name = $13
            )
            RETURNING project_id
        ),
        project_ref AS (
            SELECT project_id FROM new_project
            UNION ALL
            SELECT project_id FROM project WHERE project_name = $13
            LIMIT 1
        ),

        new_metadata AS (
            INSERT INTO sensor_metadata (
                sensor_metadata_id,
                sensor_type_id,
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
            SELECT
                d.device_id,
                t.sensor_type_id,
                $5,
                $6,
                $22,
                $7,
                $8,
                $9,
                $10,
                $11,
                $12
            FROM new_device d, sensor_type_ref t
        ),

        new_history AS (
            INSERT INTO project_history (
                device_id,
                project_id,
                device_name,
                contact_first_name,
                contact_last_name,
                email,
                deployment_datetime,
                latitude,
                longitude
            )
            SELECT
                d.device_id,
                p.project_id,
                $4,
                $14,
                $15,
                $16,
                $17::TIMESTAMPTZ,
                $18,
                $19
            FROM new_device d, project_ref p
        ),

        -- One row per entry in the comments / images JSON arrays
        new_comments AS (
            INSERT INTO device_comment (
                device_id,
                datetime,
                comment)
            SELECT
                d.device_id,
                (c->>'datetime')::TIMESTAMPTZ,
                c->>'comment'
            FROM new_device d, json_array_elements($20::JSON) c
        ),
        new_images AS (
            INSERT INTO device_image (
                device_id,
                datetime,
                image_type,
                image_path)
            SELECT
                d.device_id,
                (i->>'datetime')::TIMESTAMPTZ,
                i->>'image_type',
                i->>'image_path'
            FROM new_device d, json_array_elements($21::JSON) i
        )

        SELECT device_id FROM new_device
    `, [
        sensor.device_type, // classification: sensor / border gateway / relay gateway
        sensor.make,
        sensor.model,
        sensor.name,
        sensor.dev_eui,
        sensor.dev_address,
        sensor.nws_key,
        sensor.app_s_key,
        sensor.otaa_app_key,
        sensor.at_pin,
        sensor.ota_pin,
        sensor.serial_no,
        sensor.project_name,
        sensor.contact_first_name,
        sensor.contact_last_name,
        sensor.contact_email,
        sensor.deployment_datetime,
        sensor.latitude,
        sensor.longitude,
        sensor.comments,
        sensor.images,
        sensor.join_eui
    ]);

    return result.rows[0].device_id;
}

module.exports = {
    isConfigured,
    registerSensor
};
