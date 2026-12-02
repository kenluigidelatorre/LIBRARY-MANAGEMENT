require("./server/node_modules/dotenv").config({
    path: "./server/.env"
});

const pool = require("./server/src/config/database");

async function main() {
    try {
        const result = await pool.query(`
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'users'
            ORDER BY ordinal_position;
        `);

        console.log("\nUSERS TABLE COLUMNS:");
        console.table(result.rows);

        const constraints = await pool.query(`
            SELECT conname, contype,
                   pg_get_constraintdef(oid) AS definition
            FROM pg_constraint
            WHERE conrelid = 'public.users'::regclass;
        `);

        console.log("\nUSERS TABLE CONSTRAINTS:");
        console.table(constraints.rows);

    } catch (error) {
        console.error("Inspection error:", error.message);
    } finally {
        await pool.end();
    }
}

main();