import React, { useState, useRef, useEffect } from 'react';
import { TOPICS } from './constants';
import { Topic, Question, FeedbackResponse, MistakeRecord, ChatMessage } from './types';
import TopicCard from './components/TopicCard';
import DrawingCanvas, { DrawingCanvasHandle } from './components/DrawingCanvas';
import MistakeNotebook from './components/MistakeNotebook';
import QuizView from './components/QuizView';
import AITutorPanel from './components/AITutorPanel';
import { analyzeGeometryDrawing, teachConcept, getTopicIntro, explainQuizMistake } from './services/geminiService';
import { ArrowLeft, BookOpen, BrainCircuit, Sparkles, ArrowRight, Home, GraduationCap, ChevronRight, CheckCircle2, XCircle, Trophy, PartyPopper } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';

type AppState = 'TOPICS' | 'CLASSROOM';

const App: React.FC = () => {
  // Navigation
  const [appState, setAppState] = useState<AppState>('TOPICS');
  const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
  const [isTopicCompleted, setIsTopicCompleted] = useState(false);
  
  // Classroom State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);
  // 'intro' now acts as the 'lecture' phase where we show knowledge points
  const [classroomPhase, setClassroomPhase] = useState<'intro' | 'active'>('intro');
  
  // Interaction State
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [showNotebook, setShowNotebook] = useState(false);
  const canvasRef = useRef<DrawingCanvasHandle>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  
  // New: Visual feedback state for Drawing Questions
  const [drawingResult, setDrawingResult] = useState<{isCorrect: boolean, message: string} | null>(null);

  // --- Core Actions ---

  const addMessage = (role: 'ai' | 'user', text: string, type: 'text' | 'feedback' | 'intro' = 'text') => {
    const newMessage: ChatMessage = {
      id: Date.now().toString() + Math.random(),
      role,
      text,
      type,
      timestamp: Date.now()
    };
    setChatMessages(prev => [...prev, newMessage]);
  };

  const handleTopicSelect = async (topic: Topic) => {
    // Reset state before fetching intro
    setChatMessages([]);
    setCurrentQuestionIndex(0);
    setIsTopicCompleted(false);
    setDrawingResult(null);
    setClassroomPhase('intro');
    
    // Set topic and navigation
    setCurrentTopic(topic);
    setAppState('CLASSROOM');
    
    // Trigger AI Lecture Intro
    setIsAiThinking(true);
    const introText = await getTopicIntro(topic.title, topic.knowledgePoints);
    setIsAiThinking(false);
    
    addMessage('ai', introText, 'intro');
  };

  const handleReturnHome = () => {
    setAppState('TOPICS');
    setIsTopicCompleted(false);
    setCurrentTopic(null);
    setCurrentQuestionIndex(0); // Reset index to prevent out-of-bounds errors on next topic select
    setDrawingResult(null);
  };

  const startTopicQuestions = () => {
    setClassroomPhase('active');
    addMessage('user', "我学会了，开始做题吧！", 'text');
    setTimeout(() => {
        addMessage('ai', "好的，我们开始实战练习。看左边的题目：", 'text');
    }, 500);
  };

  const nextQuestion = () => {
    if (!currentTopic) return;
    
    // Check if there are more questions
    if (currentQuestionIndex < currentTopic.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setHasInteracted(false);
      setDrawingResult(null); // Reset drawing feedback
      canvasRef.current?.clearCanvas();
      addMessage('ai', "下一题来了！请仔细阅读题目。", 'text');
    } else {
      // Completed all questions
      setIsTopicCompleted(true);
      addMessage('ai', "恭喜！你完成了本章节的所有练习。你真是个几何天才！", 'text');
    }
  };

  const handleAskTutor = async () => {
    if (!currentTopic) return;
    const question = currentTopic.questions[currentQuestionIndex];
    if (!question) return;
    
    addMessage('user', "这道题我不懂，老师教教我。", 'text');
    
    setIsAiThinking(true);
    const explanation = await teachConcept(question.text, currentTopic.title);
    setIsAiThinking(false);
    
    addMessage('ai', explanation, 'text');
  };

  const handleQuizSubmit = async (isCorrect: boolean, userAnswer: string) => {
    const question = currentTopic?.questions[currentQuestionIndex];
    if (!question) return;

    addMessage('user', `我选了：${userAnswer}`, 'text');

    if (isCorrect) {
      addMessage('ai', "回答正确！看来你已经掌握了这个概念。", 'feedback');
      // Auto-advance removed. User clicks button.
    } else {
      // 1. Record Mistake
      const newMistake: MistakeRecord = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        questionText: question.text,
        topicTitle: currentTopic?.title || '',
        userDrawing: null,
        aiFeedback: question.explanation || "选择题回答错误",
        questionType: 'quiz'
      };
      setMistakes(prev => [newMistake, ...prev]);

      // 2. Immediate Feedback (Static)
      addMessage('ai', `很遗憾，选错了。\n\n${question.explanation}`, 'feedback');
      
      // 3. Trigger detailed AI Explanation
      setIsAiThinking(true);
      const correctAnswer = question.options?.find(o => o.id === question.correctOptionId)?.text || "未知";
      const detailedExplanation = await explainQuizMistake(
          question.text,
          userAnswer,
          correctAnswer,
          currentTopic?.title || "几何知识"
      );
      setIsAiThinking(false);
      
      if (detailedExplanation) {
          addMessage('ai', detailedExplanation, 'text');
      }
    }
  };

  const handleDrawingSubmit = async () => {
    const question = currentTopic?.questions[currentQuestionIndex];
    if (!question || !canvasRef.current) return;

    const imageData = canvasRef.current.getImageData();
    if (!imageData) return;

    addMessage('user', "我画好了，请检查。", 'text');
    setIsAiThinking(true);
    setDrawingResult(null); // Reset previous result

    try {
      const result = await analyzeGeometryDrawing(imageData, question.text);
      setIsAiThinking(false);

      // Set the visual feedback state
      setDrawingResult({
          isCorrect: result.isCorrect,
          message: result.message
      });

      if (result.isCorrect) {
         addMessage('ai', `太棒了！${result.message}\n${result.correction || ''}`, 'feedback');
         // Auto-advance removed. User clicks button.
      } else {
         // Record Mistake
         const newMistake: MistakeRecord = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            questionText: question.text,
            topicTitle: currentTopic?.title || '',
            userDrawing: imageData,
            aiFeedback: result.message,
            questionType: 'draw'
         };
         setMistakes(prev => [newMistake, ...prev]);

         addMessage('ai', `还需要改进哦。\n\n${result.message}\n\n建议：${result.correction}`, 'feedback');
      }

    } catch (error) {
      setIsAiThinking(false);
      addMessage('ai', "抱歉，刚才走神了，没看清。请再试一次。", 'text');
    }
  };

  // New: Handle practicing a generated question from the mistake notebook
  const handlePracticeMistake = (questionText: string) => {
    setShowNotebook(false);
    
    // 1. Create a dynamic question object
    const practiceQuestion: Question = {
      id: `practice-${Date.now()}`,
      type: 'draw', // Practice questions are usually open-ended drawing tasks
      text: questionText,
      hint: '这是根据你的错题生成的针对性练习，请尝试画出答案。',
      difficulty: 'Medium'
    };

    // 2. Create a dynamic topic context
    const practiceTopic: Topic = {
      id: 'ai-practice',
      title: 'AI 专项强化',
      description: '基于错题分析生成的个性化练习任务。',
      icon: 'circle', // Generic icon
      knowledgePoints: [
        {
          title: '强化训练目标',
          content: '本练习旨在通过针对性题目解决你之前的知识盲区。请仔细审题，利用画板表达你的思路。'
        }
      ],
      questions: [practiceQuestion]
    };

    // 3. Set Application State to Practice Mode
    setChatMessages([]);
    setCurrentQuestionIndex(0);
    setIsTopicCompleted(false);
    setDrawingResult(null);
    setCurrentTopic(practiceTopic);
    setAppState('CLASSROOM');
    setClassroomPhase('active'); // Skip lecture, go straight to practice

    // 4. Initial AI Message
    addMessage('ai', `**专项练习已就绪！**\n\n根据你的复习计划，我为你生成了这道练习题：\n> ${questionText}\n\n请在绘图板上尝试作答，完成后提交给我检查。`, 'text');
  };

  // --- Views ---
  
  // Calculate completion state more robustly
  // If index overshoot topic length (due to race condition), treat as complete
  const isActuallyCompleted = isTopicCompleted || (currentTopic && currentQuestionIndex >= currentTopic.questions.length);

  // Celebration Overlay
  if (isActuallyCompleted && currentTopic) {
    return (
      <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-500">
         <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12 max-w-md w-full text-center relative overflow-hidden">
            {/* Background Decorations */}
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
            
            <div className="mx-auto w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-500 mb-6 shadow-inner animate-bounce">
               <Trophy size={48} fill="currentColor" />
            </div>
            
            <h2 className="text-3xl font-bold text-slate-900 mb-2">挑战完成！</h2>
            <p className="text-slate-600 mb-8">
              你已经完成了 <span className="font-bold text-indigo-600">"{currentTopic.title}"</span> 的所有练习。你的几何技能提升了！
            </p>

            <div className="space-y-4">
              <button
                onClick={handleReturnHome}
                className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
              >
                <Home size={20} />
                回到首页
              </button>
              <button
                onClick={() => setShowNotebook(true)}
                className="w-full py-4 bg-white text-slate-500 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
              >
                <BookOpen size={20} />
                查看错题总结
              </button>
            </div>

            <div className="absolute top-10 left-10 text-yellow-400 opacity-50 animate-pulse">
               <PartyPopper size={32} />
            </div>
            <div className="absolute bottom-10 right-10 text-purple-400 opacity-50 animate-pulse delay-75">
               <Sparkles size={32} />
            </div>
         </div>
         {showNotebook && (
            <MistakeNotebook 
                mistakes={mistakes} 
                onClose={() => setShowNotebook(false)} 
                onPractice={handlePracticeMistake}
            />
         )}
      </div>
    );
  }

  if (appState === 'TOPICS' || !currentTopic) {
    return (
      <div className="h-full w-full bg-slate-50 overflow-y-auto p-6 md:p-12 relative">
        {showNotebook && (
            <MistakeNotebook 
                mistakes={mistakes} 
                onClose={() => setShowNotebook(false)} 
                onPractice={handlePracticeMistake}
            />
        )}
        
        <div className="max-w-5xl mx-auto">
          <header className="mb-12 text-center relative">
            <div className="absolute right-0 top-0">
               <button 
                  onClick={() => setShowNotebook(true)}
                  className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-indigo-600 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-200 transition-all"
                >
                  <BookOpen size={18} />
                  错题本
                </button>
            </div>

            <div className="inline-flex items-center justify-center p-3 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-200 mb-6 mt-8 md:mt-0">
              <BrainCircuit className="text-white h-8 w-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
              几何 AI 课堂
            </h1>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              选择一个主题，进入 AI 导师的互动教室。AI 将先为你讲解知识点，再陪你进行实战练习。
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
            {TOPICS.map((topic) => (
              <TopicCard key={topic.id} topic={topic} onClick={handleTopicSelect} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- CLASSROOM VIEW (Split Screen) ---
  const currentQuestion = currentTopic.questions[currentQuestionIndex];
  
  // Guard clause for missing question
  if (!currentQuestion) {
     return (
        <div className="h-full w-full flex items-center justify-center bg-slate-100 flex-col gap-4">
           <div className="text-slate-500">正在加载题目...</div>
           <button 
              onClick={handleReturnHome}
              className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50"
           >
              返回首页
           </button>
        </div>
     );
  }

  const isLastQuestion = currentQuestionIndex === currentTopic.questions.length - 1;

  return (
    <div className="h-full w-full bg-slate-100 flex flex-col overflow-hidden fixed inset-0">
      {showNotebook && (
        <MistakeNotebook 
            mistakes={mistakes} 
            onClose={() => setShowNotebook(false)} 
            onPractice={handlePracticeMistake}
        />
      )}
      
      {/* Classroom Navbar */}
      <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 flex-shrink-0 z-10">
        <div className="flex items-center gap-3 overflow-hidden">
          <button 
            onClick={handleReturnHome}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Home size={20} />
          </button>
          <div className="h-6 w-px bg-slate-200 flex-shrink-0"></div>
          <h2 className="font-bold text-slate-800 truncate">{currentTopic.title}</h2>
          {classroomPhase === 'intro' && (
              <span className="hidden md:inline-block text-xs font-bold text-indigo-600 bg-indigo-100 px-2 py-1 rounded whitespace-nowrap">
                讲课模式
              </span>
          )}
        </div>
        
        <div className="flex items-center gap-3 flex-shrink-0">
           {classroomPhase === 'active' && !isLastQuestion && (
             <button
               onClick={nextQuestion}
               className="text-xs font-bold text-slate-500 hover:text-indigo-600 bg-slate-100 hover:bg-indigo-50 px-3 py-2 rounded-lg transition-colors flex items-center gap-1"
             >
               下一题 <ChevronRight size={14} />
             </button>
           )}
           {classroomPhase === 'active' && (
             <span className="text-sm font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full whitespace-nowrap">
               {currentQuestionIndex + 1} / {currentTopic.questions.length}
             </span>
           )}
           <button 
              onClick={() => setShowNotebook(true)}
              className="text-slate-500 hover:text-indigo-600"
            >
              <BookOpen size={20} />
            </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* LEFT: Blackboard / Workspace */}
        <div className="flex-1 bg-slate-100 p-4 md:p-6 overflow-y-auto flex flex-col items-center">
          
          {classroomPhase === 'intro' ? (
            // LECTURE MODE VIEW
            <div className="w-full max-w-3xl space-y-6 pb-20 animate-in fade-in duration-500">
               {/* Title Card */}
               <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200 text-center">
                  <div className="inline-flex p-3 bg-indigo-50 rounded-full text-indigo-600 mb-4">
                     <GraduationCap size={32} />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900 mb-2">课堂笔记：{currentTopic.title}</h2>
                  <p className="text-slate-500">请配合右侧 AI 老师的讲解阅读以下重点。</p>
               </div>

               {/* Knowledge Points List */}
               {currentTopic.knowledgePoints.map((point, idx) => (
                  <div key={idx} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                       <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-200 text-slate-600 font-bold text-xs">
                         {idx + 1}
                       </span>
                       <h3 className="font-bold text-slate-800">{point.title}</h3>
                    </div>
                    <div className="p-6 prose prose-slate prose-sm max-w-none">
                       <ReactMarkdown 
                          remarkPlugins={[remarkMath, remarkGfm]} 
                          rehypePlugins={[rehypeKatex]}
                       >
                         {point.content}
                       </ReactMarkdown>
                       {point.visualHint && (
                          <div className="mt-4 p-3 bg-amber-50 text-amber-800 text-sm rounded-lg border border-amber-100 flex items-start gap-2">
                             <span className="mt-0.5">💡</span>
                             {point.visualHint}
                          </div>
                       )}
                    </div>
                  </div>
               ))}

               {/* Floating Start Button Area */}
               <div className="sticky bottom-4 flex justify-center pt-4">
                  <button 
                    onClick={startTopicQuestions}
                    className="px-8 py-4 bg-indigo-600 text-white rounded-full font-bold text-lg shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:scale-[1.02] transition-all flex items-center gap-2"
                  >
                    我学会了，开始练习 <ArrowRight size={20} />
                  </button>
               </div>
            </div>
          ) : (
            // ACTIVE PRACTICE MODE VIEW
            <div className="max-w-3xl w-full h-full flex flex-col">
              
              {/* Question Card */}
              <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-slate-200 mb-4 md:mb-6 flex-shrink-0 animate-in slide-in-from-top-4">
                 <div className="flex items-start justify-between gap-4">
                    <h3 className="text-lg md:text-xl font-bold text-slate-900 leading-snug">{currentQuestion.text}</h3>
                    <span className={`flex-shrink-0 text-xs px-2 py-1 rounded font-bold uppercase
                       ${currentQuestion.type === 'draw' ? 'bg-indigo-100 text-indigo-700' : 'bg-violet-100 text-violet-700'}`}>
                       {currentQuestion.type === 'draw' ? '绘图题' : '选择题'}
                    </span>
                 </div>
                 {currentQuestion.hint && (
                    <p className="text-slate-500 mt-2 text-sm italic">提示: {currentQuestion.hint}</p>
                 )}
                 <div className="mt-4 flex gap-3">
                    <button 
                       onClick={handleAskTutor}
                       disabled={isAiThinking}
                       className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-3 py-2 rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-2"
                    >
                       <Sparkles size={16} /> 老师教教我
                    </button>
                 </div>
              </div>

              {/* Workspace (Quiz or Draw) */}
              <div className="flex-1 flex flex-col min-h-0 pb-20 md:pb-0">
                 {currentQuestion.type === 'quiz' ? (
                    <div className="flex-1 flex items-center justify-center">
                        <QuizView 
                          key={currentQuestion.id} // Reset state on change
                          question={currentQuestion} 
                          onComplete={handleQuizSubmit}
                          onNext={nextQuestion}
                          isLastQuestion={isLastQuestion}
                        />
                    </div>
                 ) : (
                    <div className="flex-1 flex flex-col">
                      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative min-h-[300px] flex flex-col">
                         <div className="flex-1 relative">
                            {/* Success/Error Overlay for Drawing */}
                            {drawingResult && (
                                <div className={`absolute top-4 left-1/2 -translate-x-1/2 z-10 px-6 py-3 rounded-full shadow-lg font-bold flex items-center gap-2 animate-in slide-in-from-top-4 zoom-in-95
                                    ${drawingResult.isCorrect ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-rose-100 text-rose-800 border border-rose-200'}`}>
                                    {drawingResult.isCorrect ? <CheckCircle2 size={20}/> : <XCircle size={20}/>}
                                    {drawingResult.isCorrect ? 'AI 判读通过：回答正确！' : 'AI 判读未通过'}
                                </div>
                            )}

                            <DrawingCanvas 
                                ref={canvasRef} 
                                onInteract={() => {
                                    setHasInteracted(true);
                                    if(drawingResult) setDrawingResult(null); // Clear result if user modifies
                                }} 
                            />
                         </div>
                      </div>
                      
                      {/* Drawing Action Bar */}
                      <div className="mt-4 flex flex-col items-center gap-3">
                        {drawingResult?.isCorrect ? (
                             <div className="animate-in fade-in slide-in-from-bottom-2">
                                <button
                                  onClick={nextQuestion}
                                  className="px-8 py-3 bg-emerald-600 text-white rounded-full font-bold shadow-lg shadow-emerald-200 hover:bg-emerald-700 hover:scale-105 transition-all flex items-center gap-2"
                                >
                                  {isLastQuestion ? '完成挑战' : '太棒了！下一题'} <ArrowRight size={18} />
                                </button>
                             </div>
                        ) : (
                            <div className="flex justify-center gap-3 flex-wrap">
                                <button
                                onClick={handleDrawingSubmit}
                                disabled={isAiThinking || !hasInteracted}
                                className={`px-8 py-3 rounded-full font-bold shadow-lg transition-all
                                    ${isAiThinking || !hasInteracted 
                                    ? 'bg-slate-200 text-slate-400' 
                                    : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105'}`}
                                >
                                {isAiThinking ? 'AI 正在判读...' : '提交给老师检查'}
                                </button>
                                <button
                                onClick={nextQuestion}
                                className="px-6 py-3 rounded-full font-bold bg-white text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-indigo-600 transition-all"
                                >
                                跳过 / {isLastQuestion ? '完成' : '下一题'}
                                </button>
                            </div>
                        )}
                        
                        {/* Inline Feedback Text (Desktop safe) */}
                        {drawingResult && !drawingResult.isCorrect && (
                            <div className="w-full max-w-2xl text-center">
                                <p className="text-sm text-rose-600 bg-rose-50 px-4 py-2 rounded-lg inline-block border border-rose-100">
                                   {drawingResult.message}
                                </p>
                            </div>
                        )}
                      </div>
                    </div>
                 )}
              </div>

            </div>
          )}
        </div>

        {/* RIGHT: AI Tutor Panel */}
        {/* On mobile: 35% height, on desktop: full height (auto) */}
        <div className="w-full md:w-[400px] lg:w-[450px] border-t md:border-t-0 md:border-l border-slate-200 h-[35dvh] md:h-auto flex-shrink-0 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] md:shadow-none bg-white">
          <AITutorPanel 
             messages={chatMessages} 
             isThinking={isAiThinking} 
             topicTitle={currentTopic.title}
          />
        </div>

      </div>
    </div>
  );
};

export default App;