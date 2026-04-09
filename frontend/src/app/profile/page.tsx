'use client';

import { useEffect, useState } from 'react';
import { createUser, getUsers, updateUser, updateUserStyle } from '@/lib/api';
import { User } from '@/lib/types';

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [englishLevel, setEnglishLevel] = useState('intermediate');
  const [formality, setFormality] = useState('semi-formal');
  const [vocabLevel, setVocabLevel] = useState('professional');
  const [responseLength, setResponseLength] = useState('medium');
  const [domainKeywords, setDomainKeywords] = useState('');
  const [preferredPhrases, setPreferredPhrases] = useState('');

  useEffect(() => {
    getUsers()
      .then((users) => {
        const list = users as User[];
        if (list.length > 0) {
          const u = list[0];
          setUser(u);
          setName(u.name);
          setRole(u.role || '');
          setCompany(u.company || '');
          setEnglishLevel(u.english_level);
          const style = u.style_preferences;
          if (style) {
            setFormality(style.formality || 'semi-formal');
            setVocabLevel(style.vocabulary_level || 'professional');
            setResponseLength(style.response_length || 'medium');
            setDomainKeywords((style.domain_keywords || []).join(', '));
            setPreferredPhrases((style.preferred_phrases || []).join(', '));
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const styleData = {
        style_preferences: {
          formality,
          vocabulary_level: vocabLevel,
          response_length: responseLength,
          domain_keywords: domainKeywords.split(',').map((s) => s.trim()).filter(Boolean),
          preferred_phrases: preferredPhrases.split(',').map((s) => s.trim()).filter(Boolean),
        },
      };

      if (user) {
        await updateUser(user.id, { name, role, company, english_level: englishLevel });
        await updateUserStyle(user.id, styleData);
        setMessage('Profile updated successfully!');
      } else {
        const newUser = (await createUser({
          name,
          role,
          company,
          english_level: englishLevel,
          ...styleData,
        })) as User;
        setUser(newUser);
        setMessage('Profile created successfully!');
      }
    } catch {
      setMessage('Error saving profile. Is the backend running?');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-gray-500">Loading...</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {user ? 'Edit Profile' : 'Create Profile'}
      </h1>

      <div className="bg-white rounded-lg border p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g. IT Manager"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Your company"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">English Level</label>
            <select
              value={englishLevel}
              onChange={(e) => setEnglishLevel(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>

        <hr />
        <h2 className="text-lg font-semibold text-gray-900">Communication Style</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Formality</label>
            <select
              value={formality}
              onChange={(e) => setFormality(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="formal">Formal</option>
              <option value="semi-formal">Semi-formal</option>
              <option value="casual">Casual</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vocabulary</label>
            <select
              value={vocabLevel}
              onChange={(e) => setVocabLevel(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="simple">Simple</option>
              <option value="professional">Professional</option>
              <option value="technical">Technical</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Response Length</label>
            <select
              value={responseLength}
              onChange={(e) => setResponseLength(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="long">Long</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Domain Keywords (comma-separated)
          </label>
          <input
            type="text"
            value={domainKeywords}
            onChange={(e) => setDomainKeywords(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="e.g. ERP, SAP, infrastructure, deployment, monitoring"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Preferred Phrases (comma-separated)
          </label>
          <input
            type="text"
            value={preferredPhrases}
            onChange={(e) => setPreferredPhrases(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="e.g. I'd like to add, From my perspective, Let me clarify"
          />
        </div>

        {message && (
          <p className={`text-sm ${message.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>
            {message}
          </p>
        )}

        <button
          onClick={handleSave}
          disabled={saving || !name}
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition font-medium"
        >
          {saving ? 'Saving...' : user ? 'Update Profile' : 'Create Profile'}
        </button>
      </div>
    </div>
  );
}
