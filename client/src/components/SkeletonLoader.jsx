import React from 'react';

const SkeletonLoader = ({ count = 3 }) => {
  return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded w-24"></div>
              <div className="h-3 bg-gray-100 rounded w-32"></div>
            </div>
          </div>
          <div className="h-8 bg-gray-200 rounded-full w-20"></div>
        </div>
      ))}
    </div>
  );
};

export default SkeletonLoader;
