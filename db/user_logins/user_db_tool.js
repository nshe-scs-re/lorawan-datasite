// For ease of viewing and adding to the user_login db

const Database = require("better-sqlite3");
const readline = require("node:readline/promises");
const fs = require("node:fs");
const path = require("node:path");

const dbPath = path.join(__dirname, "user_login.db");

// New users are registered through the login API so password rules and hashing stay in one place
const REGISTER_URL = process.env.REGISTER_URL || "http://localhost:8080/api/logins/register";

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function main() {
    let db;

    try {
        // Verify database exists
        if (!fs.existsSync(dbPath)) {
            throw new Error("user_login.db does not exist.");
        }

        db = new Database(dbPath, { fileMustExist: true });
        db.pragma("foreign_keys = ON");

        let running = true;
        while (running) {
            console.log("\n=== LoRaWAN-TCC User Management ===");
            console.log("1. View all users");
            console.log("2. Add a user");
            console.log("3. View a user's logs by user ID");
            console.log("4. Exit");
            const choice = (await rl.question("\nSelect an option: ")).trim();

            try {
                switch (choice) {
                    case "1":
                        viewAllUsers(db);
                        break;
                    case "2":
                        await addUser();
                        break;
                    case "3":
                        const userId = Number(await rl.question("Enter user ID: "));
                        if (!Number.isInteger(userId) || userId <= 0) {
                            console.log("Please enter a valid user ID.");
                            break;
                        }

                        viewUserLogs(db, userId);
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

// View the current users and their user ID (password hashes are never shown)
function viewAllUsers(db){
    console.log("\n=== Existing Users ===\n");

    const users = db.prepare(`
        SELECT u.user_id, u.first_name, u.last_name, u.email,
            CASE u.is_active WHEN 1 THEN 'yes' ELSE 'no' END AS is_active,
            CASE u.can_onboard WHEN 1 THEN 'yes' ELSE 'no' END AS can_onboard,
            (SELECT MAX(ua.logged_in_at)
             FROM user_activity ua
             WHERE ua.user_id = u.user_id) AS last_login
        FROM user_information u
        ORDER BY u.user_id
    `).all();

    if (users.length === 0) {
        console.log("No users found.");
        return;
    }

    printTable(users);
}

// Adding a new user through the login API's register route
async function addUser(){
    console.log("\n=== LoRaWAN-TCC User Entry ===\n");

    // Collect information from user
    const firstName = (await rl.question("First name: ")).trim();
    const lastName = (await rl.question("Last name: ")).trim();
    const email = (await rl.question("Email: ")).trim();
    const password = await rl.question("Password: ");

    // The API checks required fields, password length, and duplicate emails
    let response;
    try {
        response = await fetch(REGISTER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                first_name: firstName,
                last_name: lastName,
                email: email,
                password: password
            })
        });
    } catch (error) {
        throw new Error(`Could not reach the login API at ${REGISTER_URL}. Is it running?`);
    }

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(body.error || `Login API responded with status ${response.status}.`);
    }

    console.log("\nUser added successfully!");
    console.log(`User ID: ${body.user_id}`);
}

// View a user's login logs via the ID
function viewUserLogs(db, userId){
    const user = db.prepare(`
        SELECT user_id, first_name, last_name, email
        FROM user_information
        WHERE user_id = ?
    `).get(userId);

    if (!user) {
        console.log("User not found.");
        return;
    }

    const logs = db.prepare(`
        SELECT activity_id, ip_address, logged_in_at
        FROM user_activity
        WHERE user_id = ?
        ORDER BY logged_in_at DESC, activity_id DESC
    `).all(userId);

    console.log(`\n=== Viewing User ${userId} Logs ===\n`);
    printTable([user]);

    if (logs.length === 0) {
        console.log("\nNo logs found for this user.");
        return;
    }

    console.log(`\nLogins: ${logs.length}\n`);
    printTable(logs);
}
