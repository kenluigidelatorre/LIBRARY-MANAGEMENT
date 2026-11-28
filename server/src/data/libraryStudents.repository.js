
const pool = require("../config/database");

const getStudentAccountByUserId = async (userId) => {
    const result = await pool.query(
        `
        SELECT
            u.id AS "userId",
            u.full_name AS "fullName",
            u.email,
            u.role,
            sa.student_id AS "studentId"
        FROM public.users u
        INNER JOIN public.student_accounts sa
            ON sa.user_id = u.id
        WHERE u.id = $1
          AND u.role = 'STUDENT'
        LIMIT 1
        `,
        [userId]
    );

    return result.rows[0] || null;
};

module.exports = {
    getStudentAccountByUserId
};
