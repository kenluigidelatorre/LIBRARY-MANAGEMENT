
import api from "./api";

function toTitleCase(value, fallback = "Active") {
  if (!value) return fallback;

  const upper = String(value).toUpperCase();

  const map = {
    AVAILABLE: "Available",
    UNAVAILABLE: "Unavailable",
    ACTIVE: "Active",
    INACTIVE: "Inactive",
    BLOCKED: "Inactive",
    ENROLLED: "Active",
    BORROWED: "Borrowed",
    RETURNED: "Returned",
    OVERDUE: "Overdue",
    PENDING: "Pending",
    FULFILLED: "Completed",
    CANCELLED: "Cancelled",
    UNPAID: "Unpaid",
    PAID: "Paid",
    WAIVED: "Waived",
    STUDENT: "Student",
    FACULTY: "Faculty",
  };

  return map[upper] || value;
}

function formatDateOnly(val) {
  if (!val) return "";
  return String(val).slice(0, 10);
}

function getResponseList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.students)) return data.students;
  if (Array.isArray(data?.data?.students)) return data.data.students;
  if (Array.isArray(data?.faculty)) return data.faculty;
  if (Array.isArray(data?.data?.faculty)) return data.data.faculty;
  return [];
}

// ============================================
// BOOK MAPPERS
// ============================================

export function mapBookFromServer(row) {
  const copies = Number(row.quantity ?? row.copies ?? 0);

  const available = Number(
    row.availableQuantity ?? row.available_quantity ?? copies
  );

  let status = toTitleCase(row.status, "Available");

  if (available === 0) {
    status = "Unavailable";
  } else if (available <= 2 && copies > 2) {
    status = "Low Stock";
  }

  return {
    id: row.bookId || row.book_id || row.id,
    title: row.title || "",
    author: row.author || "",
    isbn: row.isbn || "",
    category: row.category || "General",
    publisher: row.publisher || "",
    year: Number(row.publicationYear ?? row.publication_year ?? 2024),
    copies,
    available,
    status,
  };
}

// Only send book details and total quantity.
// The backend calculates available copies and inventory status.
export function mapBookToServer(book) {
  return {
    title: book.title,
    author: book.author,
    isbn: book.isbn || "",
    category: book.category || "",
    publisher: book.publisher || "",
    publicationYear: book.year ? Number(book.year) : undefined,
    quantity: Number(book.copies ?? book.quantity ?? 0),
  };
}

// ============================================
// STUDENT MAPPER
// REGISTRAR IS THE SOURCE OF TRUTH
// ============================================

export function mapStudentFromServer(row) {
  const studentId = String(
    row.studentId || row.student_id || ""
  ).trim();

  const fullName =
    row.fullName ||
    row.full_name ||
    row.name ||
    [
      row.firstName || row.first_name,
      row.middleName || row.middle_name,
      row.lastName || row.last_name,
    ]
      .filter(Boolean)
      .join(" ");

  const enrollmentStatus =
    row.enrollmentStatus ||
    row.enrollment_status ||
    row.libraryStatus ||
    row.library_status ||
    row.status ||
    "Inactive";

  const yearLevel =
    row.yearLevel || row.year_level || row.year || "";

  return {
    id: studentId,
    studentId,
    name: fullName || "N/A",
    fullName: fullName || "N/A",
    email: row.email || "",
    program:
      row.program ||
      row.departmentOrProgram ||
      row.department_or_program ||
      row.department ||
      "General Studies",
    department: row.department || "",
    year: yearLevel || "N/A",
    yearLevel: yearLevel || "N/A",
    yearBlock: row.yearBlock || row.year_block || "",
    enrollmentStatus,
    status: toTitleCase(enrollmentStatus, "Inactive"),
  };
}

// ============================================
// FACULTY MAPPER
// ============================================

export function mapFacultyFromServer(row) {
  return {
    id: row.facultyId || row.faculty_id || row.id,
    name: row.name || "",
    email: row.email || "",
    department: row.department || "",
    status: toTitleCase(
      row.libraryStatus || row.library_status || row.status,
      "Active"
    ),
  };
}

// ============================================
// LOAN MAPPER
// ============================================

export function mapLoanFromServer(row, lookup = {}) {
  const book = lookup.booksById?.[row.bookId || row.book_id];

  const role = toTitleCase(
    row.borrowerType || row.borrower_type,
    "Student"
  );

  const borrowerId = row.borrowerId || row.borrower_id;

  const member =
    role === "Faculty"
      ? lookup.facultyById?.[borrowerId]
      : lookup.studentsById?.[borrowerId];

  return {
    id: row.loanId || row.loan_id || row.id,
    bookId: row.bookId || row.book_id,
    bookTitle:
      book?.title ||
      row.bookTitle ||
      row.book_title ||
      row.bookId,
    borrowerId,
    borrowerName:
      member?.name ||
      row.borrowerName ||
      row.borrower_name ||
      borrowerId,
    role,
    borrowDate: formatDateOnly(
      row.borrowedDate || row.borrowed_date
    ),
    dueDate: formatDateOnly(row.dueDate || row.due_date),
    returnedDate:
      formatDateOnly(row.returnedDate || row.returned_date) || null,
    status: toTitleCase(row.status, "Borrowed"),
  };
}

// ============================================
// RESERVATION MAPPER
// ============================================

export function mapReservationFromServer(row, lookup = {}) {
  const book = lookup.booksById?.[row.bookId || row.book_id];

  const role = toTitleCase(
    row.borrowerType || row.borrower_type,
    "Student"
  );

  const borrowerId = row.borrowerId || row.borrower_id;

  const member =
    role === "Faculty"
      ? lookup.facultyById?.[borrowerId]
      : lookup.studentsById?.[borrowerId];

  const reservedDate = formatDateOnly(
    row.reservationDate || row.reservation_date
  );

  const expiryDate = reservedDate
    ? new Date(
        new Date(reservedDate).getTime() + 7 * 86400000
      )
        .toISOString()
        .slice(0, 10)
    : "";

  return {
    id: row.reservationId || row.reservation_id || row.id,
    bookId: row.bookId || row.book_id,
    bookTitle:
      book?.title ||
      row.bookTitle ||
      row.book_title ||
      row.bookId,
    borrowerId,
    borrowerName:
      member?.name ||
      row.borrowerName ||
      row.borrower_name ||
      borrowerId,
    role,
    reservedDate,
    expiryDate,
    status: toTitleCase(row.status, "Pending"),
  };
}

// ============================================
// FINE MAPPER
// ============================================

export function mapFineFromServer(row, lookup = {}) {
  const role = toTitleCase(
    row.borrowerType || row.borrower_type,
    "Student"
  );

  const borrowerId = row.borrowerId || row.borrower_id;

  const member =
    role === "Faculty"
      ? lookup.facultyById?.[borrowerId]
      : lookup.studentsById?.[borrowerId];

  const loanId = row.loanId || row.loan_id || null;
  const loan = loanId ? lookup.loansById?.[loanId] : null;
  const book = loan ? lookup.booksById?.[loan.bookId] : null;

  return {
    id: row.fineId || row.fine_id || row.id,
    borrowerId,
    borrowerType: String(
      row.borrowerType || row.borrower_type || "STUDENT"
    ).toUpperCase(),
    loanId,
    borrowerName:
      member?.name ||
      row.borrowerName ||
      row.borrower_name ||
      borrowerId,
    bookTitle:
      book?.title ||
      row.bookTitle ||
      row.book_title ||
      (loanId ? `Loan ${loanId}` : "Library Account"),
    reason: row.reason || "",
    daysLate: Number(row.daysLate ?? row.days_late ?? 0),
    amount: Number(row.amount ?? 0),
    status: toTitleCase(row.status, "Unpaid"),
    assessedDate:
      row.assessedDate ||
      row.assessed_date ||
      new Date().toISOString().slice(0, 10),
  };
}

// ============================================
// LIBRARY API
// ============================================

export const libraryApi = {
  // HEALTH CHECK
  async checkHealth() {
    const { data } = await api.get("/v1/health");
    return data;
  },

  // BOOKS
  async fetchBooks() {
    const { data } = await api.get("/v1/books");
    return getResponseList(data).map(mapBookFromServer);
  },

  async createBook(book) {
    const { data } = await api.post(
      "/books",
      mapBookToServer(book)
    );
    return mapBookFromServer(data);
  },

  async updateBook(bookId, book) {
    const { data } = await api.put(
      `/books/${encodeURIComponent(bookId)}`,
      mapBookToServer(book)
    );

    return mapBookFromServer(data);
  },

  async deleteBook(bookId) {
    const { data } = await api.delete(
      `/books/${encodeURIComponent(bookId)}`
    );

    return data;
  },

  // STUDENTS
  // Registrar is the authoritative source.
  // No Library database fallback for official student records.

  async fetchStudents() {
    const { data } = await api.get("/v1/registrar/students");

    if (data?.success === false) {
      throw new Error(
        data.message || "Unable to retrieve Registrar students."
      );
    }

    return getResponseList(data).map(mapStudentFromServer);
  },

  // FACULTY
async fetchFaculty() {
  const { data } = await api.get("/v1/registrar/faculty");

  if (data?.success === false) {
    throw new Error(
      data.message || "Unable to retrieve Registrar faculty."
    );
  }

  return getResponseList(data).map(mapFacultyFromServer);
},

  async createLoan({
    borrowerId,
    borrowerType,
    bookId,
    borrowedDate,
    dueDate,
  }) {
    const { data } = await api.post("/loans", {
      borrowerId,
      borrowerType: String(borrowerType).toUpperCase(),
      bookId,
      borrowedDate,
      dueDate,
    });

    return data;
  },

  async updateLoan(loanId, { status, returnedDate }) {
    const { data } = await api.put(
      `/loans/${encodeURIComponent(loanId)}`,
      {
        status: String(status).toUpperCase(),
        returnedDate:
          returnedDate || new Date().toISOString().slice(0, 10),
      }
    );

    return data;
  },

  async deleteLoan(loanId) {
    const { data } = await api.delete(
      `/loans/${encodeURIComponent(loanId)}`
    );

    return data;
  },

  // STUDENT BORROW REQUESTS

  async fetchStudentBorrowRequests() {
    const { data } = await api.get("/v1/borrow-requests/my");

    return getResponseList(data).map((request) => ({
      id: request.requestId || request.request_id,
      bookId: request.bookId || request.book_id,
      bookTitle:
        request.bookTitle ||
        request.book_title ||
        request.title ||
        request.bookId ||
        request.book_id,
      author: request.author || "",
      status: String(request.status || "PENDING").toUpperCase(),
      requestedAt: request.requestedAt || request.requested_at,
      rejectionReason:
        request.rejectionReason ||
        request.rejection_reason ||
        "",
      loanId: request.loanId || request.loan_id || null,
    }));
  },

  async createBorrowRequest(bookId) {
    const { data } = await api.post("/v1/borrow-requests", {
      bookId,
    });

    return data;
  },

  async cancelBorrowRequest(requestId) {
    const { data } = await api.patch(
      `/v1/borrow-requests/${encodeURIComponent(requestId)}/cancel`
    );

    return data;
  },

  // RESERVATIONS

  async fetchReservations(filters = {}) {
    const { data } = await api.get("/reservations", {
      params: filters,
    });

    return getResponseList(data);
  },

  async createReservation({
    borrowerId,
    borrowerType,
    bookId,
  }) {
    const { data } = await api.post("/reservations", {
      borrowerId,
      borrowerType: String(borrowerType).toUpperCase(),
      bookId,
    });

    return data;
  },

  async deleteReservation(reservationId) {
    const { data } = await api.delete(
      `/reservations/${encodeURIComponent(reservationId)}`
    );

    return data;
  },

  // FINES

  async fetchFines(filters = {}) {
    const { data } = await api.get("/fines", {
      params: filters,
    });

    return getResponseList(data);
  },

  async createFine({
    borrowerId,
    borrowerType,
    loanId,
    amount,
    reason,
  }) {
    const { data } = await api.post("/fines", {
      borrowerId,
      borrowerType: String(borrowerType).toUpperCase(),
      loanId: loanId || undefined,
      amount: Number(amount),
      reason,
    });

    return data;
  },

  async updateFineStatus(fineId, status) {
    const { data } = await api.put(
      `/fines/${encodeURIComponent(fineId)}`,
      {
        status: String(status).toUpperCase(),
      }
    );

    return data;
  },

  // FINANCE PAYMENTS

  async fetchPayments(filters = {}) {
    const { data } = await api.get("/finance/payments", {
      params: filters,
    });

    return getResponseList(data);
  },

  async payFine({
    fineId,
    borrowerId,
    borrowerType,
    amount,
    paymentMethod = "CASH",
    paymentReference = null,
  }) {
    const { data } = await api.post("/finance/payments", {
      fineId,
      borrowerId,
      borrowerType: String(borrowerType).toUpperCase(),
      amount: Number(amount),
      paymentMethod,
      ...(paymentReference ? { paymentReference } : {}),
    });

    return data;
  },

  // ============================================
  // LOAD ALL LIBRARY DATA
  // ============================================

  async loadAll() {
    // Books and Registrar students are required.
    const [books, students] = await Promise.all([
      this.fetchBooks(),
      this.fetchStudents(),
    ]);

    // Other endpoints may require authentication.
    // Their errors should not prevent Books and Students
    // from loading.

    const loadOptional = async (label, fetcher, fallback = []) => {
      try {
        return await fetcher();
      } catch (error) {
        console.error(
          `Unable to load ${label}:`,
          error.status || error.message
        );

        return fallback;
      }
    };

    const [
      faculty,
      rawLoans,
      rawReservations,
      rawFines,
      payments,
    ] = await Promise.all([
      loadOptional("faculty", () => this.fetchFaculty()),
      loadOptional("loans", () => this.fetchLoans()),
      loadOptional("reservations", () => this.fetchReservations()),
      loadOptional("fines", () => this.fetchFines()),
      loadOptional("payments", () => this.fetchPayments()),
    ]);

    const booksById = Object.fromEntries(
      books.map((book) => [book.id, book])
    );

    const studentsById = Object.fromEntries(
      students.map((student) => [student.id, student])
    );

    const facultyById = Object.fromEntries(
      faculty.map((member) => [member.id, member])
    );

    const lookup = {
      booksById,
      studentsById,
      facultyById,
    };

    const borrowings = rawLoans.map((loan) =>
      mapLoanFromServer(loan, lookup)
    );

    const loansById = Object.fromEntries(
      borrowings.map((loan) => [loan.id, loan])
    );

    const reservations = rawReservations.map((reservation) =>
      mapReservationFromServer(reservation, lookup)
    );

    const fines = rawFines.map((fine) =>
      mapFineFromServer(fine, {
        ...lookup,
        loansById,
      })
    );

    const returns = borrowings
      .filter((loan) => loan.status === "Returned")
      .map((loan, index) => {
        const isLate =
          loan.returnedDate &&
          loan.dueDate &&
          loan.returnedDate > loan.dueDate;

        const matchingFine = fines.find(
          (fine) => fine.loanId === loan.id
        );

        return {
          id: `RET-${4001 + index}`,
          borrowId: loan.id,
          bookTitle: loan.bookTitle,
          borrowerName: loan.borrowerName,
          borrowDate: loan.borrowDate,
          returnDate: loan.returnedDate || loan.dueDate,
          condition: "Good",
          status: isLate ? "Late" : "On Time",
          fineAmount: matchingFine
            ? Number(matchingFine.amount)
            : 0,
        };
      });

    return {
      books,
      students,
      faculty,
      borrowings,
      returns,
      reservations,
      fines,
      payments,
    };
  },
};
