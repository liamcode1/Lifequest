import { AppState, Badge, CheckIn, Pillar, Quest, WeeklyStats } from "./types";

export const STORAGE_KEY = "lifequest:v1";

export const pillars: Pillar[] = ["Brain", "Mind", "Body", "Crew"];

export const pillarMeta: Record<
  Pillar,
  { color: string; tint: string; icon: string; description: string }
> = {
  Brain: {
    color: "#2f9ee8",
    tint: "#e8f6ff",
    icon: "BookOpen",
    description: "Learning, homework, projects, and focus habits",
  },
  Mind: {
    color: "#55b86f",
    tint: "#ecf9ef",
    icon: "Leaf",
    description: "Mood, sleep, calm time, energy, and confidence",
  },
  Body: {
    color: "#ff7b61",
    tint: "#fff0eb",
    icon: "Dumbbell",
    description: "Movement, sport, outdoor play, stretching, and strength",
  },
  Crew: {
    color: "#8b78df",
    tint: "#f2efff",
    icon: "Users",
    description: "Friends, family time, clubs, teamwork, and kindness",
  },
};

const today = new Date();
const iso = (offset = 0) => {
  const date = new Date(today);
  date.setDate(today.getDate() + offset);
  return date.toISOString().slice(0, 10);
};

export const createSampleState = (): AppState => ({
  profile: {
    name: "Mia",
    grade: "Year 4",
    avatar: "M",
    level: 3,
    xp: 680,
    streak: 5,
    lastActiveDate: iso(0),
  },
  quests: [
    {
      id: "q-reading",
      title: "Read for 15 minutes",
      pillar: "Brain",
      xp: 45,
      dueDate: iso(0),
      status: "open",
      notes: "Pick any chapter book or comic.",
      createdAt: iso(-2),
    },
    {
      id: "q-maths",
      title: "Finish maths homework",
      pillar: "Brain",
      xp: 60,
      dueDate: iso(-1),
      status: "open",
      notes: "Try a 10 minute focus sprint first.",
      createdAt: iso(-3),
    },
    {
      id: "q-calm",
      title: "Two minute breathing reset",
      pillar: "Mind",
      xp: 30,
      dueDate: iso(0),
      status: "open",
      notes: "Slow breaths before bed.",
      createdAt: iso(-1),
    },
    {
      id: "q-play",
      title: "Outdoor play after school",
      pillar: "Body",
      xp: 40,
      dueDate: iso(0),
      status: "open",
      notes: "Scooter, ball game, walk, or playground.",
      createdAt: iso(-1),
    },
    {
      id: "q-kindness",
      title: "Do one helpful crew task",
      pillar: "Crew",
      xp: 35,
      dueDate: iso(1),
      status: "open",
      notes: "Help at home or include someone at school.",
      createdAt: iso(0),
    },
    {
      id: "q-project",
      title: "Plan science poster",
      pillar: "Brain",
      xp: 55,
      dueDate: iso(-2),
      status: "done",
      notes: "Chose volcano layers.",
      createdAt: iso(-5),
      completedAt: iso(-1),
    },
  ],
  checkIns: [
    {
      id: "c-sleep",
      pillar: "Mind",
      label: "Sleep",
      value: 4,
      note: "Felt rested.",
      date: iso(-1),
      xp: 20,
    },
    {
      id: "c-sport",
      pillar: "Body",
      label: "Netball practice",
      value: 5,
      note: "Tried a new drill.",
      date: iso(-2),
      xp: 35,
    },
    {
      id: "c-family",
      pillar: "Crew",
      label: "Family dinner",
      value: 4,
      note: "Shared a funny school story.",
      date: iso(-3),
      xp: 25,
    },
  ],
  photos: [],
  badges: createBadges(),
});

export function createBadges(): Badge[] {
  return [
    {
      id: "first-quest",
      title: "Quest Starter",
      description: "Complete any quest.",
      icon: "Sparkles",
      earned: true,
    },
    {
      id: "balanced",
      title: "Four Pillar Hero",
      description: "Earn XP in every pillar this week.",
      icon: "Trophy",
      earned: false,
    },
    {
      id: "focus",
      title: "Focus Finder",
      description: "Complete three Brain quests.",
      icon: "Target",
      earned: false,
    },
    {
      id: "kind",
      title: "Kindness Crew",
      description: "Log two Crew activities.",
      icon: "HeartHandshake",
      earned: false,
    },
  ];
}

export function getWeeklyStats(state: AppState): WeeklyStats {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const pillarXp = pillars.reduce(
    (acc, pillar) => ({ ...acc, [pillar]: 0 }),
    {} as Record<Pillar, number>,
  );

  const recentDone = state.quests.filter(
    (quest) => quest.status === "done" && isRecent(quest.completedAt, weekAgo),
  );
  const recentCheckIns = state.checkIns.filter((checkIn) =>
    isRecent(checkIn.date, weekAgo),
  );

  recentDone.forEach((quest) => {
    pillarXp[quest.pillar] += quest.xp;
  });
  recentCheckIns.forEach((checkIn) => {
    pillarXp[checkIn.pillar] += checkIn.xp;
  });

  return {
    completedQuests: recentDone.length,
    checkIns: recentCheckIns.length,
    xpEarned:
      recentDone.reduce((sum, quest) => sum + quest.xp, 0) +
      recentCheckIns.reduce((sum, checkIn) => sum + checkIn.xp, 0),
    balancedDays: pillars.every((pillar) => pillarXp[pillar] > 0) ? 1 : 0,
    pillarXp,
  };
}

function isRecent(value: string | undefined, weekAgo: Date) {
  if (!value) return false;
  return new Date(value) >= weekAgo;
}
