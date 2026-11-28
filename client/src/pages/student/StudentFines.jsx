import { useCallback, useEffect, useState } from "react";
import {
    Wallet,
    Receipt,
    CheckCircle,
    AlertCircle,
    RefreshCw,
    CalendarDays,
    CreditCard,
    History,
    ShieldCheck
} from "lucide-react";

import api from "../../services/api";

function formatCurrency(value) {
    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP"
    }).format(Number(value) || 0);
}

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
        case "UNPAID":
            return "bg-red-100 text-red-700";

        case "PAID":
            return "bg-green-100 text-green-700";

        case "WAIVED":
            return "bg-gray-100 text-gray-700";

        default:
            return "bg-blue-100 text-blue-700";
    }
}

function normalizeFine(fine) {
    return {
        ...fine,
        fineId: fine.fineId || fine.id,
        amount: Number(fine.amount) || 0,
        status: String(fine.status || "UNPAID").toUpperCase()
    };
}

export default function StudentFines() {
    const [fines, setFines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchFines = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/v1/fines/my");
            const result = response.data;

            const records = Array.isArray(result)
                ? result
                : Array.isArray(result?.data)
                    ? result.data
                    : [];

            setFines(records.map(normalizeFine));
        } catch (err) {
            console.error("Failed to load student fines:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load your fine records. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchFines();
    }, [fetchFines]);

    const unpaidFines = fines.filter(
        (fine) => fine.status === "UNPAID"
    );

    const paidFines = fines.filter(
        (fine) => fine.status === "PAID"
    );

    const waivedFines = fines.filter(
        (fine) => fine.status === "WAIVED"
    );

    const outstandingAmount = unpaidFines.reduce(
        (total, fine) => total + fine.amount,
        0
    );

    const paidAmount = paidFines.reduce(
        (total, fine) => total + fine.amount,
        0
    );

    return (
        <div className="space-y-6">
            {/* PAGE HEADER */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        My Fines
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Review your library fines, outstanding balances,
                        and confirmed payment history.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={fetchFines}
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
                                Total Fine Records
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-gray-800">
                                {fines.length}
                            </h2>
                        </div>

                        <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                            <Receipt size={22} />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Outstanding Balance
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-red-600">
                                {formatCurrency(outstandingAmount)}
                            </h2>

                            <p className="mt-1 text-xs text-gray-500">
                                {unpaidFines.length} unpaid fine(s)
                            </p>
                        </div>

                        <div className="rounded-lg bg-red-50 p-3 text-red-600">
                            <Wallet size={22} />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Confirmed Payments
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-green-600">
                                {formatCurrency(paidAmount)}
                            </h2>

                            <p className="mt-1 text-xs text-gray-500">
                                {paidFines.length} paid fine(s)
                            </p>
                        </div>

                        <div className="rounded-lg bg-green-50 p-3 text-green-600">
                            <CheckCircle size={22} />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Waived Fines
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-gray-700">
                                {waivedFines.length}
                            </h2>
                        </div>

                        <div className="rounded-lg bg-gray-100 p-3 text-gray-600">
                            <ShieldCheck size={22} />
                        </div>
                    </div>
                </div>
            </div>

            {/* PAYMENT INFORMATION */}
            <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
                <ShieldCheck
                    size={20}
                    className="mt-0.5 shrink-0 text-blue-600"
                />

                <div>
                    <p className="text-sm font-semibold text-blue-800">
                        Payment status is verified by Finance
                    </p>

                    <p className="mt-1 text-sm text-blue-700">
                        Only payments confirmed and recorded by the Finance
                        module appear as PAID here. For payment assistance,
                        please contact the Finance Office.
                    </p>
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
                        type="button"
                        onClick={fetchFines}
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
                        Loading your fine records...
                    </p>
                </div>
            ) : !error && fines.length === 0 ? (
                /* EMPTY STATE */
                <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 text-center">
                    <div className="rounded-full bg-green-50 p-5 text-green-600">
                        <CheckCircle size={32} />
                    </div>

                    <h2 className="mt-4 text-lg font-semibold text-gray-800">
                        No Fine Records
                    </h2>

                    <p className="mt-2 max-w-md text-sm text-gray-500">
                        You currently have no recorded library fines.
                        Any fines assessed to your account will appear here.
                    </p>
                </div>
            ) : (
                /* FINES TABLE */
                !error && (
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                        <div className="border-b border-gray-200 px-5 py-4">
                            <h2 className="font-semibold text-gray-800">
                                Fine History
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Your recorded library fines and payment details.
                            </p>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1050px] text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-5 py-4 font-semibold">
                                            Fine ID
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Loan ID
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Reason
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Amount
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Payment Method
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Payment Date
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Status
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {fines.map((fine) => (
                                        <tr
                                            key={fine.fineId}
                                            className="transition hover:bg-gray-50"
                                        >
                                            <td className="px-5 py-4 font-medium text-gray-800">
                                                {fine.fineId}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {fine.loanId || "—"}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {fine.reason || "—"}
                                            </td>

                                            <td className="px-5 py-4 font-semibold text-gray-800">
                                                {formatCurrency(fine.amount)}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {fine.paymentMethod ? (
                                                    <span className="inline-flex items-center gap-2">
                                                        <CreditCard
                                                            size={15}
                                                            className="text-gray-400"
                                                        />
                                                        {fine.paymentMethod.replace(
                                                            "_",
                                                            " "
                                                        )}
                                                    </span>
                                                ) : (
                                                    "—"
                                                )}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {fine.paidDate ? (
                                                    <span className="inline-flex items-center gap-2">
                                                        <CalendarDays
                                                            size={15}
                                                            className="text-gray-400"
                                                        />
                                                        {formatDate(fine.paidDate)}
                                                    </span>
                                                ) : (
                                                    "—"
                                                )}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                                                        fine.status
                                                    )}`}
                                                >
                                                    {fine.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                            Showing {fines.length} fine record(s).
                        </div>
                    </div>
                )
            )}

            {/* PAYMENT HISTORY NOTE */}
            {!loading && !error && paidFines.length > 0 && (
                <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4">
                    <History
                        size={19}
                        className="mt-0.5 shrink-0 text-green-600"
                    />

                    <p className="text-sm text-green-800">
                        You have {paidFines.length} fine(s) with confirmed
                        Finance payment records.
                    </p>
                </div>
            )}
        </div>
    );
}