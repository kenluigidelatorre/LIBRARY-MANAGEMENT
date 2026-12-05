const registrarRepository = require("../data/registrar.repository");
const { request } = require("./httpClient");

const mode = () =>
  (process.env.REGISTRAR_MODE || "mock").toLowerCase();

const MOCK_STUDENTS = [];

function getStudentsUrl() {
  const base = process.env.REGISTRAR_API_BASE_URL;
  const path = process.env.REGISTRAR_STUDENTS_PATH;

  if (!base || !path) {
    throw new Error("REGISTRAR_API_CONFIGURATION_REQUIRED");
  }

  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function getFacultyUrl() {
  const base = process.env.REGISTRAR_API_BASE_URL;
  const path = "/api/registrar/faculty/library";

  if (!base) {
    throw new Error("REGISTRAR_API_CONFIGURATION_REQUIRED");
  }

  return `${base.replace(/\/+$/, "")}${path}`;
}

function getRegistrarHeaders() {
  const serviceKey = process.env.REGISTRAR_SERVICE_KEY;

  if (!serviceKey) {
    throw new Error("REGISTRAR_SERVICE_KEY_REQUIRED");
  }

  return {
    "X-Registrar-Service-Key": serviceKey,
  };
}

function normalizeStudent(record) {
  const student = record?.data || record?.student || record;

  if (!student || typeof student !== "object" || Array.isArray(student)) {
    return null;
  }

  const studentId = student.studentId ?? student.student_id;
  const status =
    student.enrollmentStatus ??
    student.enrollment_status ??
    student.status;

  if (!studentId) return null;

  const fullName =
    student.fullName ??
    student.full_name ??
    student.name ??
    "";

  return {
    studentId: String(studentId).trim(),
    id: String(studentId).trim(),
    name: fullName,
    fullName,
    departmentOrProgram:
      student.departmentOrProgram ??
      student.department_or_program ??
      student.program ??
      student.department ??
      "",
    department: student.department ?? "",
    program: student.program ?? "",
    status: String(status || "UNKNOWN")
      .toUpperCase()
      .replace(/\s+/g, "_"),
    enrollmentStatus: String(status || "UNKNOWN")
      .toUpperCase()
      .replace(/\s+/g, "_"),
    yearLevel:
      student.yearLevel ??
      student.year_level ??
      null,
    yearBlock:
      student.yearBlock ??
      student.year_block ??
      null,
  };
}

// ============================================
// FACULTY NORMALIZER
// REGISTRAR IS THE SOURCE OF TRUTH
// ============================================

function normalizeFaculty(record) {
  const faculty = record?.data || record?.faculty || record;

  if (!faculty || typeof faculty !== "object" || Array.isArray(faculty)) {
    return null;
  }

  const facultyId =
    faculty.facultyId ??
    faculty.faculty_id ??
    faculty.id;

  if (!facultyId) return null;

  const fullName =
    faculty.fullName ??
    faculty.full_name ??
    faculty.name ??
    [
      faculty.firstName ?? faculty.first_name,
      faculty.middleName ?? faculty.middle_name,
      faculty.lastName ?? faculty.last_name,
    ]
      .filter(Boolean)
      .join(" ");

  const status =
    faculty.libraryStatus ??
    faculty.library_status ??
    faculty.status ??
    "ACTIVE";

  return {
    facultyId: String(facultyId).trim(),
    id: String(facultyId).trim(),
    name: fullName || "",
    fullName: fullName || "",
    email: faculty.email ?? "",
    department:
      faculty.department ??
      faculty.departmentName ??
      faculty.department_name ??
      faculty.program ??
      "",
    status: String(status)
      .toUpperCase()
      .replace(/\s+/g, "_"),
  };
}

// ============================================
// GET STUDENTS
// ============================================

async function getStudents(filters = {}) {
  if (mode() === "mock") {
    return registrarRepository.getStudents(filters, MOCK_STUDENTS);
  }

  if (mode() !== "live") {
    throw new Error("INVALID_REGISTRAR_MODE");
  }

  const url = new URL(getStudentsUrl());

  Object.entries(filters).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });

  const response = await request(url.toString(), {
    method: "GET",
    headers: getRegistrarHeaders(),
  });

  const records = Array.isArray(response)
    ? response
    : Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response?.students)
        ? response.students
        : Array.isArray(response?.data?.students)
          ? response.data.students
          : null;

  if (!Array.isArray(records)) {
    throw new Error("REGISTRAR_RESPONSE_INVALID");
  }

  return records.map(normalizeStudent).filter(Boolean);
}

// ============================================
// GET FACULTY
// ============================================

async function getFaculty(filters = {}) {
  if (mode() === "mock") {
    return [];
  }

  if (mode() !== "live") {
    throw new Error("INVALID_REGISTRAR_MODE");
  }

  const url = new URL(getFacultyUrl());

  Object.entries(filters).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });

  const response = await request(url.toString(), {
    method: "GET",
    headers: getRegistrarHeaders(),
  });

  const records = Array.isArray(response)
    ? response
    : Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response?.faculty)
        ? response.faculty
        : Array.isArray(response?.data?.faculty)
          ? response.data.faculty
          : null;

  if (!Array.isArray(records)) {
    throw new Error("REGISTRAR_FACULTY_RESPONSE_INVALID");
  }

  return records.map(normalizeFaculty).filter(Boolean);
}

// ============================================
// GET SINGLE STUDENT
// ============================================

async function getStudent(studentId) {
  if (!studentId) return null;

  if (mode() !== "live") {
    if (mode() === "mock") {
      return registrarRepository.getStudentById(
        studentId,
        MOCK_STUDENTS
      );
    }

    throw new Error("INVALID_REGISTRAR_MODE");
  }

  const url = `${getStudentsUrl()}/${encodeURIComponent(studentId)}`;

  const response = await request(url, {
    method: "GET",
    headers: getRegistrarHeaders(),
  });

  return normalizeStudent(response);
}

// ============================================
// VERIFY STUDENT ELIGIBILITY
// ============================================

async function verifyStudentEligibility(studentId) {
  if (!studentId) {
    throw new Error("STUDENT_ID_REQUIRED");
  }

  const student = await getStudent(studentId);

  if (!student) {
    throw new Error("REGISTRAR_STUDENT_NOT_FOUND");
  }

  if (student.status !== "ENROLLED") {
    throw new Error("STUDENT_NOT_ELIGIBLE");
  }

  return {
    eligible: true,
    mode: mode(),
    student,
  };
}

module.exports = {
  getStudents,
  getFaculty,
  getStudent,
  verifyStudentEligibility,
  getMode: mode,
};