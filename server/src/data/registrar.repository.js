
const getStudents = (filters = {}, students = []) => {
    let result = [...students];

    if (filters.department) {
        result = result.filter((student) =>
            String(student.departmentOrProgram || "")
                .toLowerCase()
                .includes(String(filters.department).toLowerCase())
        );
    }

    if (filters.program) {
        result = result.filter((student) =>
            String(
                student.program ||
                student.departmentOrProgram ||
                ""
            )
                .toLowerCase()
                .includes(String(filters.program).toLowerCase())
        );
    }

    if (filters.status) {
        result = result.filter((student) =>
            String(student.status || "").toUpperCase() ===
            String(filters.status).toUpperCase()
        );
    }

    return result;
};

const getStudentById = (studentId, students = []) =>
    students.find(
        (student) =>
            String(student.studentId) === String(studentId).trim()
    ) || null;

module.exports = {
    getStudents,
    getStudentById
};
