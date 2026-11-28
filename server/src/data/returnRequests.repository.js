const pool = require("../config/database");

function mapRequest(row) {
    if (!row) return null;

    return {
        requestId: row.requestId,
        loanId: row.loanId,
        studentId: row.studentId,
        bookId: row.bookId,
        bookTitle: row.bookTitle,
        author: row.author,
        borrowedDate: row.borrowedDate,
        dueDate: row.dueDate,
        returnedDate: row.returnedDate,
        status: row.status,
        requestedAt: row.requestedAt,
        reviewedAt: row.reviewedAt,
        reviewedBy: row.reviewedBy,
        rejectionReason: row.rejectionReason
    };
}

const requestSelect = `
    SELECT
        rr.request_id AS "requestId",
        rr.loan_id AS "loanId",
        rr.student_id AS "studentId",
        l.book_id AS "bookId",
        b.title AS "bookTitle",
        b.author AS "author",
        l.borrowed_date AS "borrowedDate",
        l.due_date AS "dueDate",
        l.returned_date AS "returnedDate",
        rr.status AS "status",
        rr.requested_at AS "requestedAt",
        rr.reviewed_at AS "reviewedAt",
        rr.reviewed_by AS "reviewedBy",
        rr.rejection_reason AS "rejectionReason"
    FROM public.return_requests rr
    INNER JOIN public.loans l
        ON l.loan_id = rr.loan_id
    INNER JOIN public.books b
        ON b.book_id = l.book_id
`;

async function getStudentRequests(userId) {
    const result = await pool.query(
        `${requestSelect}
         INNER JOIN public.student_accounts sa
            ON sa.student_id = rr.student_id
         WHERE sa.user_id = $1
         ORDER BY rr.requested_at DESC`,
        [userId]
    );

    return result.rows.map(mapRequest);
}

async function getAllRequests(filters = {}) {
    const conditions = [];
    const values = [];

    if (filters.status) {
        values.push(String(filters.status).toUpperCase());
        conditions.push(`rr.status = $${values.length}`);
    }

    if (filters.studentId) {
        values.push(filters.studentId);
        conditions.push(`rr.student_id = $${values.length}`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const result = await pool.query(
        `${requestSelect}
         ${where}
         ORDER BY rr.requested_at DESC`,
        values
    );

    return result.rows.map(mapRequest);
}

async function createStudentRequest(userId, loanId) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Confirm ownership and lock the loan.
        const loanResult = await client.query(
            `SELECT
                l.loan_id,
                l.borrower_id,
                l.borrower_type,
                l.status,
                sa.student_id
             FROM public.loans l
             INNER JOIN public.student_accounts sa
                ON sa.student_id = l.borrower_id
             WHERE l.loan_id = $1
               AND sa.user_id = $2
               AND l.borrower_type = 'STUDENT'
             FOR UPDATE OF l`,
            [loanId, userId]
        );

        if (loanResult.rowCount === 0) {
            throw new Error("LOAN_NOT_FOUND");
        }

        const loan = loanResult.rows[0];

        if (!["BORROWED", "OVERDUE"].includes(loan.status)) {
            throw new Error("LOAN_NOT_ACTIVE");
        }

        const result = await client.query(
            `INSERT INTO public.return_requests (
                student_id,
                loan_id
             )
             VALUES ($1, $2)
             RETURNING request_id AS "requestId"`,
            [loan.student_id, loanId]
        );

        await client.query("COMMIT");

        return result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

async function cancelStudentRequest(userId, requestId) {
    const result = await pool.query(
        `UPDATE public.return_requests rr
         SET status = 'CANCELLED'
         FROM public.student_accounts sa
         WHERE rr.student_id = sa.student_id
           AND sa.user_id = $1
           AND rr.request_id = $2
           AND rr.status = 'PENDING'
         RETURNING
            rr.request_id AS "requestId",
            rr.loan_id AS "loanId",
            rr.status AS "status"`,
        [userId, requestId]
    );

    return result.rows[0] || null;
}

async function reviewRequest(requestId, reviewerId, decision, reason = null) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const requestResult = await client.query(
            `SELECT
                rr.request_id,
                rr.loan_id,
                rr.status AS request_status,
                l.book_id,
                l.status AS loan_status
             FROM public.return_requests rr
             INNER JOIN public.loans l
                ON l.loan_id = rr.loan_id
             WHERE rr.request_id = $1
             FOR UPDATE OF rr, l`,
            [requestId]
        );

        if (requestResult.rowCount === 0) {
            throw new Error("RETURN_REQUEST_NOT_FOUND");
        }

        const request = requestResult.rows[0];

        if (request.request_status !== "PENDING") {
            throw new Error("RETURN_REQUEST_ALREADY_REVIEWED");
        }

        if (decision === "APPROVE") {
            if (!["BORROWED", "OVERDUE"].includes(request.loan_status)) {
                throw new Error("LOAN_NOT_ACTIVE");
            }

            // Mark the loan returned.
            await client.query(
                `UPDATE public.loans
                 SET status = 'RETURNED',
                     returned_date = CURRENT_DATE
                 WHERE loan_id = $1`,
                [request.loan_id]
            );

            // Restore one available copy.
            await client.query(
                `UPDATE public.books
                 SET available_quantity = available_quantity + 1,
                     status = 'AVAILABLE'
                 WHERE book_id = $1
                   AND available_quantity < quantity`,
                [request.book_id]
            );

            const bookResult = await client.query(
                `SELECT available_quantity, quantity
                 FROM public.books
                 WHERE book_id = $1`,
                [request.book_id]
            );

            if (
                bookResult.rowCount === 0 ||
                Number(bookResult.rows[0].available_quantity) >
                    Number(bookResult.rows[0].quantity)
            ) {
                throw new Error("BOOK_INVENTORY_UPDATE_FAILED");
            }
        }

        const newStatus = decision === "APPROVE"
            ? "APPROVED"
            : "REJECTED";

        const result = await client.query(
            `UPDATE public.return_requests
             SET status = $1,
                 reviewed_by = $2,
                 reviewed_at = CURRENT_TIMESTAMP,
                 rejection_reason = $3
             WHERE request_id = $4
             RETURNING
                request_id AS "requestId",
                loan_id AS "loanId",
                status`,
            [
                newStatus,
                reviewerId,
                decision === "REJECT" ? reason : null,
                requestId
            ]
        );

        await client.query("COMMIT");

        return result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

module.exports = {
    getStudentRequests,
    getAllRequests,
    createStudentRequest,
    cancelStudentRequest,
    reviewRequest
};