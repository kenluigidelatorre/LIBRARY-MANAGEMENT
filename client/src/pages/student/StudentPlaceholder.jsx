import { Construction } from 'lucide-react';

export default function StudentPlaceholder({
  title,
  description,
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl min-h-[400px] flex items-center justify-center p-8">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
          <Construction size={30} />
        </div>

        <h1 className="text-xl font-bold text-gray-900 mt-5">
          {title}
        </h1>

        <p className="text-sm text-gray-500 mt-2">
          {description}
        </p>

        <p className="text-xs text-gray-400 mt-5">
          This feature is being prepared.
        </p>
      </div>
    </div>
  );
}