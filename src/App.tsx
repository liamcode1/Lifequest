import {
  Award,
  BarChart3,
  BookOpen,
  Camera,
  CalendarCheck,
  Check,
  ChevronRight,
  Dumbbell,
  Flame,
  HeartHandshake,
  Home,
  Leaf,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
} from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { createSampleState, getWeeklyStats, pillarMeta, pillars, STORAGE_KEY } from "./data";
import {
  addCheckIn,
  addPhotoPost,
  addQuest,
  cheerPhoto,
  completeQuest,
  getCoachRecommendations,
  levelProgress,
  pillarCompletion,
  xpForNextLevel,
} from "./logic";
import { AppState, Pillar, Quest } from "./types";

type View = "Home" | Pillar | "Photo Feed" | "Parent View";

const views: View[] = [
  "Home",
  "Brain",
  "Mind",
  "Body",
  "Crew",
  "Photo Feed",
  "Parent View",
];
const iconMap = {
  Home,
  Brain: BookOpen,
  Mind: Leaf,
  Body: Dumbbell,
  Crew: Users,
  "Photo Feed": Camera,
  "Parent View": BarChart3,
  Sparkles,
  Trophy,
  Target,
  HeartHandshake,
};

export function App() {
  const [view, setView] = useState<View>("Home");
  const [state, setState] = useState<AppState>(() => loadState());
  const [questForm, setQuestForm] = useState({
    title: "",
    pillar: "Brain" as Pillar,
    xp: 40,
  });
  const [checkForm, setCheckForm] = useState({
    label: "",
    pillar: "Mind" as Pillar,
    value: 4,
    note: "",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const stats = useMemo(() => getWeeklyStats(state), [state]);
  const coach = useMemo(() => getCoachRecommendations(state), [state]);
  const today = new Date().toISOString().slice(0, 10);
  const todaysQuests = state.quests
    .filter((quest) => quest.status === "open")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  function handleQuestSubmit(event: FormEvent) {
    event.preventDefault();
    if (!questForm.title.trim()) return;
    setState((current) =>
      addQuest(current, {
        ...questForm,
        dueDate: today,
        notes: "Created from quick add.",
      }),
    );
    setQuestForm({ title: "", pillar: questForm.pillar, xp: 40 });
  }

  function handleCheckSubmit(event: FormEvent) {
    event.preventDefault();
    if (!checkForm.label.trim()) return;
    setState((current) =>
      addCheckIn(current, {
        ...checkForm,
        xp: checkForm.pillar === "Mind" ? 25 : 30,
      }),
    );
    setCheckForm({ label: "", pillar: checkForm.pillar, value: 4, note: "" });
  }

  function resetDemo() {
    setState(createSampleState());
    setView("Home");
  }

  function handlePhotoUpload(quest: Quest, file: File) {
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      const imageDataUrl = String(reader.result);
      setState((current) =>
        addPhotoPost(current, {
          questId: quest.id,
          questTitle: quest.title,
          pillar: quest.pillar,
          imageDataUrl,
          caption: `${quest.title} is done.`,
        }),
      );
      setView("Photo Feed");
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">LQ</div>
          <div>
            <h1>LifeQuest</h1>
            <p>Primary tracker</p>
          </div>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          {views.map((item) => {
            const Icon = iconMap[item];
            return (
              <button
                key={item}
                className={view === item ? "nav-item active" : "nav-item"}
                onClick={() => setView(item)}
              >
                <Icon size={19} />
                <span>{item}</span>
              </button>
            );
          })}
        </nav>
        <div className="profile-chip">
          <div className="avatar">{state.profile.avatar}</div>
          <div>
            <strong>{state.profile.name}</strong>
            <span>{state.profile.grade} • Level {state.profile.level}</span>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">Today’s adventure</p>
            <h2>{view === "Home" ? `Ready, ${state.profile.name}?` : view}</h2>
          </div>
          <div className="top-actions">
            <button className="icon-button" onClick={resetDemo} title="Reset demo data">
              <RotateCcw size={18} />
            </button>
          </div>
        </header>

        {view === "Home" && (
          <HomeBoard
            state={state}
            stats={stats}
            coach={coach}
            quests={todaysQuests}
            onComplete={(id) => setState((current) => completeQuest(current, id))}
            onPhotoUpload={handlePhotoUpload}
            questForm={questForm}
            setQuestForm={setQuestForm}
            onQuestSubmit={handleQuestSubmit}
          />
        )}

        {pillars.includes(view as Pillar) && (
          <PillarView
            pillar={view as Pillar}
            state={state}
            checkForm={checkForm}
            setCheckForm={setCheckForm}
            onCheckSubmit={handleCheckSubmit}
            onComplete={(id) => setState((current) => completeQuest(current, id))}
            onPhotoUpload={handlePhotoUpload}
          />
        )}

        {view === "Photo Feed" && (
          <PhotoFeed
            state={state}
            onCheer={(id) => setState((current) => cheerPhoto(current, id))}
          />
        )}

        {view === "Parent View" && (
          <ParentView
            state={state}
            stats={stats}
            coach={coach}
            resetDemo={resetDemo}
          />
        )}
      </main>
    </div>
  );
}

function HomeBoard({
  state,
  stats,
  coach,
  quests,
  onComplete,
  onPhotoUpload,
  questForm,
  setQuestForm,
  onQuestSubmit,
}: {
  state: AppState;
  stats: ReturnType<typeof getWeeklyStats>;
  coach: ReturnType<typeof getCoachRecommendations>;
  quests: AppState["quests"];
  onComplete: (id: string) => void;
  onPhotoUpload: (quest: Quest, file: File) => void;
  questForm: { title: string; pillar: Pillar; xp: number };
  setQuestForm: (value: { title: string; pillar: Pillar; xp: number }) => void;
  onQuestSubmit: (event: FormEvent) => void;
}) {
  return (
    <div className="content-grid">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Level {state.profile.level}</p>
          <h3>{state.profile.xp} XP collected</h3>
          <p>
            {xpForNextLevel(state.profile.level) - state.profile.xp} XP until the next
            level. Balanced progress can unlock extra badges.
          </p>
        </div>
        <div className="level-ring" style={{ "--progress": `${levelProgress(state.profile.xp, state.profile.level)}%` } as React.CSSProperties}>
          <span>{levelProgress(state.profile.xp, state.profile.level)}%</span>
        </div>
      </section>

      <section className="metric-row">
        <Metric icon={Flame} label="Streak" value={`${state.profile.streak} days`} />
        <Metric icon={CalendarCheck} label="Weekly quests" value={String(stats.completedQuests)} />
        <Metric icon={Award} label="Weekly XP" value={String(stats.xpEarned)} />
      </section>

      <section className="panel quest-panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow">Quest board</p>
            <h3>Open quests</h3>
          </div>
          <span className="soft-pill">{quests.length} ready</span>
        </div>
        <div className="quest-list">
          {quests.map((quest) => (
            <QuestTile
              key={quest.id}
              quest={quest}
              photos={(state.photos ?? []).filter((photo) => photo.questId === quest.id).length}
              onComplete={onComplete}
              onPhotoUpload={onPhotoUpload}
            />
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow">Quick add</p>
            <h3>New quest</h3>
          </div>
          <Plus size={20} />
        </div>
        <form className="stack-form" onSubmit={onQuestSubmit}>
          <input
            value={questForm.title}
            onChange={(event) => setQuestForm({ ...questForm, title: event.target.value })}
            placeholder="Quest title"
            aria-label="Quest title"
          />
          <div className="form-row">
            <select
              value={questForm.pillar}
              onChange={(event) =>
                setQuestForm({ ...questForm, pillar: event.target.value as Pillar })
              }
              aria-label="Pillar"
            >
              {pillars.map((pillar) => (
                <option key={pillar}>{pillar}</option>
              ))}
            </select>
            <input
              type="number"
              min={10}
              max={100}
              step={5}
              value={questForm.xp}
              onChange={(event) =>
                setQuestForm({ ...questForm, xp: Number(event.target.value) })
              }
              aria-label="XP"
            />
          </div>
          <button className="primary-button" type="submit">
            <Plus size={18} />
            Add quest
          </button>
        </form>
      </section>

      <CoachPanel coach={coach} />
      <PhotoPreview state={state} />
      <PillarBalance state={state} stats={stats} />
      <BadgePanel state={state} />
    </div>
  );
}

function PillarView({
  pillar,
  state,
  checkForm,
  setCheckForm,
  onCheckSubmit,
  onComplete,
  onPhotoUpload,
}: {
  pillar: Pillar;
  state: AppState;
  checkForm: { label: string; pillar: Pillar; value: number; note: string };
  setCheckForm: (value: { label: string; pillar: Pillar; value: number; note: string }) => void;
  onCheckSubmit: (event: FormEvent) => void;
  onComplete: (id: string) => void;
  onPhotoUpload: (quest: Quest, file: File) => void;
}) {
  const meta = pillarMeta[pillar];
  const Icon = iconMap[pillar];
  const quests = state.quests.filter((quest) => quest.pillar === pillar);
  const checkIns = state.checkIns.filter((checkIn) => checkIn.pillar === pillar);

  return (
    <div className="pillar-layout">
      <section className="pillar-hero" style={{ background: meta.tint }}>
        <div className="pillar-icon" style={{ color: meta.color }}>
          <Icon size={34} />
        </div>
        <div>
          <p className="eyebrow">{pillar} pillar</p>
          <h3>{meta.description}</h3>
          <div className="progress-track">
            <span style={{ width: `${pillarCompletion(state, pillar)}%`, background: meta.color }} />
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <h3>{pillar} quests</h3>
          <span className="soft-pill">{quests.length} total</span>
        </div>
        <div className="quest-list">
          {quests.map((quest) => (
            <QuestTile
              key={quest.id}
              quest={quest}
              photos={(state.photos ?? []).filter((photo) => photo.questId === quest.id).length}
              onComplete={onComplete}
              onPhotoUpload={onPhotoUpload}
            />
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <h3>Log activity</h3>
          <Star size={20} />
        </div>
        <form
          className="stack-form"
          onSubmit={(event) => {
            setCheckForm({ ...checkForm, pillar });
            onCheckSubmit(event);
          }}
        >
          <input
            value={checkForm.pillar === pillar ? checkForm.label : ""}
            onChange={(event) =>
              setCheckForm({ ...checkForm, pillar, label: event.target.value })
            }
            placeholder={placeholderFor(pillar)}
            aria-label={`${pillar} activity`}
          />
          <input
            value={checkForm.pillar === pillar ? checkForm.note : ""}
            onChange={(event) =>
              setCheckForm({ ...checkForm, pillar, note: event.target.value })
            }
            placeholder="Short note"
            aria-label="Activity note"
          />
          <label className="range-label">
            <span>How did it feel?</span>
            <input
              type="range"
              min={1}
              max={5}
              value={checkForm.pillar === pillar ? checkForm.value : 4}
              onChange={(event) =>
                setCheckForm({ ...checkForm, pillar, value: Number(event.target.value) })
              }
            />
          </label>
          <button className="primary-button" type="submit">
            <Check size={18} />
            Log check-in
          </button>
        </form>
      </section>

      <section className="panel wide">
        <div className="panel-title">
          <h3>Recent notes</h3>
          <span className="soft-pill">{checkIns.length} logs</span>
        </div>
        <div className="note-grid">
          {checkIns.map((item) => (
            <article className="note-card" key={item.id}>
              <strong>{item.label}</strong>
              <span>{item.date} • {item.value}/5</span>
              <p>{item.note || "No note added."}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function ParentView({
  state,
  stats,
  coach,
  resetDemo,
}: {
  state: AppState;
  stats: ReturnType<typeof getWeeklyStats>;
  coach: ReturnType<typeof getCoachRecommendations>;
  resetDemo: () => void;
}) {
  return (
    <div className="grown-grid">
      <section className="panel summary-panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow">Weekly summary</p>
            <h3>{state.profile.name}'s progress</h3>
          </div>
          <button className="secondary-button" onClick={resetDemo}>
            <RotateCcw size={17} />
            Reset demo
          </button>
        </div>
        <div className="summary-stats">
          <Metric icon={CalendarCheck} label="Completed" value={`${stats.completedQuests} quests`} />
          <Metric icon={Star} label="Check-ins" value={String(stats.checkIns)} />
          <Metric icon={Award} label="XP earned" value={String(stats.xpEarned)} />
          <Metric icon={Trophy} label="Balance days" value={String(stats.balancedDays)} />
        </div>
      </section>
      <PillarBalance state={state} stats={stats} />
      <CoachPanel coach={coach} parent />
      <PhotoPreview state={state} />
      <section className="panel wide">
        <div className="panel-title">
          <h3>Selected notes</h3>
          <span className="soft-pill">Supportive snapshots</span>
        </div>
        <div className="note-grid">
          {state.checkIns.slice(0, 6).map((item) => (
            <article className="note-card" key={item.id}>
              <strong>{item.pillar}: {item.label}</strong>
              <span>{item.date} • {item.value}/5</span>
              <p>{item.note || "No note added."}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function PhotoFeed({
  state,
  onCheer,
}: {
  state: AppState;
  onCheer: (id: string) => void;
}) {
  return (
    <div className="feed-layout">
      <section className="feed-hero">
        <div>
          <p className="eyebrow">Shared proof</p>
          <h3>Quest Photo Feed</h3>
          <p>
            Completed quest photos appear here so classmates, family, and teachers can
            celebrate effort in one place.
          </p>
        </div>
        <Camera size={54} />
      </section>

      {(state.photos ?? []).length === 0 ? (
        <section className="panel empty-feed">
          <Camera size={34} />
          <h3>No photos yet</h3>
          <p>Complete a quest, then upload a photo from the quest tile.</p>
        </section>
      ) : (
        <section className="photo-feed">
          {(state.photos ?? []).map((photo) => (
            <article className="photo-card" key={photo.id}>
              <img src={photo.imageDataUrl} alt={`Quest proof for ${photo.questTitle}`} />
              <div className="photo-card-body">
                <div>
                  <span className="soft-pill">{photo.pillar}</span>
                  <strong>{photo.questTitle}</strong>
                </div>
                <p>{photo.caption}</p>
                <div className="photo-meta">
                  <span>{photo.studentName} • {formatDate(photo.createdAt)}</span>
                  <button className="secondary-button" onClick={() => onCheer(photo.id)}>
                    <Sparkles size={16} />
                    {photo.cheers} cheers
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

function PhotoPreview({ state }: { state: AppState }) {
  const recent = (state.photos ?? []).slice(0, 3);

  return (
    <section className="panel photo-preview-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Shared photos</p>
          <h3>Latest proof</h3>
        </div>
        <Camera size={21} />
      </div>
      {recent.length === 0 ? (
        <p className="empty-copy">Upload a photo from a completed quest to start the feed.</p>
      ) : (
        <div className="mini-photo-grid">
          {recent.map((photo) => (
            <article className="mini-photo-card" key={photo.id}>
              <img src={photo.imageDataUrl} alt={`Quest proof for ${photo.questTitle}`} />
              <strong>{photo.questTitle}</strong>
              <span>{photo.studentName} • {photo.cheers} cheers</span>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function QuestTile({
  quest,
  photos,
  onComplete,
  onPhotoUpload,
}: {
  quest: AppState["quests"][number];
  photos: number;
  onComplete: (id: string) => void;
  onPhotoUpload: (quest: Quest, file: File) => void;
}) {
  const meta = pillarMeta[quest.pillar];
  function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onPhotoUpload(quest, file);
    event.target.value = "";
  }

  return (
    <article className={quest.status === "done" ? "quest-tile done" : "quest-tile"}>
      <div className="quest-main">
        <span className="pillar-dot" style={{ background: meta.color }} />
        <div>
          <strong>{quest.title}</strong>
          <span>{quest.pillar} • Due {quest.dueDate} • {quest.xp} XP</span>
          {quest.notes && <p>{quest.notes}</p>}
        </div>
      </div>
      {quest.status === "open" ? (
        <button className="complete-button" onClick={() => onComplete(quest.id)} title="Complete quest">
          <Check size={18} />
        </button>
      ) : (
        <div className="quest-actions">
          <span className="done-pill">Done</span>
          <label className="upload-button">
            <Camera size={17} />
            <span>{photos > 0 ? `${photos} photos` : "Add photo"}</span>
            <input type="file" accept="image/*" onChange={handleUpload} />
          </label>
        </div>
      )}
    </article>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Star; label: string; value: string }) {
  return (
    <article className="metric-card">
      <Icon size={21} />
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function CoachPanel({
  coach,
  parent = false,
}: {
  coach: ReturnType<typeof getCoachRecommendations>;
  parent?: boolean;
}) {
  return (
    <section className="panel coach-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Quest coach</p>
          <h3>{parent ? "Recommendations" : "Helpful hints"}</h3>
        </div>
        <Sparkles size={21} />
      </div>
      <div className="coach-list">
        {coach.map((item) => (
          <article key={item.id} className="coach-card">
            <span>{item.pillar}</span>
            <strong>{item.title}</strong>
            <p>{item.message}</p>
            <em>{item.action}</em>
          </article>
        ))}
      </div>
    </section>
  );
}

function PillarBalance({
  state,
  stats,
}: {
  state: AppState;
  stats: ReturnType<typeof getWeeklyStats>;
}) {
  return (
    <section className="panel balance-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Balance</p>
          <h3>Four pillars</h3>
        </div>
        <ChevronRight size={20} />
      </div>
      <div className="pillar-bars">
        {pillars.map((pillar) => {
          const meta = pillarMeta[pillar];
          const weekly = Math.min(100, Math.round((stats.pillarXp[pillar] / 120) * 100));
          return (
            <div className="pillar-bar" key={pillar}>
              <div>
                <strong>{pillar}</strong>
                <span>{stats.pillarXp[pillar]} XP this week</span>
              </div>
              <div className="progress-track">
                <span style={{ width: `${weekly}%`, background: meta.color }} />
              </div>
              <small>{pillarCompletion(state, pillar)}% quests complete</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function BadgePanel({ state }: { state: AppState }) {
  return (
    <section className="panel badge-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Rewards</p>
          <h3>Badges</h3>
        </div>
        <Trophy size={21} />
      </div>
      <div className="badge-grid">
        {state.badges.map((badge) => {
          const Icon = iconMap[badge.icon as keyof typeof iconMap] ?? Trophy;
          return (
            <article className={badge.earned ? "badge-card earned" : "badge-card"} key={badge.id}>
              <Icon size={22} />
              <strong>{badge.title}</strong>
              <span>{badge.description}</span>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function placeholderFor(pillar: Pillar) {
  return {
    Brain: "Reading, homework, focus block",
    Mind: "Mood, sleep, calm time",
    Body: "Sport, play, walk, stretch",
    Crew: "Friendship, family, kindness",
  }[pillar];
}

function loadState(): AppState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return createSampleState();
    const parsed = JSON.parse(stored) as Partial<AppState>;
    const sample = createSampleState();
    return {
      ...sample,
      ...parsed,
      photos: parsed.photos ?? [],
      badges: parsed.badges ?? sample.badges,
      checkIns: parsed.checkIns ?? sample.checkIns,
      quests: parsed.quests ?? sample.quests,
      profile: parsed.profile ?? sample.profile,
    };
  } catch {
    return createSampleState();
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}
