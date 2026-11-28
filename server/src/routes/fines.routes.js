const express = require("express");
const fineService = require("../services/fines.service");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/auth.middleware");

const router = express.Router();

// All fine routes require a valid JWT.
router.use(authenticateToken);

// STUDENT: Retrieve only the logged-in student's fines.
// Keep this route before /:fineId.
router.get(
    "/my",
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const fines = await fineService.getStudentFines(
                req.user.id
            );

            return res.status(200).json({
                success: true,
                data: fines
            });
        } catch (error) {
            console.error(
                "Failed to retrieve student fines:",
                error
            );

            return res.status(500).json({
                success: false,
                message: "Failed to retrieve your fines."
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Retrieve all fines with filters.
router.get(
    "/",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const fines = await fineService.getFines({
                borrowerType: req.query.borrowerType,
                borrowerId: req.query.borrowerId,
                status: req.query.status
            });

            return res.status(200).json(fines);
        } catch (error) {
            console.error(error);

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to retrieve fines"
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Retrieve one fine.
router.get(
    "/:fineId",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const fine = await fineService.getFine(
                req.params.fineId
            );

            if (!fine) {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Fine not found"
                });
            }

            return res.status(200).json(fine);
        } catch (error) {
            console.error(error);

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to retrieve fine"
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Create a fine.
router.post(
    "/",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const fine = await fineService.addFine(req.body);

            return res.status(201).json(fine);
        } catch (error) {
            console.error(error);

            if (
                [
                    "INVALID_FINE_INPUT",
                    "INVALID_BORROWER_TYPE"
                ].includes(error.message)
            ) {
                return res.status(400).json({
                    statusCode: 400,
                    error: "Bad Request",
                    message: "Provide a borrower, valid borrower type, positive amount, and reason"
                });
            }

            if (error.message === "LOAN_NOT_FOUND") {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Loan not found"
                });
            }

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to create fine"
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Update a fine.
// PAID status can only be recorded through confirmed Finance payment.
router.put(
    "/:fineId",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const fine = await fineService.updateFine(
                req.params.fineId,
                req.body
            );

            if (!fine) {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Fine not found"
                });
            }

            return res.status(200).json(fine);
        } catch (error) {
            console.error("Fine update error:", error.message);

            if (error.message === "INVALID_FINE_STATUS") {
                return res.status(400).json({
                    statusCode: 400,
                    error: "Bad Request",
                    message: "Fine status may only be changed to UNPAID or WAIVED here. PAID requires verified Finance confirmation."
                });
            }

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to update fine"
            });
        }
    }
);

module.exports = router;