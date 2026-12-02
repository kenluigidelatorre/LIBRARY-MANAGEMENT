const express = require("express");
const router = express.Router();

const service = require("../services/returnRequests.service");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/auth.middleware");

// All endpoints require authentication.
router.use(authenticateToken);

// STUDENT: View own return requests.
router.get(
    "/my",
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const requests = await service.getStudentRequests(req.user.id);

            return res.status(200).json({
                success: true,
                data: requests
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// STUDENT: Submit a return request.
router.post(
    "/my",
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const request = await service.createStudentRequest(
                req.user.id,
                req.body.loanId
            );

            return res.status(201).json({
                success: true,
                message: "Return request submitted successfully.",
                data: request
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// STUDENT: Cancel own pending request.
router.patch(
    "/:requestId/cancel",
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const request = await service.cancelStudentRequest(
                req.user.id,
                req.params.requestId
            );

            if (!request) {
                return res.status(404).json({
                    success: false,
                    message: "Return request not found or cannot be cancelled."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Return request cancelled successfully.",
                data: request
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// ADMIN / LIBRARY STAFF: View return requests.
router.get(
    "/",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const requests = await service.getAllRequests({
                status: req.query.status,
                studentId: req.query.studentId
            });

            return res.status(200).json({
                success: true,
                data: requests
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// ADMIN / LIBRARY STAFF: Approve or reject a return.
router.patch(
    "/:requestId/review",
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const decision = String(
                req.body.decision || ""
            ).toUpperCase();

            const request = await service.reviewRequest(
                req.params.requestId,
                req.user.id,
                decision,
                req.body.rejectionReason
            );

            return res.status(200).json({
                success: true,
                message: `Return request ${decision.toLowerCase()}d successfully.`,
                data: request
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

function handleError(res, error) {
    const statusMap = {
        USER_ID_REQUIRED: 400,
        LOAN_ID_REQUIRED: 400,
        REQUEST_ID_REQUIRED: 400,
        INVALID_REVIEW_DECISION: 400,
        REJECTION_REASON_REQUIRED: 400,
        LOAN_NOT_FOUND: 404,
        RETURN_REQUEST_NOT_FOUND: 404,
        LOAN_NOT_ACTIVE: 409,
        RETURN_REQUEST_ALREADY_REVIEWED: 409,
        BOOK_INVENTORY_UPDATE_FAILED: 409
    };

    let status = statusMap[error.message] || 500;

    if (error.code === "23505") {
        status = 409;
        error.message = "A pending return request already exists for this loan.";
    }

    if (status === 500) {
        console.error("Return request error:", error);
    }

    return res.status(status).json({
        success: false,
        message: status === 500
            ? "An unexpected server error occurred."
            : error.message
    });
}

module.exports = router;