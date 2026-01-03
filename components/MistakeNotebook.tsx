import React, { useState } from 'react';
import { MistakeRecord, ReviewPlan } from '../types';
import { generateReviewPlan } from '../services/geminiService';
import { AlertCircle, BookOpen, BrainCircuit, ArrowRight, Loader2 } from 'lucide-react';

interface MistakeNotebookProps {
  mistakes: MistakeRecord[];
  onClose: () => void;
  onPractice: (questionText: string) => void;
}

const MistakeNotebook: React.FC<MistakeNotebookProps> = ({ mistakes, onClose, onPractice }) => {
  const [reviewPlan, setReviewPlan] = useState<ReviewPlan | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGeneratePlan = async () => {
    setLoading(true);
    const plan = await generateReviewPlan(mistakes);
    setReviewPlan(plan);
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      {/* Modal Container: Fixed height (90vh) to allow internal scrolling */}
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header (Fixed) */}
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-100 rounded-lg text-rose-600">
              <BookOpen size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">智能错题本</h2>
              <p className="text-sm text-slate-500">{mistakes.length} 条错题记录</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-medium">
            关闭
          </button>
        </div>

        {/* Content Body with Independent Columns */}
        <div className="flex-1 overflow-hidden p-6 bg-slate-50/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full">
            
            {/* Left Col: Mistake List (Independent Scroll) */}
            <div className="flex flex-col h-full overflow-hidden">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex-shrink-0">
                最近的错误尝试
              </h3>
              <div className="flex-1 overflow-y-auto pr-2 space-y-4 pb-4">
                {mistakes.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <p>太棒了！目前还没有错题。</p>
                  </div>
                ) : (
                  <>
                    {mistakes.map((m) => (
                      <div key={m.id} className="p-4 rounded-xl border border-slate-200 bg-white hover:shadow-md transition-all">
                        <div className="flex justify-between items-start mb-2">
                           <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{m.topicTitle}</span>
                           <span className="text-xs text-slate-400">{new Date(m.timestamp).toLocaleDateString()}</span>
                        </div>
                        <h4 className="font-semibold text-slate-800 mb-1">{m.questionText}</h4>
                        <div className="flex items-start gap-2 mt-2">
                          <AlertCircle className="w-4 h-4 text-rose-500 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-slate-600">{m.aiFeedback}</p>
                        </div>
                        {/* Thumbnail of drawing */}
                        {m.userDrawing && (
                          <div className="mt-3 w-20 h-20 bg-slate-50 border border-slate-100 rounded overflow-hidden">
                              <img src={m.userDrawing} alt="attempt" className="w-full h-full object-contain" />
                          </div>
                        )}
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Right Col: AI Plan (Independent Scroll) */}
            <div className="flex flex-col h-full overflow-hidden">
               <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex-shrink-0">
                AI 学习教练
              </h3>
              
              <div className="flex-1 overflow-y-auto pr-2 pb-4">
                {!reviewPlan ? (
                  <div className="h-full bg-indigo-50 rounded-xl p-8 flex flex-col items-center justify-center text-center border border-indigo-100 min-h-[300px]">
                    <BrainCircuit size={48} className="text-indigo-400 mb-4" />
                    <h4 className="text-lg font-bold text-indigo-900 mb-2">准备好提升了吗？</h4>
                    <p className="text-indigo-700 mb-6 max-w-xs mx-auto">
                      我可以分析你的错题，找出规律并为你制定个性化的学习计划。
                    </p>
                    <button 
                      onClick={handleGeneratePlan}
                      disabled={mistakes.length === 0 || loading}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-full font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                    >
                      {loading ? <Loader2 className="animate-spin mr-2" /> : <BrainCircuit className="mr-2" />}
                      生成学习计划
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-right-4 duration-500">
                     <div className="bg-emerald-50 p-4 border-b border-emerald-100 sticky top-0 z-10">
                        <h4 className="font-bold text-emerald-900 text-lg">你的个性化计划</h4>
                     </div>
                     <div className="p-6 space-y-6">
                        <div>
                          <span className="text-xs font-bold text-slate-400 uppercase">错题分析</span>
                          <ul className="mt-2 space-y-2">
                            {reviewPlan.weakPoints.map((wp, i) => (
                              <li key={i} className="flex items-start text-sm text-slate-700 bg-slate-50 p-2 rounded">
                                <span className="w-1.5 h-1.5 bg-rose-400 rounded-full mr-2 mt-1.5 flex-shrink-0"></span>
                                {wp}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <span className="text-xs font-bold text-slate-400 uppercase">学习策略</span>
                          <div className="mt-2 text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-100 prose prose-sm max-w-none">
                            <p>{reviewPlan.recommendedPlan}</p>
                          </div>
                        </div>

                        <div>
                          <span className="text-xs font-bold text-slate-400 uppercase">额外挑战</span>
                          <div className="mt-2 p-5 bg-indigo-50 border border-indigo-100 rounded-xl shadow-sm">
                            <p className="font-medium text-indigo-900 mb-3">{reviewPlan.practiceQuestion}</p>
                            <button 
                              onClick={() => onPractice(reviewPlan.practiceQuestion)}
                              className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold flex items-center justify-center transition-all shadow-md shadow-indigo-200"
                            >
                              去练习 <ArrowRight size={16} className="ml-1" />
                            </button>
                          </div>
                        </div>
                     </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default MistakeNotebook;