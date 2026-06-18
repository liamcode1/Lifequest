export type Pillar = "Brain" | "Mind" | "Body" | "Crew";

export interface StudentProfile {
  name: string;
  grade: string;
  avatar: string;
  level: number;
  xp: number;
  streak: number;
  lastActiveDate: string;
}

export interface Quest {
  id: string;
  title: string;
  pillar: Pillar;
  xp: number;
  dueDate: string;
  status: "open" | "done";
  notes?: string;
  createdAt: string;
  completedAt?: string;
}

export interface CheckIn {
  id: string;
  pillar: Pillar;
  label: string;
  value: number;
  note: string;
  date: string;
  xp: number;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  earned: boolean;
}

export interface PhotoPost {
  id: string;
  questId: string;
  questTitle: string;
  pillar: Pillar;
  studentName: string;
  imageDataUrl: string;
  caption: string;
  createdAt: string;
  cheers: number;
}

export interface CoachRecommendation {
  id: string;
  pillar: Pillar | "All";
  title: string;
  message: string;
  action: string;
}

export interface WeeklyStats {
  completedQuests: number;
  checkIns: number;
  xpEarned: number;
  balancedDays: number;
  pillarXp: Record<Pillar, number>;
}

export interface AppState {
  profile: StudentProfile;
  quests: Quest[];
  checkIns: CheckIn[];
  photos: PhotoPost[];
  badges: Badge[];
}
