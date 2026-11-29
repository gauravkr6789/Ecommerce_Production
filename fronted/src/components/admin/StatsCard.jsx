
import {
  Users,
  Package,
  ShoppingCart,
  IndianRupee,
  Clock,
  TrendingUp,
} from "lucide-react";

const iconMap = {
  Users,
  Package,
  ShoppingBag: ShoppingCart,
  ShoppingCart,
  IndianRupee,
  Clock,
};

const colorMap = {
  blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
  purple: "bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400",
  green: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
  orange: "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400",
  indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
};

const StatsCard = ({
  stat,
  title,
  value,
  icon: Icon,
  color,
  loading = false,
}) => {
  const card = stat || {
    title,
    value,
    icon: Icon,
    color,
  };

  const CardIcon =
    typeof card.icon === "string"
      ? iconMap[card.icon]
      : card.icon || Icon;

  const iconStyle =
    colorMap[card.color] ||
    colorMap[color] ||
    colorMap.indigo;

  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-500/40">

      <div className="flex items-center justify-between gap-4">

        {/* Content */}
        <div className="min-w-0">

          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {card.title || title}
          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            {loading
              ? "Loading..."
              : (card.value ?? value ?? 0)}
          </h2>

          {card.change && (
            <p className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <TrendingUp size={14} />
              {card.change}
            </p>
          )}
        </div>

        {/* Icon */}
        {CardIcon && (
          <div
            className={`shrink-0 rounded-xl p-3 transition-transform duration-300 group-hover:scale-110 ${iconStyle}`}
          >
            <CardIcon size={23} strokeWidth={2} />
          </div>
        )}

      </div>

      {/* Bottom accent */}
      <div className="mt-5 h-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500 group-hover:w-3/5" />
      </div>

    </div>
  );
};

export default StatsCard;
