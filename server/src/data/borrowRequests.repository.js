const pool = require("../config/database");

const getStudentIdByUserId = async (userId) => {
    const result = await pool.query(
        `SELECT student_id
         FROM student_accounts
         WHERE user_id = $1`,
        [userId]
    );

    if (!result.rows.length) {
        throw new Error("STUDENT_ACCOUNT_NOT_FOUND");
    }

    return result.rows[0].student_id;
};

// STUDENT: Submit a borrow request.
const createRequest = async (userId, bookId) => {
    const studentId = await getStudentIdByUserId(userId);

    const bookResult = await pool.query(
        `SELECT book_id, available_quantity
         FROM books
         WHERE book_id = $1`,
        [bookId]
    );

    if (!bookResult.rows.length) {
        throw new Error("BOOK_NOT_FOUND");
    }

    if (Number(bookResult.rows[0].available_quantity) <= 0) {
        throw new Error("BOOK_NOT_AVAILABLE");
    }

    try {
        const result = await pool.query(
            `INSERT INTO borrow_requests (student_id, book_id)
             VALUES ($1, $2)
             RETURNING
                request_id AS "requestId",
                student_id AS "studentId",
                book_id AS "bookId",
                status,
                requested_at AS "requestedAt"`,
            [studentId, bookId]
        );

        return result.rows[0];
    } catch (error) {
        if (error.code === "23505") {
            throw new Error("DUPLICATE_PENDING_REQUEST");
        }

        throw error;
    }
};

// STUDENT: View only their own requests.
const getStudentRequests = async (userId) => {
    const studentId = await getStudentIdByUserId(userId);

    const result = await pool.query(`
        SELECT
            br.request_id AS "requestId",
            br.student_id AS "studentId",
            br.book_id AS "bookId",
            b.title AS "bookTitle",
            b.author AS "bookAuthor",
            br.status,
            br.requested_at AS "requestedAt",
            br.reviewed_at AS "reviewedAt",
            br.rejection_reason AS "rejectionReason",
            br.loan_id AS "loanId"
        FROM borrow_requests br
        JOIN books b ON b.book_id = br.book_id
        WHERE br.student_id = $1
        ORDER BY br.requested_at DESC
    `, [studentId]);

    return result.rows;
};

// STUDENT: Cancel only their own pending request.
const cancelStudentRequest = async (userId, requestId) => {
    const result = await pool.query(`
        UPDATE borrow_requests br
        SET status = 'CANCELLED'
        FROM student_accounts sa
        WHERE br.request_id = $1
          AND br.student_id = sa.student_id
          AND sa.user_id = $2
          AND br.status = 'PENDING'
        RETURNING
            br.request_id AS "requestId",
            br.student_id AS "studentId",
            br.book_id AS "bookId",
            br.status,
            br.requested_at AS "requestedAt"
    `, [requestId, userId]);

    return result.rows[0] || null;
};

// ADMIN / LIBRARY STAFF: View requests.
const getAllRequests = async (status) => {
    const values = [];
    let whereClause = "";

    if (status) {
        values.push(status);
        whereClause = "WHERE br.status = $1";
    }

    const result = await pool.query(`
        SELECT
            br.request_id AS "requestId",
            br.student_id AS "studentId",
            u.full_name AS "studentName",
            br.book_id AS "bookId",
            b.title AS "bookTitle",
            b.author AS "bookAuthor",
            br.status,
            br.requested_at AS "requestedAt",
            br.reviewed_at AS "reviewedAt",
            br.rejection_reason AS "rejectionReason",
            br.loan_id AS "loanId"
        FROM borrow_requests br
        JOIN student_accounts sa ON sa.student_id = br.student_id
        JOIN users u ON u.id = sa.user_id
        JOIN books b ON b.book_id = br.book_id
        ${whereClause}
        ORDER BY
            CASE WHEN br.status = 'PENDING' THEN 0 ELSE 1 END,
            br.requested_at DESC
    `, values);

    return result.rows;
};

// ADMIN / LIBRARY STAFF: Approve or reject a pending request.
const reviewRequest = async (
    requestId,
    reviewerId,
    decision,
    rejectionReason = null
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const requestResult = await client.query(`
            SELECT
                request_id,
                student_id,
                book_id,
                status
            FROM borrow_requests
            WHERE request_id = $1
            FOR UPDATE
        `, [requestId]);

        if (!requestResult.rows.length) {
            throw new Error("REQUEST_NOT_FOUND");
        }

        const request = requestResult.rows[0];

        if (request.status !== "PENDING") {
            throw new Error("REQUEST_ALREADY_REVIEWED");
        }

        // Rejection does not create a loan or change inventory.
        if (decision === "REJECTED") {
            const rejected = await client.query(`
                UPDATE borrow_requests
                SET
                    status = 'REJECTED',
                    reviewed_by = $1,
                    reviewed_at = CURRENT_TIMESTAMP,
                    rejection_reason = $2
                WHERE request_id = $3
                RETURNING
                    request_id AS "requestId",
                    student_id AS "studentId",
                    book_id AS "bookId",
                    status,
                    reviewed_at AS "reviewedAt",
                    rejection_reason AS "rejectionReason"
            `, [reviewerId, rejectionReason, requestId]);

            await client.query("COMMIT");
            return rejected.rows[0];
        }

        if (decision !== "APPROVED") {
            throw new Error("INVALID_REQUEST_DECISION");
        }

        // Lock the book and verify current inventory.
        const bookResult = await client.query(`
            SELECT available_quantity
            FROM books
            WHERE book_id = $1
            FOR UPDATE
        `, [request.book_id]);

        if (!bookResult.rows.length) {
            throw new Error("BOOK_NOT_FOUND");
        }

        if (Number(bookResult.rows[0].available_quantity) <= 0) {
            throw new Error("BOOK_NOT_AVAILABLE");
        }

        // Use the same lock as the existing staff loan creation.
        await client.query(
            "SELECT pg_advisory_xact_lock($1)",
            [741852964]
        );

        const idResult = await client.query(`
            SELECT COALESCE(
                MAX(CAST(SUBSTRING(loan_id FROM 4) AS INTEGER)),
                5000
            ) + 1 AS next_id
            FROM loans
            WHERE loan_id ~ '^LN-[0-9]+$'
        `);

        const loanId = `LN-${idResult.rows[0].next_id}`;

        // Create the actual loan with the existing 14-day loan period.
        const loanResult = await client.query(`
            INSERT INTO loans (
                loan_id,
                borrower_id,
                borrower_type,
                book_id,
                borrowed_date,
                due_date,
                status
            )
            VALUES (
                $1,
                $2,
                'STUDENT',
                $3,
                CURRENT_DATE,
                CURRENT_DATE + 14,
                'BORROWED'
            )
            RETURNING
                loan_id AS "loanId",
                borrower_id AS "borrowerId",
                borrower_type AS "borrowerType",
                book_id AS "bookId",
                borrowed_date AS "borrowedDate",
                due_date AS "dueDate",
                returned_date AS "returnedDate",
                status
        `, [loanId, request.student_id, request.book_id]);

        // Decrease inventory only after successful loan insertion.
        await client.query(`
            UPDATE books
            SET
                available_quantity = available_quantity - 1,
                status = CASE
                    WHEN available_quantity - 1 <= 0
                    THEN 'UNAVAILABLE'
                    ELSE 'AVAILABLE'
                END
            WHERE book_id = $1
        `, [request.book_id]);

        // Link the approved request to the created loan.
        await client.query(`
            UPDATE borrow_requests
            SET
                status = 'APPROVED',
                reviewed_by = $1,
                reviewed_at = CURRENT_TIMESTAMP,
                loan_id = $2
            WHERE request_id = $3
        `, [reviewerId, loanId, requestId]);

        await client.query("COMMIT");

        return {
            requestId,
            studentId: request.student_id,
            bookId: request.book_id,
            status: "APPROVED",
            loan: loanResult.rows[0]
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

module.exports = {
    createRequest,
    getStudentRequests,
    cancelStudentRequest,
    getAllRequests,
    reviewRequest
};
