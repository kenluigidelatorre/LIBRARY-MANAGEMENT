const express = require("express");
const router = express.Router();

const borrowRequestsService = require("../services/borrowRequests.service");
const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/auth.middleware");

// STUDENT: Submit a borrow request.
router.post(
    "/",
    authenticateToken,
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const request = await borrowRequestsService.createRequest(
                req.user.id,
                req.body.bookId
            );

            return res.status(201).json({
                success: true,
                message: "Borrow request submitted successfully.",
                data: request
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// STUDENT: View own borrow requests.
router.get(
    "/my",
    authenticateToken,
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const requests = await borrowRequestsService.getStudentRequests(
                req.user.id
            );

            return res.status(200).json({
                success: true,
                data: requests
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// STUDENT: Cancel own pending request.
router.patch(
    "/:requestId/cancel",
    authenticateToken,
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const request = await borrowRequestsService.cancelStudentRequest(
                req.user.id,
                req.params.requestId
            );

            if (!request) {
                return res.status(404).json({
                    success: false,
                    message: "Request not found or cannot be cancelled."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Borrow request cancelled.",
                data: request
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// ADMIN / LIBRARY STAFF: View all borrow requests.
router.get(
    "/",
    authenticateToken,
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const requests = await borrowRequestsService.getAllRequests(
                req.query.status
            );

            return res.status(200).json({
                success: true,
                data: requests
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// ADMIN / LIBRARY STAFF: Approve or reject a request.
router.patch(
    "/:requestId/review",
    authenticateToken,
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const request = await borrowRequestsService.reviewRequest(
                req.params.requestId,
                req.user.id,
                req.body.decision,
                req.body.reason
            );

            return res.status(200).json({
                success: true,
                message: "Borrow request reviewed successfully.",
                data: request
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

function handleError(res, error) {
    const statusMap = {
        BOOK_ID_REQUIRED: 400,
        REQUEST_ID_REQUIRED: 400,
        INVALID_REQUEST_DECISION: 400,
        INVALID_REQUEST_STATUS: 400,
        REJECTION_REASON_TOO_LONG: 400,
        BOOK_NOT_FOUND: 404,
        REQUEST_NOT_FOUND: 404,
        STUDENT_ACCOUNT_NOT_FOUND: 403,
        BOOK_NOT_AVAILABLE: 409,
        DUPLICATE_PENDING_REQUEST: 409,
        REQUEST_ALREADY_REVIEWED: 409
    };

    const status = statusMap[error.message] || 500;

    if (status === 500) {
        console.error("Borrow request error:", error);
    }

    return res.status(status).json({
        success: false,
        message: status === 500
            ? "An unexpected server error occurred."
            : error.message
    });
}

module.exports = router;
