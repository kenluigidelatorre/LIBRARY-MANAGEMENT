
const registrarRepository = require("../data/registrar.repository");
const { request } = require("./httpClient");

const mode = () =>
    (process.env.REGISTRAR_MODE || "mock").toLowerCase();

const MOCK_STUDENTS = [
    {
        studentId: "26-001",
        name: "Juan Dela Cruz",
        departmentOrProgram: "BS Information Technology",
        status: "ENROLLED",
        yearLevel: "3rd Year"
    },
    {
        studentId: "26-002",
        name: "Maria Santos",
        departmentOrProgram: "BS Business Administration",
        status: "ENROLLED",
        yearLevel: "2nd Year"
    },
    {
        studentId: "25-001",
        name: "Pedro Reyes",
        departmentOrProgram: "BS Information Technology",
        status: "INACTIVE",
        yearLevel: "4th Year"
    }
];

function getStudentsUrl() {
    const base = process.env.REGISTRAR_API_BASE_URL;
    const path = process.env.REGISTRAR_STUDENTS_PATH;

    if (!base) {
        throw new Error("REGISTRAR_API_BASE_URL_REQUIRED");
    }

    if (!path) {
        throw new Error("REGISTRAR_STUDENTS_PATH_REQUIRED");
    }

    return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function getRegistrarHeaders() {
    const serviceKey = process.env.REGISTRAR_SERVICE_KEY;

    if (!serviceKey) {
        throw new Error("REGISTRAR_SERVICE_KEY_REQUIRED");
    }

    return {
        "X-Registrar-Service-Key": serviceKey
    };
}

// Normalize Registrar records while preserving the actual Student ID.
// Never use the internal database ID as the Student ID.
function normalizeStudent(record) {
    const student =
        record?.data ||
        record?.student ||
        record;

    if (
        !student ||
        typeof student !== "object" ||
        Array.isArray(student)
    ) {
        return null;
    }

    const studentId =
        student.studentId ??
        student.student_id;

    const status =
        student.enrollmentStatus ??
        student.enrollment_status ??
        student.status;

    if (!studentId || !status) {
        return null;
    }

    const fullName =
        student.fullName ??
        student.full_name ??
        student.name ??
        "";

    return {
        studentId: String(studentId).trim(),
        name: fullName,
        fullName,
        departmentOrProgram:
            student.departmentOrProgram ??
            student.program ??
            student.department ??
            "",
        department: student.department ?? "",
        program: student.program ?? "",
        status: String(status)
            .toUpperCase()
            .replace(/\s+/g, "_"),
        enrollmentStatus: String(status)
            .toUpperCase()
            .replace(/\s+/g, "_"),
        yearLevel:
            student.yearLevel ??
            student.year_level ??
            null,
        yearBlock:
            student.yearBlock ??
            student.year_block ??
            null
    };
}

async function getStudents(filters = {}) {
    if (mode() === "mock") {
        return registrarRepository.getStudents(
            filters,
            MOCK_STUDENTS
        );
    }

    if (mode() !== "live") {
        throw new Error("INVALID_REGISTRAR_MODE");
    }

    const url = new URL(getStudentsUrl());

    Object.entries(filters).forEach(([key, value]) => {
        if (value) {
            url.searchParams.set(key, value);
        }
    });

    const response = await request(url.toString(), {
        headers: getRegistrarHeaders()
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

    return records
        .map(normalizeStudent)
        .filter(Boolean);
}

async function getStudent(studentId) {
    if (!studentId) {
        return null;
    }

    if (mode() === "mock") {
        return registrarRepository.getStudentById(
            studentId,
            MOCK_STUDENTS
        );
    }

    if (mode() !== "live") {
        throw new Error("INVALID_REGISTRAR_MODE");
    }

    const url =
        `${getStudentsUrl()}/${encodeURIComponent(studentId)}`;

    const response = await request(url, {
        headers: getRegistrarHeaders()
    });

    return normalizeStudent(response);
}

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
        student
    };
}

module.exports = {
    getStudents,
    getStudent,
    verifyStudentEligibility,
    getMode: mode
};
