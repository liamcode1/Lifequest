import {
  AppState,
  Badge,
  CheckIn,
  CoachRecommendation,
  Pillar,
  PhotoPost,
  Quest,
} from "./types";
import { createBadges, getWeeklyStats, pillars } from "./data";

const todayIso = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 10);

export function xpForNextLevel(level: number) {
  return 400 + level * 180;
}

export function levelProgress(xp: number, level: number) {
  return Math.min(100, Math.round((xp / xpForNextLevel(level)) * 100));
}

export function addQuest(
  state: AppState,
  input: { title: string; pillar: Pillar; xp: number; dueDate: string; notes?: string },
): AppState {
  const quest: Quest = {
    id: `q-${uid()}`,
    title: input.title.trim(),
    pillar: input.pillar,
    xp: input.xp,
    dueDate: input.dueDate,
    status: "open",
    notes: input.notes?.trim(),
    createdAt: todayIso(),
  };
  return { ...state, quests: [quest, ...state.quests] };
}

export function completeQuest(state: AppState, questId: string): AppState {
  const quest = state.quests.find((item) => item.id === questId);
  if (!quest || quest.status === "done") return state;

  const next = awardXp({
    ...state,
    quests: state.quests.map((item) =>
      item.id === questId
        ? { ...item, status: "done" as const, completedAt: todayIso() }
        : item,
    ),
  }, quest.xp);

  return { ...next, badges: updateBadges(next) };
}

export function addCheckIn(
  state: AppState,
  input: { pillar: Pillar; label: string; value: number; note: string; xp: number },
): AppState {
  const checkIn: CheckIn = {
    id: `c-${uid()}`,
    pillar: input.pillar,
    label: input.label.trim(),
    value: input.value,
    note: input.note.trim(),
    date: todayIso(),
    xp: input.xp,
  };
  const next = awardXp({ ...state, checkIns: [checkIn, ...state.checkIns] }, input.xp);
  return { ...next, badges: updateBadges(next) };
}

export function addPhotoPost(
  state: AppState,
  input: {
    questId: string;
    questTitle: string;
    pillar: Pillar;
    imageDataUrl: string;
    caption: string;
  },
): AppState {
  const photo: PhotoPost = {
    id: `p-${uid()}`,
    questId: input.questId,
    questTitle: input.questTitle,
    pillar: input.pillar,
    studentName: state.profile.name,
    imageDataUrl: input.imageDataUrl,
    caption: input.caption.trim() || "Quest proof shared.",
    createdAt: new Date().toISOString(),
    cheers: 0,
  };

  return { ...state, photos: [photo, ...(state.photos ?? [])] };
}

export function cheerPhoto(state: AppState, photoId: string): AppState {
  return {
    ...state,
    photos: (state.photos ?? []).map((photo) =>
      photo.id === photoId ? { ...photo, cheers: photo.cheers + 1 } : photo,
    ),
  };
}

function awardXp(state: AppState, amount: number): AppState {
  let xp = state.profile.xp + amount;
  let level = state.profile.level;
  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
  }

  return {
    ...state,
    profile: {
      ...state.profile,
      xp,
      level,
      streak: getNextStreak(state.profile.lastActiveDate, state.profile.streak),
      lastActiveDate: todayIso(),
    },
  };
}

function getNextStreak(lastActiveDate: string, streak: number) {
  const today = todayIso();
  if (lastActiveDate === today) return streak;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return lastActiveDate === yesterday.toISOString().slice(0, 10) ? streak + 1 : 1;
}

export function updateBadges(state: AppState): Badge[] {
  const base = createBadges();
  const stats = getWeeklyStats(state);
  const brainDone = state.quests.filter(
    (quest) => quest.pillar === "Brain" && quest.status === "done",
  ).length;
  const crewLogs =
    state.checkIns.filter((checkIn) => checkIn.pillar === "Crew").length +
    state.quests.filter((quest) => quest.pillar === "Crew" && quest.status === "done")
      .length;

  return base.map((badge) => {
    const earned =
      badge.id === "first-quest"
        ? state.quests.some((quest) => quest.status === "done")
        : badge.id === "balanced"
          ? pillars.every((pillar) => stats.pillarXp[pillar] > 0)
          : badge.id === "focus"
            ? brainDone >= 3
            : badge.id === "kind"
              ? crewLogs >= 2
              : badge.earned;
    return { ...badge, earned };
  });
}

export function getCoachRecommendations(state: AppState): CoachRecommendation[] {
  const overdueBrain = state.quests.filter(
    (quest) =>
      quest.pillar === "Brain" &&
      quest.status === "open" &&
      quest.dueDate < todayIso(),
  ).length;
  const stats = getWeeklyStats(state);
  const recommendations: CoachRecommendation[] = [];

  if (overdueBrain >= 1) {
    recommendations.push({
      id: "brain-focus",
      pillar: "Brain",
      title: "Try a tiny focus sprint",
      message:
        "There is a learning quest waiting. Ten quiet minutes can make it feel smaller.",
      action: "Start with the first question or first paragraph.",
    });
  }
  if (stats.pillarXp.Mind < 30) {
    recommendations.push({
      id: "mind-reset",
      pillar: "Mind",
      title: "Add a calm check-in",
      message: "A quick sleep, mood, or breathing note helps grown-ups spot patterns.",
      action: "Log one gentle Mind moment today.",
    });
  }
  if (stats.pillarXp.Body < 35) {
    recommendations.push({
      id: "body-move",
      pillar: "Body",
      title: "Easy movement XP",
      message: "A short walk, stretch, or play break counts. It does not need to be big.",
      action: "Pick a five minute movement quest.",
    });
  }
  if (stats.pillarXp.Crew < 30) {
    recommendations.push({
      id: "crew-kind",
      pillar: "Crew",
      title: "Small crew win",
      message: "A helpful job or kind message is a simple way to build belonging.",
      action: "Choose one low-pressure kindness task.",
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      id: "all-balanced",
      pillar: "All",
      title: "Balanced week in progress",
      message: "Every pillar has some XP this week. Keep the next quest small and doable.",
      action: "Choose the quest that feels easiest to start.",
    });
  }

  return recommendations.slice(0, 3);
}

export function pillarCompletion(state: AppState, pillar: Pillar) {
  const items = state.quests.filter((quest) => quest.pillar === pillar);
  if (items.length === 0) return 0;
  return Math.round(
    (items.filter((quest) => quest.status === "done").length / items.length) * 100,
  );
}
