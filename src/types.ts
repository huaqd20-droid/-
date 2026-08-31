export type UserRole = "host" | "viewer";

export interface Participant {
  socketId: string;
  role: UserRole;
  nickname: string;
  avatar: string;
  joinedAt: number;
}

export interface StreamMetadata {
  screenShare: boolean;
  camera: boolean;
  mic: boolean;
  audioShare: boolean;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  type: "chat" | "topic" | "emotion" | "system";
}

export interface SubtitleItem {
  id: string;
  sender: string;
  text: string;
  isFinal: boolean;
  timestamp: number;
  translation?: string;
}

export interface EmotionAnalysisResult {
  primaryMood: string;
  emoji: string;
  happinessScore: number;
  romanticAtmosphere: string;
  coupleTips: string;
  expressionDetails?: string;
}

export interface ContentRecommendation {
  title: string;
  category: string;
  tag: string;
  rating: string;
  synopsis: string;
  coupleReason: string;
  matchPercentage: number;
  recommendedDrinkOrSnack?: string;
}

export interface CoupleTopic {
  id: string;
  type: string;
  question: string;
  optionA?: string;
  optionB?: string;
  hint: string;
  loveBonus?: string;
}

export interface SessionMemorySummary {
  title: string;
  diaryText: string;
  sweetKeywords: string[];
  milestoneAward: string;
  nextDateSuggestion: string;
}

export interface AudioVolumes {
  micVolume: number; // 0 to 1.5
  screenVolume: number; // 0 to 1.5
  peerVolume: number; // 0 to 1.5
  isMuted: boolean;
}
