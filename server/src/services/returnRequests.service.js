const repository = require("../data/returnRequests.repository");

async function getStudentRequests(userId) {
    if (!userId) {
        throw new Error("USER_ID_REQUIRED");
    }

    return repository.getStudentRequests(userId);
}

async function getAllRequests(filters) {
    return repository.getAllRequests(filters);
}

async function createStudentRequest(userId, loanId) {
    if (!loanId || !String(loanId).trim()) {
        throw new Error("LOAN_ID_REQUIRED");
    }

    return repository.createStudentRequest(
        userId,
        String(loanId).trim()
    );
}

async function cancelStudentRequest(userId, requestId) {
    if (!requestId) {
        throw new Error("REQUEST_ID_REQUIRED");
    }

    return repository.cancelStudentRequest(userId, requestId);
}

async function reviewRequest(requestId, reviewerId, decision, reason) {
    if (!["APPROVE", "REJECT"].includes(decision)) {
        throw new Error("INVALID_REVIEW_DECISION");
    }

    if (decision === "REJECT" && !String(reason || "").trim()) {
        throw new Error("REJECTION_REASON_REQUIRED");
    }

    return repository.reviewRequest(
        requestId,
        reviewerId,
        decision,
        reason
    );
}

module.exports = {
    getStudentRequests,
    getAllRequests,
    createStudentRequest,
    cancelStudentRequest,
    reviewRequest
};