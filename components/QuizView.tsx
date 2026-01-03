import React, { useState } from 'react';
import { Question, QuizOption } from '../types';
import { CheckCircle2, XCircle, ArrowRight, HelpCircle, Trophy } from 'lucide-react';

interface QuizViewProps {
  question: Question;
  onComplete: (isCorrect: boolean, userAnswer: string) => void;
  onNext: () => void;
  isLastQuestion: boolean;
}

const QuizView: React.FC<QuizViewProps> = ({ question, onComplete, onNext, isLastQuestion }) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSelect = (id: string) => {
    if (isSubmitted) return;
    setSelectedOption(id);
  };

  const handleSubmit = () => {
    if (!selectedOption) return;
    setIsSubmitted(true);
    const isCorrect = selectedOption === question.correctOptionId;
    
    // Pass the text of the selected option as the "userAnswer"
    const selectedText = question.options?.find(o => o.id === selectedOption)?.text || '';
    onComplete(isCorrect, selectedText);
  };

  if (!question.options) return <div>此问题配置错误：缺少选项。</div>;

  const isCorrect = selectedOption === question.correctOptionId;

  return (
    <div className="max-w-2xl mx-auto w-full">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
        
        {/* Question Header */}
        <div className="flex items-start gap-4 mb-6 md:mb-8">
          <div className="p-3 bg-violet-100 text-violet-600 rounded-xl flex-shrink-0">
            <HelpCircle size={32} />
          </div>
          <div>
             <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
               知识测试
             </span>
             <h3 className="text-xl md:text-2xl font-bold text-slate-900 leading-snug">
               {question.text}
             </h3>
             {question.hint && !isSubmitted && (
               <p className="text-slate-500 mt-2 text-sm">💡 提示: {question.hint}</p>
             )}
          </div>
        </div>

        {/* Options */}
        <div className="space-y-3 mb-8">
          {question.options.map((option) => {
            // Default styling - Explicitly set text color
            let containerClass = "border-slate-200 hover:border-indigo-300 hover:bg-slate-50 bg-white";
            let textClass = "text-slate-700"; 
            let circleClass = "bg-white border-slate-200 text-slate-500";
            let icon = null;

            if (selectedOption === option.id) {
               containerClass = "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600";
               textClass = "text-indigo-900";
               circleClass = "bg-indigo-100 border-indigo-600 text-indigo-700";
            }

            if (isSubmitted) {
              if (option.id === question.correctOptionId) {
                containerClass = "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500";
                textClass = "text-emerald-900";
                circleClass = "bg-emerald-100 border-emerald-500 text-emerald-700";
                icon = <CheckCircle2 className="text-emerald-600 ml-auto flex-shrink-0" />;
              } else if (selectedOption === option.id) {
                containerClass = "border-rose-500 bg-rose-50 ring-1 ring-rose-500";
                textClass = "text-rose-900";
                circleClass = "bg-rose-100 border-rose-500 text-rose-700";
                icon = <XCircle className="text-rose-600 ml-auto flex-shrink-0" />;
              } else {
                containerClass = "border-slate-100 opacity-50 bg-slate-50";
                textClass = "text-slate-400";
              }
            }

            return (
              <button
                key={option.id}
                onClick={() => handleSelect(option.id)}
                disabled={isSubmitted}
                className={`w-full p-3 md:p-4 rounded-xl border-2 text-left font-medium transition-all flex items-center ${containerClass}`}
              >
                <span className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-sm mr-4 shadow-sm flex-shrink-0 transition-colors ${circleClass}`}>
                  {option.id.toUpperCase()}
                </span>
                <span className={`flex-1 ${textClass}`}>
                  {option.text}
                </span>
                {icon}
              </button>
            );
          })}
        </div>

        {/* Action Area */}
        <div className="flex justify-end items-center h-16">
          {!isSubmitted ? (
            <button
              onClick={handleSubmit}
              disabled={!selectedOption}
              className="px-8 py-3 bg-indigo-600 text-white rounded-full font-bold shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:shadow-none hover:bg-indigo-700 transition-all"
            >
              提交答案
            </button>
          ) : (
            <div className="w-full animate-in fade-in zoom-in-95 duration-300">
               <div className={`p-4 rounded-xl mb-4 ${isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                 <div className="flex justify-between items-start">
                    <div>
                        <p className="font-bold flex items-center gap-2">
                            {isCorrect ? '回答正确！' : '回答错误'}
                        </p>
                        <p className="text-sm mt-1 opacity-90">
                            {question.explanation}
                        </p>
                    </div>
                    {/* Next Question Button inside feedback box for ease of access */}
                    <button 
                        onClick={onNext}
                        className="ml-4 px-4 py-2 bg-white/50 hover:bg-white rounded-lg text-sm font-bold border border-transparent hover:border-black/5 transition-all flex-shrink-0 flex items-center gap-1"
                    >
                        {isLastQuestion ? (
                          <>完成练习 <Trophy size={14} /></>
                        ) : (
                          <>下一题 <ArrowRight size={14} /></>
                        )}
                    </button>
                 </div>
               </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default QuizView;