import { useTranslation } from "react-i18next";
import { Users, BookOpen, FileText, DollarSign, TrendingUp, TrendingDown, Activity } from "lucide-react";
import { settingsService, type ActivityItem } from "@/services/platform.service";
import { useLoad } from "@/hooks/useLoad";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { formatDateTime } from "@/utils/money";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: { value: number; positive: boolean };
}

function StatCard({ title, value, subtitle, icon, trend }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{title}</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
        <div className="shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
          {icon}
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1">
          {trend.positive ? (
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          ) : (
            <TrendingDown className="h-4 w-4 text-red-600" />
          )}
          <span className={`text-sm font-medium ${trend.positive ? 'text-emerald-600' : 'text-red-600'}`}>
            {trend.positive ? '+' : ''}{trend.value}%
          </span>
        </div>
      )}
    </div>
  );
}

const ACTIVITY_ICONS: Record<ActivityItem['type'], React.ReactNode> = {
  user_registered: <Users className="h-4 w-4" />,
  order_paid: <DollarSign className="h-4 w-4" />,
  course_published: <BookOpen className="h-4 w-4" />,
  test_completed: <FileText className="h-4 w-4" />,
  lesson_created: <BookOpen className="h-4 w-4" />,
};

export default function AdminDashboard() {
  const { t } = useTranslation();
  const stats = useLoad(() => settingsService.stats(), []);
  const activity = useLoad(() => settingsService.activity(20), []);
  
  const s = stats.data;
  const a = activity.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t("admin.dashboard.title")}</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t("admin.dashboard.subtitle")}</p>
      </div>

      {stats.loading && !s ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : stats.error ? (
        <ErrorState message={stats.error} onRetry={stats.reload} />
      ) : !s ? null : (
        <>
          {/* User Stats */}
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t("admin.dashboard.users")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title={t("admin.dashboard.totalUsers")}
                value={s.users.total.toLocaleString()}
                subtitle={`${s.users.activeToday} ${t("admin.dashboard.activeToday")}`}
                icon={<Users className="h-6 w-6 text-blue-600" />}
                trend={s.users.newThisWeek > 0 ? { value: s.users.newThisWeek, positive: true } : undefined}
              />
              <StatCard
                title={t("admin.dashboard.students")}
                value={s.users.students.toLocaleString()}
                subtitle={t("admin.dashboard.studentsDesc")}
                icon={<Users className="h-6 w-6 text-emerald-600" />}
              />
              <StatCard
                title={t("admin.dashboard.teachers")}
                value={s.users.teachers.toLocaleString()}
                icon={<Users className="h-6 w-6 text-purple-600" />}
              />
              <StatCard
                title={t("admin.dashboard.admins")}
                value={s.users.admins.toLocaleString()}
                icon={<Users className="h-6 w-6 text-orange-600" />}
              />
            </div>
          </div>

          {/* Content Stats */}
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t("admin.dashboard.coursesLessons")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title={t("admin.dashboard.totalCourses")}
                value={s.courses.total.toLocaleString()}
                subtitle={`${s.courses.published} ${t("admin.common.published")}`}
                icon={<BookOpen className="h-6 w-6 text-blue-600" />}
              />
              <StatCard
                title={t("admin.dashboard.lessons")}
                value={s.courses.lessons.toLocaleString()}
                icon={<BookOpen className="h-6 w-6 text-emerald-600" />}
              />
              <StatCard
                title={t("admin.dashboard.questions")}
                value={s.questions.total.toLocaleString()}
                subtitle={`${s.questions.categories} ${t("admin.dashboard.categories")}`}
                icon={<FileText className="h-6 w-6 text-purple-600" />}
              />
              <StatCard
                title={t("admin.common.draft")}
                value={s.courses.drafts.toLocaleString()}
                icon={<BookOpen className="h-6 w-6 text-slate-600" />}
              />
            </div>
          </div>

          {/* Test Stats */}
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t("admin.dashboard.tests")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title={t("admin.dashboard.totalTests")}
                value={s.tests.totalAttempts.toLocaleString()}
                subtitle={`${s.tests.completedToday} ${t("admin.dashboard.today")}`}
                icon={<FileText className="h-6 w-6 text-blue-600" />}
              />
              <StatCard
                title={t("admin.dashboard.avgScore")}
                value={`${s.tests.averageScore.toFixed(1)}%`}
                icon={<TrendingUp className="h-6 w-6 text-emerald-600" />}
              />
              <StatCard
                title={t("admin.dashboard.passRate")}
                value={`${s.tests.passRate.toFixed(1)}%`}
                icon={<TrendingUp className="h-6 w-6 text-purple-600" />}
              />
            </div>
          </div>

          {/* Revenue Stats */}
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t("admin.dashboard.revenue")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title={t("admin.dashboard.totalRevenue")}
                value={s.revenue.totalRevenue.toLocaleString()}
                subtitle={t("admin.dashboard.allTime")}
                icon={<DollarSign className="h-6 w-6 text-emerald-600" />}
              />
              <StatCard
                title={t("admin.dashboard.thisMonth")}
                value={s.revenue.thisMonth.toLocaleString()}
                icon={<DollarSign className="h-6 w-6 text-blue-600" />}
              />
              <StatCard
                title={t("admin.dashboard.paidOrders")}
                value={s.revenue.paidOrders.toLocaleString()}
                icon={<DollarSign className="h-6 w-6 text-purple-600" />}
              />
              <StatCard
                title={t("admin.dashboard.pendingOrders")}
                value={s.revenue.pendingOrders.toLocaleString()}
                icon={<DollarSign className="h-6 w-6 text-orange-600" />}
              />
            </div>
          </div>
        </>
      )}

      {/* Recent Activity */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t("admin.dashboard.recentActivity")}</h2>
        {activity.loading && !a ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : activity.error ? (
          <ErrorState message={activity.error} onRetry={activity.reload} />
        ) : !a || a.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
            <Activity className="mx-auto h-12 w-12 text-slate-400 mb-3" />
            <p className="text-slate-600 dark:text-slate-400">{t("admin.dashboard.noActivity")}</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {a.map((item) => (
              <div key={item.id} className="flex items-start gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <div className="shrink-0 mt-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-2 text-slate-600 dark:text-slate-400">
                  {ACTIVITY_ICONS[item.type]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{item.description}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{formatDateTime(item.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
