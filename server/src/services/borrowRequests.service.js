const repository = require("../data/borrowRequests.repository");

const VALID_STATUSES = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"];

const createRequest = async (userId, bookId) => {
    const id = String(bookId || "").trim();
    if (!id) throw new Error("BOOK_ID_REQUIRED");
    return repository.createRequest(userId, id);
};

const getStudentRequests = async (userId) => {
    return repository.getStudentRequests(userId);
};

const cancelStudentRequest = async (userId, requestId) => {
    const id = String(requestId || "").trim();
    if (!id) throw new Error("REQUEST_ID_REQUIRED");
    return repository.cancelStudentRequest(userId, id);
};

const getAllRequests = async (status) => {
    let normalizedStatus;

    if (status) {
        normalizedStatus = String(status).trim().toUpperCase();
        if (!VALID_STATUSES.includes(normalizedStatus)) {
            throw new Error("INVALID_REQUEST_STATUS");
        }
    }

    return repository.getAllRequests(normalizedStatus);
};

const reviewRequest = async (requestId, reviewerId, decision, reason) => {
    const id = String(requestId || "").trim();
    const action = String(decision || "").trim().toUpperCase();
    const rejectionReason = String(reason || "").trim();

    if (!id) throw new Error("REQUEST_ID_REQUIRED");

    if (!["APPROVED", "REJECTED"].includes(action)) {
        throw new Error("INVALID_REQUEST_DECISION");
    }

    if (action === "REJECTED" && rejectionReason.length > 500) {
        throw new Error("REJECTION_REASON_TOO_LONG");
    }

    return repository.reviewRequest(
        id,
        reviewerId,
        action,
        action === "REJECTED" ? rejectionReason || null : null
    );
};

module.exports = {
    createRequest,
    getStudentRequests,
    cancelStudentRequest,
    getAllRequests,
    reviewRequest
};
