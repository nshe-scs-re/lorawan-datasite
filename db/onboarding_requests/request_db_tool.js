// For ease of viewing the onboarding_request db

const Database = require("better-sqlite3");
const readline = require("node:readline/promises");
const fs = require("node:fs");
const path = require("node:path");

const dbPath = path.join(__dirname, "onboarding_request.db");

// Request statuses; the index is the status_id stored in the db (0 pending, 1 approved, 2 denied)
const STATUS_OPTIONS = [
    "pending",
    "approved",
    "denied"
];

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function main() {
    let db;

    try {
        // Verify database exists
        if (!fs.existsSync(dbPath)) {
            throw new Error("onboarding_request.db does not exist.");
        }

        db = new Database(dbPath, { fileMustExist: true });
        db.pragma("foreign_keys = ON");

        let running = true;
        while (running) {
            console.log("\n=== LoRaWAN-TCC Request Management ===");
            console.log("1. View all requests");
            console.log("2. View all requests by status");
            console.log("3. View request by ID");
            console.log("4. Exit");
            const choice = (await rl.question("\nSelect an option: ")).trim();

            try {
                switch (choice) {
                    case "1":
                        viewAllRequests(db);
                        break;
                    case "2":
                        const statusId = await selectStatus();
                        viewRequestsByStatus(db, statusId);
                        break;
                    case "3":
                        const requestId = Number(await rl.question("Enter request ID: "));
                        if (!Number.isInteger(requestId) || requestId <= 0) {
                            console.log("Please enter a valid request ID.");
                            break;
                        }

                        viewRequestDetails(db, requestId);
                        break;
                    case "4":
                        running = false;
                        break;
                    default:
                        console.log("Invalid option. Try again.");
                }
            } catch (error) {
                console.error("\nError:", error.message);
            }
        }
    } catch (error) {
        console.error("\nError:", error.message);
        process.exitCode = 1;
    } finally {
        if (db) {
            db.close();
        }
        rl.close();
    }
}

main();

// Longest a table cell line can be before its text wraps onto the next line
const MAX_CELL_WIDTH = 40;

// Split text into lines no longer than width, breaking on spaces when possible
function wrapText(text, width) {
    const lines = [];
    for (const paragraph of String(text).split("\n")) {
        let line = "";
        for (let word of paragraph.split(" ")) {
            // Hard-break words that are longer than a whole line
            while (word.length > width) {
                if (line) {
                    lines.push(line);
                    line = "";
                }
                lines.push(word.slice(0, width));
                word = word.slice(width);
            }

            if (!line) {
                line = word;
            } else if (line.length + 1 + word.length <= width) {
                line += " " + word;
            } else {
                lines.push(line);
                line = word;
            }
        }
        lines.push(line);
    }
    return lines;
}

// Print rows like console.table, but wrap long values onto multiple lines
function printTable(rows) {
    const columns = Object.keys(rows[0]);

    // Wrap every cell, then size each column to its widest line
    const wrappedRows = rows.map(row => columns.map(column =>
        wrapText(row[column] ?? "", MAX_CELL_WIDTH)
    ));
    const widths = columns.map((column, i) => Math.max(
        column.length,
        ...wrappedRows.map(cells => Math.max(...cells[i].map(line => line.length)))
    ));

    const border = (left, middle, right) =>
        left + widths.map(width => "─".repeat(width + 2)).join(middle) + right;
    const printLine = values =>
        console.log("│" + values.map((value, i) => ` ${value.padEnd(widths[i])} `).join("│") + "│");

    console.log(border("┌", "┬", "┐"));
    printLine(columns);
    console.log(border("├", "┼", "┤"));
    wrappedRows.forEach((cells, rowIndex) => {
        const height = Math.max(...cells.map(lines => lines.length));
        for (let lineIndex = 0; lineIndex < height; lineIndex++) {
            printLine(cells.map(lines => lines[lineIndex] ?? ""));
        }
        console.log(rowIndex < wrappedRows.length - 1 ? border("├", "┼", "┤") : border("└", "┴", "┘"));
    });
}

// Let the user pick a status by number. Returns its status_id.
async function selectStatus() {
    console.log("\nStatuses:");
    STATUS_OPTIONS.forEach((name, index) => console.log(`  ${index + 1}. ${name}`));

    while (true) {
        const selection = Number((await rl.question("Select a status by number: ")).trim());

        if (Number.isInteger(selection) && STATUS_OPTIONS[selection - 1]) {
            return selection - 1;
        }

        console.log(`Please enter a number from 1 to ${STATUS_OPTIONS.length}.`);
    }
}

// Turn a status_id into its name for display
function statusName(statusId) {
    return STATUS_OPTIONS[statusId] ?? `unknown (${statusId})`;
}

// Summary of each request: one row per request, with device, project, and counts
const REQUEST_SUMMARY_SQL = `
    SELECT r.request_id, r.status_id,
        (SELECT dm.name
         FROM device_metadata dm
         WHERE dm.request_id = r.request_id) AS device_name,
        (SELECT st.make || ' ' || st.model
         FROM device_metadata dm
         JOIN sensor_type st ON st.sensor_type_id = dm.sensor_type_id
         WHERE dm.request_id = r.request_id) AS sensor,
        (SELECT p.name
         FROM project_history ph
         JOIN project p ON p.project_id = ph.project_id
         WHERE ph.request_id = r.request_id) AS project,
        (SELECT ph.contact_email
         FROM project_history ph
         WHERE ph.request_id = r.request_id) AS contact_email,
        (SELECT COUNT(*)
         FROM device_comment dc
         WHERE dc.request_id = r.request_id) AS comments,
        (SELECT COUNT(*)
         FROM device_image di
         WHERE di.request_id = r.request_id) AS images
    FROM onboard_requests r
`;

// Replace status_id with its name so the tables are readable
function withStatusNames(requests) {
    return requests.map(({ status_id, ...rest }) => ({
        request_id: rest.request_id,
        status: statusName(status_id),
        ...rest
    }));
}

// View every request and its request ID
function viewAllRequests(db){
    console.log("\n=== Existing Requests ===\n");

    const requests = db.prepare(`
        ${REQUEST_SUMMARY_SQL}
        ORDER BY r.request_id
    `).all();

    if (requests.length === 0) {
        console.log("No requests found.");
        return;
    }

    printTable(withStatusNames(requests));
}

// View only the requests with the chosen status
function viewRequestsByStatus(db, statusId){
    console.log(`\n=== ${statusName(statusId)} Requests ===\n`);

    const requests = db.prepare(`
        ${REQUEST_SUMMARY_SQL}
        WHERE r.status_id = ?
        ORDER BY r.request_id
    `).all(statusId);

    if (requests.length === 0) {
        console.log(`No ${statusName(statusId)} requests found.`);
        return;
    }

    printTable(withStatusNames(requests));
}

// View the whole request information via the ID
function viewRequestDetails(db, requestId){
    const request = db.prepare(`
        SELECT request_id, status_id
        FROM onboard_requests
        WHERE request_id = ?
    `).get(requestId);

    if (!request) {
        console.log("Request not found.");
        return;
    }

    const device = db.prepare(`
        SELECT st.make, st.model, st.description AS sensor_description, dm.*
        FROM device_metadata dm
        JOIN sensor_type st ON st.sensor_type_id = dm.sensor_type_id
        WHERE dm.request_id = ?
    `).get(requestId);

    const project = db.prepare(`
        SELECT p.name AS project_name, ph.deployment_datetime,
            ph.latitude, ph.longitude,
            ph.contact_first_name, ph.contact_last_name, ph.contact_email
        FROM project_history ph
        JOIN project p ON p.project_id = ph.project_id
        WHERE ph.request_id = ?
    `).get(requestId);

    const comments = db.prepare(`
        SELECT comment_id, datetime, comment
        FROM device_comment
        WHERE request_id = ?
        ORDER BY datetime, comment_id
    `).all(requestId);

    const images = db.prepare(`
        SELECT image_id, datetime, image_type, image_path
        FROM device_image
        WHERE request_id = ?
        ORDER BY datetime, image_id
    `).all(requestId);

    console.log(`\n=== Viewing Request ${requestId} ===\n`);
    printTable([{ request_id: request.request_id, status: statusName(request.status_id) }]);

    // Device metadata has many columns, so show it as field/value rows
    console.log("\n--- Device ---\n");
    if (device) {
        const { metadata_id, request_id, sensor_type_id, ...fields } = device;
        printTable(Object.entries(fields).map(([field, value]) => ({ field, value })));
    } else {
        console.log("No device metadata.");
    }

    console.log("\n--- Project ---\n");
    if (project) {
        printTable(Object.entries(project).map(([field, value]) => ({ field, value })));
    } else {
        console.log("No project history.");
    }

    console.log("\n--- Comments ---\n");
    if (comments.length > 0) {
        printTable(comments);
    } else {
        console.log("No comments.");
    }

    console.log("\n--- Images ---\n");
    if (images.length > 0) {
        printTable(images);
    } else {
        console.log("No images.");
    }
}
