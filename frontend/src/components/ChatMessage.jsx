import React, { useState } from 'react';
import { User, ShieldCheck, ThumbsUp, ThumbsDown, Check, Copy } from 'lucide-react';
import SourceBadge from './SourceBadge';
import { api } from '../services/api';

export default function ChatMessage({ message, onFeedback }) {
  const isUser = message.role === 'user';
  const [feedback, setFeedback] = useState(message.feedback || null);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text || message.answer || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedback = async (rating) => {
    if (feedback === rating) return;
    setFeedback(rating);
    if (message.message_id) {
      await api.sendFeedback(message.message_id, rating);
    }
    if (onFeedback) onFeedback(message.message_id, rating);
  };

  return (
    <div className={`flex gap-3 my-4 animate-fade-up ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center flex-shrink-0 text-amber-400 shadow-xs mt-0.5">
          <ShieldCheck size={17} strokeWidth={2.2} />
        </div>
      )}

      <div
        className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 shadow-md ${
          isUser
            ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 font-medium rounded-tr-xs'
            : 'bg-slate-900/90 text-slate-100 border border-slate-800 rounded-tl-xs'
        }`}
      >
        {/* Header Sender */}
        <div
          className={`flex items-center justify-between gap-3 text-[11px] font-bold mb-1.5 ${
            isUser ? 'text-slate-950/75' : 'text-slate-400'
          }`}
        >
          <span className="flex items-center gap-2">
            <span>{isUser ? 'Anda' : 'SOP-AI Assistant'}</span>
            {!isUser && message.topic && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                ML: {message.topic}
              </span>
            )}
          </span>
          {message.timestamp && <span className="font-normal opacity-80">{message.timestamp}</span>}
        </div>

        {/* Message Body */}
        <div
          className={`text-sm leading-relaxed whitespace-pre-wrap break-words ${
            isUser ? 'text-slate-950' : 'text-slate-200'
          }`}
        >
          {message.text || message.answer}
        </div>

        {/* Sources */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <SourceBadge sources={message.sources} />
        )}

        {/* Action Bar */}
        {!isUser && (
          <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-slate-800 text-slate-400 text-xs">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 hover:text-slate-100 transition-colors cursor-pointer"
              title="Salin jawaban"
            >
              {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </button>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                onClick={() => handleFeedback('up')}
                className={`p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer ${
                  feedback === 'up'
                    ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30'
                    : 'hover:text-slate-200'
                }`}
                title="Jawaban relevan"
              >
                <ThumbsUp size={13} />
              </button>
              <button
                onClick={() => handleFeedback('down')}
                className={`p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer ${
                  feedback === 'down'
                    ? 'text-rose-400 bg-rose-500/15 border border-rose-500/30'
                    : 'hover:text-slate-200'
                }`}
                title="Jawaban kurang tepat"
              >
                <ThumbsDown size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center flex-shrink-0 text-slate-300 shadow-xs mt-0.5">
          <User size={15} />
        </div>
      )}
    </div>
  );
}
