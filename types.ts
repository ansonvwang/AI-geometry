export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type QuestionType = 'draw' | 'quiz';

export interface QuizOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  hint: string;
  difficulty: Difficulty;
  // For Quiz type
  options?: QuizOption[];
  correctOptionId?: string;
  explanation?: string; // Local explanation for immediate quiz feedback
}

export interface KnowledgePoint {
  title: string;
  content: string;
  visualHint?: string; 
}

export interface Topic {
  id: string;
  title: string;
  description: string;
  icon: string;
  knowledgePoints: KnowledgePoint[];
  questions: Question[];
}

export interface FeedbackResponse {
  isCorrect: boolean;
  message: string;
  correction?: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface MistakeRecord {
  id: string;
  timestamp: number;
  questionText: string;
  topicTitle: string;
  userDrawing: string | null; // null if it was a quiz question
  aiFeedback: string;
  questionType: QuestionType;
}

export interface ReviewPlan {
  summary: string;
  weakPoints: string[];
  recommendedPlan: string;
  practiceQuestion: string;
}

// New Types for Chat Interface
export interface ChatMessage {
  id: string;
  role: 'ai' | 'user';
  text: string;
  type: 'text' | 'feedback' | 'intro';
  timestamp: number;
  isThinking?: boolean;
}
