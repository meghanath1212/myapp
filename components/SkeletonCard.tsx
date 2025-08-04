
import React from 'react';

const SkeletonCard: React.FC = () => {
  return (
    <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700 animate-pulse">
      <div className="p-4 bg-gray-700/50">
        <div className="flex justify-between items-center">
          <div className="h-6 bg-gray-600 rounded w-1/3"></div>
          <div className="h-5 bg-gray-600 rounded-full w-16"></div>
        </div>
        <div className="h-4 bg-gray-600 rounded w-2/3 mt-2"></div>
      </div>
      <div className="p-5 space-y-4">
        <div>
          <div className="h-4 bg-gray-700 rounded w-1/4 mb-2"></div>
          <div className="h-3 bg-gray-700 rounded w-full"></div>
          <div className="h-3 bg-gray-700 rounded w-5/6 mt-1"></div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="h-12 bg-gray-700/50 rounded-lg"></div>
          <div className="h-12 bg-gray-700/50 rounded-lg"></div>
          <div className="h-12 bg-gray-700/50 rounded-lg"></div>
        </div>
      </div>
    </div>
  );
};

export default SkeletonCard;
