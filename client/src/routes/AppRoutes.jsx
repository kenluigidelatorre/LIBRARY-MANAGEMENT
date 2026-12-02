
<<<<<<< HEAD
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import MainLayout from '../components/layout/MainLayout';

import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';

import Dashboard from '../pages/Dashboard';
import Students from '../pages/Students';
import Faculty from '../pages/Faculty';
import Books from '../pages/Books';
import Categories from '../pages/Categories';
import Borrowing from '../pages/Borrowing';
import Returns from '../pages/Returns';
import Reservations from '../pages/Reservations';
import Fines from '../pages/Fines';
import Reports from '../pages/Reports';
import Settings from '../pages/Settings';
import StaffManagement from '../pages/StaffManagement';
=======
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
>>>>>>> d727ffe2c1a1ee4605448a71854d3225a82a3f9d

import MainLayout from "../components/layout/MainLayout";
import StudentLayout from "../components/student/StudentLayout";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

import Dashboard from "../pages/Dashboard";
import Students from "../pages/Students";
import Faculty from "../pages/Faculty";
import Books from "../pages/Books";
import Categories from "../pages/Categories";
import Borrowing from "../pages/Borrowing";
import Returns from "../pages/Returns";
import Reservations from "../pages/Reservations";
import Fines from "../pages/Fines";
import Reports from "../pages/Reports";
import Settings from "../pages/Settings";
import StaffManagement from "../pages/StaffManagement";

// Student pages
import StudentDashboard from "../pages/student/StudentDashboard";
import StudentBorrowRequests from "../pages/student/StudentBorrowRequests";
import StudentBooks from "../pages/student/StudentBooks";
import StudentLoans from "../pages/student/StudentLoans";
import StudentReservations from "../pages/student/StudentReservations";
import StudentReturnRequests from "../pages/student/StudentReturnRequests";
import StudentFines from "../pages/student/StudentFines";
import StudentProfile from "../pages/student/StudentProfile";

function ProtectedRoute({ children, allowedRoles }) {
    const { isAuthenticated, authLoading, user } = useAuth();

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-gray-500">
                    Checking authentication...
                </p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (
        allowedRoles &&
        !allowedRoles.includes(user?.roleCode)
    ) {
        return <Navigate to="/" replace />;
    }

    return children;
}

function RoleRedirect() {
    const { isAuthenticated, user, authLoading } = useAuth();

    if (authLoading) return null;

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (user?.roleCode === "STUDENT") {
        return <Navigate to="/student" replace />;
    }

    if (
        user?.roleCode === "ADMIN" ||
        user?.roleCode === "LIBRARY_STAFF"
    ) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Navigate to="/login" replace />;
}

export default function AppRoutes() {
    return (
        <Routes>
            {/* PUBLIC ROUTES */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

<<<<<<< HEAD
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={<Navigate to="/dashboard" replace />}
        />

        <Route path="dashboard" element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="faculty" element={<Faculty />} />
        <Route path="books" element={<Books />} />
        <Route path="categories" element={<Categories />} />
        <Route path="borrowing" element={<Borrowing />} />
        <Route path="returns" element={<Returns />} />
        <Route path="reservations" element={<Reservations />} />
        <Route path="fines" element={<Fines />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
=======
            {/* ROOT REDIRECT */}
            <Route path="/" element={<RoleRedirect />} />
>>>>>>> d727ffe2c1a1ee4605448a71854d3225a82a3f9d

            {/* ADMIN AND LIBRARY STAFF */}
            <Route
                path="/"
                element={
                    <ProtectedRoute
                        allowedRoles={["ADMIN", "LIBRARY_STAFF"]}
                    >
                        <MainLayout />
                    </ProtectedRoute>
                }
            >
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="students" element={<Students />} />
                <Route path="faculty" element={<Faculty />} />
                <Route path="books" element={<Books />} />
                <Route path="categories" element={<Categories />} />
                <Route path="borrowing" element={<Borrowing />} />
                <Route path="returns" element={<Returns />} />
                <Route path="reservations" element={<Reservations />} />
                <Route path="fines" element={<Fines />} />
                <Route path="reports" element={<Reports />} />
                <Route path="settings" element={<Settings />} />

                {/* ADMIN ONLY */}
                <Route
                    path="staff-management"
                    element={
                        <ProtectedRoute allowedRoles={["ADMIN"]}>
                            <StaffManagement />
                        </ProtectedRoute>
                    }
                />
            </Route>

            {/* STUDENT PORTAL */}
            <Route
                path="/student"
                element={
                    <ProtectedRoute allowedRoles={["STUDENT"]}>
                        <StudentLayout />
                    </ProtectedRoute>
                }
            >
                <Route index element={<StudentDashboard />} />

                <Route path="books" element={<StudentBooks />} />

                <Route
                    path="borrow-requests"
                    element={<StudentBorrowRequests />}
                />

                <Route
                    path="reservations"
                    element={<StudentReservations />}
                />

                <Route path="loans" element={<StudentLoans />} />

                <Route
                    path="returns"
                    element={<StudentReturnRequests />}
                />

                <Route path="fines" element={<StudentFines />} />

                <Route path="profile" element={<StudentProfile />} />
            </Route>

            {/* FALLBACK */}
            <Route path="*" element={<RoleRedirect />} />
        </Routes>
    );
}
