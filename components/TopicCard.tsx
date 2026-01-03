import React from 'react';
import { Topic } from '../types';
import { ChevronRight, Triangle, Square, Circle, HelpCircle } from 'lucide-react';

interface TopicCardProps {
  topic: Topic;
  onClick: (topic: Topic) => void;
}

const TopicCard: React.FC<TopicCardProps> = ({ topic, onClick }) => {
  const getIcon = () => {
    switch (topic.icon) {
      case 'triangle': return <Triangle className="text-indigo-500" size={32} />;
      case 'square': return <Square className="text-emerald-500" size={32} />;
      case 'circle': return <Circle className="text-rose-500" size={32} />;
      default: return <HelpCircle className="text-slate-400" size={32} />;
    }
  };

  return (
    <button
      onClick={() => onClick(topic)}
      className="flex flex-col items-start p-6 bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md hover:border-indigo-200 hover:bg-indigo-50/30 transition-all duration-200 group w-full text-left"
    >
      <div className="flex w-full justify-between items-start mb-4">
        <div className="p-3 bg-slate-50 rounded-lg group-hover:bg-white transition-colors">
          {getIcon()}
        </div>
        <ChevronRight className="text-slate-300 group-hover:text-indigo-500 transition-colors" />
      </div>
      <h3 className="text-lg font-bold text-slate-800 mb-1">{topic.title}</h3>
      <p className="text-sm text-slate-500">{topic.description}</p>
      <div className="mt-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">
        {topic.questions.length} 个练习任务
      </div>
    </button>
  );
};

export default TopicCard;
