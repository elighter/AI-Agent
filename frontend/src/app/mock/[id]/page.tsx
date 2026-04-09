'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { getMockSession, getWSUrl } from '@/lib/api';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { ChatMessage, MockSession, ResponseSuggestion, WSMessage } from '@/lib/types';
import { Mic, MicOff, Send, Pause, Play, Square, SkipForward, Sparkles } from 'lucide-react';

export default function MockSessionPage() {
  const params = useParams();
  const sessionId = params.id as string;

  const [session, setSession] = useState<MockSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestions, setSuggestions] = useState<ResponseSuggestion[]>([]);
  const [inputText, setInputText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [meetingStatus, setMeetingStatus] = useState('connecting');
  const [isAssistantActive, setIsAssistantActive] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const onWSMessage = useCallback((msg: WSMessage) => {
    switch (msg.type) {
      case 'participant_message': {
        const newMsg: ChatMessage = {
          participant: msg.participant || 'Unknown',
          content: msg.content || '',
          is_question: msg.is_question || false,
          target: msg.target || null,
          timestamp: msg.timestamp || new Date().toISOString(),
          type: msg.participant === session?.ai_participants?.[0]?.name ? 'participant' : 'participant',
        };
        setMessages((prev) => [...prev, newMsg]);
        break;
      }
      case 'question_detected':
        break;
      case 'response_suggestion':
        if (isAssistantActive) {
          setSuggestions(msg.suggestions || []);
        }
        break;
      case 'meeting_status':
        setMeetingStatus(msg.status || 'unknown');
        break;
      case 'error':
        setMessages((prev) => [
          ...prev,
          {
            participant: 'System',
            content: msg.content || 'An error occurred',
            is_question: false,
            target: null,
            timestamp: new Date().toISOString(),
            type: 'system',
          },
        ]);
        break;
    }
  }, [isAssistantActive, session]);

  const wsUrl = getWSUrl(sessionId);
  const { connected, send, connect } = useWebSocket({
    url: wsUrl,
    onMessage: onWSMessage,
    autoConnect: false,
  });

  const { isListening, isSupported, toggle: toggleMic } = useSpeechRecognition({
    onResult: (text) => {
      setInputText((prev) => (prev ? `${prev} ${text}` : text));
      setInterimText('');
    },
    onInterim: (text) => {
      setInterimText(text);
    },
  });

  useEffect(() => {
    getMockSession(sessionId)
      .then((s) => {
        setSession(s as MockSession);
      })
      .catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    if (session && !connected) {
      connect();
    }
  }, [session, connected, connect]);

  const sendMessage = () => {
    const text = inputText.trim();
    if (!text) return;
    send({ type: 'user_message', content: text, source: isListening ? 'speech' : 'text' });
    setInputText('');
    setSuggestions([]);
    setInterimText('');
  };

  const selectSuggestion = (suggestion: ResponseSuggestion) => {
    send({ type: 'user_message', content: suggestion.text, source: 'suggestion' });
    setSuggestions([]);
  };

  const requestSuggestion = () => {
    const lastMessages = messages.slice(-3);
    const context = lastMessages.map((m) => `${m.participant}: ${m.content}`).join('\n');
    send({ type: 'request_suggestion', context });
  };

  const handleControl = (action: string) => {
    send({ type: 'control', action });
    if (action === 'end') setMeetingStatus('ended');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const statusColor = {
    connecting: 'bg-yellow-400',
    active: 'bg-green-400',
    paused: 'bg-yellow-400',
    ended: 'bg-red-400',
  }[meetingStatus] || 'bg-gray-400';

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col">
      {/* Header */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${statusColor} animate-pulse`} />
          <div>
            <h1 className="font-semibold text-gray-900 text-sm">
              {session?.template?.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) || 'Mock Meeting'}
            </h1>
            <p className="text-xs text-gray-500">
              {session?.difficulty} difficulty &middot; {meetingStatus}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAssistantActive(!isAssistantActive)}
            className={`px-3 py-1.5 text-xs rounded-lg font-medium transition ${
              isAssistantActive
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-500'
            }`}
          >
            {isAssistantActive ? 'Assistant ON' : 'Assistant OFF'}
          </button>
          {meetingStatus === 'active' && (
            <>
              <button
                onClick={() => handleControl('pause')}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
                title="Pause"
              >
                <Pause className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleControl('skip')}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
                title="Next message"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </>
          )}
          {meetingStatus === 'paused' && (
            <button
              onClick={() => handleControl('resume')}
              className="p-2 rounded-lg hover:bg-gray-100 text-green-600"
              title="Resume"
            >
              <Play className="w-4 h-4" />
            </button>
          )}
          {meetingStatus !== 'ended' && (
            <button
              onClick={() => handleControl('end')}
              className="p-2 rounded-lg hover:bg-red-50 text-red-600"
              title="End meeting"
            >
              <Square className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat panel */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => {
              const isUser = msg.participant === 'user' || msg.type === 'user';
              const isSystem = msg.type === 'system';
              const isQuestion = msg.is_question && msg.target === 'user';

              return (
                <div
                  key={i}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] rounded-lg px-4 py-2.5 ${
                      isSystem
                        ? 'bg-gray-100 text-gray-600 text-sm italic'
                        : isUser
                        ? 'bg-blue-600 text-white'
                        : isQuestion
                        ? 'bg-amber-50 border-2 border-amber-300'
                        : 'bg-white border border-gray-200'
                    }`}
                  >
                    {!isUser && !isSystem && (
                      <p className={`text-xs font-semibold mb-1 ${isQuestion ? 'text-amber-700' : 'text-gray-500'}`}>
                        {msg.participant}
                        {isQuestion && ' (asking you)'}
                      </p>
                    )}
                    <p className={`text-sm ${isUser ? 'text-white' : 'text-gray-800'}`}>
                      {msg.content}
                    </p>
                    <p className={`text-xs mt-1 ${isUser ? 'text-blue-200' : 'text-gray-400'}`}>
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          {suggestions.length > 0 && isAssistantActive && (
            <div className="border-t bg-gradient-to-r from-blue-50 to-indigo-50 p-3">
              <p className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Suggested Responses
              </p>
              <div className="space-y-2">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => selectSuggestion(s)}
                    className="w-full text-left p-3 bg-white rounded-lg border border-blue-200 hover:border-blue-400 hover:shadow-sm transition text-sm"
                  >
                    <span className="text-xs font-medium text-blue-600 uppercase">{s.style}</span>
                    <p className="text-gray-800 mt-0.5">{s.text}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input area */}
          <div className="border-t bg-white p-3">
            {interimText && (
              <p className="text-xs text-gray-400 italic mb-1 px-1">{interimText}...</p>
            )}
            <div className="flex items-center gap-2">
              {isSupported && (
                <button
                  onClick={toggleMic}
                  className={`p-2.5 rounded-lg transition ${
                    isListening
                      ? 'bg-red-100 text-red-600 animate-pulse'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  title={isListening ? 'Stop listening' : 'Start listening'}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
              )}
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1 px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder={meetingStatus === 'ended' ? 'Meeting ended' : 'Type your response...'}
                disabled={meetingStatus === 'ended'}
              />
              <button
                onClick={requestSuggestion}
                className="p-2.5 rounded-lg bg-purple-100 text-purple-600 hover:bg-purple-200 transition"
                title="Get suggestions"
                disabled={meetingStatus === 'ended'}
              >
                <Sparkles className="w-5 h-5" />
              </button>
              <button
                onClick={sendMessage}
                disabled={!inputText.trim() || meetingStatus === 'ended'}
                className="p-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Side panel - Participants & Agenda */}
        <div className="w-72 border-l bg-white overflow-y-auto hidden lg:block">
          <div className="p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Participants</h3>
            <div className="space-y-2">
              {session?.ai_participants?.map((p, i) => (
                <div key={i} className="text-sm">
                  <p className="font-medium text-gray-900">{p.name}</p>
                  <p className="text-xs text-gray-500">{p.role}</p>
                </div>
              ))}
            </div>
          </div>
          <hr />
          <div className="p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Meeting Info</h3>
            <p className="text-xs text-gray-500">
              Template: {session?.template?.replace(/_/g, ' ') || 'N/A'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Difficulty: {session?.difficulty || 'N/A'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Status: {meetingStatus}
            </p>
          </div>
          {meetingStatus === 'ended' && (
            <>
              <hr />
              <div className="p-4">
                <a
                  href="/mock"
                  className="block text-center bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition text-sm font-medium"
                >
                  Start New Session
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
