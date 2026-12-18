import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Bot, User, Sparkles, Trash2, HelpCircle } from 'lucide-react';
import { askAI, getChatHistory, clearChatHistory } from '../lib/api';

const QUICK_SUGGESTIONS = {
  English: [
    'Best fertilizer schedule for wheat crop?',
    'How to prevent aphid attack in mustard?',
    'What crops are suitable for sandy loam soil?',
    'Drip irrigation tips to save water in summer',
  ],
  'हिंदी': [
    'गेहूं की फसल के लिए सर्वोत्तम खाद चक्र?',
    'सरसों में माहू (एफिड) कीट नियंत्रण के उपाय?',
    'रेतीली दोमट मिट्टी के लिए उपयुक्त फसलें?',
    'ड्रिप सिंचाई से पानी बचाने के आसान तरीके',
  ],
};

const MARKDOWN_COMPONENTS = {
  h1: ({ children }) => (
    <h1 className="text-base font-bold text-green-900 mt-3 mb-1.5 first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-[15px] font-bold text-green-900 mt-3 mb-1 first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-sm font-bold text-slate-800 mt-2.5 mb-1 first:mt-0">{children}</h3>
  ),
  p: ({ children }) => (
    <p className="text-sm leading-relaxed text-gray-800 mb-2 last:mb-0">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-gray-900">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-gray-700">{children}</em>,
  ul: ({ children }) => (
    <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800 my-1.5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 space-y-1 text-sm text-gray-800 my-1.5">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-green-600 pl-3 italic text-gray-700 my-2">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono text-green-900">
      {children}
    </code>
  ),
};

export default function ChatWindow() {
  const [language, setLanguage] = useState('English'); // 'English' | 'हिंदी'
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am your AgroGuide AI agricultural advisor. How can I assist you with your crops, soil, pest management, or farming today?',
      source: 'AgroGuide Engine',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [isClearing, setIsClearing] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Load persisted chat history on mount
  useEffect(() => {
    let cancelled = false;

    const loadHistory = async () => {
      try {
        const response = await getChatHistory();
        const history = response?.data?.history || [];
        if (!cancelled && Array.isArray(history) && history.length > 0) {
          const restoredBubbles = [];
          for (const item of history) {
            const timeLabel = item.createdAt
              ? new Date(item.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';
            restoredBubbles.push({
              id: `user-${item.id}`,
              role: 'user',
              text: item.prompt,
              timestamp: timeLabel,
            });
            restoredBubbles.push({
              id: `ai-${item.id}`,
              role: 'assistant',
              text: item.answer,
              source: item.source || 'AgroGuide AI',
              timestamp: timeLabel,
            });
          }
          setMessages(restoredBubbles);
        }
      } catch (err) {
        console.warn('Could not fetch chat history:', err?.message || err);
      } finally {
        if (!cancelled) {
          setIsHistoryLoading(false);
        }
      }
    };

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLanguageToggle = (lang) => {
    if (lang === language) return;
    setLanguage(lang);
    const welcomeText =
      lang === 'हिंदी'
        ? 'नमस्ते! मैं आपका एग्रोगाइड कृषि सलाहकार हूँ। आज मैं आपकी फसलों, मिट्टी, कीट नियंत्रण या कृषि संबंधी किस प्रकार सहायता कर सकता हूँ?'
        : 'Hello! I am your AgroGuide AI agricultural advisor. How can I assist you with your crops, soil, pest management, or farming today?';

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        role: 'assistant',
        text: welcomeText,
        source: 'Language Switched',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    if (query.length > 500) {
      setError('Query exceeds 500 characters.');
      return;
    }

    setError(null);
    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await askAI({
        query,
        language: language === 'हिंदी' ? 'Hindi' : 'English',
      });

      const data = response?.data?.data || response?.data || {};
      const answer =
        data.response ||
        data.answer ||
        data.reply ||
        data.text ||
        (typeof data === 'string' ? data : 'No response text received.');
      const source = data.source || data.model || 'AgroGuide AI';

      const aiMsg = {
        id: data.id ? `ai-${data.id}` : (Date.now() + 1).toString(),
        role: 'assistant',
        text: answer,
        source: source,
        timestamp: data.createdAt
          ? new Date(data.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.error('Chat API error:', err);
      const errMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (language === 'हिंदी'
          ? 'माफ़ कीजिये, AI सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।'
          : 'Unable to connect to AI engine. Please verify the server is active and try again.');

      const failMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: errMsg,
        source: 'System Error',
        isError: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, failMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = async () => {
    if (isClearing) return;
    setIsClearing(true);
    setError(null);
    try {
      await clearChatHistory();
      setMessages([
        {
          id: Date.now().toString(),
          role: 'assistant',
          text:
            language === 'हिंदी'
              ? 'चैट इतिहास हटा दिया गया है। आप अपनी नई कृषि समस्या पूछ सकते हैं।'
              : 'Chat history cleared. Feel free to ask any farming or crop queries.',
          source: 'AgroGuide Engine',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      console.error('Failed to clear chat history:', err);
      setError('Unable to clear chat history right now. Please try again.');
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-gray-50">
      {/* Slim Top Bar inside Chat View */}
      <div className="flex-shrink-0 bg-gradient-to-r from-green-800 to-green-700 text-white border-b border-green-900/20 shadow-sm">
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-green-900/60 rounded-lg border border-green-600/50">
              <Bot className="w-5 h-5 text-green-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight">Ask AgroGuide AI</h1>
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-300"></span>
                </span>
              </div>
              <p className="text-[11px] text-green-200 hidden sm:block">
                Bilingual Smart AI Advisory for Indian Farmers
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            {/* Language Toggle */}
            <div className="bg-green-950/60 p-0.5 rounded-full border border-green-600/50 flex items-center">
              <button
                type="button"
                onClick={() => handleLanguageToggle('English')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  language === 'English'
                    ? 'bg-green-500 text-white shadow-sm'
                    : 'text-green-200 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageToggle('हिंदी')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  language === 'हिंदी'
                    ? 'bg-green-500 text-white shadow-sm'
                    : 'text-green-200 hover:text-white'
                }`}
              >
                हिंदी
              </button>
            </div>

            {/* Clear Chat */}
            <button
              type="button"
              onClick={handleClearChat}
              disabled={isClearing || isLoading}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-green-100 hover:text-white bg-green-900/50 hover:bg-green-900/80 disabled:opacity-50 border border-green-600/50 rounded-full transition-colors"
              title="Clear saved chat history"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isClearing ? 'Clearing...' : 'Clear Chat'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Chat Messages Container */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
        <div className="max-w-4xl mx-auto w-full space-y-5">
          {isHistoryLoading && (
            <div className="text-center text-xs text-gray-400 py-2">
              Loading saved conversation...
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-full bg-green-100 border border-green-200 text-green-700 flex items-center justify-center flex-shrink-0 shadow-sm mb-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 shadow-sm ${
                    isUser
                      ? 'bg-green-700 text-white rounded-br-none'
                      : msg.isError
                      ? 'bg-red-50 text-red-900 border border-red-200 rounded-bl-none'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                  }`}
                >
                  {isUser ? (
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</div>
                  ) : (
                    <div className="prose-sm max-w-none">
                      <ReactMarkdown components={MARKDOWN_COMPONENTS}>{msg.text}</ReactMarkdown>
                    </div>
                  )}

                  <div
                    className={`mt-2 flex items-center justify-between text-[10px] space-x-3 ${
                      isUser ? 'text-green-200' : 'text-gray-400'
                    }`}
                  >
                    {msg.source ? (
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wide uppercase ${
                          isUser
                            ? 'bg-green-800 text-green-100'
                            : msg.isError
                            ? 'bg-red-100 text-red-700'
                            : 'bg-green-50 text-green-700 border border-green-200'
                        }`}
                      >
                        {msg.source}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span>{msg.timestamp}</span>
                  </div>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-full bg-green-800 text-white flex items-center justify-center flex-shrink-0 shadow-sm mb-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {/* Typing indicator */}
          {isLoading && (
            <div className="flex items-end gap-2.5 justify-start">
              <div className="w-8 h-8 rounded-full bg-green-100 border border-green-200 text-green-700 flex items-center justify-center flex-shrink-0 shadow-sm mb-1">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex items-center space-x-1.5">
                <span className="text-xs text-gray-500 mr-2">AgroGuide is thinking</span>
                <span className="w-2 h-2 bg-green-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 bg-green-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 bg-green-500 rounded-full animate-bounce"></span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Pinned Bottom Dock: Suggestion Chips + Input Box */}
      <div className="flex-shrink-0 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.03)]">
        {/* Suggestion Chips */}
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 pt-2.5 pb-1.5 flex items-center space-x-2 overflow-x-auto text-xs text-gray-600 no-scrollbar">
          <span className="flex items-center space-x-1 font-semibold text-gray-500 flex-shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Suggestions:</span>
          </span>
          {QUICK_SUGGESTIONS[language]?.map((suggestion, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(suggestion)}
              disabled={isLoading}
              className="flex-shrink-0 px-2.5 py-1 bg-gray-50 hover:bg-green-50 hover:text-green-800 hover:border-green-300 border border-gray-200 rounded-full transition-all text-[11px]"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {/* Input Box */}
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 pb-3.5 pt-1">
          {error && (
            <p className="text-xs text-red-600 mb-1.5 font-medium flex items-center space-x-1">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{error}</span>
            </p>
          )}

          <div className="relative flex items-center">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                if (e.target.value.length <= 500) {
                  setInput(e.target.value);
                }
              }}
              onKeyDown={handleKeyDown}
              placeholder={
                language === 'हिंदी'
                  ? 'कृषि संबंधित प्रश्न यहाँ पूछें... (अधिकतम 500 अक्षर)'
                  : 'Ask agronomic questions here... (max 500 characters)'
              }
              className="w-full resize-none pr-28 pl-4 py-3 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent bg-gray-50/70"
            />

            <div className="absolute right-2 flex items-center space-x-2">
              <span
                className={`text-[11px] font-mono ${
                  input.length > 450 ? 'text-red-500 font-bold' : 'text-gray-400'
                }`}
              >
                {input.length}/500
              </span>

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={isLoading || !input.trim()}
                className="p-2 bg-green-700 hover:bg-green-800 disabled:bg-gray-300 text-white rounded-lg transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
