
import { useCallback, useEffect, useState } from "react";

import {
    UserRound,
    Mail,
    GraduationCap,
    IdCard,
    Building2,
    BookOpen,
    ShieldCheck,
    Info,
    Contact,
    RefreshCw,
    CalendarDays,
    AlertCircle
} from "lucide-react";

import api from "../../services/api";

function ProfileField({ label, value, icon: Icon }) {
    return (
        <div className="flex min-h-[88px] items-start gap-3 rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
                <Icon size={19} />
            </div>

            <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    {label}
                </p>

                <p className="mt-1 break-words text-sm font-semibold text-gray-800">
                    {value || "Not provided by Registrar"}
                </p>
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    const normalized = String(status || "").toUpperCase();

    const enrolled = normalized === "ENROLLED";

    return (
        <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                enrolled
                    ? "bg-green-50 text-green-700"
                    : "bg-gray-100 text-gray-600"
            }`}
        >
            <span
                className={`h-2 w-2 rounded-full ${
                    enrolled ? "bg-green-500" : "bg-gray-400"
                }`}
            />
            {status
                ? normalized.replace(/_/g, " ")
                : "Not provided"}
        </span>
    );
}

export default function StudentProfile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadProfile = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                "/v1/library/students/me"
            );

            const student = response.data?.data;

            if (!student) {
                throw new Error("Student profile information is unavailable.");
            }

            setProfile(student);
        } catch (err) {
            setError(
                err.message ||
                "Unable to retrieve your student profile."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    const fullName = profile?.fullName || "Student";

    const initials = fullName
        .split(" ")
        .filter(Boolean)
        .map((part) => part.charAt(0))
        .join("")
        .slice(0, 2)
        .toUpperCase();

    if (loading) {
        return (
            <div className="flex min-h-[350px] flex-col items-center justify-center gap-3">
                <RefreshCw
                    size={28}
                    className="animate-spin text-green-600"
                />

                <p className="text-sm font-medium text-gray-500">
                    Loading your student profile...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mx-auto max-w-7xl">
                <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                        <AlertCircle size={24} />
                    </div>

                    <h2 className="mt-4 text-lg font-bold text-gray-800">
                        Unable to Load Profile
                    </h2>

                    <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                        {error}
                    </p>

                    <button
                        onClick={loadProfile}
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
                    >
                        <RefreshCw size={16} />
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-7xl space-y-6">

            {/* PAGE HEADER */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        My Profile
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        View your personal and official student information.
                    </p>
                </div>

                <button
                    onClick={loadProfile}
                    className="mt-3 inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 sm:mt-0"
                >
                    <RefreshCw size={15} />
                    Refresh
                </button>
            </div>

            {/* PROFILE OVERVIEW */}
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
                    <h2 className="text-sm font-semibold text-gray-800">
                        Profile Overview
                    </h2>
                </div>

                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:px-6">

                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-green-50 bg-green-100 text-2xl font-bold text-green-700">
                        {initials || "S"}
                    </div>

                    <div className="min-w-0 flex-1">
                        <h2 className="break-words text-lg font-bold text-gray-900">
                            {fullName}
                        </h2>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500">
                            <span className="flex items-center gap-2 break-all">
                                <Mail size={15} className="shrink-0" />
                                {profile?.email || "Email unavailable"}
                            </span>

                            <span className="flex items-center gap-2">
                                <IdCard size={15} />
                                {profile?.studentId || "Student ID unavailable"}
                            </span>
                        </div>
                    </div>

                    <div className="shrink-0">
                        <StatusBadge
                            status={profile?.enrollmentStatus}
                        />
                    </div>

                </div>
            </section>

            {/* ACCOUNT INFORMATION */}
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-700">
                        <Contact size={19} />
                    </div>

                    <div>
                        <h2 className="text-sm font-bold text-gray-800">
                            Account Information
                        </h2>

                        <p className="mt-0.5 text-xs text-gray-500">
                            Official information retrieved from your student account and Registrar record.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">

                    <ProfileField
                        label="Full Name"
                        value={profile?.fullName}
                        icon={UserRound}
                    />

                    <ProfileField
                        label="Email Address"
                        value={profile?.email}
                        icon={Mail}
                    />

                    <ProfileField
                        label="Student ID"
                        value={profile?.studentId}
                        icon={IdCard}
                    />

                    <ProfileField
                        label="Department"
                        value={profile?.department}
                        icon={Building2}
                    />

                    <ProfileField
                        label="Program"
                        value={profile?.program}
                        icon={GraduationCap}
                    />

                    <ProfileField
                        label="Year Level"
                        value={profile?.yearLevel}
                        icon={BookOpen}
                    />

                    <ProfileField
                        label="Year and Section"
                        value={profile?.yearBlock}
                        icon={CalendarDays}
                    />

                    <ProfileField
                        label="Enrollment Status"
                        value={profile?.enrollmentStatus}
                        icon={ShieldCheck}
                    />

                </div>
            </section>

            {/* INFORMATION NOTICE */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
                <Info
                    size={19}
                    className="mt-0.5 shrink-0 text-blue-600"
                />

                <div>
                    <h3 className="text-sm font-semibold text-blue-900">
                        Student Information
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-blue-800">
                        Your academic information is retrieved from the
                        Registrar system using your linked Student ID.
                        For incorrect or missing information, please
                        coordinate with the Registrar's Office.
                    </p>
                </div>
            </div>

        </div>
    );
}
