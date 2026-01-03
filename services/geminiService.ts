import { GoogleGenAI, Type } from "@google/genai";
import { FeedbackResponse, MistakeRecord, ReviewPlan } from "../types";

const apiKey = process.env.API_KEY || 'AIzaSyC9ui--2hVMR_pOKyQqFGeyflMR0GAFMmU';
const ai = new GoogleGenAI({ apiKey });

// 1. 获取主题开场白（AI 老师进场讲解）
export const getTopicIntro = async (topicTitle: string, knowledgePoints: any[]): Promise<string> => {
  if (!apiKey) return "欢迎来到几何课堂！请先阅读左侧的知识点，然后我们开始练习。";

  const kpSummary = knowledgePoints.map(k => k.title).join('、');
  const prompt = `
    你是一位风趣、博学的几何老师。现在开始上课，主题是“${topicTitle}”。
    
    我已经将详细的笔记（${kpSummary}）写在黑板上（用户的左侧屏幕）。
    
    请你做一个精彩的开场讲解（150字左右）：
    1. 简要概括本节课的核心思想。
    2. 提醒学生先仔细阅读左侧的笔记，尤其是定理和公式。
    3. 告诉学生，阅读完笔记后，随时可以点击“我学会了”来开始实战练习。
    
    使用Markdown格式，可以使用加粗来强调重点。语气要亲切自然。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response?.text || "欢迎来到几何课堂！请阅读左侧笔记后开始练习。";
  } catch (error) {
    return "欢迎来到几何课堂！今天我们将探索图形的奥秘。请先查看左侧的知识点。";
  }
};

// 2. 针对具体问题的教学讲解（用户点“教教我”时触发）
export const teachConcept = async (questionText: string, topicContext: string): Promise<string> => {
  if (!apiKey) return "请检查 API Key。";

  const prompt = `
    学生遇到了这个问题：“${questionText}”（属于 ${topicContext} 章节）。
    学生点击了“老师教教我”，表示他完全不懂或者需要讲解。
    
    请不要直接给出答案！
    请像苏格拉底一样教学：
    1. 先解释这个问题涉及的核心几何概念（定理或定义）。
    2. 给出通俗易懂的例子或类比。
    3. 引导学生去思考如何解决这个问题。
    
    保持语气鼓励和耐心。使用 LaTeX 格式（如 $a^2+b^2=c^2$）来表示数学公式。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response?.text || "系统繁忙，请稍后再试。";
  } catch (error) {
    return "抱歉，我现在无法连接到教学服务。";
  }
};

// 3. 错题详细解析
export const explainQuizMistake = async (
  questionText: string,
  userAnswer: string,
  correctAnswer: string,
  topicContext: string
): Promise<string> => {
  if (!apiKey) return "";

  const prompt = `
    学生在做选择题时做错了。
    
    题目：“${questionText}”
    学生选了错误答案：“${userAnswer}”
    正确答案是：“${correctAnswer}”
    当前章节：“${topicContext}”

    请给学生一个详细的解析（Markdown格式）：
    1. **分析误区**：猜测学生为什么会选错（例如可能混淆了什么概念）。
    2. **原理解析**：解释为什么正确答案是对的，引用相关的几何定理。
    3. **巩固建议**：给出一个简单的记忆口诀或提示，防止下次再犯。
    
    注意：请将**错误的观念**或**核心纠正点**用加粗符号（**）包裹，以便系统将其标红显示。
    语气要温柔、鼓励，不要批评。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response?.text || "";
  } catch (error) {
    console.error(error);
    return "";
  }
};

// 4. 绘图分析
export const analyzeGeometryDrawing = async (
  imageBase64: string,
  questionText: string
): Promise<FeedbackResponse> => {
  if (!apiKey) {
    return {
      isCorrect: false,
      message: "API Key 缺失。请检查您的配置。",
    };
  }

  const cleanBase64 = imageBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

  const prompt = `
    你是一位严格但负责的数学老师。学生画了：“${questionText}”。
    
    请分析图片：
    1. **判定**：不仅看形状，要根据几何定理判定（如直角是否垂直，切线是否只切一点）。
    2. **反馈**：
       - 如果画对了：简短表扬，并补充一个相关的有趣几何冷知识。
       - 如果画错了：请务必用 **加粗符号** 包裹错误的原因（例如 **你画成了割线，因为有两个交点**）。指出具体哪里不符合几何定义，并告诉他正确的画法应该是什么样。

    请以 JSON 格式返回。
  `;

  try {
    const response = await ai.models.generateContent({
      // Change to gemini-3-flash-preview because gemini-2.5-flash-image does not support responseSchema
      model: 'gemini-3-flash-preview', 
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/png', data: cleanBase64 } },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCorrect: { type: Type.BOOLEAN },
            message: { type: Type.STRING },
            correction: { type: Type.STRING },
          },
          required: ["isCorrect", "message"],
        },
      },
    });

    if (response?.text) {
      return JSON.parse(response.text) as FeedbackResponse;
    }
    throw new Error("No response text");

  } catch (error) {
    console.error("Gemini API Error details:", error);
    return {
      isCorrect: false,
      message: "我看不太清，可能是网络问题或者画得太淡了。请加粗线条重试一次？",
    };
  }
};

// 5. 复习计划
export const generateReviewPlan = async (mistakes: MistakeRecord[]): Promise<ReviewPlan> => {
  if (!apiKey || mistakes.length === 0) {
    return {
      summary: "暂时没有错题记录。",
      weakPoints: [],
      recommendedPlan: "继续练习！",
      practiceQuestion: "尝试列表中的任意问题。",
    };
  }

  const mistakesSummary = mistakes.map(m => 
    `- 题目: ${m.questionText}. AI反馈: ${m.aiFeedback}`
  ).join("\n");

  const prompt = `
    请分析这名学生的几何错题数据：
    ${mistakesSummary}
    
    返回JSON：
    1. summary: 整体评价
    2. weakPoints: 薄弱点列表
    3. recommendedPlan: 复习建议
    4. practiceQuestion: 设计一道针对性的练习题（不要太长，适合学生在画板上作答或思考）。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            weakPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedPlan: { type: Type.STRING },
            practiceQuestion: { type: Type.STRING },
          },
          required: ["summary", "weakPoints", "recommendedPlan", "practiceQuestion"],
        },
      },
    });

    if (response?.text) return JSON.parse(response.text) as ReviewPlan;
    throw new Error("Failed");
  } catch (error) {
    return {
      summary: "无法生成计划。",
      weakPoints: [],
      recommendedPlan: "请稍后再试。",
      practiceQuestion: "",
    };
  }
};