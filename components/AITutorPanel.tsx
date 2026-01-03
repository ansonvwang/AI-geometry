import React, { useEffect, useRef } from 'react';
import { ChatMessage } from '../types';
import { Bot, User, Sparkles, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';

interface AITutorPanelProps {
  messages: ChatMessage[];
  isThinking: boolean;
  topicTitle?: string;
}

const AITutorPanel: React.FC<AITutorPanelProps> = ({ messages, isThinking, topicTitle }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="bg-indigo-50 p-4 border-b border-indigo-100 flex items-center gap-3">
        <div className="p-2 bg-indigo-600 rounded-lg text-white shadow-sm">
          <Bot size={24} />
        </div>
        <div>
          <h3 className="font-bold text-indigo-900 leading-tight">AI 几何导师</h3>
          <p className="text-xs text-indigo-600 font-medium">{topicTitle || "在线教学中"}</p>
        </div>
      </div>

      {/* Chat Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50/50"
      >
        {messages.length === 0 && (
          <div className="text-center text-slate-400 mt-10">
            <Sparkles className="mx-auto mb-2 opacity-50" size={32} />
            <p className="text-sm">准备好开始学习了吗？</p>
          </div>
        )}

        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            {/* Avatar */}
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1 
              ${msg.role === 'ai' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-600'}`}>
              {msg.role === 'ai' ? <Bot size={16} /> : <User size={16} />}
            </div>

            {/* Bubble */}
            <div 
              className={`max-w-[90%] rounded-2xl px-5 py-3 shadow-sm overflow-hidden
                ${msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none'
                }`}
            >
              {msg.type === 'feedback' && msg.role === 'ai' && (
                <div className="text-xs font-bold text-indigo-500 uppercase mb-2 tracking-wider border-b border-indigo-50 pb-1">
                  作业批改
                </div>
              )}
              
              {/* Markdown Content */}
              <div 
                className={`
                  prose prose-sm max-w-none 
                  prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-li:my-0
                  [&>*:first-child]:mt-0 [&>*:last-child]:mb-0
                  ${msg.role === 'user' ? 'prose-invert text-white' : 'text-slate-700 prose-headings:text-slate-800 prose-strong:text-slate-900'}
                `}
              >
                <ReactMarkdown
                  remarkPlugins={[remarkMath, remarkGfm]}
                  rehypePlugins={[rehypeKatex]}
                  components={{
                    strong: ({node, ...props}) => (
                      <strong 
                        className={msg.type === 'feedback' || msg.text.includes('误区') ? 'text-rose-600 font-bold bg-rose-50 px-1 rounded' : 'font-bold'} 
                        {...props} 
                      />
                    )
                  }}
                >
                  {msg.text}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        ))}

        {isThinking && (
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mt-1">
              <Bot size={16} />
            </div>
            <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm flex items-center gap-2 text-slate-500 text-sm">
               <Loader2 className="animate-spin" size={14} />
               <span>正在思考...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AITutorPanel;