import React from 'react';
import { Topic } from '../types';
import { BookOpen, PlayCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';

interface LearningViewProps {
  topic: Topic;
  onStartPractice: () => void;
}

const LearningView: React.FC<LearningViewProps> = ({ topic, onStartPractice }) => {
  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-3 mb-2">
           <span className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
             <BookOpen size={24} />
           </span>
           <span className="text-sm font-bold text-indigo-600 uppercase tracking-wide">知识精讲</span>
        </div>
        <h2 className="text-3xl font-bold text-slate-900 mb-2">{topic.title}</h2>
        <p className="text-lg text-slate-600">{topic.description}</p>
      </div>

      <div className="space-y-6 mb-12">
        {topic.knowledgePoints.map((point, idx) => (
          <div key={idx} className="bg-white rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all">
            <div className="p-6 md:p-8">
              <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold text-sm">
                  {idx + 1}
                </span>
                <h3 className="text-xl font-bold text-slate-800">{point.title}</h3>
              </div>
              <div className="prose prose-slate max-w-none">
                <ReactMarkdown 
                   remarkPlugins={[remarkMath, remarkGfm]}
                   rehypePlugins={[rehypeKatex]}
                >
                  {point.content}
                </ReactMarkdown>
              </div>
              
              {point.visualHint && (
                <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-100 text-sm text-slate-500 italic">
                  💡 {point.visualHint}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center justify-center bg-indigo-50 rounded-2xl p-8 text-center border border-indigo-100">
        <h3 className="text-2xl font-bold text-indigo-900 mb-2">掌握了吗？</h3>
        <p className="text-indigo-700 mb-6 max-w-lg">
          通过阅读上面的核心知识点，你已经建立了理论基础。现在进入实战环节，通过答题和绘图来验证你的理解。
        </p>
        <button
          onClick={onStartPractice}
          className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-full font-bold text-lg shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:scale-105 transition-all"
        >
          <PlayCircle size={24} />
          开始练习
        </button>
      </div>
    </div>
  );
};

export default LearningView;