'use client';

import { useState, useRef, useEffect } from 'react';

interface Message {
  sender: 'user' | 'bot';
  text: string;
  debug?: {
    prompt: string;
    rawResponse: string;
  };
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    { 
      sender: 'bot', 
      text: "Welcome to the Smart Aadhaar Support Chatbot. I can assist you with enrolment, documents, updates, and other Aadhaar-related queries using official FAQ data. Please ask your question to get started." 
    }
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDevMode, setIsDevMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, isDevMode]);

  const handleSend = async (textInput: string) => {
    if (!textInput.trim() || isLoading) return;

    setMessages(prev => [...prev, { sender: 'user', text: textInput }]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userQuery: textInput }),
      });

      if (!res.ok) throw new Error('Failed to fetch');

      const data = await res.json();
      const parts: string[] = data.replyParts || ["Temporary error occurred."];
      const debugInfo = data.debug;

      for (let i = 0; i < parts.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 550));
        const isLast = i === parts.length - 1;

        setMessages(prev => [
          ...prev, 
          { 
            sender: 'bot', 
            text: parts[i],
            debug: isLast ? debugInfo : undefined
          }
        ]);
      }

    } catch (error) {
      setMessages(prev => [...prev, { sender: 'bot', text: "An unexpected error occurred. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <main className={`min-h-screen flex flex-col items-center justify-center p-4 relative transition-colors duration-300 ${
      isDevMode ? "bg-gray-950 text-gray-100" : "bg-sunset-bg text-white/80"
    }`}>

      {/* ✅ DEV MODE TOGGLE */}
      <div
        onClick={() => setIsDevMode(!isDevMode)}
        className="absolute top-4 right-4 z-50 flex items-center gap-2 bg-white/80 dark:bg-gray-800 px-3 py-1.5 rounded-full border shadow-sm hover:shadow-md transition-all cursor-pointer"
      >
        <span className="text-xs font-semibold select-none">
          DEV MODE
        </span>
        <div className={`w-10 h-5 rounded-full flex items-center p-1 transition-colors duration-300 ${
          isDevMode ? 'bg-orange-500' : 'bg-gray-300'
        }`}>
          <div className={`w-3.5 h-3.5 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
            isDevMode ? 'translate-x-5' : 'translate-x-0'
          }`} />
        </div>
      </div>

      {/* Header */}
      <div className="w-full max-w-2xl mb-6 text-center">
        <h1 className={`text-3xl font-semibold bg-gradient-to-r ${
          isDevMode ? "from-orange-400 to-red-500" : "from-sunset-rose via-sunset-orange to-sunset-coral"
        } bg-clip-text text-transparent`}>
          Smart Aadhaar Support Chatbot
        </h1>
        <p className={`${isDevMode ? "text-gray-400" : "text-sunset-text-secondary"} mt-2`}>
          Powered by Retrieval-Augmented Generation
        </p>
      </div>

      {/* Chat Container */}
      <div className={`w-full max-w-[720px] rounded-2xl shadow-lg flex flex-col overflow-hidden h-[70vh] border ${
        isDevMode ? "bg-gray-900 border-gray-700" : "bg-white/60 backdrop-blur-lg border-white/20"
      }`}>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {messages.map((msg, index) => (
            <div key={index} className="flex flex-col gap-1">

              <div className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                <div className={`max-w-[80%] rounded-xl px-4 py-3 shadow-sm ${
                  msg.sender === 'user'
                    ? "bg-gradient-to-r from-orange-500 to-red-500 text-white"
                    : isDevMode
                      ? "bg-gray-800 text-gray-100"
                      : "bg-sunset-bg-secondary text-sunset-text-primary"
                }`}>
                  {msg.text}
                </div>
              </div>

              {/* ✅ DEV MODE RAW DEBUG PANEL */}
              {isDevMode && msg.debug && (
                <div className="mx-4 lg:mx-10 bg-black text-green-400 p-3 rounded-lg text-xs font-mono overflow-x-auto shadow-inner border border-gray-700 animate-fade-in">
                  <div className="mb-3">
                    <strong className="text-white block border-b border-gray-700 pb-1 mb-1">Generated Prompt</strong>
                    <pre className="whitespace-pre-wrap">{msg.debug.prompt}</pre>
                  </div>
                  <div>
                    <strong className="text-white block border-b border-gray-700 pb-1 mb-1">Raw LLM Output</strong>
                    <pre className="whitespace-pre-wrap">{msg.debug.rawResponse}</pre>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* ✅ Typing Indicator */}
          {isLoading && (
            <div className="flex justify-start animate-fade-in">
              <div className={`max-w-[80%] rounded-xl px-4 py-3 shadow-sm flex items-center gap-2 ${
                isDevMode ? "bg-gray-800 text-gray-100" : "bg-sunset-bg-secondary text-sunset-text-primary"
              }`}>
                <span className="text-sm">Preparing your response</span>
                <span className="animate-bounce">.</span>
                <span className="animate-bounce delay-200">.</span>
                <span className="animate-bounce delay-400">.</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
       {/* Input + Suggested Questions */}
<div className={`p-4 flex flex-col gap-3 border-t ${
  isDevMode ? "bg-gray-900 border-gray-700" : "bg-white/40 border-white/20"
}`}>

  {/* ✅ Suggested Generic Questions */}
  <div className="flex gap-2 justify-center flex-wrap">
    <button 
      onClick={() => handleSend("What can you do?")}
      disabled={isLoading}
      className={`px-3 py-1.5 text-sm rounded-full transition-colors disabled:opacity-50 ${
        isDevMode
          ? "bg-gray-800 text-gray-200 border border-gray-600 hover:bg-gray-700"
          : "bg-white border border-sunset-rose text-sunset-text-secondary hover:bg-sunset-bg hover:border-sunset-orange hover:text-sunset-orange"
      }`}
    >
      What can you do?
    </button>

    <button 
      onClick={() => handleSend("How do I enroll?")}
      disabled={isLoading}
      className={`px-3 py-1.5 text-sm rounded-full transition-colors disabled:opacity-50 ${
        isDevMode
          ? "bg-gray-800 text-gray-200 border border-gray-600 hover:bg-gray-700"
          : "bg-white border border-sunset-rose text-sunset-text-secondary hover:bg-sunset-bg hover:border-sunset-orange hover:text-sunset-orange"
      }`}
    >
      How do I enroll?
    </button>

    <button 
      onClick={() => handleSend("What documents are required?")}
      disabled={isLoading}
      className={`px-3 py-1.5 text-sm rounded-full transition-colors disabled:opacity-50 ${
        isDevMode
          ? "bg-gray-800 text-gray-200 border border-gray-600 hover:bg-gray-700"
          : "bg-white border border-sunset-rose text-sunset-text-secondary hover:bg-sunset-bg hover:border-sunset-orange hover:text-sunset-orange"
      }`}
    >
      Required Documents
    </button>
  </div>

  {/* ✅ Input Box */}
  <form onSubmit={handleFormSubmit} className="flex gap-2">
    <input
      type="text"
      value={input}
      onChange={(e) => setInput(e.target.value)}
      placeholder="Type your Aadhaar-related question..."
      className={`flex-1 px-4 py-3 rounded-xl border focus:outline-none transition-all ${
        isDevMode
          ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400"
          : "bg-white border-sunset-rose text-gray-500 focus:border-sunset-orange"
      }`}
    />
    <button
      type="submit"
      disabled={isLoading}
      className="px-6 py-3 rounded-xl bg-orange-500 text-white font-medium hover:bg-red-500 hover:scale-105 transition-all disabled:opacity-50"
    >
      Send
    </button>
  </form>
</div>

      </div>
    </main>
  );
}
