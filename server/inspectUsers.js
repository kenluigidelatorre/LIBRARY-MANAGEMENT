require("dotenv").config({ path: "server/.env" });

const pool = require("./src/config/database");

async function inspectDatabase() {
    try {
        const table = await pool.query(`
            SELECT EXISTS (
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'public'
                AND table_name = 'users'
            ) AS exists;
        `);

        console.log("\n--- USERS TABLE EXISTS ---");
        console.log(table.rows[0]);

        if (table.rows[0].exists) {
            const columns = await pool.query(`
                SELECT column_name, data_type, is_nullable, column_default
                FROM information_schema.columns
                WHERE table_schema = 'public'
                AND table_name = 'users'
                ORDER BY ordinal_position;
            `);

            console.log("\n--- USERS TABLE COLUMNS ---");
            console.table(columns.rows);

            const constraints = await pool.query(`
                SELECT conname, pg_get_constraintdef(oid) AS definition
                FROM pg_constraint
                WHERE conrelid = 'public.users'::regclass;
            `);

            console.log("\n--- USERS TABLE CONSTRAINTS ---");
            console.table(constraints.rows);

            const roles = await pool.query(`
                SELECT role, COUNT(*) AS account_count
                FROM public.users
                GROUP BY role
                ORDER BY role;
            `);

            console.log("\n--- EXISTING USER ROLES ---");
            console.table(roles.rows);
        }
    } catch (error) {
        console.error("Inspection failed:", error.message);
    } finally {
        await pool.end();
    }
}

inspectDatabase();
