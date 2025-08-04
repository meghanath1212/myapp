
import React from 'react';
import { ChartBarIcon } from './icons/ChartBarIcon';

const Header: React.FC = () => {
  return (
    <header className="bg-gray-800/30 backdrop-blur-sm shadow-lg sticky top-0 z-10">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <ChartBarIcon className="h-8 w-8 text-indigo-400" />
            <span className="ml-3 text-2xl font-bold text-white tracking-wider">AI Stock Insight</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
