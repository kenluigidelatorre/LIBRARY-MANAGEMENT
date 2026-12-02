
const express = require("express");
const loanService = require("../services/loanService");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/auth.middleware");

const router = express.Router();

// All loan routes require authentication.
router.use(authenticateToken);

// STUDENT: Get only the logged-in student's loans.
router.get(
    "/my",
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const loans = await loanService.getStudentLoans(
                req.user.id
            );

            return res.status(200).json({
                success: true,
                data: loans
            });
        } catch (error) {
            console.error("Failed to retrieve student loans:", error);

            return res.status(500).json({
                success: false,
                message: "Failed to retrieve your loans."
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Get all loans with optional filters.
router.get(
    "/",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const loans = await loanService.getLoans({
                borrowerType: req.query.borrowerType,
                borrowerId: req.query.borrowerId
            });

            return res.status(200).json(loans);
        } catch (error) {
            console.error(error);

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to retrieve loans"
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Get one loan.
router.get(
    "/:loanId",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const loan = await loanService.getLoan(
                req.params.loanId
            );

            if (!loan) {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Loan not found"
                });
            }

            return res.status(200).json(loan);
        } catch (error) {
            console.error(error);

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to retrieve loan"
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Create a loan.
router.post(
    "/",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const loan = await loanService.addLoan(req.body);

            return res.status(201).json(loan);
        } catch (error) {
            console.error(error);

            if (error.message === "BOOK_NOT_FOUND") {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Book not found"
                });
            }

            if (error.message === "BOOK_NOT_AVAILABLE") {
                return res.status(409).json({
                    statusCode: 409,
                    error: "Conflict",
                    message: "Book is not available"
                });
            }

            if (
                [
                    "INVALID_LOAN_INPUT",
                    "INVALID_BORROWER_TYPE",
                    "INVALID_LOAN_DATES",
                    "FACULTY_ID_REQUIRED",
                    "STUDENT_ID_REQUIRED"
                ].includes(error.message)
            ) {
                return res.status(400).json({
                    statusCode: 400,
                    error: "Bad Request",
                    message: "Provide valid borrower, book, borrower type, and loan dates"
                });
            }

            if (error.message === "REGISTRAR_STUDENT_NOT_FOUND") {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Student was not found in Registrar records"
                });
            }

            if (error.message === "STUDENT_NOT_ELIGIBLE") {
                return res.status(403).json({
                    statusCode: 403,
                    error: "Forbidden",
                    message: "Student is not currently enrolled and cannot borrow books"
                });
            }

            if (error.message === "FACULTY_NOT_FOUND") {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Faculty member was not found in Library records"
                });
            }

            if (error.message === "FACULTY_NOT_ELIGIBLE") {
                return res.status(403).json({
                    statusCode: 403,
                    error: "Forbidden",
                    message: "Faculty member is not active and cannot borrow books"
                });
            }

            if (
                [
                    "GATEWAY_BASE_URL_REQUIRED",
                    "REGISTRAR_STUDENTS_PATH_REQUIRED",
                    "INVALID_REGISTRAR_MODE",
                    "REGISTRAR_RESPONSE_INVALID",
                    "INTEGRATION_TIMEOUT",
                    "INTEGRATION_UNAVAILABLE",
                    "INTEGRATION_INVALID_JSON",
                    "INTEGRATION_REQUEST_FAILED"
                ].includes(error.message)
            ) {
                return res.status(error.status || 502).json({
                    statusCode: error.status || 502,
                    error: "Registrar Integration Error",
                    message: "Student eligibility could not be verified. Please try again later."
                });
            }

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to create loan"
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Update a loan.
router.put(
    "/:loanId",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const loan = await loanService.updateLoan(
                req.params.loanId,
                req.body
            );

            if (!loan) {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Loan not found"
                });
            }

            return res.status(200).json(loan);
        } catch (error) {
            console.error(error);

            if (
                [
                    "INVALID_LOAN_STATUS",
                    "INVALID_RETURN_DATE"
                ].includes(error.message)
            ) {
                return res.status(400).json({
                    statusCode: 400,
                    error: "Bad Request",
                    message: "Provide a valid loan status and return date"
                });
            }

            if (error.message === "LOAN_ALREADY_RETURNED") {
                return res.status(409).json({
                    statusCode: 409,
                    error: "Conflict",
                    message: "This loan has already been returned"
                });
            }

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to update loan"
            });
        }
    }
);

// ADMIN AND LIBRARY STAFF: Delete a loan.
router.delete(
    "/:loanId",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const loan = await loanService.removeLoan(
                req.params.loanId
            );

            if (!loan) {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Loan not found"
                });
            }

            return res.status(200).json({
                message: "Loan deleted successfully",
                loanId: loan.loanId
            });
        } catch (error) {
            console.error(error);

            return res.status(500).json({
                statusCode: 500,
                error: "Internal Server Error",
                message: "Failed to delete loan"
            });
        }
    }
);

module.exports = router;
