
const styles = {
  Delivered:
    "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  Success:
    "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  Active:
    "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  Available:
    "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",

  Processing:
    "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
  Approved:
    "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",

  Pending:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  Busy:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",

  Cancelled:
    "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  Expired:
    "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  "Out of Stock":
    "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",

  Inactive:
    "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
};

const StatusBadge = ({ status }) => {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] ||
        "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
      }`}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
