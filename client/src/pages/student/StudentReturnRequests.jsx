import { useCallback, useEffect, useMemo, useState } from "react";

import {
    BookOpen,
    RefreshCw,
    Clock3,
    CheckCircle2,
    XCircle,
    RotateCcw,
    AlertCircle,
    CalendarDays,
    Loader2,
    Ban
} from "lucide-react";

import api from "../../services/api";

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

function getStatusStyle(status) {
    switch (String(status || "").toUpperCase()) {
        case "PENDING":
            return "bg-yellow-50 text-yellow-700 border-yellow-200";

        case "APPROVED":
            return "bg-green-50 text-green-700 border-green-200";

        case "REJECTED":
            return "bg-red-50 text-red-700 border-red-200";

        case "CANCELLED":
            return "bg-gray-100 text-gray-600 border-gray-200";

        default:
            return "bg-gray-100 text-gray-600 border-gray-200";
    }
}

function getStatusIcon(status) {
    switch (String(status || "").toUpperCase()) {
        case "APPROVED":
            return <CheckCircle2 size={14} />;

        case "REJECTED":
        case "CANCELLED":
            return <XCircle size={14} />;

        default:
            return <Clock3 size={14} />;
    }
}

export default function StudentReturnRequests() {
    const [loans, setLoans] = useState([]);
    const [requests, setRequests] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [submittingId, setSubmittingId] = useState("");
    const [cancellingId, setCancellingId] = useState("");

    const [notice, setNotice] = useState(null);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [loansResponse, requestsResponse] = await Promise.all([
                api.get("/v1/loans/my"),
                api.get("/v1/return-requests/my")
            ]);

            const loansData =
                loansResponse.data?.data ??
                loansResponse.data;

            const requestsData =
                requestsResponse.data?.data ??
                requestsResponse.data;

            setLoans(Array.isArray(loansData) ? loansData : []);
            setRequests(Array.isArray(requestsData) ? requestsData : []);
        } catch (requestError) {
            console.error("Unable to load return requests:", requestError);

            setError(
                requestError.response?.data?.message ||
                "Unable to load your return request information."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const activeLoans = useMemo(() => {
        return loans.filter((loan) =>
            ["BORROWED", "OVERDUE"].includes(
                String(loan.status || "").toUpperCase()
            )
        );
    }, [loans]);

    const pendingLoanIds = useMemo(() => {
        return new Set(
            requests
                .filter(
                    (request) =>
                        String(request.status).toUpperCase() === "PENDING"
                )
                .map((request) => String(request.loanId))
        );
    }, [requests]);

    const summary = useMemo(() => ({
        total: requests.length,

        pending: requests.filter(
            (item) => item.status === "PENDING"
        ).length,

        approved: requests.filter(
            (item) => item.status === "APPROVED"
        ).length,

        rejected: requests.filter(
            (item) => item.status === "REJECTED"
        ).length
    }), [requests]);

    const submitRequest = async (loan) => {
        const loanId = String(loan.loanId);

        const confirmed = window.confirm(
            `Submit a return request for "${loan.bookTitle || loan.bookId}"?`
        );

        if (!confirmed) return;

        setSubmittingId(loanId);
        setNotice(null);

        try {
            await api.post("/v1/return-requests/my", {
                loanId
            });

            setNotice({
                type: "success",
                message: "Your return request has been submitted successfully."
            });

            await loadData();
        } catch (requestError) {
            setNotice({
                type: "error",
                message:
                    requestError.response?.data?.message ||
                    "Unable to submit your return request."
            });
        } finally {
            setSubmittingId("");
        }
    };

    const cancelRequest = async (requestId) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this return request?"
        );

        if (!confirmed) return;

        setCancellingId(requestId);
        setNotice(null);

        try {
            await api.patch(
                `/v1/return-requests/${encodeURIComponent(requestId)}/cancel`
            );

            setNotice({
                type: "success",
                message: "Your return request has been cancelled."
            });

            await loadData();
        } catch (requestError) {
            setNotice({
                type: "error",
                message:
                    requestError.response?.data?.message ||
                    "Unable to cancel your return request."
            });
        } finally {
            setCancellingId("");
        }
    };

    return (
        <div className="space-y-6">

            {/* HEADER */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        Return Requests
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Request the return of your borrowed library books and
                        track their approval status.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadData}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* NOTICE */}
            {notice && (
                <div
                    className={`flex items-start gap-3 rounded-lg border p-4 ${
                        notice.type === "success"
                            ? "border-green-200 bg-green-50 text-green-700"
                            : "border-red-200 bg-red-50 text-red-700"
                    }`}
                >
                    {notice.type === "success"
                        ? <CheckCircle2 size={18} />
                        : <AlertCircle size={18} />}

                    <p className="flex-1 text-sm">
                        {notice.message}
                    </p>

                    <button
                        type="button"
                        onClick={() => setNotice(null)}
                        aria-label="Dismiss notification"
                    >
                        <XCircle size={16} />
                    </button>
                </div>
            )}

            {/* SUMMARY */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <SummaryCard
                    label="Total Requests"
                    value={summary.total}
                    icon={<RotateCcw size={21} />}
                    color="blue"
                />

                <SummaryCard
                    label="Pending"
                    value={summary.pending}
                    icon={<Clock3 size={21} />}
                    color="yellow"
                />

                <SummaryCard
                    label="Approved"
                    value={summary.approved}
                    icon={<CheckCircle2 size={21} />}
                    color="green"
                />

                <SummaryCard
                    label="Rejected"
                    value={summary.rejected}
                    icon={<XCircle size={21} />}
                    color="red"
                />
            </div>

            {/* ERROR */}
            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle
                            size={19}
                            className="mt-0.5 text-red-600"
                        />

                        <div className="flex-1">
                            <p className="text-sm text-red-700">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={loadData}
                                className="mt-2 text-sm font-semibold text-red-700 underline"
                            >
                                Try again
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ACTIVE LOANS */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

                <div className="border-b border-gray-200 px-5 py-4">
                    <h2 className="font-semibold text-gray-800">
                        Books Eligible for Return
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Submit a return request for one of your active loans.
                    </p>
                </div>

                {loading ? (
                    <div className="flex min-h-48 flex-col items-center justify-center">
                        <Loader2
                            size={28}
                            className="animate-spin text-blue-600"
                        />

                        <p className="mt-3 text-sm text-gray-500">
                            Loading your loans...
                        </p>
                    </div>
                ) : !error && activeLoans.length === 0 ? (
                    <div className="px-5 py-12 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                            <BookOpen size={27} />
                        </div>

                        <h3 className="mt-4 font-semibold text-gray-800">
                            No Active Loans
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            You currently have no books waiting to be returned.
                        </p>
                    </div>
                ) : (
                    !error && (
                        <div className="divide-y divide-gray-100">
                            {activeLoans.map((loan) => {
                                const loanId = String(loan.loanId);
                                const hasPending = pendingLoanIds.has(loanId);

                                return (
                                    <div
                                        key={loanId}
                                        className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="flex min-w-0 items-start gap-3">
                                            <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                                                <BookOpen size={21} />
                                            </div>

                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-gray-800">
                                                    {loan.bookTitle || loan.bookId}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Loan ID: {loan.loanId}
                                                </p>

                                                <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                                                    <span className="inline-flex items-center gap-1">
                                                        <CalendarDays size={13} />
                                                        Due: {formatDate(loan.dueDate)}
                                                    </span>

                                                    <span
                                                        className={
                                                            String(loan.status).toUpperCase() === "OVERDUE"
                                                                ? "font-medium text-red-600"
                                                                : "font-medium text-green-600"
                                                        }
                                                    >
                                                        {loan.status}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="shrink-0">
                                            {hasPending ? (
                                                <span className="inline-flex items-center gap-2 rounded-lg bg-yellow-50 px-4 py-2.5 text-sm font-medium text-yellow-700">
                                                    <Clock3 size={16} />
                                                    Request Pending
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => submitRequest(loan)}
                                                    disabled={submittingId === loanId}
                                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                                                >
                                                    {submittingId === loanId ? (
                                                        <Loader2
                                                            size={16}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <RotateCcw size={16} />
                                                    )}

                                                    {submittingId === loanId
                                                        ? "Submitting..."
                                                        : "Request Return"}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )
                )}
            </div>

            {/* REQUEST HISTORY */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

                <div className="border-b border-gray-200 px-5 py-4">
                    <h2 className="font-semibold text-gray-800">
                        Return Request History
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Review the status of your submitted return requests.
                    </p>
                </div>

                {loading ? (
                    <div className="flex min-h-40 items-center justify-center">
                        <Loader2
                            size={25}
                            className="animate-spin text-blue-600"
                        />
                    </div>
                ) : !error && requests.length === 0 ? (
                    <div className="px-5 py-12 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                            <RotateCcw size={27} />
                        </div>

                        <h3 className="mt-4 font-semibold text-gray-800">
                            No Return Requests Yet
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            Your submitted return requests will appear here.
                        </p>
                    </div>
                ) : (
                    !error && (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[750px] text-left text-sm">
                                <thead className="bg-gray-50 text-gray-500">
                                    <tr>
                                        <th className="px-5 py-4 font-medium">
                                            Book
                                        </th>

                                        <th className="px-5 py-4 font-medium">
                                            Loan ID
                                        </th>

                                        <th className="px-5 py-4 font-medium">
                                            Requested Date
                                        </th>

                                        <th className="px-5 py-4 font-medium">
                                            Status
                                        </th>

                                        <th className="px-5 py-4 text-right font-medium">
                                            Action
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {requests.map((request) => (
                                        <tr
                                            key={request.requestId}
                                            className="hover:bg-gray-50"
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-gray-800">
                                                    {request.bookTitle || request.bookId}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    {request.author || "Unknown author"}
                                                </p>

                                                {request.rejectionReason && (
                                                    <p className="mt-2 max-w-xs text-xs text-red-600">
                                                        Reason: {request.rejectionReason}
                                                    </p>
                                                )}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {request.loanId}
                                            </td>

                                            <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                                                {formatDate(request.requestedAt)}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusStyle(request.status)}`}
                                                >
                                                    {getStatusIcon(request.status)}
                                                    {request.status}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-right">
                                                {request.status === "PENDING" ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => cancelRequest(request.requestId)}
                                                        disabled={cancellingId === request.requestId}
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                                    >
                                                        {cancellingId === request.requestId ? (
                                                            <Loader2
                                                                size={13}
                                                                className="animate-spin"
                                                            />
                                                        ) : (
                                                            <Ban size={13} />
                                                        )}

                                                        Cancel
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-gray-400">
                                                        No action
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}

function SummaryCard({ label, value, icon, color }) {
    const styles = {
        blue: "bg-blue-50 text-blue-600",
        yellow: "bg-yellow-50 text-yellow-600",
        green: "bg-green-50 text-green-600",
        red: "bg-red-50 text-red-600"
    };

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                    {label}
                </p>

                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${styles[color]}`}>
                    {icon}
                </div>
            </div>

            <p className="mt-3 text-2xl font-bold text-gray-800">
                {value}
            </p>
        </div>
    );
}