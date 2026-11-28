import {
  BookOpen,
  Clock,
  Bookmark,
  Wallet,
  ArrowRight,
} from 'lucide-react';

import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const summaryCards = [
  {
    title: 'Currently Borrowed',
    value: '0',
    description: 'Books currently in your account',
    icon: BookOpen,
    color: 'blue',
  },
  {
    title: 'Pending Requests',
    value: '0',
    description: 'Requests waiting for approval',
    icon: Clock,
    color: 'yellow',
  },
  {
    title: 'Reservations',
    value: '0',
    description: 'Your active reservations',
    icon: Bookmark,
    color: 'purple',
  },
  {
    title: 'Outstanding Fines',
    value: '₱0.00',
    description: 'Your unpaid library fines',
    icon: Wallet,
    color: 'red',
  },
];

const quickLinks = [
  {
    title: 'Browse Books',
    description: 'Explore available library books.',
    path: '/student/books',
  },
  {
    title: 'My Loans',
    description: 'Check borrowed books and due dates.',
    path: '/student/loans',
  },
  {
    title: 'My Reservations',
    description: 'View your book reservations.',
    path: '/student/reservations',
  },
  {
    title: 'My Fines',
    description: 'Review your outstanding fines.',
    path: '/student/fines',
  },
];

export default function StudentDashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, {user?.fullName || 'Student'}!
        </h1>

        <p className="text-gray-500 mt-2">
          Manage your library activities and monitor your borrowed books.
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-gray-500">
                  {card.title}
                </div>

                <div className="p-2 rounded-lg bg-gray-100">
                  <Icon size={21} className="text-gray-600" />
                </div>
              </div>

              <div className="text-2xl font-bold text-gray-900 mt-4">
                {card.value}
              </div>

              <p className="text-xs text-gray-500 mt-1">
                {card.description}
              </p>
            </div>
          );
        })}
      </section>

      <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Quick Access
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Quickly access your library services.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition"
            >
              <div>
                <h3 className="font-semibold text-gray-800">
                  {link.title}
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  {link.description}
                </p>
              </div>

              <ArrowRight
                size={19}
                className="text-gray-400"
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-blue-50 border border-blue-100 rounded-xl p-6">
        <h2 className="font-semibold text-blue-900">
          Library Reminder
        </h2>

        <p className="text-sm text-blue-800 mt-2">
          Remember to return borrowed books on or before their due dates
          to avoid overdue fines.
        </p>
      </section>
    </div>
  );
}