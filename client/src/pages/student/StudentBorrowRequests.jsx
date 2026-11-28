import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  CheckCircle,
  XCircle,
  Ban,
  RefreshCw,
  BookOpen,
  CalendarDays,
  AlertCircle,
  Loader2,
} from "lucide-react";

import { libraryApi } from "../../services/libraryApi";

const statusStyles = {
  PENDING: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-100 text-gray-600",
};

const statusIcons = {
  PENDING: Clock,
  APPROVED: CheckCircle,
  REJECTED: XCircle,
  CANCELLED: Ban,
};

function formatDate(value) {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function StudentBorrowRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const loadRequests = useCallback(async () => {
    try {
      setError("");
      setLoading(true);

      const result = await libraryApi.fetchStudentBorrowRequests();

      setRequests(result);
    } catch (err) {
      setError(
        err.message || "Unable to load your borrow requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleCancel(requestId) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this borrow request?"
    );

    if (!confirmed) return;

    try {
      setCancellingId(requestId);
      setError("");

      await libraryApi.cancelBorrowRequest(requestId);

      await loadRequests();
    } catch (err) {
      setError(err.message || "Unable to cancel the request.");
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Borrow Requests
          </h1>

          <p className="text-sm text-gray-500 mt-2">
            View and track your book borrowing requests.
          </p>
        </div>

        <button
          type="button"
          onClick={loadRequests}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>

      {/* REQUEST SUMMARY */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Total Requests",
            value: requests.length,
            icon: BookOpen,
            color: "text-blue-600",
            bg: "bg-blue-50",
          },
          {
            label: "Pending",
            value: requests.filter(
              (request) => request.status === "PENDING"
            ).length,
            icon: Clock,
            color: "text-yellow-600",
            bg: "bg-yellow-50",
          },
          {
            label: "Approved",
            value: requests.filter(
              (request) => request.status === "APPROVED"
            ).length,
            icon: CheckCircle,
            color: "text-green-600",
            bg: "bg-green-50",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  {item.label}
                </p>

                <div className={`p-2 rounded-lg ${item.bg}`}>
                  <Icon size={20} className={item.color} />
                </div>
              </div>

              <p className="text-2xl font-bold text-gray-900 mt-3">
                {item.value}
              </p>
            </div>
          );
        })}
      </section>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle size={20} />

          <p className="text-sm flex-1">{error}</p>

          <button
            type="button"
            onClick={loadRequests}
            className="text-sm font-semibold hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* REQUEST LIST */}
      <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">
            Request History
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Monitor the status of your borrowing requests.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2
              size={30}
              className="animate-spin text-blue-600"
            />

            <p className="text-sm text-gray-500 mt-3">
              Loading your requests...
            </p>
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
              <BookOpen size={28} className="text-blue-600" />
            </div>

            <h3 className="font-semibold text-gray-900 mt-4">
              No Borrow Requests Yet
            </h3>

            <p className="text-sm text-gray-500 mt-2 max-w-sm">
              You haven't submitted any borrowing requests.
              Browse the library collection to find books.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {requests.map((request) => {
              const StatusIcon =
                statusIcons[request.status] || Clock;

              return (
                <div
                  key={request.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 shrink-0 rounded-lg bg-blue-50 flex items-center justify-center">
                      <BookOpen
                        size={22}
                        className="text-blue-600"
                      />
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {request.bookTitle}
                      </h3>

                      <p className="text-sm text-gray-500 mt-1">
                        Book ID: {request.bookId}
                      </p>

                      {request.author && (
                        <p className="text-sm text-gray-500">
                          Author: {request.author}
                        </p>
                      )}

                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-2">
                        <CalendarDays size={14} />
                        Requested: {formatDate(request.requestedAt)}
                      </div>

                      {request.loanId && (
                        <p className="text-xs text-green-700 mt-2">
                          Loan ID: {request.loanId}
                        </p>
                      )}

                      {request.rejectionReason && (
                        <p className="text-sm text-red-600 mt-2">
                          Reason: {request.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:justify-end">
                    <span
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
                        statusStyles[request.status] ||
                        "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <StatusIcon size={14} />
                      {request.status}
                    </span>

                    {request.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => handleCancel(request.id)}
                        disabled={cancellingId === request.id}
                        className="px-4 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                      >
                        {cancellingId === request.id
                          ? "Cancelling..."
                          : "Cancel Request"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}