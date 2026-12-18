import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Sparkles, RefreshCcw, HelpCircle } from 'lucide-react';
import { askAI } from '../lib/api';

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
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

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
        (typeof data === 'string' ? data : 'No response text received from model.');
      const source = data.source || data.model || 'AgroGuide AI';

      const aiMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: answer,
        source: source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.error('Chat API error:', err);
      const errMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (language === 'हिंदी'
          ? 'माफ़ कीजिये, AI सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।'
          : 'Unable to connect to AI engine. Please verify the AI server is active and try again.');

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

  const handleClearChat = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        text:
          language === 'हिंदी'
            ? 'चैट रीसेट हो गई है। आप अपनी नई कृषि समस्या पूछ सकते हैं।'
            : 'Conversation cleared. Feel free to ask any farming or crop queries.',
        source: 'AgroGuide Engine',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="flex flex-col h-[750px] max-h-[85vh] bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
      {/* Header with Language Toggle Switch */}
      <div className="bg-gradient-to-r from-green-800 to-green-700 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-green-900/60 rounded-xl border border-green-600/60 shadow-inner">
            <Bot className="w-6 h-6 text-green-300" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold">Ask AgroGuide AI</h2>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-300"></span>
              </span>
            </div>
            <p className="text-xs text-green-200">
              Bilingual Smart AI Advisory for Indian Farmers
            </p>
          </div>
        </div>

        {/* Controls: Language toggle switch and Clear button */}
        <div className="flex items-center space-x-3">
          {/* Language Toggle Component */}
          <div className="bg-green-950/60 p-1 rounded-full border border-green-600/50 flex items-center shadow-inner">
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

          <button
            onClick={handleClearChat}
            className="p-1.5 text-green-200 hover:text-white hover:bg-green-600/60 rounded-lg transition-colors"
            title="Reset conversation"
          >
            <RefreshCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Message Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-gray-50/70">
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
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                  isUser
                    ? 'bg-green-600 text-white rounded-br-none'
                    : msg.isError
                    ? 'bg-red-50 text-red-900 border border-red-200 rounded-bl-none'
                    : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                }`}
              >
                <div className="text-sm whitespace-pre-wrap leading-relaxed">
                  {msg.text}
                </div>

                <div
                  className={`mt-1.5 flex items-center justify-between text-[10px] space-x-2 ${
                    isUser ? 'text-green-200' : 'text-gray-400'
                  }`}
                >
                  {msg.source ? (
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-medium tracking-wide uppercase ${
                        isUser
                          ? 'bg-green-700 text-green-100'
                          : msg.isError
                          ? 'bg-red-100 text-red-700'
                          : 'bg-green-50 text-green-700 border border-green-200'
                      }`}
                    >
                      {msg.source}
                    </span>
                  ) : <span />}
                  <span>{msg.timestamp}</span>
                </div>
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-full bg-green-700 text-white flex items-center justify-center flex-shrink-0 shadow-sm mb-1">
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

      {/* Suggested Quick Prompts */}
      <div className="px-4 py-2 bg-gray-100/70 border-t border-gray-200 flex items-center space-x-2 overflow-x-auto text-xs text-gray-600 no-scrollbar">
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
            className="flex-shrink-0 px-2.5 py-1 bg-white hover:bg-green-50 hover:text-green-800 hover:border-green-300 border border-gray-300 rounded-full transition-all text-[11px]"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {/* Input area */}
      <div className="p-4 bg-white border-t border-gray-200">
        {error && (
          <p className="text-xs text-red-600 mb-2 font-medium flex items-center space-x-1">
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
            className="w-full resize-none pr-28 pl-4 py-3 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-gray-50/50"
          />

          <div className="absolute right-2 flex items-center space-x-2">
            {/* Character counter */}
            <span
              className={`text-[11px] font-mono ${
                input.length > 450 ? 'text-red-500 font-bold' : 'text-gray-400'
              }`}
            >
              {input.length}/500
            </span>

            {/* Send button */}
            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={isLoading || !input.trim()}
              className="p-2.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-lg transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
