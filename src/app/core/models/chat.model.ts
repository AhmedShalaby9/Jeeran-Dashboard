// MODEL — chat sessions and messages

export interface ChatUser {
  id:           number;
  name:         string;
  phone:        string;
  email:        string;
  subscription: ChatSubscription | null;
}

export interface ChatSubscription {
  id:         number;
  user_id:    number;
  package_id: number;
  start_date: string;
  end_date:   string;
  status:     string;
}

export interface ChatSession {
  id:         number;
  user_id:    number;
  title:      string;
  created_at: string;
  updated_at: string;
  user:       ChatUser;
}

export interface ChatMessage {
  id:               number;
  session_id:       number;
  role:             'user' | 'assistant' | 'tool';
  content:          string | null;
  reasoning_content:string | null;
  tool_calls:       unknown | null;
  tool_call_id:     string | null;
  references:       ChatReferences | null;
  tokens_in:        number | null;
  tokens_out:       number | null;
  created_at:       string;
  updated_at:       string;
}

// ── AI chat references — structured data the assistant read while answering,
// attached to the final assistant message. Same shape the app renders cards from.

export interface ChatRefNamed {
  name_ar?: string | null;
  name_en?: string | null;
}

export interface ChatRefProperty {
  id?:        number;
  title_ar?:  string | null;
  title_en?:  string | null;
  price?:     number | string | null;
  images?:    string[] | null;
  compound?:  ChatRefNamed | null;
  project?:   ChatRefNamed | null; // legacy key, same meaning as compound
}

export interface ChatRefProject extends ChatRefNamed {
  id?:          number;
  main_image?:  string | null;
  developer?:   ChatRefNamed | null;
}

export interface ChatRefNews {
  id?:        number;
  title_ar?:  string | null;
  title_en?:  string | null;
}

export interface ChatRefFact {
  label: string;
  value: string;
}

export interface ChatRefPlan {
  property:    ChatRefProperty;
  plan:        Record<string, unknown>;
  plans_count?: number;
}

export interface ChatRefAction {
  action:       'follow' | 'unfollow' | 'save' | 'unsave';
  changed:      boolean;
  entity_type:  'compound' | 'developer' | 'property';
  entity_id:    number;
  name_ar?:     string | null;
  name_en?:     string | null;
}

export interface ChatRefQuestion {
  question: string;
  options:  string[];
}

export interface ChatRefListing {
  draft?:            Record<string, unknown>;
  compound?:         ChatRefNamed | null;
  unknown_compound?: boolean;
  missing?:          string[];
  complete?:         boolean;
  question?:         string | null;
}

export interface ChatRefNoMatch {
  filters: Record<string, unknown>;
  names?:  Record<string, string>;
  text?:   string;
}

export interface ChatReferences {
  properties?: ChatRefProperty[];
  projects?:   ChatRefProject[];
  news?:       ChatRefNews[];
  facts?:      ChatRefFact[];
  plans?:      ChatRefPlan[];
  actions?:    ChatRefAction[];
  questions?:  ChatRefQuestion[];
  listing?:    ChatRefListing | null;
  no_match?:   ChatRefNoMatch | null;
}

export interface Pagination {
  page:   number;
  limit:  number;
  total:  number;
  pages:  number;
  sort:   string;
  order:  string;
}

export interface ChatSessionsResponse {
  success:    boolean;
  pagination: Pagination;
  data:       ChatSession[];
}

export interface ChatMessagesResponse {
  success:    boolean;
  pagination: Pagination;
  data:       ChatMessage[];
}
