export interface StylePreferences {
  formality: string;
  vocabulary_level: string;
  preferred_phrases: string[];
  domain_keywords: string[];
  response_length: string;
}

export interface User {
  id: string;
  name: string;
  native_language: string;
  english_level: string;
  role: string | null;
  company: string | null;
  style_preferences: StylePreferences | null;
  created_at: string;
  updated_at: string;
}

export interface AgendaItem {
  topic: string;
  duration?: number;
  notes?: string;
}

export interface ParticipantInfo {
  name: string;
  role?: string;
  style?: string;
}

export interface Meeting {
  id: string;
  user_id: string;
  title: string;
  meeting_type: string | null;
  agenda: AgendaItem[] | null;
  participants: ParticipantInfo[] | null;
  context: string | null;
  scheduled_at: string | null;
  created_at: string;
}

export interface MockSession {
  id: string;
  meeting_id: string | null;
  user_id: string;
  template: string | null;
  difficulty: string;
  status: string;
  ai_participants: ParticipantInfo[] | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
}

export interface Template {
  key: string;
  name: string;
  description: string;
  default_participants: ParticipantInfo[];
  typical_topics: string[];
}

export interface ChatMessage {
  id?: string;
  participant: string;
  content: string;
  is_question: boolean;
  target: string | null;
  timestamp: string;
  type: 'participant' | 'user' | 'system';
}

export interface ResponseSuggestion {
  text: string;
  style: string;
  confidence?: number;
}

export interface WSMessage {
  type: string;
  participant?: string;
  content?: string;
  is_question?: boolean;
  target?: string | null;
  timestamp?: string;
  suggestions?: ResponseSuggestion[];
  status?: string;
}
