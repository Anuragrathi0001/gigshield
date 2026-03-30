import React from 'react';

const LoadingSpinner = ({ fullScreen = false }) => {
  const content = (
    <div className="flex flex-col items-center justify-center space-y-3 p-4">
      <div className="w-10 h-10 border-4 border-primary/20 border-t-accent rounded-full animate-spin"></div>
      <p className="text-gray-500 text-sm font-medium animate-pulse">Loading...</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-bg z-50 flex items-center justify-center">
        {content}
      </div>
    );
  }

  return content;
};

export default LoadingSpinner;
