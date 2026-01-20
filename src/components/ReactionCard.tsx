import React from 'react';

interface ReactionCardProps {
  text: string;
}

export default function ReactionCard({ text }: ReactionCardProps) {
  return (
    <div className="flex space-x-3 p-3 bg-gray-50 rounded-lg mb-2">
      <div className="flex-shrink-0">
        <div className="w-8 h-8 rounded-full bg-gray-300"></div>
      </div>
      <div className="flex-1">
        <div className="flex items-center space-x-2 mb-0.5">
            <span className="text-xs font-bold text-gray-900">Senegal Twitter</span>
            <span className="text-[10px] text-gray-500">@galsen_twittos</span>
        </div>
        <p className="text-sm text-gray-800 leading-snug">
            {text}
        </p>
      </div>
    </div>
  );
}
