const pool = require("../../scsre_db");

// Every reading for a sensor, normalised across the three data tables.
// Columns that don't apply to a data_type are NULL. NUMERIC columns come back from Postgres as strings.
// $1 = dev_eui
const SENSOR_DATA_SQL = `
    SELECT 'soil_moisture' AS data_type,
        sm.gateway_time,
        sm.sensor_int,
        sm.soil_temp_c         AS temp_c,
        sm.soil_water_sat_perc,
        sm.soil_conduct_uscm,
        NULL::NUMERIC          AS roll,
        NULL::NUMERIC          AS pitch
    FROM soil_moisture sm
    WHERE sm.dev_eui = $1

    UNION ALL

    SELECT 'air_temperature' AS data_type,
        at.gateway_time,
        at.sensor_int,
        at.temp_c,
        NULL::NUMERIC,
        NULL::NUMERIC,
        NULL::NUMERIC,
        NULL::NUMERIC
    FROM air_temperature at
    WHERE at.dev_eui = $1

    UNION ALL

    SELECT 'tilt' AS data_type,
        t.gateway_time,
        NULL::SMALLINT,
        NULL::NUMERIC,
        NULL::NUMERIC,
        NULL::NUMERIC,
        t.roll_degrees,
        t.pitch_degrees
    FROM tilt t
    WHERE t.dev_eui = $1
`;

// Retrieve the most recent reading for a sensor
async function getLatestData(devEUI) {
    const result = await pool.query(`
        SELECT *
        FROM (${SENSOR_DATA_SQL}) data
        ORDER BY data.gateway_time DESC
        LIMIT 1
    `, [devEUI]);

    return result.rows[0];
}

// Retrieve all readings for a sensor within [minDate, maxDate], oldest first
// (MapSensor expects sensorData.at(-1) to be the latest reading).
async function getDataInDateRange(devEUI, minDate, maxDate) {
    const result = await pool.query(`
        SELECT *
        FROM (${SENSOR_DATA_SQL}) data
        WHERE data.gateway_time BETWEEN $2 AND $3
        ORDER BY data.gateway_time ASC
    `, [devEUI, minDate, maxDate]);

    return result.rows;
}

module.exports = {
    getLatestData,
    getDataInDateRange
};
