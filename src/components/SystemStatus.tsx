// System status component for monitoring bug detection and system health (DISABLED)
import React, { useState, useEffect } from 'react';
import { BugDetector, BugMonitor, BugSeverity } from '@/utils/bugDetection';

interface SystemStatusProps {
  className?: string;
}

export const SystemStatus: React.FC<SystemStatusProps> = ({ className }) => {
  // Component disabled - return null to hide completely
  return null;
};

// Hook for easy integration
export const useSystemStatus = () => {
  const [bugs, setBugs] = useState<any[]>([]);
  const [healthStatus, setHealthStatus] = useState<string>('healthy');

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      const updateStatus = () => {
        const allBugs = BugDetector.getAllBugs();
        const report = BugMonitor.generateHealthReport();
        setBugs(allBugs);
        setHealthStatus(report.status);
      };

      updateStatus();
      const interval = setInterval(updateStatus, 10000);
      return () => clearInterval(interval);
    }
  }, []);

  return {
    bugs,
    healthStatus,
    isHealthy: healthStatus === 'healthy',
    hasCriticalBugs: bugs.some(bug => bug.severity === BugSeverity.CRITICAL),
    hasHighBugs: bugs.some(bug => bug.severity === BugSeverity.HIGH),
  };
};