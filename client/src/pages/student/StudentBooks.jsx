import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  BookOpen,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle,
  Send,
  Library,
} from "lucide-react";

import { libraryApi } from "../../services/libraryApi";

export default function StudentBooks() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submittingId, setSubmittingId] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await libraryApi.fetchBooks();
      setBooks(result);
    } catch (err) {
      setError(err.message || "Unable to load the book catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        books
          .map((book) => book.category)
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
      ),
    ],
    [books]
  );

  const filteredBooks = useMemo(() => {
    const term = search.trim().toLowerCase();

    return books.filter((book) => {
      const matchesSearch =
        !term ||
        [book.title, book.author, book.isbn, book.id]
          .some((value) =>
            String(value || "").toLowerCase().includes(term)
          );

      const matchesCategory =
        category === "All" || book.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [books, search, category]);

  async function handleBorrowRequest(book) {
    if (!book.id || book.available <= 0) return;

    try {
      setSubmittingId(book.id);
      setNotice(null);

      await libraryApi.createBorrowRequest(book.id);

      setNotice({
        type: "success",
        message: `Your request for "${book.title}" was submitted successfully.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message: err.message || "Unable to submit your borrow request.",
      });
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Browse Books
          </h1>

          <p className="text-sm text-gray-500 mt-2">
            Explore the library collection and submit a borrow request.
          </p>
        </div>

        <button
          type="button"
          onClick={loadBooks}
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

      {/* CATALOG SUMMARY */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Books</p>
            <div className="p-2 rounded-lg bg-blue-50">
              <Library size={20} className="text-blue-600" />
            </div>
          </div>

          <p className="text-2xl font-bold text-gray-900 mt-3">
            {loading ? "—" : books.length}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Available Copies</p>
            <div className="p-2 rounded-lg bg-green-50">
              <BookOpen size={20} className="text-green-600" />
            </div>
          </div>

          <p className="text-2xl font-bold text-gray-900 mt-3">
            {loading
              ? "—"
              : books.reduce(
                  (total, book) => total + Number(book.available || 0),
                  0
                )}
          </p>
        </div>
      </section>

      {/* SEARCH AND FILTER */}
      <section className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, author, ISBN, or book ID..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-100 focus:border-green-500"
            />
          </div>

          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-700 outline-none focus:ring-2 focus:ring-green-100 focus:border-green-500"
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item === "All" ? "All Categories" : item}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* NOTICE */}
      {notice && (
        <div
          className={`flex items-center gap-3 p-4 rounded-lg border ${
            notice.type === "success"
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}

          <p className="text-sm flex-1">{notice.message}</p>

          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-sm font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle size={20} />

          <p className="text-sm flex-1">{error}</p>

          <button
            type="button"
            onClick={loadBooks}
            className="text-sm font-semibold hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* BOOK CATALOG */}
      <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">
            Library Collection
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            {loading
              ? "Loading books..."
              : `${filteredBooks.length} book(s) found`}
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2
              size={30}
              className="animate-spin text-green-600"
            />
            <p className="text-sm text-gray-500 mt-3">
              Loading library collection...
            </p>
          </div>
        ) : error ? (
          <div className="py-12 text-center text-sm text-gray-500">
            The book catalog could not be displayed.
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
              <BookOpen size={28} className="text-blue-600" />
            </div>

            <h3 className="font-semibold text-gray-900 mt-4">
              No Books Found
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              Try changing your search or category filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
            {filteredBooks.map((book) => {
              const available = Number(book.available || 0);
              const isAvailable = available > 0;

              return (
                <article
                  key={book.id}
                  className="border border-gray-200 rounded-xl p-5 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                      <BookOpen size={22} className="text-blue-600" />
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        isAvailable
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {isAvailable ? "Available" : "Unavailable"}
                    </span>
                  </div>

                  <h3 className="font-semibold text-gray-900 mt-4">
                    {book.title || "Untitled Book"}
                  </h3>

                  <p className="text-sm text-gray-500 mt-1">
                    {book.author || "Author not specified"}
                  </p>

                  <div className="space-y-1.5 mt-4 text-xs text-gray-500">
                    <p>Book ID: {book.id || "N/A"}</p>
                    <p>ISBN: {book.isbn || "N/A"}</p>
                    <p>Category: {book.category || "General"}</p>
                    <p>Publisher: {book.publisher || "N/A"}</p>
                    <p>Publication Year: {book.year || "N/A"}</p>
                  </div>

                  <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-100">
                    <div>
                      <p className="text-xs text-gray-500">
                        Available Copies
                      </p>
                      <p className="font-bold text-gray-900 mt-1">
                        {available} / {book.copies}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBorrowRequest(book)}
                      disabled={!isAvailable || submittingId === book.id}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                    >
                      {submittingId === book.id ? (
                        <>
                          <Loader2 size={15} className="animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send size={15} />
                          Request
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}