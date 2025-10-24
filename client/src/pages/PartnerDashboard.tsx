import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  Briefcase,
  TrendingUp,
  DollarSign,
  Activity,
  Calendar,
  Settings,
  ChevronRight,
} from "lucide-react";
import { useLanguage } from "@/i18n";
import { useLocation } from "wouter";
import type { Partner, Project, MaintenanceLog, Profit } from "@shared/schema";

type DashboardData = {
  partner: Partner & {
    user: {
      firstName: string;
      lastName: string;
      email: string;
    };
  };
  stats: {
    totalProfit: string;
    paidProfit: string;
    pendingProfit: string;
    totalEmployees: number;
  };
  projects: (Project & {
    performanceStats?: {
      totalUsers: number;
      activeUsers: number;
      newUsersThisMonth: number;
      monthlyGrowthPercentage: string;
    };
  })[];
  maintenanceLogs: (MaintenanceLog & {
    project: {
      nameEn: string;
      nameAr: string;
    };
  })[];
  profits: Profit[];
};

export default function PartnerDashboard() {
  const { t, language, dir } = useLanguage();
  const [, setLocation] = useLocation();

  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-amber-500/5" dir={dir}>
        <div className="max-w-7xl mx-auto px-6 py-8">
          <Skeleton className="h-12 w-64 mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-amber-500/5 flex items-center justify-center" dir={dir}>
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-bold text-destructive mb-2">{t('error.title')}</h2>
          <p className="text-muted-foreground">{t('error.loadData')}</p>
        </Card>
      </div>
    );
  }

  const { partner, stats, projects, maintenanceLogs } = data;
  const userName = language === 'ar' 
    ? `${partner.user.firstName} ${partner.user.lastName}`
    : `${partner.user.firstName} ${partner.user.lastName}`;

  const statsCards = [
    {
      icon: DollarSign,
      label: t('partner.dashboard.stats.totalProfit'),
      value: `$${parseFloat(stats.totalProfit).toLocaleString()}`,
      subValue: `${parseFloat(stats.pendingProfit).toLocaleString()} ${t('partner.dashboard.stats.pending')}`,
      gradient: "from-amber-500 to-yellow-500",
      bgGradient: "from-amber-500/10 to-yellow-500/10",
    },
    {
      icon: Briefcase,
      label: t('partner.dashboard.stats.activeProjects'),
      value: partner.activeProjects.toString(),
      subValue: t('partner.dashboard.stats.projects'),
      gradient: "from-green-500 to-emerald-500",
      bgGradient: "from-green-500/10 to-emerald-500/10",
    },
    {
      icon: Users,
      label: t('partner.dashboard.stats.totalEmployees'),
      value: stats.totalEmployees.toString(),
      subValue: t('partner.dashboard.stats.employees'),
      gradient: "from-purple-500 to-pink-500",
      bgGradient: "from-purple-500/10 to-pink-500/10",
    },
  ];

  const getMaintenanceTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      update: "bg-blue-500/10 text-blue-500 border-blue-500/20",
      bugfix: "bg-red-500/10 text-red-500 border-red-500/20",
      feature: "bg-green-500/10 text-green-500 border-green-500/20",
      security: "bg-orange-500/10 text-orange-500 border-orange-500/20",
      performance: "bg-purple-500/10 text-purple-500 border-purple-500/20",
    };
    return colors[type] || "bg-gray-500/10 text-gray-500 border-gray-500/20";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-amber-500/5" dir={dir}>
      <div className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-4xl font-bold text-foreground">
              {t('partner.dashboard.welcome')} {userName} 👋
            </h1>
            <Button
              onClick={() => setLocation("/employee-management")}
              className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold"
            >
              <Users className={`h-4 w-4 ${language === 'ar' ? 'ml-2' : 'mr-2'}`} />
              {t('partner.dashboard.manageEmployees')}
            </Button>
          </div>
          <p className="text-muted-foreground">{t('partner.dashboard.subtitle')}</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {statsCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className={`p-6 backdrop-blur-xl bg-gradient-to-br ${stat.bgGradient} border-2 border-amber-500/10 hover:border-amber-500/30 transition-all duration-300 hover:shadow-xl`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-lg`}>
                      <Icon className="h-7 w-7 text-white" />
                    </div>
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  </div>
                  <div className="text-4xl font-bold text-foreground mb-2">
                    {stat.value}
                  </div>
                  <div className="text-sm font-semibold text-foreground/80 mb-1">
                    {stat.label}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    {stat.subValue}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="p-6 backdrop-blur-xl bg-card/80 border-2 border-amber-500/10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-amber-500" />
                {t('partner.dashboard.myProjects')}
              </h2>
              <Badge variant="secondary" className="bg-amber-500/10 text-amber-500 border-amber-500/20">
                {projects.length}
              </Badge>
            </div>
            <div className="space-y-3">
              {projects.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  {t('partner.dashboard.noProjects')}
                </p>
              ) : (
                projects.map((project) => (
                  <div
                    key={project.id}
                    className="flex items-center justify-between p-4 border border-border/50 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-foreground mb-1">
                        {language === 'ar' ? project.nameAr : project.nameEn}
                      </div>
                      {project.performanceStats && (
                        <div className="text-xs text-muted-foreground flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {project.performanceStats.activeUsers} {t('partner.dashboard.activeUsers')}
                          </span>
                          <span className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3 text-green-500" />
                            +{project.performanceStats.monthlyGrowthPercentage}%
                          </span>
                        </div>
                      )}
                    </div>
                    <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
                      {t('projects.status.assigned')}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-6 backdrop-blur-xl bg-card/80 border-2 border-amber-500/10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Activity className="h-5 w-5 text-amber-500" />
                {t('partner.dashboard.recentMaintenance')}
              </h2>
              <Badge variant="secondary" className="bg-amber-500/10 text-amber-500 border-amber-500/20">
                {maintenanceLogs.length}
              </Badge>
            </div>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {maintenanceLogs.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  {t('dashboard.maintenance.empty')}
                </p>
              ) : (
                maintenanceLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 p-3 border border-border/50 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-foreground text-sm mb-1">
                        {language === 'ar' ? log.titleAr : log.titleEn}
                      </div>
                      <div className="text-xs text-muted-foreground mb-2">
                        {language === 'ar' ? log.project.nameAr : log.project.nameEn}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={`text-xs ${getMaintenanceTypeColor(log.type)}`}>
                          {t(`dashboard.maintenance.type.${log.type}`)}
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(log.createdAt!).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US')}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <Card className="p-6 backdrop-blur-xl bg-gradient-to-br from-amber-500/5 to-yellow-500/5 border-2 border-amber-500/20">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-foreground mb-1">
                {t('partner.dashboard.needHelp')}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t('partner.dashboard.needHelpDesc')}
              </p>
            </div>
            <Button
              variant="outline"
              className="border-amber-500/30 hover:bg-amber-500/10"
              onClick={() => setLocation("/support")}
            >
              <Settings className={`h-4 w-4 ${language === 'ar' ? 'ml-2' : 'mr-2'}`} />
              {t('nav.support')}
              <ChevronRight className={`h-4 w-4 ${language === 'ar' ? 'mr-2' : 'ml-2'}`} />
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
