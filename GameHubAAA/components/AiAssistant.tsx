import React, { useState } from 'react';
import { getGeneralChat } from '../services/geminiService';
import { GameMetadata } from '../types';

interface AiAssistantProps {
    activeGame: GameMetadata | null | undefined;
}

export const AiAssistant: React.FC<AiAssistantProps> = ({ activeGame }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string}[]>([
      { role: 'ai', text: 'Hi! I am Nexus AI. Need a game tip?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
      if (!input.trim()) return;
      
      const userMsg = input;
      setInput('');
      setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
      setIsLoading(true);

      const context = activeGame 
        ? `User is playing ${activeGame.title}. Description: ${activeGame.description}. Difficulty: ${activeGame.difficulty}.`
        : `User is in the main hub looking for a game.`;

      const response = await getGeneralChat(userMsg, context);
      
      setMessages(prev => [...prev, { role: 'ai', text: response }]);
      setIsLoading(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {isOpen && (
        <div className="absolute bottom-16 right-0 w-80 bg-nexus-800 rounded-2xl border border-nexus-accent/30 shadow-2xl overflow-hidden flex flex-col animate-fade-in mb-2">
           {/* Chat Header */}
           <div className="bg-nexus-accent/10 p-3 border-b border-white/5 flex justify-between items-center">
               <span className="font-bold text-nexus-accent text-sm">Nexus AI Companion</span>
               <button onClick={() => setMessages([])} className="text-xs text-gray-500 hover:text-white">Clear</button>
           </div>
           
           {/* Messages */}
           <div className="h-64 overflow-y-auto p-4 space-y-3 bg-nexus-900/50">
               {messages.map((m, i) => (
                   <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                       <div className={`max-w-[80%] p-2 rounded-lg text-xs ${
                           m.role === 'user' ? 'bg-nexus-accent text-white' : 'bg-gray-700 text-gray-200'
                       }`}>
                           {m.text}
                       </div>
                   </div>
               ))}
               {isLoading && <div className="text-xs text-gray-500 animate-pulse">Thinking...</div>}
           </div>

           {/* Input */}
           <div className="p-2 bg-nexus-800 border-t border-white/5 flex gap-2">
               <input 
                 type="text" 
                 value={input}
                 onChange={(e) => setInput(e.target.value)}
                 onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                 placeholder="Ask for tips..."
                 className="flex-1 bg-black/30 rounded px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-nexus-accent"
               />
               <button onClick={handleSend} className="bg-white/10 hover:bg-white/20 rounded px-3 text-xs transition-colors">
                   Send
               </button>
           </div>
        </div>
      )}

      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 rounded-full bg-gradient-to-br from-nexus-secondary to-nexus-accent shadow-lg shadow-nexus-accent/50 flex items-center justify-center text-white hover:scale-110 transition-transform"
      >
        {isOpen ? '✕' : '🤖'}
      </button>
    </div>
  );
};