
import { useCallback, useEffect, useState } from "react";
import {
    BookOpen,
    CalendarDays,
    Clock,
    RefreshCw,
    AlertCircle,
    CheckCircle,
    History,
    Library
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
        case "BORROWED":
            return "bg-green-100 text-green-700";

        case "RETURNED":
            return "bg-blue-100 text-blue-700";

        case "OVERDUE":
            return "bg-red-100 text-red-700";

        default:
            return "bg-gray-100 text-gray-700";
    }
}

export default function StudentLoans() {
    const [loans, setLoans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchLoans = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/v1/loans/my");

            const result = response.data;

            setLoans(
                Array.isArray(result)
                    ? result
                    : Array.isArray(result?.data)
                        ? result.data
                        : []
            );
        } catch (err) {
            console.error("Failed to load student loans:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load your loan records. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchLoans();
    }, [fetchLoans]);

    const activeLoans = loans.filter(
        (loan) =>
            String(loan.status).toUpperCase() === "BORROWED"
    );

    const overdueLoans = loans.filter(
        (loan) =>
            String(loan.status).toUpperCase() === "OVERDUE"
    );

    const returnedLoans = loans.filter(
        (loan) =>
            String(loan.status).toUpperCase() === "RETURNED"
    );

    return (
        <div className="space-y-6">
            {/* PAGE HEADER */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        My Loans
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        View your borrowed books, due dates, and loan history.
                    </p>
                </div>

                <button
                    onClick={fetchLoans}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Total Loans
                            </p>
                            <h2 className="mt-2 text-2xl font-bold text-gray-800">
                                {loans.length}
                            </h2>
                        </div>

                        <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                            <Library size={22} />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Currently Borrowed
                            </p>
                            <h2 className="mt-2 text-2xl font-bold text-green-600">
                                {activeLoans.length}
                            </h2>
                        </div>

                        <div className="rounded-lg bg-green-50 p-3 text-green-600">
                            <BookOpen size={22} />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Overdue
                            </p>
                            <h2 className="mt-2 text-2xl font-bold text-red-600">
                                {overdueLoans.length}
                            </h2>
                        </div>

                        <div className="rounded-lg bg-red-50 p-3 text-red-600">
                            <Clock size={22} />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Returned
                            </p>
                            <h2 className="mt-2 text-2xl font-bold text-blue-600">
                                {returnedLoans.length}
                            </h2>
                        </div>

                        <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                            <CheckCircle size={22} />
                        </div>
                    </div>
                </div>
            </div>

            {/* ERROR STATE */}
            {error && (
                <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <AlertCircle
                            size={20}
                            className="mt-0.5 shrink-0 text-red-600"
                        />

                        <p className="text-sm text-red-700">
                            {error}
                        </p>
                    </div>

                    <button
                        onClick={fetchLoans}
                        className="text-sm font-semibold text-red-700 hover:underline"
                    >
                        Try again
                    </button>
                </div>
            )}

            {/* LOADING STATE */}
            {loading ? (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-gray-200 bg-white">
                    <RefreshCw
                        size={30}
                        className="animate-spin text-blue-600"
                    />

                    <p className="mt-3 text-sm text-gray-500">
                        Loading your loan records...
                    </p>
                </div>
            ) : !error && loans.length === 0 ? (
                /* EMPTY STATE */
                <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 text-center">
                    <div className="rounded-full bg-blue-50 p-5 text-blue-600">
                        <History size={32} />
                    </div>

                    <h2 className="mt-4 text-lg font-semibold text-gray-800">
                        No Loan Records Yet
                    </h2>

                    <p className="mt-2 max-w-md text-sm text-gray-500">
                        You don't have any borrowed books yet. Approved
                        borrow requests will appear here.
                    </p>
                </div>
            ) : (
                /* LOAN TABLE */
                !error && (
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                        <div className="border-b border-gray-200 px-5 py-4">
                            <h2 className="font-semibold text-gray-800">
                                Loan History
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Your borrowed and returned books.
                            </p>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-5 py-4 font-semibold">
                                            Book
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Loan ID
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Borrowed Date
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Due Date
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Returned Date
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Status
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {loans.map((loan) => (
                                        <tr
                                            key={loan.loanId}
                                            className="transition hover:bg-gray-50"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                                                        <BookOpen size={19} />
                                                    </div>

                                                    <div>
                                                        <p className="font-medium text-gray-800">
                                                            {loan.bookTitle ||
                                                                loan.bookId ||
                                                                "Unknown Book"}
                                                        </p>

                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {loan.bookAuthor ||
                                                                "Author unavailable"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-5 py-4 font-medium text-gray-700">
                                                {loan.loanId}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                <span className="inline-flex items-center gap-2">
                                                    <CalendarDays
                                                        size={15}
                                                        className="text-gray-400"
                                                    />
                                                    {formatDate(
                                                        loan.borrowedDate
                                                    )}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {formatDate(loan.dueDate)}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {formatDate(
                                                    loan.returnedDate
                                                )}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                                                        loan.status
                                                    )}`}
                                                >
                                                    {loan.status || "UNKNOWN"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                            Showing {loans.length} loan record(s).
                        </div>
                    </div>
                )
            )}
        </div>
    );
}
