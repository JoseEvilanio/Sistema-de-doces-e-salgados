import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface DashboardCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  trend?: string;
  className?: string;
}

export const DashboardCard = ({ 
  title, 
  value, 
  icon: Icon, 
  description, 
  trend,
  className = ""
}: DashboardCardProps) => {
  return (
    <Card className={`bg-gradient-card hover:shadow-elegant transition-all duration-300 hover:scale-105 ${className}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-5 w-5 text-rose-medium" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">
            {description}
          </p>
        )}
        {trend && (
          <p className="text-xs text-rose-medium font-medium mt-1">
            {trend}
          </p>
        )}
      </CardContent>
    </Card>
  );
};