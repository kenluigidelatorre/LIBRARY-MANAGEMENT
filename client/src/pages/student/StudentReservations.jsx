
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    CalendarDays,
    BookOpen,
    RefreshCw,
    Search,
    Plus,
    X,
    CheckCircle2,
    Clock3,
    XCircle,
    Loader2,
    ChevronDown,
    Check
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
        case "CANCELLED":
            return "bg-gray-100 text-gray-600 border-gray-200";
        case "REJECTED":
            return "bg-red-50 text-red-700 border-red-200";
        default:
            return "bg-gray-100 text-gray-600 border-gray-200";
    }
}

function getStatusIcon(status) {
    switch (String(status || "").toUpperCase()) {
        case "APPROVED":
            return <CheckCircle2 size={14} />;
        case "CANCELLED":
        case "REJECTED":
            return <XCircle size={14} />;
        default:
            return <Clock3 size={14} />;
    }
}

export default function StudentReservations() {
    const [reservations, setReservations] = useState([]);
    const [books, setBooks] = useState([]);

    const [loading, setLoading] = useState(true);
    const [booksLoading, setBooksLoading] = useState(true);
    const [error, setError] = useState("");
    const [booksError, setBooksError] = useState("");

    const [selectedBook, setSelectedBook] = useState("");
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [bookSearch, setBookSearch] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [cancellingId, setCancellingId] = useState("");

    const [notice, setNotice] = useState(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const dropdownRef = useRef(null);

    const loadReservations = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/v1/reservations/my");
            setReservations(response.data?.data || []);
        } catch (requestError) {
            setError(
                requestError.message || "Unable to load your reservations."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    const loadBooks = useCallback(async () => {
        setBooksLoading(true);
        setBooksError("");

        try {
            const response = await api.get("/v1/books");
            const result = response.data?.data ?? response.data;

            setBooks(Array.isArray(result) ? result : []);
        } catch (requestError) {
            setBooksError(
                requestError.message || "Unable to load the book list."
            );
        } finally {
            setBooksLoading(false);
        }
    }, []);

    useEffect(() => {
        loadReservations();
        loadBooks();
    }, [loadReservations, loadBooks]);

    // Close the custom dropdown when clicking outside it.
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setDropdownOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    const normalizedBooks = useMemo(() => {
        return books
            .map((book) => ({
                id: book.id ?? book.bookId ?? book.book_id,
                title: book.title ?? book.bookTitle ?? "Untitled Book",
                author: book.author ?? book.bookAuthor ?? "Unknown Author"
            }))
            .filter((book) => book.id);
    }, [books]);

    const selectedBookDetails = useMemo(() => {
        return normalizedBooks.find(
            (book) => String(book.id) === String(selectedBook)
        );
    }, [normalizedBooks, selectedBook]);

    const filteredBooks = useMemo(() => {
        const query = bookSearch.trim().toLowerCase();

        if (!query) return normalizedBooks;

        return normalizedBooks.filter((book) => {
            return (
                String(book.title).toLowerCase().includes(query) ||
                String(book.author).toLowerCase().includes(query) ||
                String(book.id).toLowerCase().includes(query)
            );
        });
    }, [normalizedBooks, bookSearch]);

    const filteredReservations = useMemo(() => {
        const query = search.trim().toLowerCase();

        return reservations.filter((reservation) => {
            const status = String(
                reservation.status || ""
            ).toUpperCase();

            const matchesStatus =
                statusFilter === "ALL" || status === statusFilter;

            const matchesSearch =
                !query ||
                String(reservation.bookTitle || "").toLowerCase().includes(query) ||
                String(reservation.bookAuthor || "").toLowerCase().includes(query) ||
                String(reservation.bookId || "").toLowerCase().includes(query) ||
                String(reservation.reservationId || "").toLowerCase().includes(query);

            return matchesStatus && matchesSearch;
        });
    }, [reservations, search, statusFilter]);

    const summary = useMemo(() => {
        return {
            total: reservations.length,
            pending: reservations.filter(
                (item) => String(item.status).toUpperCase() === "PENDING"
            ).length,
            approved: reservations.filter(
                (item) => String(item.status).toUpperCase() === "APPROVED"
            ).length,
            cancelled: reservations.filter(
                (item) => String(item.status).toUpperCase() === "CANCELLED"
            ).length
        };
    }, [reservations]);

    const handleSelectBook = (book) => {
        setSelectedBook(String(book.id));
        setBookSearch("");
        setDropdownOpen(false);
    };

    const handleCreateReservation = async (event) => {
        event.preventDefault();

        if (!selectedBook) {
            setNotice({
                type: "error",
                message: "Please select a book first."
            });
            return;
        }

        setSubmitting(true);
        setNotice(null);

        try {
            await api.post("/v1/reservations/my", {
                bookId: selectedBook
            });

            setSelectedBook("");
            setBookSearch("");

            setNotice({
                type: "success",
                message: "Your reservation has been submitted."
            });

            await loadReservations();
        } catch (requestError) {
            setNotice({
                type: "error",
                message:
                    requestError.message ||
                    "Unable to submit your reservation."
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancelReservation = async (reservationId) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this reservation?"
        );

        if (!confirmed) return;

        setCancellingId(reservationId);
        setNotice(null);

        try {
            await api.patch(
                `/v1/reservations/${encodeURIComponent(reservationId)}/cancel`
            );

            setNotice({
                type: "success",
                message: "Reservation cancelled successfully."
            });

            await loadReservations();
        } catch (requestError) {
            setNotice({
                type: "error",
                message:
                    requestError.message ||
                    "Unable to cancel this reservation."
            });
        } finally {
            setCancellingId("");
        }
    };

    return (
        <div className="space-y-6">
            {/* PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Reservations
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        View and manage your book reservations.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        loadReservations();
                        loadBooks();
                    }}
                    disabled={loading || booksLoading}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading || booksLoading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* NOTIFICATION */}
            {notice && (
                <div
                    className={`flex items-start gap-3 p-4 rounded-lg border ${
                        notice.type === "success"
                            ? "bg-green-50 border-green-200 text-green-700"
                            : "bg-red-50 border-red-200 text-red-700"
                    }`}
                >
                    {notice.type === "success"
                        ? <CheckCircle2 size={18} />
                        : <XCircle size={18} />}

                    <p className="text-sm flex-1">{notice.message}</p>

                    <button
                        type="button"
                        onClick={() => setNotice(null)}
                        aria-label="Dismiss notification"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <SummaryCard
                    label="Total Reservations"
                    value={summary.total}
                    icon={<BookOpen size={20} />}
                    color="blue"
                />
                <SummaryCard
                    label="Pending"
                    value={summary.pending}
                    icon={<Clock3 size={20} />}
                    color="yellow"
                />
                <SummaryCard
                    label="Approved"
                    value={summary.approved}
                    icon={<CheckCircle2 size={20} />}
                    color="green"
                />
                <SummaryCard
                    label="Cancelled"
                    value={summary.cancelled}
                    icon={<XCircle size={20} />}
                    color="gray"
                />
            </div>

            {/* CREATE RESERVATION */}
            <div className="relative z-20 bg-white border border-gray-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Plus size={19} />
                    </div>

                    <div>
                        <h2 className="font-semibold text-gray-900">
                            Make a Reservation
                        </h2>
                        <p className="text-xs text-gray-500">
                            Select a book to submit a reservation.
                        </p>
                    </div>
                </div>

                {booksError ? (
                    <div className="text-sm text-red-600">
                        {booksError}
                        <button
                            type="button"
                            onClick={loadBooks}
                            className="ml-2 underline font-medium"
                        >
                            Try again
                        </button>
                    </div>
                ) : (
                    <form
                        onSubmit={handleCreateReservation}
                        className="flex flex-col sm:flex-row gap-3"
                    >
                        {/* CUSTOM BOOK DROPDOWN */}
                        <div
                            ref={dropdownRef}
                            className="relative flex-1 min-w-0"
                        >
                            <button
                                type="button"
                                onClick={() => {
                                    if (!booksLoading && normalizedBooks.length > 0) {
                                        setDropdownOpen((previous) => !previous);
                                    }
                                }}
                                disabled={booksLoading || submitting || normalizedBooks.length === 0}
                                aria-expanded={dropdownOpen}
                                aria-haspopup="listbox"
                                className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm text-left bg-white border rounded-lg transition-all ${
                                    dropdownOpen
                                        ? "border-blue-500 ring-2 ring-blue-100"
                                        : "border-gray-300 hover:border-gray-400"
                                } disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed`}
                            >
                                <span className="flex items-center gap-2.5 min-w-0">
                                    <BookOpen
                                        size={17}
                                        className="shrink-0 text-gray-400"
                                    />

                                    <span className="truncate">
                                        {booksLoading
                                            ? "Loading books..."
                                            : selectedBookDetails
                                                ? selectedBookDetails.title
                                                : "Select a book"}
                                    </span>
                                </span>

                                <ChevronDown
                                    size={17}
                                    className={`shrink-0 text-gray-400 transition-transform ${
                                        dropdownOpen ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {dropdownOpen && (
                                <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
                                    {/* DROPDOWN SEARCH */}
                                    <div className="p-3 border-b border-gray-100 bg-white">
                                        <div className="relative">
                                            <Search
                                                size={16}
                                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                            />

                                            <input
                                                type="text"
                                                autoFocus
                                                value={bookSearch}
                                                onChange={(event) =>
                                                    setBookSearch(event.target.value)
                                                }
                                                onClick={(event) => event.stopPropagation()}
                                                placeholder="Search book title, author, or ID..."
                                                className="w-full pl-9 pr-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg outline-none focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                            />
                                        </div>

                                        <p className="text-xs text-gray-400 mt-2 px-1">
                                            {filteredBooks.length} book{filteredBooks.length !== 1 ? "s" : ""} found
                                        </p>
                                    </div>

                                    {/* DROPDOWN OPTIONS */}
                                    <div
                                        className="max-h-60 overflow-y-auto overscroll-contain py-1"
                                        role="listbox"
                                    >
                                        {filteredBooks.length === 0 ? (
                                            <div className="px-4 py-8 text-center">
                                                <BookOpen
                                                    size={25}
                                                    className="mx-auto text-gray-300 mb-2"
                                                />
                                                <p className="text-sm font-medium text-gray-600">
                                                    No books found
                                                </p>
                                                <p className="text-xs text-gray-400 mt-1">
                                                    Try another search keyword.
                                                </p>
                                            </div>
                                        ) : (
                                            filteredBooks.map((book) => {
                                                const isSelected =
                                                    String(book.id) === String(selectedBook);

                                                return (
                                                    <button
                                                        key={book.id}
                                                        type="button"
                                                        role="option"
                                                        aria-selected={isSelected}
                                                        onClick={() => handleSelectBook(book)}
                                                        className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                                                            isSelected
                                                                ? "bg-blue-50"
                                                                : "hover:bg-gray-50"
                                                        }`}
                                                    >
                                                        <div className="min-w-0">
                                                            <p className={`text-sm font-medium truncate ${
                                                                isSelected
                                                                    ? "text-blue-700"
                                                                    : "text-gray-800"
                                                            }`}>
                                                                {book.title}
                                                            </p>

                                                            <p className="text-xs text-gray-500 mt-1 truncate">
                                                                {book.author}
                                                                <span className="mx-1.5 text-gray-300">·</span>
                                                                {book.id}
                                                            </p>
                                                        </div>

                                                        {isSelected && (
                                                            <Check
                                                                size={17}
                                                                className="shrink-0 text-blue-600"
                                                            />
                                                        )}
                                                    </button>
                                                );
                                            })
                                        )}
                                    </div>

                                    {/* DROPDOWN FOOTER */}
                                    <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50">
                                        <p className="text-[11px] text-gray-400">
                                            Select a book from the list to continue.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={!selectedBook || submitting || booksLoading}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {submitting ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Plus size={16} />
                            )}

                            {submitting ? "Submitting..." : "Reserve Book"}
                        </button>
                    </form>
                )}

                {!booksLoading &&
                    !booksError &&
                    normalizedBooks.length === 0 && (
                        <p className="text-sm text-gray-500 mt-2">
                            No books are currently available in the catalog.
                        </p>
                    )}
            </div>

            {/* RESERVATION HISTORY */}
            <div className="relative z-10 bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-gray-200">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div>
                            <h2 className="font-semibold text-gray-900">
                                Reservation History
                            </h2>
                            <p className="text-xs text-gray-500 mt-1">
                                Your submitted reservations and their current status.
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative">
                                <Search
                                    size={16}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                    type="text"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search reservations..."
                                    className="w-full sm:w-56 pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <select
                                value={statusFilter}
                                onChange={(event) => setStatusFilter(event.target.value)}
                                className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="ALL">All Status</option>
                                <option value="PENDING">Pending</option>
                                <option value="APPROVED">Approved</option>
                                <option value="REJECTED">Rejected</option>
                                <option value="CANCELLED">Cancelled</option>
                            </select>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="py-16 flex flex-col items-center justify-center text-gray-500">
                        <Loader2
                            size={28}
                            className="animate-spin text-blue-600 mb-3"
                        />
                        <p className="text-sm">Loading your reservations...</p>
                    </div>
                ) : error ? (
                    <div className="py-16 px-5 text-center">
                        <XCircle
                            size={32}
                            className="mx-auto text-red-500 mb-3"
                        />
                        <p className="text-sm text-red-600">{error}</p>

                        <button
                            type="button"
                            onClick={loadReservations}
                            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50"
                        >
                            <RefreshCw size={15} />
                            Try Again
                        </button>
                    </div>
                ) : filteredReservations.length === 0 ? (
                    <div className="py-16 px-5 text-center">
                        <div className="w-14 h-14 mx-auto rounded-full bg-gray-100 text-gray-400 flex items-center justify-center">
                            <CalendarDays size={25} />
                        </div>

                        <h3 className="text-gray-900 font-semibold mt-4">
                            {reservations.length === 0
                                ? "No reservations yet"
                                : "No matching reservations"}
                        </h3>

                        <p className="text-sm text-gray-500 mt-1">
                            {reservations.length === 0
                                ? "Your submitted reservations will appear here."
                                : "Try changing your search or status filter."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">Book</th>
                                    <th className="px-5 py-3 font-medium">Reservation ID</th>
                                    <th className="px-5 py-3 font-medium">Date</th>
                                    <th className="px-5 py-3 font-medium">Status</th>
                                    <th className="px-5 py-3 font-medium text-right">Action</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredReservations.map((reservation) => (
                                    <tr
                                        key={reservation.reservationId}
                                        className="hover:bg-gray-50"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-gray-900">
                                                {reservation.bookTitle || "Book title unavailable"}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {reservation.bookAuthor || "Unknown author"}
                                                {" · "}
                                                {reservation.bookId}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {reservation.reservationId}
                                        </td>

                                        <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                                            {formatDate(reservation.reservationDate)}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${getStatusStyle(
                                                    reservation.status
                                                )}`}
                                            >
                                                {getStatusIcon(reservation.status)}
                                                {reservation.status}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-right">
                                            {String(reservation.status).toUpperCase() === "PENDING" ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCancelReservation(
                                                            reservation.reservationId
                                                        )
                                                    }
                                                    disabled={
                                                        cancellingId === reservation.reservationId
                                                    }
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    {cancellingId === reservation.reservationId ? (
                                                        <Loader2
                                                            size={13}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <X size={13} />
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
        gray: "bg-gray-100 text-gray-600"
    };

    return (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{label}</p>

                <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${styles[color]}`}
                >
                    {icon}
                </div>
            </div>

            <p className="text-2xl font-bold text-gray-900 mt-3">
                {value}
            </p>
        </div>
    );
}
