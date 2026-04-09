'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createMockSession, getTemplates, getUsers } from '@/lib/api';
import { Template, User } from '@/lib/types';

export default function MockSetupContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const preselectedTemplate = searchParams.get('template') || '';

  const [user, setUser] = useState<User | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState(preselectedTemplate);
  const [difficulty, setDifficulty] = useState('medium');
  const [title, setTitle] = useState('');
  const [agendaText, setAgendaText] = useState('');
  const [context, setContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getUsers(), getTemplates()])
      .then(([users, tmpls]) => {
        const userList = users as User[];
        if (userList.length > 0) setUser(userList[0]);
        setTemplates(tmpls as Template[]);
      })
      .catch(() => setError('Cannot connect to backend. Is the server running?'));
  }, []);

  useEffect(() => {
    if (selectedTemplate && templates.length > 0) {
      const t = templates.find((t) => t.key === selectedTemplate);
      if (t && !title) {
        setTitle(t.name);
        if (!agendaText) {
          setAgendaText(t.typical_topics.join('\n'));
        }
      }
    }
  }, [selectedTemplate, templates, title, agendaText]);

  const handleStart = async () => {
    if (!user) {
      setError('Please create a profile first.');
      return;
    }
    if (!selectedTemplate) {
      setError('Please select a meeting type.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const agenda = agendaText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((topic) => ({ topic }));

      const session = (await createMockSession({
        user_id: user.id,
        template: selectedTemplate,
        difficulty,
        title: title || 'Mock Meeting',
        agenda,
        context: context || undefined,
      })) as { id: string };

      router.push(`/mock/${session.id}`);
    } catch {
      setError('Failed to create session. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Profile Required</h2>
        <p className="text-gray-500 mb-4">Create your profile first to start mock meetings.</p>
        <a href="/profile" className="text-blue-600 hover:text-blue-700 font-medium">
          Go to Profile →
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Start Mock Meeting</h1>

      <div className="bg-white rounded-lg border p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Meeting Type</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {templates.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setSelectedTemplate(t.key);
                  setTitle(t.name);
                  setAgendaText(t.typical_topics.join('\n'));
                }}
                className={`text-left p-4 rounded-lg border-2 transition ${
                  selectedTemplate === t.key
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <p className="font-semibold text-gray-900 text-sm">{t.name}</p>
                <p className="text-xs text-gray-500 mt-1">{t.description}</p>
                <p className="text-xs text-gray-400 mt-2">
                  {t.default_participants.length} participants
                </p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Weekly IT Sync"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Agenda Items (one per line)
          </label>
          <textarea
            value={agendaText}
            onChange={(e) => setAgendaText(e.target.value)}
            rows={5}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            placeholder="Infrastructure update&#10;Enterprise app rollout progress&#10;Cross-regional integration"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Additional Context (optional)
          </label>
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            placeholder="We recently migrated to Azure. The ERP rollout is behind schedule by 2 weeks..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty</label>
          <div className="flex gap-3">
            {[
              { value: 'easy', label: 'Easy', desc: 'Slow pace, simple vocabulary' },
              { value: 'medium', label: 'Medium', desc: 'Normal pace, professional vocab' },
              { value: 'hard', label: 'Hard', desc: 'Fast pace, complex jargon' },
            ].map((d) => (
              <button
                key={d.value}
                onClick={() => setDifficulty(d.value)}
                className={`flex-1 p-3 rounded-lg border-2 transition text-center ${
                  difficulty === d.value
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <p className="font-semibold text-sm text-gray-900">{d.label}</p>
                <p className="text-xs text-gray-500">{d.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {selectedTemplate && templates.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-2">AI Participants</h3>
            <div className="space-y-1">
              {templates
                .find((t) => t.key === selectedTemplate)
                ?.default_participants.map((p, i) => (
                  <p key={i} className="text-sm text-gray-600">
                    <span className="font-medium">{p.name}</span>
                    {p.role && <span className="text-gray-400"> - {p.role}</span>}
                  </p>
                ))}
            </div>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          onClick={handleStart}
          disabled={loading || !selectedTemplate}
          className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition font-semibold text-lg"
        >
          {loading ? 'Starting...' : 'Start Mock Meeting'}
        </button>
      </div>
    </div>
  );
}
