import React from 'react';
import ChatWindow from '../components/ChatWindow';
import { Bot, HelpCircle, ShieldCheck } from 'lucide-react';

export default function AskAI() {
  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Intro Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div>
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-green-100 text-green-700 rounded-lg">
                <Bot className="w-5 h-5" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                Ask AgroGuide AI
              </h1>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Your conversational agronomic companion for pest control, crop management, and soil health
            </p>
          </div>

          <div className="flex items-center space-x-2 text-xs text-gray-500 bg-white border border-gray-200 px-3 py-1.5 rounded-full shadow-sm w-fit">
            <ShieldCheck className="w-4 h-4 text-green-600" />
            <span>Hybrid Local & Cloud AI</span>
          </div>
        </div>

        {/* Chat Window Component */}
        <ChatWindow />

        {/* Advisory Disclaimer */}
        <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-start space-x-2.5">
          <HelpCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Advisory Notice:</strong> AI recommendations are generated using agronomic models and datasets. For large-scale chemical applications, always corroborate recommendations with local Krishi Vigyan Kendra (KVK) guidelines and follow exact pesticide bottle dosage markings.
          </p>
        </div>
      </div>
    </div>
  );
}
