const pool = require("../config/database");

// Resolve the authenticated user's official student ID.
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

// ADMIN / LIBRARY STAFF: View reservations.
const getAllReservations = async (filters = {}) => {
    const values = [];
    const conditions = [];

    if (filters.borrowerType) {
        values.push(String(filters.borrowerType).toUpperCase());
        conditions.push(`r.borrower_type = $${values.length}`);
    }

    if (filters.borrowerId) {
        values.push(filters.borrowerId);
        conditions.push(`r.borrower_id = $${values.length}`);
    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const result = await pool.query(
        `
        SELECT
            r.reservation_id AS "reservationId",
            r.borrower_id AS "borrowerId",
            r.borrower_type AS "borrowerType",
            r.book_id AS "bookId",
            b.title AS "bookTitle",
            b.author AS "bookAuthor",
            r.reservation_date AS "reservationDate",
            r.status
        FROM reservations r
        LEFT JOIN books b ON b.book_id = r.book_id
        ${whereClause}
        ORDER BY r.reservation_date DESC
        `,
        values
    );

    return result.rows;
};

// ADMIN / LIBRARY STAFF: View one reservation.
const getReservationById = async (reservationId) => {
    const result = await pool.query(
        `
        SELECT
            r.reservation_id AS "reservationId",
            r.borrower_id AS "borrowerId",
            r.borrower_type AS "borrowerType",
            r.book_id AS "bookId",
            b.title AS "bookTitle",
            b.author AS "bookAuthor",
            r.reservation_date AS "reservationDate",
            r.status
        FROM reservations r
        LEFT JOIN books b ON b.book_id = r.book_id
        WHERE r.reservation_id = $1
        `,
        [reservationId]
    );

    return result.rows[0] || null;
};

// STUDENT: View only their own reservations.
const getStudentReservations = async (userId) => {
    const studentId = await getStudentIdByUserId(userId);

    const result = await pool.query(
        `
        SELECT
            r.reservation_id AS "reservationId",
            r.borrower_id AS "borrowerId",
            r.borrower_type AS "borrowerType",
            r.book_id AS "bookId",
            b.title AS "bookTitle",
            b.author AS "bookAuthor",
            r.reservation_date AS "reservationDate",
            r.status
        FROM reservations r
        JOIN books b ON b.book_id = r.book_id
        WHERE r.borrower_type = 'STUDENT'
          AND r.borrower_id = $1
        ORDER BY r.reservation_date DESC
        `,
        [studentId]
    );

    return result.rows;
};

// Create a reservation for a student or faculty member.
const createReservation = async (reservation) => {
    const bookResult = await pool.query(
        `SELECT book_id FROM books WHERE book_id = $1`,
        [reservation.bookId]
    );

    if (!bookResult.rows.length) {
        throw new Error("BOOK_NOT_FOUND");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Prevent two simultaneous requests from generating the same ID.
        await client.query(
            "SELECT pg_advisory_xact_lock($1)",
            [741852963]
        );

        const idResult = await client.query(`
            SELECT COALESCE(
                MAX(CAST(SUBSTRING(reservation_id FROM 4) AS INTEGER)),
                3000
            ) + 1 AS next_id
            FROM reservations
            WHERE reservation_id ~ '^RS-[0-9]+$'
        `);

        const reservationId = `RS-${idResult.rows[0].next_id}`;

        const result = await client.query(
            `
            INSERT INTO reservations (
                reservation_id,
                borrower_id,
                borrower_type,
                book_id,
                reservation_date,
                status
            )
            VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, 'PENDING')
            RETURNING
                reservation_id AS "reservationId",
                borrower_id AS "borrowerId",
                borrower_type AS "borrowerType",
                book_id AS "bookId",
                reservation_date AS "reservationDate",
                status
            `,
            [
                reservationId,
                reservation.borrowerId,
                reservation.borrowerType,
                reservation.bookId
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
};

// STUDENT: Cancel only their own pending reservation.
// The record is retained for reservation history.
const cancelStudentReservation = async (userId, reservationId) => {
    const result = await pool.query(
        `
        UPDATE reservations r
        SET status = 'CANCELLED'
        FROM student_accounts sa
        WHERE r.reservation_id = $1
          AND r.borrower_id = sa.student_id
          AND r.borrower_type = 'STUDENT'
          AND sa.user_id = $2
          AND r.status = 'PENDING'
        RETURNING
            r.reservation_id AS "reservationId",
            r.borrower_id AS "borrowerId",
            r.borrower_type AS "borrowerType",
            r.book_id AS "bookId",
            r.reservation_date AS "reservationDate",
            r.status
        `,
        [reservationId, userId]
    );

    return result.rows[0] || null;
};

// ADMIN / LIBRARY STAFF: Delete a reservation.
const deleteReservation = async (reservationId) => {
    const result = await pool.query(
        `
        DELETE FROM reservations
        WHERE reservation_id = $1
        RETURNING reservation_id AS "reservationId"
        `,
        [reservationId]
    );

    return result.rows[0] || null;
};

module.exports = {
    getStudentIdByUserId,
    getAllReservations,
    getReservationById,
    getStudentReservations,
    createReservation,
    cancelStudentReservation,
    deleteReservation
};