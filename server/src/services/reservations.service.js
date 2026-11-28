const reservationRepository = require("../data/reservations.repository");
const registrarService = require("./registrar.service");

const VALID_BORROWER_TYPES = ["STUDENT", "FACULTY"];

const getReservations = async (filters = {}) => {
    return reservationRepository.getAllReservations(filters);
};

const getReservation = async (reservationId) => {
    return reservationRepository.getReservationById(reservationId);
};

// STUDENT: Get the authenticated student's reservations.
const getStudentReservations = async (userId) => {
    return reservationRepository.getStudentReservations(userId);
};

// STUDENT: Create a reservation using the authenticated account.
const createStudentReservation = async (userId, bookId) => {
    const normalizedBookId = String(bookId || "").trim();

    if (!normalizedBookId) {
        throw new Error("BOOK_ID_REQUIRED");
    }

    const studentId =
        await reservationRepository.getStudentIdByUserId(userId);

    // Verify the student against Registrar records.
    await registrarService.verifyStudentEligibility(studentId);

    return reservationRepository.createReservation({
        borrowerId: studentId,
        borrowerType: "STUDENT",
        bookId: normalizedBookId
    });
};

// STUDENT: Cancel their own pending reservation.
const cancelStudentReservation = async (userId, reservationId) => {
    const normalizedId = String(reservationId || "").trim();

    if (!normalizedId) {
        throw new Error("RESERVATION_ID_REQUIRED");
    }

    return reservationRepository.cancelStudentReservation(
        userId,
        normalizedId
    );
};

// ADMIN / LIBRARY STAFF: Create a reservation.
const addReservation = async (reservation) => {
    if (
        !reservation ||
        !reservation.borrowerId ||
        !reservation.bookId
    ) {
        throw new Error("INVALID_RESERVATION_INPUT");
    }

    const borrowerType = String(
        reservation.borrowerType || ""
    ).toUpperCase();

    if (!VALID_BORROWER_TYPES.includes(borrowerType)) {
        throw new Error("INVALID_BORROWER_TYPE");
    }

    if (borrowerType === "STUDENT") {
        await registrarService.verifyStudentEligibility(
            reservation.borrowerId
        );
    }

    return reservationRepository.createReservation({
        ...reservation,
        borrowerType
    });
};

// ADMIN / LIBRARY STAFF: Delete a reservation.
const removeReservation = async (reservationId) => {
    return reservationRepository.deleteReservation(reservationId);
};

module.exports = {
    getReservations,
    getReservation,
    getStudentReservations,
    createStudentReservation,
    cancelStudentReservation,
    addReservation,
    removeReservation
};