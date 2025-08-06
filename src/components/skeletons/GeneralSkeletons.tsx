// General skeleton components for various UI elements
import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

// Dashboard card skeleton
export const DashboardCardSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-4" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-32" />
        </div>
        <div className="pt-2">
          <Skeleton className="h-3 w-20" />
        </div>
      </CardContent>
    </Card>
  );
};

// Dashboard grid skeleton
export const DashboardGridSkeleton: React.FC<{ 
  count?: number;
  columns?: number;
  className?: string;
}> = ({ 
  count = 4, 
  columns = 4,
  className 
}) => {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
  };

  return (
    <div className={`grid ${gridCols[columns as keyof typeof gridCols]} gap-6 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <DashboardCardSkeleton key={i} />
      ))}
    </div>
  );
};

// Table skeleton
export const TableSkeleton: React.FC<{
  rows?: number;
  columns?: number;
  showHeader?: boolean;
  className?: string;
}> = ({ 
  rows = 5, 
  columns = 4, 
  showHeader = true,
  className 
}) => {
  return (
    <Card className={className}>
      <CardContent className="p-0">
        <div className="overflow-hidden">
          {showHeader && (
            <>
              <div className="grid gap-4 p-4 border-b" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
                {Array.from({ length: columns }).map((_, i) => (
                  <Skeleton key={i} className="h-4 w-20" />
                ))}
              </div>
            </>
          )}
          
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <div key={rowIndex}>
              <div className="grid gap-4 p-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
                {Array.from({ length: columns }).map((_, colIndex) => (
                  <Skeleton 
                    key={colIndex} 
                    className="h-4" 
                    style={{ width: `${60 + Math.random() * 40}%` }}
                  />
                ))}
              </div>
              {rowIndex < rows - 1 && <Separator />}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Form skeleton
export const FormSkeleton: React.FC<{
  fields?: number;
  hasSubmitButton?: boolean;
  className?: string;
}> = ({ 
  fields = 5, 
  hasSubmitButton = true,
  className 
}) => {
  return (
    <Card className={className}>
      <CardHeader>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-64" />
      </CardHeader>
      <CardContent className="space-y-6">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
        
        {hasSubmitButton && (
          <div className="flex gap-4 pt-4">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-24" />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// List skeleton
export const ListSkeleton: React.FC<{
  items?: number;
  showAvatar?: boolean;
  showActions?: boolean;
  className?: string;
}> = ({ 
  items = 6, 
  showAvatar = false, 
  showActions = false,
  className 
}) => {
  return (
    <Card className={className}>
      <CardContent className="p-0">
        {Array.from({ length: items }).map((_, i) => (
          <div key={i}>
            <div className="flex items-center gap-4 p-4">
              {showAvatar && (
                <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
              )}
              
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              
              {showActions && (
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-8" />
                  <Skeleton className="h-8 w-8" />
                </div>
              )}
            </div>
            {i < items - 1 && <Separator />}
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

// Navigation skeleton
export const NavigationSkeleton: React.FC<{ 
  items?: number;
  className?: string;
}> = ({ 
  items = 5,
  className 
}) => {
  return (
    <nav className={`space-y-2 ${className}`}>
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-2">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </nav>
  );
};

// Stats card skeleton
export const StatsCardSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-12 w-12 rounded-lg" />
        </div>
      </CardContent>
    </Card>
  );
};

// Chart skeleton
export const ChartSkeleton: React.FC<{ 
  type?: 'bar' | 'line' | 'pie' | 'area';
  className?: string;
}> = ({ 
  type = 'bar',
  className 
}) => {
  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64 flex items-end justify-between gap-2">
          {type === 'bar' && Array.from({ length: 8 }).map((_, i) => (
            <Skeleton 
              key={i} 
              className="w-full" 
              style={{ height: `${30 + Math.random() * 70}%` }}
            />
          ))}
          
          {type === 'line' && (
            <div className="w-full h-full relative">
              <Skeleton className="absolute inset-0" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Skeleton className="h-1 w-3/4" />
              </div>
            </div>
          )}
          
          {type === 'pie' && (
            <div className="w-full h-full flex items-center justify-center">
              <Skeleton className="h-32 w-32 rounded-full" />
            </div>
          )}
          
          {type === 'area' && (
            <div className="w-full h-full relative">
              <Skeleton className="absolute inset-0" />
              <div className="absolute bottom-0 left-0 right-0 h-1/2">
                <Skeleton className="w-full h-full opacity-50" />
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Profile skeleton
export const ProfileSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-10 w-24" />
        </div>
      </CardContent>
    </Card>
  );
};

// Search bar skeleton
export const SearchBarSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <div className="flex-1 relative">
        <Skeleton className="h-10 w-full" />
        <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
          <Skeleton className="h-4 w-4" />
        </div>
      </div>
      <Skeleton className="h-10 w-24" />
      <Skeleton className="h-10 w-10" />
    </div>
  );
};

// Pagination skeleton
export const PaginationSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={`flex items-center justify-between ${className}`}>
      <Skeleton className="h-4 w-32" />
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-8" />
        <Skeleton className="h-8 w-8" />
        <Skeleton className="h-8 w-8" />
        <Skeleton className="h-8 w-8" />
        <Skeleton className="h-8 w-8" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-8 w-16" />
      </div>
    </div>
  );
};

// Breadcrumb skeleton
export const BreadcrumbSkeleton: React.FC<{ 
  items?: number;
  className?: string;
}> = ({ 
  items = 3,
  className 
}) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {Array.from({ length: items }).map((_, i) => (
        <React.Fragment key={i}>
          <Skeleton className="h-4 w-16" />
          {i < items - 1 && (
            <Skeleton className="h-3 w-3" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

// Filter panel skeleton
export const FilterPanelSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <Card className={className}>
      <CardHeader>
        <Skeleton className="h-5 w-20" />
      </CardHeader>
      <CardContent className="space-y-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, j) => (
                <div key={j} className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="pt-4 border-t">
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-16" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};