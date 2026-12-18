import React from 'react';
import ChatWindow from '../components/ChatWindow';

export default function AskAI() {
  return (
    <div className="h-[calc(100vh-64px)] w-full flex flex-col overflow-hidden bg-gray-50">
      <ChatWindow />
    </div>
  );
}
