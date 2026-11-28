const pool = require("../config/database");

const getAllFines = async (filters = {}) => {
    let query = `
        SELECT
            fine_id AS "fineId",
            borrower_id AS "borrowerId",
            borrower_type AS "borrowerType",
            loan_id AS "loanId",
            amount,
            reason,
            status
        FROM fines
    `;

    const values = [];
    const conditions = [];

    if (filters.borrowerType) {
        values.push(filters.borrowerType);
        conditions.push(`borrower_type = $${values.length}`);
    }

    if (filters.borrowerId) {
        values.push(filters.borrowerId);
        conditions.push(`borrower_id = $${values.length}`);
    }

    if (filters.status) {
        values.push(filters.status);
        conditions.push(`status = $${values.length}`);
    }

    if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += " ORDER BY fine_id";

    const result = await pool.query(query, values);
    return result.rows;
};

// Retrieve only fines belonging to the logged-in student.
const getStudentFinesByUserId = async (userId) => {
    const result = await pool.query(
        `
        SELECT
            f.fine_id AS "fineId",
            f.borrower_id AS "borrowerId",
            f.borrower_type AS "borrowerType",
            f.loan_id AS "loanId",
            f.amount,
            f.reason,
            f.status,

            payment.payment_id AS "paymentId",
            payment.payment_method AS "paymentMethod",
            payment.payment_reference AS "paymentReference",
            payment.paid_date AS "paidDate",
            payment.status AS "paymentStatus"

        FROM fines f

        INNER JOIN student_accounts sa
            ON sa.student_id = f.borrower_id

        LEFT JOIN LATERAL (
            SELECT
                fp.payment_id,
                fp.payment_method,
                fp.payment_reference,
                fp.paid_date,
                fp.status
            FROM finance_payments fp
            WHERE fp.fine_id = f.fine_id
              AND fp.borrower_id = f.borrower_id
              AND fp.borrower_type = 'STUDENT'
            ORDER BY fp.paid_date DESC, fp.payment_id DESC
            LIMIT 1
        ) payment ON TRUE

        WHERE sa.user_id = $1
          AND f.borrower_type = 'STUDENT'

        ORDER BY f.fine_id DESC
        `,
        [userId]
    );

    return result.rows;
};

const getFineById = async (fineId) => {
    const result = await pool.query(
        `
        SELECT
            fine_id AS "fineId",
            borrower_id AS "borrowerId",
            borrower_type AS "borrowerType",
            loan_id AS "loanId",
            amount,
            reason,
            status
        FROM fines
        WHERE fine_id = $1
        `,
        [fineId]
    );

    return result.rows[0] || null;
};

const createFine = async (fine) => {
    if (fine.loanId) {
        const loanResult = await pool.query(
            "SELECT loan_id FROM loans WHERE loan_id = $1",
            [fine.loanId]
        );

        if (loanResult.rows.length === 0) {
            throw new Error("LOAN_NOT_FOUND");
        }
    }

    const idResult = await pool.query(`
        SELECT COALESCE(
            MAX(CAST(SUBSTRING(fine_id FROM 4) AS INTEGER)),
            2000
        ) + 1 AS next_id
        FROM fines
        WHERE fine_id LIKE 'FN-%'
    `);

    const fineId = `FN-${idResult.rows[0].next_id}`;

    const result = await pool.query(
        `
        INSERT INTO fines (
            fine_id,
            borrower_id,
            borrower_type,
            loan_id,
            amount,
            reason,
            status
        )
        VALUES ($1, $2, $3, $4, $5, $6, 'UNPAID')
        RETURNING
            fine_id AS "fineId",
            borrower_id AS "borrowerId",
            borrower_type AS "borrowerType",
            loan_id AS "loanId",
            amount,
            reason,
            status
        `,
        [
            fineId,
            fine.borrowerId,
            fine.borrowerType,
            fine.loanId || null,
            fine.amount,
            fine.reason
        ]
    );

    return result.rows[0];
};

const updateFine = async (fineId, fine) => {
    if (
        !fine ||
        !["UNPAID", "WAIVED"].includes(
            String(fine.status || "").toUpperCase()
        )
    ) {
        throw new Error("INVALID_FINE_STATUS");
    }

    const result = await pool.query(
        `
        UPDATE fines
        SET status = $1
        WHERE fine_id = $2
          AND status <> 'PAID'
        RETURNING
            fine_id AS "fineId",
            borrower_id AS "borrowerId",
            borrower_type AS "borrowerType",
            loan_id AS "loanId",
            amount,
            reason,
            status
        `,
        [String(fine.status).toUpperCase(), fineId]
    );

    return result.rows[0] || null;
};

module.exports = {
    getAllFines,
    getStudentFinesByUserId,
    getFineById,
    createFine,
    updateFine
};