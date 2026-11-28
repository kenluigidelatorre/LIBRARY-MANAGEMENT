
const express = require("express");

const studentService = require("../services/libraryStudents.service");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/auth.middleware");

const router = express.Router();

// GET the authenticated student's own profile.
router.get(
    "/me",
    authenticateToken,
    authorizeRoles("STUDENT"),
    async (req, res, next) => {
        try {
            const student = await studentService.getMyProfile(
                req.user.id
            );

            return res.status(200).json({
                success: true,
                data: student
            });
        } catch (error) {
            if (error.message === "STUDENT_ACCOUNT_NOT_FOUND") {
                return res.status(404).json({
                    success: false,
                    message: "Student account not found."
                });
            }

            if (error.message === "REGISTRAR_STUDENT_NOT_FOUND") {
                return res.status(404).json({
                    success: false,
                    message: "Your student record was not found in Registrar."
                });
            }

            next(error);
        }
    }
);

// GET all students from Registrar.
router.get("/", async (req, res, next) => {
    try {
        const students = await studentService.getStudents();

        return res.status(200).json({
            success: true,
            count: students.length,
            data: students
        });
    } catch (error) {
        next(error);
    }
});

// GET student by ID from Registrar.
router.get("/:studentId", async (req, res, next) => {
    try {
        const student = await studentService.getStudentById(
            req.params.studentId
        );

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: student
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
