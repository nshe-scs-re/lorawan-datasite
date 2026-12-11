// For ease of adding to the web_assets db
// Author: Jacob Campau

const Database = require("better-sqlite3");
const readline = require("node:readline/promises");
const fs = require("node:fs");
const path = require("node:path");

const dbPath = path.join(__dirname, "web_assets.db");

// Allowed categories; users pick from this list instead of typing names
const CATEGORY_OPTIONS = [
    "home",
    "map",
    "onboarding",
    "data",
    "technology",
    "about",
    "api",
    "global",
    "test"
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
            throw new Error("web_assets.db does not exist.");
        }

        db = new Database(dbPath, { fileMustExist: true });
        db.pragma("foreign_keys = ON");

        let running = true;
        while (running) {
            console.log("\n=== LoRaWAN-TCC Asset Management ===");
            console.log("1. Add new asset");
            console.log("2. View all asset IDs");
            console.log("3. Edit asset by ID");
            console.log("4. View asset details by ID");
            console.log("5. Exit");
            const choice = (await rl.question("\nSelect an option: ")).trim();

            try {
                switch (choice) {
                    case "1":
                        await addNewAsset(db);
                        break;
                    case "2":
                        viewAllAssetIds(db);
                        break;
                    case "3":
                        const editAssetId = Number(await rl.question("Enter asset ID: "));
                        if (editAssetId <= 0) {
                            console.log("Please enter a valid asset ID.");
                            break;
                        }

                        await editAsset(db, editAssetId);
                        break;
                    case "4":
                        const viewAssetId = Number(await rl.question("Enter asset ID: "));
                        if (viewAssetId <= 0) {
                            console.log("Please enter a valid asset ID.");
                            break;
                        }
                        
                        viewAssetDetails(db, viewAssetId);
                        break;
                    case "5":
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

// Let the user pick one or more categories by number (e.g. "1, 3, 5").
// When allowBlank is true, blank input returns an empty array (keep current categories).
async function selectCategories(allowBlank) {
    console.log("\nCategories:");
    CATEGORY_OPTIONS.forEach((name, index) => console.log(`  ${index + 1}. ${name}`));

    while (true) {
        const input = (await rl.question("Select categories by number (comma-separated): ")).trim();
        if (!input && allowBlank) {
            return [];
        }

        const selections = input.split(",").map(value => value.trim()).filter(Boolean).map(Number);
        const valid = selections.length > 0 && selections.every(
            selection => Number.isInteger(selection) && CATEGORY_OPTIONS[selection - 1]
        );

        if (valid) {
            // Remove duplicates while keeping the order entered
            return [...new Set(selections.map(selection => CATEGORY_OPTIONS[selection - 1]))];
        }

        console.log(
            `Please enter numbers from 1 to ${CATEGORY_OPTIONS.length}, separated by commas` +
            (allowBlank ? ", or leave blank." : ".")
        );
    }
}

// Adding a new asset to the db
async function addNewAsset(db){
    console.log("\n=== LoRaWAN-TCC Asset Entry ===\n");

    // Collect information from user
    const title = (await rl.question("Asset title: ")).trim();
    const description = (await rl.question("Description: ")).trim();
    const filePath = (await rl.question("File path: ")).trim();
    const fileType = (await rl.question("File type: ")).trim();

    // Choose one or more categories from the allowed list
    const categories = await selectCategories(false);

    const tagsInput = await rl.question(
        "Tags (comma-separated): "
    );

    // Split tags by commas
    const tags = tagsInput.split(",").map(value => value.trim()).filter(Boolean);

    // Validate required fields
    if (!title || !filePath || !fileType) {
        throw new Error("Title, file path, and file type are required.");
    }

    // Prepare SQL statements
    const insertAsset = db.prepare(`
        INSERT INTO asset
        (title, description, file_path, file_type)
        VALUES (?, ?, ?, ?)
    `);

    const insertCategory = db.prepare(`
        INSERT OR IGNORE INTO category (name)
        VALUES (?)
    `);

    const findCategory = db.prepare(`
        SELECT category_id FROM category WHERE name = ?
    `);

    const linkCategory = db.prepare(`
        INSERT OR IGNORE INTO asset_category
        (asset_id, category_id)
        VALUES (?, ?)
    `);

    const insertTag = db.prepare(`
        INSERT OR IGNORE INTO tag (name)
        VALUES (?)
    `);

    const findTag = db.prepare(`
        SELECT tag_id FROM tag WHERE name = ?
    `);

    const linkTag = db.prepare(`
        INSERT OR IGNORE INTO asset_tag
        (asset_id, tag_id)
        VALUES (?, ?)
    `);

    // Insert asset and its relationships
    const addAsset = db.transaction(() => {
        const result = insertAsset.run(
            title,
            description || null,
            filePath,
            fileType
        );
        const assetId = result.lastInsertRowid;

        for (const category of categories) {
            insertCategory.run(category);
            const categoryId = findCategory.get(category).category_id;
            linkCategory.run(assetId, categoryId);
        }

        for (const tag of tags) {
            insertTag.run(tag);
            const tagId = findTag.get(tag).tag_id;
            linkTag.run(assetId, tagId);
        }

        return assetId;
    });

    const assetId = addAsset();

    console.log("\nAsset added successfully!");
    console.log(`Asset ID: ${assetId}`);
}

// View the current assets and their asset ID
function viewAllAssetIds(db){
    console.log("\n=== Existing Assets ===\n");

    const assets = db.prepare(`
        SELECT a.asset_id, a.title, a.description,
            (SELECT GROUP_CONCAT(c.name, ', ')
             FROM asset_category ac
             JOIN category c ON c.category_id = ac.category_id
             WHERE ac.asset_id = a.asset_id) AS categories,
            (SELECT GROUP_CONCAT(t.name, ', ')
             FROM asset_tag at
             JOIN tag t ON t.tag_id = at.tag_id
             WHERE at.asset_id = a.asset_id) AS tags
        FROM asset a
        ORDER BY a.asset_id
    `).all();

    if (assets.length === 0) {
        console.log("No assets found.");
        return;
    }

    printTable(assets);
}

// Edit a specific asset via the ID
async function editAsset(db, assetId){
    const asset = db.prepare(`
        SELECT asset_id, title, description, file_path, file_type
        FROM asset
        WHERE asset_id = ?
    `).get(assetId);

    if (!asset) {
        console.log("Asset not found.");
        return;
    }

    console.log(`\n=== Asset ${assetId} Current Values ===\n`);
    printTable([asset]);

    console.log("\n=== Change Information ===\n")
    console.log("(If staying the same, keep blank)")

    // Collect new information
    const title = (await rl.question("Asset title: ")).trim();
    const description = (await rl.question("Description: ")).trim();
    const filePath = (await rl.question("File path: ")).trim();
    const fileType = (await rl.question("File type: ")).trim();

    const newTitle = title || asset.title;
    const newDescription = description || asset.description;
    const newFilePath = filePath || asset.file_path;
    const newFileType = fileType || asset.file_type;

    // Choose one or more categories (blank keeps the current ones)
    const newCategories = await selectCategories(true);

    const tagsInput = await rl.question(
        "Tags (comma-separated): "
    );

    // Split new tags by commas
    const newTags = tagsInput.split(",").map(value => value.trim()).filter(Boolean);

    // Prepare SQL statements
    const editAsset = db.prepare(`
        UPDATE asset
        SET title = ?,
            description = ?,
            file_path = ?,
            file_type = ?
        Where asset_id = ?
    `);

    const insertCategory = db.prepare(`
        INSERT OR IGNORE INTO category (name)
        VALUES (?)
    `);

    const findCategory = db.prepare(`
        SELECT category_id FROM category WHERE name = ?
    `);

    const linkCategory = db.prepare(`
        INSERT OR IGNORE INTO asset_category
        (asset_id, category_id)
        VALUES (?, ?)
    `);

    const deleteCategories = db.prepare(`
        DELETE FROM asset_category
        WHERE asset_id = ?
    `);

    const insertTag = db.prepare(`
        INSERT OR IGNORE INTO tag (name)
        VALUES (?)
    `);

    const findTag = db.prepare(`
        SELECT tag_id FROM tag WHERE name = ?
    `);

    const deleteTags = db.prepare(`
        DELETE FROM asset_tag
        WHERE asset_id = ?
    `);

    const linkTag = db.prepare(`
        INSERT OR IGNORE INTO asset_tag
        (asset_id, tag_id)
        VALUES (?, ?)
    `);

    // Edit asset and its relationships
    const update = db.transaction(() => {
        editAsset.run(
            newTitle,
            newDescription,
            newFilePath,
            newFileType,
            assetId
        );

        if(newCategories.length > 0){
            deleteCategories.run(assetId);
            for (const category of newCategories) {
                insertCategory.run(category);
                const categoryId = findCategory.get(category).category_id;
                linkCategory.run(assetId, categoryId);
            }
        }

        if(newTags.length > 0){
            deleteTags.run(assetId);
            for (const tag of newTags) {
                insertTag.run(tag);
                const tagId = findTag.get(tag).tag_id;
                linkTag.run(assetId, tagId);
            }
        }
    });

    update();

    console.log("\nAsset edited successfully!");
    console.log(`Asset ID: ${assetId}`);
}

// View the whole asset information via the ID
function viewAssetDetails(db, assetId){
    // Subqueries keep categories and tags from multiplying each other's rows
    const asset = db.prepare(`
        SELECT a.*,
            (SELECT GROUP_CONCAT(c.name, ', ')
             FROM asset_category ac
             JOIN category c ON c.category_id = ac.category_id
             WHERE ac.asset_id = a.asset_id) AS categories,
            (SELECT GROUP_CONCAT(t.name, ', ')
             FROM asset_tag at
             JOIN tag t ON t.tag_id = at.tag_id
             WHERE at.asset_id = a.asset_id) AS tags
        FROM asset a
        WHERE a.asset_id = ?
    `).get(assetId);

    if (!asset) {
        console.log("Asset not found.");
        return;
    }

    console.log(`\n=== Viewing Asset ${assetId} ===\n`);
    printTable([asset]);
}