
import { useState, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { useTableFilter } from '../hooks/useTableFilter';
import { usePagination } from '../hooks/usePagination';
import TableToolbar from '../components/common/TableToolbar';
import StatusBadge from '../components/common/StatusBadge';
import Pagination from '../components/common/Pagination';

export default function Students() {
  const {
    students,
    loading,
    serverConnected,
    syncFromServer,
    addToast,
  } = useLibrary();

  const [statusFilter, setStatusFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');

  const preFiltered = useMemo(() => {
    return students.filter((s) => {
      const matchStatus =
        statusFilter === 'All' ||
        s.status === statusFilter ||
        s.enrollmentStatus === statusFilter;

      const matchYear =
        yearFilter === 'All' ||
        s.year === yearFilter ||
        s.yearLevel === yearFilter;

      return matchStatus && matchYear;
    });
  }, [students, statusFilter, yearFilter]);

  const { search, setSearch, sortKey, setSortKey, filteredItems } =
    useTableFilter(preFiltered, [
      'id',
      'studentId',
      'name',
      'fullName',
      'email',
      'program',
      'department',
    ]);

  const {
    currentPage,
    setCurrentPage,
    totalPages,
    paginatedItems,
    totalItems,
    pageSize,
  } = usePagination(filteredItems, 6);

  const handleRefresh = async () => {
    const success = await syncFromServer();

    if (success) {
      addToast('Student records synchronized successfully.', 'success');
    } else {
      addToast('Unable to synchronize student records.', 'error');
    }
  };

  const getStudentId = (student) =>
    student.studentId || student.id || student.student_id || 'N/A';

  const getStudentName = (student) =>
    student.fullName || student.name ||
    [
      student.firstName,
      student.middleName,
      student.lastName,
    ]
      .filter(Boolean)
      .join(' ') ||
    'N/A';

  const getStudentProgram = (student) =>
    student.program || student.course || student.department || 'N/A';

  const getStudentYear = (student) =>
    student.year || student.yearLevel || 'N/A';

  const getStudentStatus = (student) => {
    const status = student.status || student.enrollmentStatus || 'Inactive';

    const normalized = String(status).toUpperCase();

    if (normalized === 'ENROLLED' || normalized === 'ACTIVE') {
      return 'Active';
    }

    if (
      normalized === 'NOT_ENROLLED' ||
      normalized === 'NOT ENROLLED' ||
      normalized === 'DROPPED' ||
      normalized === 'GRADUATED' ||
      normalized === 'INACTIVE'
    ) {
      return 'Inactive';
    }

    return status;
  };

  return (
    <div className="space-y-5">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Library Students</h1>
          <p className="page-subtitle">
            Student borrower records synchronized from the Registrar module
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="btn-primary"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          <span>{loading ? 'Synchronizing...' : 'Sync Students'}</span>
        </button>
      </div>

      <div
        className={`rounded-lg border px-4 py-3 text-[13px] ${
          serverConnected
            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
            : 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
        }`}
      >
        {serverConnected
          ? 'Connected to Library backend. Student records are synchronized from the Registrar service.'
          : 'Library backend is currently disconnected. Student records may not be up to date.'}
      </div>

      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by Student ID, name, or program..."
        filters={[
          {
            label: 'Year filter',
            value: yearFilter,
            onChange: setYearFilter,
            options: [
              { value: 'All', label: 'All Years' },
              { value: '1st Year', label: '1st Year' },
              { value: '2nd Year', label: '2nd Year' },
              { value: '3rd Year', label: '3rd Year' },
              { value: '4th Year', label: '4th Year' },
            ],
          },
          {
            label: 'Status filter',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'All', label: 'All Statuses' },
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ],
          },
        ]}
        sortOptions={[
          { value: 'name', label: 'Name (A–Z)' },
          { value: 'id', label: 'Student ID' },
          { value: 'program', label: 'Program' },
        ]}
        sortKey={sortKey}
        onSortChange={setSortKey}
      />

      <section className="cmd-card overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-[#111827]">
            Students
          </h2>

          <span className="text-[12.5px] font-medium text-[#6B7280] tabular-nums">
            {filteredItems.length} total records
          </span>
        </div>

        <div className="table-scroll">
          <table className="cmd-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Program</th>
                <th>Year</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-10 text-[#6B7280]"
                  >
                    Loading student records...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-10 text-[#6B7280]"
                  >
                    No student records match your current search or filter.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((student, index) => (
                  <tr key={getStudentId(student) || index}>
                    <td className="font-mono-data text-[12.5px] font-semibold text-[#374151]">
                      {getStudentId(student)}
                    </td>

                    <td className="font-semibold text-[#111827]">
                      {getStudentName(student)}
                    </td>

                    <td className="text-[#4B5563]">
                      {student.email || 'N/A'}
                    </td>

                    <td>{getStudentProgram(student)}</td>

                    <td className="tabular-nums">
                      {getStudentYear(student)}
                    </td>

                    <td>
                      <StatusBadge status={getStudentStatus(student)} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </section>
    </div>
  );
}
