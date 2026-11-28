const express = require("express");
const router = express.Router();

const reservationService = require("../services/reservations.service");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/auth.middleware");

// STUDENT: View own reservations.
router.get(
    "/my",
    authenticateToken,
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const reservations =
                await reservationService.getStudentReservations(req.user.id);

            return res.status(200).json({
                success: true,
                data: reservations
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// STUDENT: Create a reservation using their own account.
router.post(
    "/my",
    authenticateToken,
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const reservation =
                await reservationService.createStudentReservation(
                    req.user.id,
                    req.body.bookId
                );

            return res.status(201).json({
                success: true,
                message: "Reservation submitted successfully.",
                data: reservation
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// STUDENT: Cancel their own pending reservation.
router.patch(
    "/:reservationId/cancel",
    authenticateToken,
    authorizeRoles("STUDENT"),
    async (req, res) => {
        try {
            const reservation =
                await reservationService.cancelStudentReservation(
                    req.user.id,
                    req.params.reservationId
                );

            if (!reservation) {
                return res.status(404).json({
                    success: false,
                    message: "Reservation not found or cannot be cancelled."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Reservation cancelled successfully.",
                data: reservation
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// ADMIN / LIBRARY STAFF: View all reservations.
router.get(
    "/",
    authenticateToken,
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const reservations = await reservationService.getReservations({
                borrowerType: req.query.borrowerType,
                borrowerId: req.query.borrowerId
            });

            return res.status(200).json(reservations);
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// ADMIN / LIBRARY STAFF: View one reservation.
router.get(
    "/:reservationId",
    authenticateToken,
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const reservation = await reservationService.getReservation(
                req.params.reservationId
            );

            if (!reservation) {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Reservation not found"
                });
            }

            return res.status(200).json(reservation);
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// ADMIN / LIBRARY STAFF: Create a reservation.
router.post(
    "/",
    authenticateToken,
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const reservation = await reservationService.addReservation(
                req.body
            );

            return res.status(201).json(reservation);
        } catch (error) {
            return handleError(res, error);
        }
    }
);

// ADMIN / LIBRARY STAFF: Delete a reservation.
router.delete(
    "/:reservationId",
    authenticateToken,
    authorizeRoles("ADMIN", "LIBRARY_STAFF"),
    async (req, res) => {
        try {
            const reservation = await reservationService.removeReservation(
                req.params.reservationId
            );

            if (!reservation) {
                return res.status(404).json({
                    statusCode: 404,
                    error: "Not Found",
                    message: "Reservation not found"
                });
            }

            return res.status(200).json({
                message: "Reservation deleted successfully",
                reservationId: reservation.reservationId
            });
        } catch (error) {
            return handleError(res, error);
        }
    }
);

function handleError(res, error) {
    const statusMap = {
        BOOK_ID_REQUIRED: 400,
        RESERVATION_ID_REQUIRED: 400,
        INVALID_RESERVATION_INPUT: 400,
        INVALID_BORROWER_TYPE: 400,
        BOOK_NOT_FOUND: 404,
        STUDENT_ACCOUNT_NOT_FOUND: 403,
        REGISTRAR_STUDENT_NOT_FOUND: 404,
        STUDENT_NOT_ELIGIBLE: 403,
        GATEWAY_BASE_URL_REQUIRED: 502,
        INVALID_REGISTRAR_MODE: 502,
        REGISTRAR_RESPONSE_INVALID: 502,
        INTEGRATION_TIMEOUT: 502,
        INTEGRATION_UNAVAILABLE: 502,
        INTEGRATION_INVALID_JSON: 502,
        INTEGRATION_REQUEST_FAILED: 502
    };

    const status = error.status || statusMap[error.message] || 500;

    if (status === 500) {
        console.error("Reservation error:", error);
    }

    return res.status(status).json({
        success: false,
        message: status === 500
            ? "An unexpected server error occurred."
            : error.message
    });
}

module.exports = router;