// Component to display database setup status and instructions (DISABLED)
import React, { useEffect } from 'react';

interface DatabaseSetupBannerProps {
  onDatabaseReady?: () => void;
}

export const DatabaseSetupBanner: React.FC<DatabaseSetupBannerProps> = ({ 
  onDatabaseReady 
}) => {
  // Call onDatabaseReady immediately since we're not checking database status
  useEffect(() => {
    if (onDatabaseReady) {
      onDatabaseReady();
    }
  }, [onDatabaseReady]);

  // Don't render anything - component is disabled
  return null;
};