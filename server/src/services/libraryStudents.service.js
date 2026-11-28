
const registrarService = require("./registrar.service");
const studentRepository = require("../data/libraryStudents.repository");

// Get all students through the shared Registrar service.
const getStudents = async () => {
    return registrarService.getStudents();
};

// Get one student through the shared Registrar service.
const getStudentById = async (studentId) => {
    return registrarService.getStudent(studentId);
};

// Get the authenticated student's complete profile.
const getMyProfile = async (userId) => {
    if (!userId) {
        throw new Error("USER_ID_REQUIRED");
    }

    const account =
        await studentRepository.getStudentAccountByUserId(userId);

    if (!account) {
        throw new Error("STUDENT_ACCOUNT_NOT_FOUND");
    }

    const registrarStudent =
        await registrarService.getStudent(account.studentId);

    if (!registrarStudent) {
        throw new Error("REGISTRAR_STUDENT_NOT_FOUND");
    }

    return {
        userId: account.userId,
        fullName:
            registrarStudent.fullName ||
            registrarStudent.name ||
            account.fullName,
        email: account.email,
        studentId: account.studentId,

        department:
            registrarStudent.department || null,

        program:
            registrarStudent.program ||
            registrarStudent.departmentOrProgram ||
            null,

        departmentOrProgram:
            registrarStudent.departmentOrProgram || null,

        yearLevel:
            registrarStudent.yearLevel || null,

        yearBlock:
            registrarStudent.yearBlock || null,

        enrollmentStatus:
            registrarStudent.enrollmentStatus ||
            registrarStudent.status ||
            null
    };
};

module.exports = {
    getStudents,
    getStudentById,
    getMyProfile
};
