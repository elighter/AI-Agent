'use client';

import { useEffect, useState } from 'react';
import { getMockSessions, getUsers } from '@/lib/api';
import { MockSession, User } from '@/lib/types';

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [sessions, setSessions] = useState<MockSession[]>([]);

  useEffect(() => {
    getUsers().then((users) => {
      const list = users as User[];
      if (list.length > 0) {
        setUser(list[0]);
        getMockSessions(list[0].id).then((s) => setSessions(s as MockSession[]));
      }
    }).catch(() => {});
  }, []);

  const completedSessions = sessions.filter((s) => s.status === 'completed').length;

  return (
    <div className="space-y-8">
      <div className="text-center py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Meeting Language Assistant</h1>
        <p className="text-gray-500 max-w-xl mx-auto">
          Practice English business meetings with AI-powered mock sessions.
          Build confidence and improve your communication skills.
        </p>
      </div>

      {!user && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
          <h2 className="text-lg font-semibold text-blue-900 mb-2">Get Started</h2>
          <p className="text-blue-700 mb-4">Create your profile to start practicing.</p>
          <a
            href="/profile"
            className="inline-block bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Create Profile
          </a>
        </div>
      )}

      {user && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border p-5">
            <span className="text-sm text-gray-500">Profile</span>
            <p className="font-semibold text-gray-900 mt-1">{user.name}</p>
            <p className="text-sm text-gray-500">{user.role || 'No role set'}</p>
          </div>
          <div className="bg-white rounded-lg border p-5">
            <span className="text-sm text-gray-500">Practice Sessions</span>
            <p className="font-semibold text-gray-900 text-2xl mt-1">{completedSessions}</p>
            <p className="text-sm text-gray-500">completed</p>
          </div>
          <div className="bg-white rounded-lg border p-5">
            <span className="text-sm text-gray-500">English Level</span>
            <p className="font-semibold text-gray-900 capitalize mt-1">{user.english_level}</p>
            <a href="/mock" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
              Start Practice →
            </a>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Meeting Types</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              title: 'International IT Group Meeting',
              desc: 'Practice cross-regional IT discussions with multinational participants.',
              key: 'international_it_group',
            },
            {
              title: 'Daily Standup',
              desc: 'Quick team sync on progress, plans, and blockers.',
              key: 'daily_standup',
            },
            {
              title: 'Project Review / Demo',
              desc: 'Present progress, demo features, and handle Q&A.',
              key: 'project_review',
            },
            {
              title: 'Brainstorm / Planning',
              desc: 'Creative problem-solving and sprint planning sessions.',
              key: 'brainstorm_planning',
            },
          ].map((t) => (
            <a
              key={t.key}
              href={`/mock?template=${t.key}`}
              className="bg-white rounded-lg border p-5 hover:border-blue-300 hover:shadow-sm transition block"
            >
              <h3 className="font-semibold text-gray-900 mb-1">{t.title}</h3>
              <p className="text-sm text-gray-500">{t.desc}</p>
            </a>
          ))}
        </div>
      </div>

      {user && sessions.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Sessions</h2>
          <div className="bg-white rounded-lg border divide-y">
            {sessions.slice(0, 5).map((session) => (
              <div key={session.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">
                    {session.template?.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) || 'Mock Session'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {session.difficulty} &middot;{' '}
                    {new Date(session.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    session.status === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : session.status === 'active'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {session.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
