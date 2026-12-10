import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Session } from "@supabase/supabase-js";
import type { PDFDocumentProxy } from "pdfjs-dist";
import {
  AppNotification,
  AdminAccess,
  AdminActivationMetrics,
  AdminAudienceStats,
  AdminAuditLog,
  AdminContribution,
  archiveAdminQuizSet,
  AdminQuizPaper,
  AdminQuizSet,
  AdminPaper,
  AdminPaperUpdateInput,
  AdminOverview,
  AdminStudent,
  AdminTeamMember,
  AdminAmbassador,
  AmbassadorDashboard,
  AmbassadorDashboardV2,
  AmbassadorPayoutSummary,
  MaintenanceStatus,
  RimblyBillingStatus,
  LibraryDocumentAccessResult,
  LibraryAccessStatus,
  QuizAttemptReviewItem,
  MistakeReviewItem,
  PromoCodeValidation,
  AdminPromoCode,
  AdminQuizPaperLinks,
  AdminRating,
  AdminRatingsSummary,
  AdminProTrialStats,
  Contribution,
  Battle,
  Course,
  equipProfileCollectible,
  GameProgress,
  DailyChallengeLeader,
  GuestExploreCatalog,
  OpenBattleInvite,
  UniversityBattleActivity,
  Leader,
  Paper,
  Profile,
  PublicQuestion,
  QuizQuestionReviewStatus,
  QuizAttempt,
  QuizSet,
  University,
  ProfileCollectibleId,
  createAdminQuizRevision,
  createContribution,
  createSuggestion,
  getContributions,
  getCourses,
  getAdminQuizDraft,
  getAdminAccess,
  adminGetAudienceStats,
  getAdminActivationMetrics,
  getAdminAuditLogs,
  getAdminContributions,
  getAdminContributionUrl,
  getAdminPapers,
  getAdminQuizPapers,
  getAdminQuizSets,
  getAdminStudents,
  getAdminTeam,
  getAdminUniversities,
  getAdminOverview,
  removeAdminPaperFile,
  recordReviewedQuizActivation,
  getAmbassadorDashboard,
  getAmbassadorDashboardV2,
  applyForAmbassador,
  agreeToAmbassadorTerms,
  getAdminAmbassadors,
  getAmbassadorPayoutSummary,
  saveAmbassadorPayoutAccount,
  recordAmbassadorPayout,
  setAdminAmbassadorStatus,
  getMaintenanceStatus,
  deleteAdminPaper,
  takeOverAdminQuizDraft,
  inviteAdmin,
  publishAdminPaper,
  publishAdminQuiz,
  uploadAdminPaperReplacement,
  updateAdminPaper,
  saveAdminQuizDraft,
  requestAdminQuizReview,
  reviewAdminQuiz,
  saveAdminUniversity,
  setMaintenanceStatus,
  setAdminStudentSuspension,
  updateAdminTeamMember,
  inviteStudentAsAdmin,
  sendAdminBroadcastNotification,
  markNotificationRead,
  getLeaderboard,
  getDailyChallengeLeaderboard,
  getGameProgress,
  getNotifications,
  getPapers,
  getPaperReaderUrl,
  getPastPaperIdByPath,
  requestPastPaperAccess,
  getPastPaperReaderUrl,
  getPastPaperProgress,
  savePastPaperProgress,
  extractAdminQuizQuestions,
  getProfile,
  getPublishedQuizSets,
  getQuizSetQuestions,
  submitQuizSet,
  getBattleOpponents,
  touchPresence,
  createBattle,
  createOpenBattleChallenge,
  getBattles,
  getUniversityBattleActivity,
  getOpenBattleChallenge,
  acceptOpenBattleChallenge,
  respondToBattle,
  cancelBattle,
  getBattleQuestions,
  submitBattle,
  getUniversities,
  getQuizAttempts,
  getGuestExploreCatalog,
  getSavedCourseIds,
  markNotificationsRead,
  saveProfile,
  reviewAdminContribution,
  toggleSavedCourse,
  getMyRimblyBillingStatus,
  getLibraryAccessStatus,
  recordLibraryConversionEvent,
  getQuizAttemptReview,
  getSpeedRunQuestions,
  submitSpeedRun,
  getSpeedRunReview,
  getMyMistakes,
  validatePromoCode,
  reservePromoRedemption,
  redeemPromoCode,
  adminCreatePromoCode,
  adminListPromoCodes,
  adminSetPromoCodeActive,
  getAdminQuizPaperLinks,
  adminLinkQuizToPaper,
  adminUnlinkQuizFromPaper,
  getMyRatingState,
  submitMyRating,
  snoozeMyRatingPrompt,
  adminGetRatingsSummary,
  adminListRatings,
  startMyProTrial,
  getOrCreateDeviceId,
  adminGetProTrialStats,
  useStreakRecoveryToken,
  deleteOwnAccount,
  GiveawayStatus,
  AdminGiveawayClaim,
  GiveawayCampaign,
  getMyGiveawayStatus,
  GiveawayBoardEntry,
  getGiveawayBoard,
  submitGiveawayClaim,
  adminListGiveaways,
  adminCreateGiveawayCampaign,
  adminSetGiveawayActive,
  adminReviewGiveawayClaim,
  adminMarkGiveawayPaid,
} from "./lib/data";
import { supabase, supabaseConfigurationError } from "./lib/supabase";
import { getPlanDailyEquivalent, rimblyProPlans, RimblyPlanId } from "./lib/monetization";

type Route =
  | "welcome"
  | "signup"
  | "login"
  | "forgot-password"
  | "verify-email"
  | "reset-password"
  | "explore"
  | "terms"
  | "privacy"
  | "onboarding"
  | "home"
  | "practice"
  | "course"
  | "paper"
  | "quiz-setup"
  | "quiz"
  | "results"
  | "quiz-history"
  | "mistakes"
  | "battle"
  | "leaderboard"
  | "ambassador"
  | "profile"
  | "settings"
  | "subscription"
  | "contribute"
  | "suggest"
  | "notifications"
  | "admin";

type PaperQuizAvailability = {
  paperId: string;
  status: "loading" | "ready" | "missing" | "error";
  quizId: string | null;
};

const routes: Route[] = [
  "welcome",
  "signup",
  "login",
  "forgot-password",
  "verify-email",
  "reset-password",
  "explore",
  "terms",
  "privacy",
  "onboarding",
  "home",
  "practice",
  "course",
  "paper",
  "quiz-setup",
  "quiz",
  "results",
  "quiz-history",
  "mistakes",
  "battle",
  "leaderboard",
  "ambassador",
  "profile",
  "settings",
  "subscription",
  "contribute",
  "suggest",
  "notifications",
  "admin",
];

const routeFromLocation = (): Route => {
  const queryRoute = new URLSearchParams(window.location.search).get("route");
  if (routes.includes(queryRoute as Route)) return queryRoute as Route;

  const hashRoute = window.location.hash.replace(/^#\/?/, "");
  return routes.includes(hashRoute as Route) ? (hashRoute as Route) : "welcome";
};

const pendingBattleInviteStorageKey = "rimbly-pending-battle-invite";
const pendingReferralCodeStorageKey = "rimbly-pending-referral-code";
const postSignupRouteStorageKey = "rimbly-post-signup-route";

const pendingReferralCodeFromLocation = () => {
  const referralCode = new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase();
  if (referralCode && /^[A-F0-9]{10}$/.test(referralCode)) {
    window.sessionStorage.setItem(pendingReferralCodeStorageKey, referralCode);
    return referralCode;
  }
  return window.sessionStorage.getItem(pendingReferralCodeStorageKey);
};

const routeUrl = (route: Route) => {
  const search = new URLSearchParams({ route });
  const pendingBattleId = window.sessionStorage.getItem(pendingBattleInviteStorageKey);
  if (pendingBattleId) search.set("challenge", pendingBattleId);
  return `${window.location.origin}/?${search.toString()}`;
};

const pendingBattleInviteFromLocation = () => {
  const challengeId = new URLSearchParams(window.location.search).get("challenge");
  if (challengeId) {
    window.sessionStorage.setItem(pendingBattleInviteStorageKey, challengeId);
    return challengeId;
  }
  return window.sessionStorage.getItem(pendingBattleInviteStorageKey);
};

const adminQuestionPrompt = `Read the attached past-paper PDF and draft faithful multiple-choice questions using only information visible in the source. Do not invent wording, options, answers, or page references. Skip anything unclear rather than guessing.

Return JSON only, with no Markdown fences, using this shape:
{
  "questions": [
    {
      "prompt": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_index": 0,
      "explanation": "Brief explanation only when supported by the source; otherwise an empty string.",
      "source_page": 1,
      "source_note": "Short source reference, or an empty string."
    }
  ]
}

Requirements:
- Include only clearly legible multiple-choice questions, each with 2–6 non-empty options.
- Preserve the original question meaning, symbols, units, and option order.
- Use a zero-based correct_index only when the paper or answer key clearly confirms it; otherwise use null.
- source_page must be the printed/original page number when identifiable, otherwise null.
- Keep explanations and source notes concise. Never infer an answer from outside knowledge.
- Return {"questions": []} if no reliable questions can be extracted.`;

const getErrorMessage = (value: unknown, fallback: string) => {
  if (value instanceof Error) return value.message;
  if (typeof value === "object" && value !== null) {
    const message = (value as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
};

// Rimbly students are in Nigeria; always show times in Africa/Lagos rather
// than the viewer's browser locale or UTC.
const formatLagosDateTime = (value: string) =>
  new Date(value).toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

// "just now", "5m ago", "2h ago", "3d ago" for presence and activity lines.
const formatLastActive = (value: string) => {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

// The fresher of a student's presence stamp and their last recorded
// activity, as an ISO string, or null when neither exists.
const freshestActivityAt = (opponent: {
  last_seen_at: string | null;
  last_active_at: string | null;
}) => {
  const seen = opponent.last_seen_at ? new Date(opponent.last_seen_at).getTime() : 0;
  const active = opponent.last_active_at ? new Date(opponent.last_active_at).getTime() : 0;
  if (!seen && !active) return null;
  return new Date(Math.max(seen, active)).toISOString();
};

const parseAdminRole = (value: string): AdminAccess["role"] | null =>
  value === "super_admin" || value === "admin" || value === "moderator" ? value : null;

const toLocalDateTimeInput = (value: string | null | undefined) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

type IconName =
  | "home"
  | "book"
  | "swords"
  | "leaderboard"
  | "user"
  | "star"
  | "settings"
  | "upload"
  | "bell"
  | "sparkle"
  | "flame"
  | "trending-up"
  | "heart"
  | "target"
  | "moon"
  | "check"
  | "bolt"
  | "diamond"
  | "arrow-right"
  | "arrow-left"
  | "log-out"
  | "chevron-right"
  | "chevron-left"
  | "arrow-down"
  | "close"
  | "file";

const iconShapes: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="m3.5 10 8.5-7 8.5 7" />
      <path d="M5.5 9v11h13V9M9.5 20v-6h5v6" />
    </>
  ),
  book: (
    <>
      <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17H7.5A2.5 2.5 0 0 0 5 21.5z" />
      <path d="M5 4.5v17M9 6h7M9 10h7" />
    </>
  ),
  swords: (
    <>
      <path d="m5 4 14 14M15.5 4 6 13.5M4 5l1-1 3 3-1 1zM16 16l3 3-1 1-3-3z" />
      <path d="m4 20 3-3M17 7l3-3" />
    </>
  ),
  leaderboard: (
    <>
      <path d="M4 20V11h4v9M10 20V5h4v15M16 20V8h4v12M3 20.5h18" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  settings: (
    <>
      <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
      <path d="m19.4 13.5 1.1.9-1.6 2.8-1.4-.5a7.6 7.6 0 0 1-1.7 1l-.2 1.5h-3.2l-.2-1.5a7.6 7.6 0 0 1-1.7-1l-1.4.5-1.6-2.8 1.1-.9a7 7 0 0 1 0-2l-1.1-.9 1.6-2.8 1.4.5a7.6 7.6 0 0 1 1.7-1l.2-1.5h3.2l.2 1.5a7.6 7.6 0 0 1 1.7 1l1.4-.5 1.6 2.8-1.1.9a7 7 0 0 1 0 2Z" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4m-4 4 4-4 4 4" />
      <path d="M5 14v5h14v-5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </>
  ),
  sparkle: (
    <>
      <path d="m12 3 1.6 6.4L20 11l-6.4 1.6L12 19l-1.6-6.4L4 11l6.4-1.6z" />
      <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z" />
    </>
  ),
  flame: <path d="M12 22c4.2 0 7-2.8 7-6.7 0-3.2-2-5.6-4.5-8.3.2 2.5-1 3.7-2 4.2C12.2 7.7 10.1 4.9 8.5 3 8.7 7.8 5 10.2 5 15.1 5 19.2 7.8 22 12 22Z" />,
  "trending-up": (
    <>
      <path d="m4 16 6-6 4 4 6-7" />
      <path d="M14 7h6v6" />
    </>
  ),
  heart: <path d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3Z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  moon: <path d="M19.5 15.5A8 8 0 0 1 8.5 4.5 8.5 8.5 0 1 0 19.5 15.5Z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  bolt: <path d="M13.5 2.5 5 13h6l-.5 8.5L19 11h-6z" />,
  diamond: <path d="m12 3 9 9-9 9-9-9z" />,
  "arrow-right": (
    <>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  "arrow-left": (
    <>
      <path d="M20 12H5" />
      <path d="m11 18-6-6 6-6" />
    </>
  ),
  "log-out": (
    <>
      <path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10" />
      <path d="M13 8l4 4-4 4M8 12h9" />
    </>
  ),
  "chevron-right": <path d="m9 5 7 7-7 7" />,
  "chevron-left": <path d="m15 5-7 7 7 7" />,
  "arrow-down": (
    <>
      <path d="M12 4v15" />
      <path d="m6 13 6 6 6-6" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12M18 6 6 18" />
    </>
  ),
  file: (
    <>
      <path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
      <path d="M14 3.5V8h4M8 12h8M8 16h8" />
    </>
  ),
};

const navItems: { route: Route; label: string; icon: IconName }[] = [
  { route: "home", label: "Home", icon: "home" },
  { route: "practice", label: "Practice", icon: "book" },
  { route: "battle", label: "Battle", icon: "swords" },
  { route: "leaderboard", label: "Leaders", icon: "leaderboard" },
  { route: "profile", label: "Profile", icon: "user" },
];

function Icon({ name }: { name: IconName }) {
  return (
    <span className="rimbly-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {iconShapes[name]}
      </svg>
    </span>
  );
}

function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled = false,
  name,
  value,
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
  name?: string;
  value?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      className={`btn btn-${variant}`}
      type={type}
      onClick={onClick}
      disabled={disabled}
      name={name}
      value={value}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button className="logo" onClick={onClick} aria-label="Rimbly home">
      <span className="logo-mark" aria-hidden="true">
        <img src="/rimbly-icon.png" alt="" />
      </span>
      <span>Rimbly</span>
    </button>
  );
}

function Feedback({ error, clear }: { error: string | null; clear: () => void }) {
  if (!error) return null;
  return (
    <div className="app-feedback" role="alert">
      <span>{error}</span>
      <button type="button" onClick={clear} aria-label="Dismiss message">
        <Icon name="close" />
      </button>
    </div>
  );
}

function EmptyState({
  title,
  text,
  action,
  onAction,
  compact = false,
}: {
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  return (
    <div className={`empty-card${compact ? " compact" : ""}`}>
      <span className="empty-card-icon">⌁</span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && onAction && <Button onClick={onAction}>{action}</Button>}
    </div>
  );
}

function RatingStars({ value, label }: { value: number; label?: string }) {
  const rounded = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className="rating-display" role="img" aria-label={label ?? `${value} out of 5 stars`}>
      {"★".repeat(rounded)}
      <span className="rating-display-empty">{"★".repeat(5 - rounded)}</span>
    </span>
  );
}

function ContributeCta({
  onAction,
  guest = false,
}: {
  onAction: () => void;
  guest?: boolean;
}) {
  return (
    <section className="card card-featured contribute-cta" aria-label="Contribute course materials">
      <span className="contribute-cta-icon" aria-hidden="true">
        <Icon name="upload" />
      </span>
      <div>
        <span className="eyebrow">Grow your university library</span>
        <h3>Can’t find your course materials?</h3>
        <p>
          You can be the one who adds them. Share a past paper from your university and help the
          next student who comes looking for it.
        </p>
      </div>
      <Button onClick={onAction}>{guest ? "Join and contribute" : "Contribute materials"}</Button>
    </section>
  );
}

/**
 * The one page header pattern: eyebrow, title, supporting line and an
 * optional primary action. Every page inside the app shell uses this so
 * headers read as one system.
 */
function PageHeader({
  eyebrow,
  title,
  text,
  compact = false,
  action,
}: {
  eyebrow: string;
  title: ReactNode;
  text?: ReactNode;
  compact?: boolean;
  action?: ReactNode;
}) {
  const className = `page-head${compact ? " compact" : ""}${action ? " has-actions" : ""}`;
  if (!action) {
    return (
      <div className={className}>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {text ? <p>{text}</p> : null}
      </div>
    );
  }
  return (
    <div className={className}>
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {text ? <p>{text}</p> : null}
      </div>
      {action}
    </div>
  );
}

/**
 * The one catalog filter pattern (search is rendered by the page):
 * level / faculty / department selects, a clear button and active
 * filter chips. Shared by the practice library and the quiz catalog.
 */
function CatalogFilterBar({
  groupLabel,
  chipsLabel,
  levels,
  faculties,
  departments,
  level,
  faculty,
  department,
  search,
  onLevelChange,
  onFacultyChange,
  onDepartmentChange,
  onSearchClear,
  onClearAll,
}: {
  groupLabel: string;
  chipsLabel: string;
  levels: string[];
  faculties: string[];
  departments: string[];
  level: string;
  faculty: string;
  department: string;
  search: string;
  onLevelChange: (value: string) => void;
  onFacultyChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onSearchClear: () => void;
  onClearAll: () => void;
}) {
  const hasFilters = Boolean(search.trim() || level || faculty || department);
  return (
    <div className="practice-filters" role="group" aria-label={groupLabel}>
      <label>
        <span>Level</span>
        <select value={level} onChange={(event) => onLevelChange(event.target.value)}>
          <option value="">All levels</option>
          {levels.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Faculty</span>
        <select value={faculty} onChange={(event) => onFacultyChange(event.target.value)}>
          <option value="">All faculties</option>
          {faculties.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
        <label>
          <span>Department</span>
          <select value={department} onChange={(event) => onDepartmentChange(event.target.value)}>
            <option value="">All departments</option>
            {departments.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        {hasFilters && (
          <button type="button" className="clear-filters" onClick={onClearAll}>
            Clear filters
          </button>
        )}
        {hasFilters && (
          <div className="practice-filter-chips" aria-label={chipsLabel}>
            {search.trim() && (
              <button type="button" onClick={onSearchClear}>
                Search: {search.trim()} <Icon name="close" />
              </button>
            )}
            {level && (
              <button type="button" onClick={() => onLevelChange("")}>
                {level} <Icon name="close" />
              </button>
            )}
            {faculty && (
              <button type="button" onClick={() => onFacultyChange("")}>
                {faculty} <Icon name="close" />
              </button>
            )}
            {department && (
              <button type="button" onClick={() => onDepartmentChange("")}>
                {department} <Icon name="close" />
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  function LoadingCards({ label, count = 3 }: { label: string; count?: number }) {
    return (
      <div className="loading-card-list" role="status" aria-label={label}>
        {Array.from({ length: count }, (_, index) => (
          <span className="loading-card-skeleton" key={index} />
        ))}
      </div>
    );
  }

  function AppLoadingSkeleton({ label }: { label: string }) {
    return (
      <div className="app-loading-skeleton" role="status" aria-label={label}>
        <div className="app-loading-topbar" aria-hidden="true">
          <span className="skeleton-block skeleton-logo" />
          <span className="skeleton-block skeleton-pill" />
        </div>
        <div className="app-loading-body" aria-hidden="true">
          <span className="skeleton-block skeleton-eyebrow" />
          <span className="skeleton-block skeleton-heading" />
          <span className="skeleton-block skeleton-line" />
          <span className="skeleton-block skeleton-line short" />
        </div>
        <div className="loading-card-list" aria-hidden="true">
          {Array.from({ length: 3 }, (_, index) => (
            <span className="loading-card-skeleton" key={index} />
          ))}
        </div>
        <span className="app-loading-text">{label}</span>
      </div>
    );
  }

  function FirstSessionGuide({
    quiz,
    onStart,
    onBrowse,
    onBattle,
    onDismiss,
  }: {
    quiz: QuizSet | null;
    onStart: () => void;
    onBrowse: () => void;
    onBattle: () => void;
    onDismiss: () => void;
  }) {
    return (
      <section className="first-session-guide" aria-labelledby="first-session-title">
        <div>
          <span className="eyebrow">Your first study session</span>
          <h2 id="first-session-title">
            {quiz ? `Start with ${quiz.title}.` : "Your study space is ready."}
          </h2>
          <p>
            {quiz
              ? "We picked a reviewed quiz to help you get started. Your score and progress will be saved."
              : "Browse reviewed quizzes, then come back to track your daily practice and streak."}
          </p>
        </div>
        <ol aria-label="Getting started">
          <li>
            <span>1</span>Take one reviewed quiz
          </li>
          <li>
            <span>2</span>Review your score and answers
          </li>
          <li>
            <span>3</span>Try a university battle when you’re ready
          </li>
        </ol>
        <div className="home-preview-ghost" aria-label="Preview of your progress after you practise">
          <div>
            <strong>1 reviewed quiz</strong>
            <small>Your first study win</small>
          </div>
          <div>
            <strong>Score + review</strong>
            <small>See what you know</small>
          </div>
          <div>
            <strong>Progress saved</strong>
            <small>Build from here</small>
          </div>
        </div>
        <div className="first-session-actions">
          <Button onClick={quiz ? onStart : onBrowse}>
            {quiz ? "Start recommended quiz" : "Browse reviewed quizzes"}
          </Button>
          <button type="button" className="text-button" onClick={onBattle}>
            Explore Battle
          </button>
          <button type="button" className="guide-skip" onClick={onDismiss}>
            Skip this guide
          </button>
        </div>
      </section>
    );
  }

  function QuizPreview({ onCreateAccount }: { onCreateAccount: () => void }) {
    const sampleQuestions = [
      {
        prompt: "Solve for x: 3x − 5 = 16.",
        options: ["7", "9", "11", "12"],
        correctIndex: 0,
        explanation: "Add 5 to both sides, then divide by 3: x = 21 ÷ 3 = 7.",
      },
      {
        prompt: "A class has 40 students. If 25% are absent, how many are present?",
        options: ["10", "25", "30", "35"],
        correctIndex: 2,
        explanation: "25% of 40 is 10 absent, so 40 − 10 = 30 students are present.",
      },
    ];
    const [questionIndex, setQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<number, number>>({});
    const [submitted, setSubmitted] = useState(false);
    const question = sampleQuestions[questionIndex];
    const score = sampleQuestions.reduce(
      (total, sample, index) => total + Number(answers[index] === sample.correctIndex),
      0,
    );
    const reset = () => {
      setQuestionIndex(0);
      setAnswers({});
      setSubmitted(false);
    };

    return (
      <section className="quiz-preview" aria-label="Interactive sample quiz">
        <div className="quiz-preview-heading">
          <span className="eyebrow">Exam-style sample</span>
          <span className="badge badge-purple">
            Question {questionIndex + 1} of {sampleQuestions.length}
          </span>
        </div>
        <h3>{question.prompt}</h3>
        <div className="quiz-preview-options">
          {question.options.map((option, index) => (
            <button
              type="button"
              className={answers[questionIndex] === index ? "selected" : ""}
              aria-pressed={answers[questionIndex] === index}
              key={option}
              onClick={() => {
                setAnswers((current) => ({ ...current, [questionIndex]: index }));
                setSubmitted(false);
              }}
            >
              <span>{String.fromCharCode(65 + index)}</span>
              {option}
            </button>
          ))}
        </div>
        {submitted && (
          <div className="quiz-preview-review" role="status">
            <p className="quiz-preview-result">
              {score === sampleQuestions.length
                ? "Perfect sample score"
                : `${score} of ${sampleQuestions.length} correct`}
              {" · "}Here’s the answer review:
            </p>
            {sampleQuestions.map((sample, index) => (
              <p className="quiz-preview-explanation" key={sample.prompt}>
                <strong>
                  {answers[index] === sample.correctIndex ? <Icon name="check" /> : "Review"} Question{" "}
                  {index + 1}:
                </strong>{" "}
                {sample.explanation}
              </p>
            ))}
            <Button onClick={onCreateAccount}>Create an account to take a reviewed quiz</Button>
          </div>
        )}
        <div className="quiz-preview-actions">
          {submitted ? (
            <Button variant="secondary" onClick={reset}>
              Try again
            </Button>
          ) : questionIndex > 0 ? (
            <Button variant="secondary" onClick={() => setQuestionIndex((current) => current - 1)}>
              Previous
            </Button>
          ) : null}
          {submitted ? null : questionIndex < sampleQuestions.length - 1 ? (
            <Button
              disabled={answers[questionIndex] === undefined}
              onClick={() => setQuestionIndex((current) => current + 1)}
            >
              Next question
            </Button>
          ) : (
            <Button
              disabled={Object.keys(answers).length !== sampleQuestions.length}
              onClick={() => setSubmitted(true)}
            >
              See sample score
            </Button>
          )}
        </div>
      </section>
    );
  }

  function GuestExplorePage({
    configured,
    onNavigate,
  }: {
    configured: boolean;
    onNavigate: (route: Route) => void;
  }) {
    const [catalog, setCatalog] = useState<GuestExploreCatalog | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [university, setUniversity] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
      let active = true;
      if (!configured) {
        setError("Guest Explore is unavailable until the database is configured.");
        setLoading(false);
        return () => {
          active = false;
        };
      }

      setLoading(true);
      setError(null);
      void getGuestExploreCatalog()
        .then((result) => {
          if (active) setCatalog(result);
        })
        .catch((loadError: unknown) => {
          if (active) {
            setError(
              loadError instanceof Error ? loadError.message : "Could not load the course catalog.",
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [configured, reloadKey]);

    const universities = [
      ...new Set(catalog?.courses.map((course) => course.university).filter(Boolean) ?? []),
    ].sort((first, second) => first.localeCompare(second));
    const normalizedSearch = search.trim().toLocaleLowerCase();
    const courses = (catalog?.courses ?? []).filter((course) => {
      const matchesSearch =
        `${course.code} ${course.title} ${course.university} ${course.department ?? ""}`
          .toLocaleLowerCase()
          .includes(normalizedSearch);
      return matchesSearch && (!university || course.university === university);
    });
    const quizzes = (catalog?.quizzes ?? []).filter((quiz) => {
      const matchesSearch =
        `${quiz.title} ${quiz.course_code ?? ""} ${quiz.course_title ?? ""} ${quiz.university ?? ""}`
          .toLocaleLowerCase()
          .includes(normalizedSearch);
      return matchesSearch && (!university || quiz.university === university);
    });

    return (
      <div className="guest-explore-page">
        <header className="guest-explore-header">
          <Logo onClick={() => onNavigate("welcome")} />
          <div>
            <Button variant="secondary" onClick={() => onNavigate("login")}>
              Sign in
            </Button>
            <Button onClick={() => onNavigate("signup")}>Join free</Button>
          </div>
        </header>
        <main className="app-main guest-explore-main">
          <div className="page-head">
            <span className="eyebrow">Explore without an account</span>
            <h1>Find your next practice.</h1>
            <p>Browse course coverage and reviewed quizzes before you join.</p>
          </div>
          <QuizPreview onCreateAccount={() => onNavigate("signup")} />
          <label className="search-field guest-explore-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search course, department, or university"
              aria-label="Search courses and quizzes"
            />
          </label>
          <label className="guest-university-filter">
            <span>University</span>
            <select value={university} onChange={(event) => setUniversity(event.target.value)}>
              <option value="">All universities</option>
              {universities.map((name) => (
                <option value={name} key={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {error && (
            <div className="app-feedback" role="alert">
              <span>{error}</span>
              {configured && (
                <Button variant="secondary" onClick={() => setReloadKey((current) => current + 1)}>
                  Try again
                </Button>
              )}
            </div>
          )}
          {loading ? (
            <section className="guest-catalog-section" aria-label="Loading public course catalog">
              <div className="section-title">
                <div>
                  <span>Course coverage</span>
                  <h2>Courses in the library</h2>
                </div>
              </div>
              <div className="guest-course-skeletons" role="status">
                <span />
                <span />
                <span />
              </div>
            </section>
          ) : catalog ? (
            <>
              <section className="guest-catalog-section">
                <div className="section-title">
                  <div>
                    <span>
                      {quizzes.length} reviewed {quizzes.length === 1 ? "quiz" : "quizzes"}
                    </span>
                    <h2>Try a full quiz after joining</h2>
                  </div>
                </div>
                {quizzes.length ? (
                  <div className="guest-quiz-list">
                    {quizzes.map((quiz) => (
                      <article className="guest-quiz-card" key={quiz.id}>
                        <span className="badge badge-green">Reviewed quiz</span>
                        <h3>{quiz.title}</h3>
                        <p>
                          {[quiz.course_code, quiz.course_title, quiz.university]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        <small>{quiz.question_count} approved questions</small>
                        <Button onClick={() => onNavigate("signup")}>Join to practise</Button>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="No reviewed quizzes match yet"
                    text="Try another search or browse courses while the reviewed quiz library grows. You can join and add your course materials too."
                    action="Join and contribute"
                    onAction={() => onNavigate("signup")}
                  />
                )}
              </section>
              <section className="guest-catalog-section">
                <div className="section-title">
                  <div>
                    <span>
                      {courses.length} {courses.length === 1 ? "course" : "courses"}
                    </span>
                    <h2>Courses in the library</h2>
                  </div>
                </div>
                {courses.length ? (
                  <div className="guest-course-list">
                    {courses.map((course) => (
                      <article className="guest-course-card" key={course.id}>
                        <div className="guest-course-heading">
                          <strong>{course.code}</strong>
                          <span className={`badge ${course.is_verified ? "badge-green" : ""}`}>
                            {course.is_verified ? "Verified listing" : "Course listing"}
                          </span>
                        </div>
                        <h3>{course.title}</h3>
                        <p>
                          {[course.university, course.department, course.level]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        <div className="guest-course-meta">
                          <span>
                            {course.paper_count}{" "}
                            {course.paper_count === 1 ? "approved paper" : "approved papers"}
                          </span>
                          {course.has_reviewed_quiz && (
                            <span className="badge badge-purple">Quiz ready</span>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="No courses match this search"
                    text="Try another course, department, or university."
                    action="Clear search"
                    onAction={() => {
                      setSearch("");
                      setUniversity("");
                    }}
                  />
                )}
              </section>
            </>
          ) : null}
          {catalog && (university || normalizedSearch) && (courses.length <= 3 || !quizzes.length) && (
            <ContributeCta guest onAction={() => onNavigate("signup")} />
          )}
          <section className="guest-explore-cta">
            <div>
              <span className="eyebrow">Ready to make it count?</span>
              <h2>Save your scores and build a study streak.</h2>
            </div>
            <Button onClick={() => onNavigate("signup")}>Create a free account</Button>
          </section>
        </main>
      </div>
    );
  }

  function AppShell({
    route,
    title,
    adminAvailable,
    ambassadorAvailable,
    animationsDisabled,
    userId,
    firstName,
    billingStatus,
    billingStatusLoading,
    isAdmin,
    canShowReminder,
    attemptCount,
    onNavigate,
    onTrialStarted,
    children,
  }: {
    route: Route;
    title: string;
    adminAvailable: boolean;
    ambassadorAvailable: boolean;
    animationsDisabled: boolean;
    userId: string;
    firstName: string;
    billingStatus: RimblyBillingStatus | null;
    billingStatusLoading: boolean;
    isAdmin: boolean;
    canShowReminder: boolean;
    attemptCount: number;
    onNavigate: (route: Route) => void;
    onTrialStarted: () => void;
    children: ReactNode;
  }) {
    const mainRef = useRef<HTMLElement>(null);
    const [ratingPromptOpen, setRatingPromptOpen] = useState(false);
    const [celebrationOpen, setCelebrationOpen] = useState(false);
    const [trialPopupOpen, setTrialPopupOpen] = useState(false);

    useEffect(() => {
      const main = mainRef.current;
      if (
        !main ||
        animationsDisabled ||
        !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      const elements = Array.from(main.children).filter(
        (element): element is HTMLElement => element instanceof HTMLElement,
      );
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0, rootMargin: "0px 0px 64px 0px" },
      );

      elements.forEach((element) => {
        element.classList.add("scroll-reveal");
        observer.observe(element);
      });

      // Safety net: nothing may stay unsettled if the observer lags, so every
      // section settles shortly after the route paints.
      const settleTimer = window.setTimeout(() => {
        elements.forEach((element) => {
          element.classList.add("is-visible");
          observer.unobserve(element);
        });
      }, 600);

      return () => {
        window.clearTimeout(settleTimer);
        observer.disconnect();
        elements.forEach((element) => {
          element.classList.remove("scroll-reveal", "is-visible");
        });
      };
    }, [route, animationsDisabled]);

    return (
      <div className={`app-shell ${animationsDisabled ? "motion-disabled" : ""}`}>
        <aside className="desktop-sidebar">
          <Logo onClick={() => onNavigate("home")} />
          <nav aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.route}
                className={route === item.route ? "active" : ""}
                aria-current={route === item.route ? "page" : undefined}
                onClick={() => onNavigate(item.route)}
              >
                <Icon name={item.icon} />
                {item.label}
              </button>
            ))}
            {ambassadorAvailable && (
              <button
                className={route === "ambassador" ? "active" : ""}
                aria-current={route === "ambassador" ? "page" : undefined}
                onClick={() => onNavigate("ambassador")}
              >
                <Icon name="star" />
                Ambassador
              </button>
            )}
            {adminAvailable && (
              <button
                className={route === "admin" ? "active" : ""}
                onClick={() => onNavigate("admin")}
              >
                <Icon name="settings" />
                Admin workspace
              </button>
            )}
          </nav>
          <div className="sidebar-bottom">
            <button onClick={() => onNavigate("contribute")}>
              <Icon name="upload" />Contribute
            </button>
            <button
              className={route === "settings" ? "active" : ""}
              aria-current={route === "settings" ? "page" : undefined}
              onClick={() => onNavigate("settings")}
            >
              <Icon name="settings" />Settings
            </button>
          </div>
        </aside>
        <div className="app-column">
          <header className="app-topbar">
            <div className="topbar-inner">
              <Logo onClick={() => onNavigate("home")} />
              <strong className="mobile-page-title">{title}</strong>
              <div className="topbar-actions">
                {adminAvailable && (
                  <button
                    type="button"
                    className="topbar-admin-link"
                    onClick={() => onNavigate("admin")}
                    aria-label="Open admin workspace"
                    aria-current={route === "admin" ? "page" : undefined}
                  >
                    <Icon name="settings" />
                    <span>Admin</span>
                  </button>
                )}
                <button
                  className="icon-btn notification-btn"
                  onClick={() => onNavigate("notifications")}
                  aria-label="Notifications"
                >
                  <Icon name="bell" />
                </button>
                <button
                  className="icon-btn settings-btn"
                  onClick={() => onNavigate("settings")}
                  aria-label="Settings"
                  aria-current={route === "settings" ? "page" : undefined}
                >
                  <Icon name="settings" />
                </button>
              </div>
            </div>
          </header>
          <main className="app-main" ref={mainRef}>
            <TrialBanner status={billingStatus} userId={userId} onNavigate={onNavigate} />
            {children}
          </main>
          <footer className="app-footer" aria-label="Rimbly information and support">
            <a
              href={routeUrl("terms")}
              onClick={(event) => {
                event.preventDefault();
                onNavigate("terms");
              }}
            >
              Terms
            </a>
            <a
              href={routeUrl("privacy")}
              onClick={(event) => {
                event.preventDefault();
                onNavigate("privacy");
              }}
            >
              Privacy
            </a>
            <a href="mailto:paul@rizzbase.tech?subject=Rimbly%20support">Contact</a>
            <a href="mailto:paul@rizzbase.tech?subject=Rimbly%20help">Help</a>
            <a
              href={routeUrl("suggest")}
              onClick={(event) => {
                event.preventDefault();
                onNavigate("suggest");
              }}
            >
              Send feedback
            </a>
            <a
              href="https://whatsapp.com/channel/0029VbD4o882v1IsUHxQG03b"
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp channel
            </a>
          </footer>
          <nav className="bottom-nav" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.route}
                className={route === item.route ? "active" : ""}
                aria-current={route === item.route ? "page" : undefined}
                onClick={() => onNavigate(item.route)}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
        <NewMonthCelebration
          route={route}
          userId={userId}
          firstName={firstName}
          animationsDisabled={animationsDisabled}
          canShow={canShowReminder}
          onVisibilityChange={setCelebrationOpen}
          onNavigate={onNavigate}
        />
        <RateRimblyPrompt
          route={route}
          userId={userId}
          attemptCount={attemptCount}
          canShow={canShowReminder && !celebrationOpen}
          onVisibilityChange={setRatingPromptOpen}
          onNavigate={onNavigate}
        />
        <ProReminder
          route={route}
          userId={userId}
          billingStatus={billingStatus}
          isPro={Boolean(billingStatus?.is_pro)}
          billingStatusLoading={billingStatusLoading}
          isAdmin={isAdmin}
          canShowReminder={canShowReminder && !ratingPromptOpen && !celebrationOpen && !trialPopupOpen}
          onNavigate={onNavigate}
        />
        <TrialWelcomePopup
          route={route}
          userId={userId}
          firstName={firstName}
          billingStatus={billingStatus}
          billingStatusLoading={billingStatusLoading}
          canShow={canShowReminder && !celebrationOpen && !ratingPromptOpen}
          onVisibilityChange={setTrialPopupOpen}
          onTrialStarted={onTrialStarted}
          onNavigate={onNavigate}
        />
      </div>
    );
  }

  function NewMonthCelebration({
    route,
    userId,
    firstName,
    animationsDisabled,
    canShow,
    onVisibilityChange,
    onNavigate,
  }: {
    route: Route;
    userId: string;
    firstName: string;
    animationsDisabled: boolean;
    canShow: boolean;
    onVisibilityChange: (open: boolean) => void;
    onNavigate: (route: Route) => void;
  }) {
    const [open, setOpen] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const dialogRef = useRef<HTMLElement>(null);

    const lagosNow = useMemo(() => {
      const now = new Date();
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Lagos",
        year: "numeric",
        month: "numeric",
        day: "numeric",
      }).formatToParts(now);
      const value = (type: string) =>
        Number(parts.find((part) => part.type === type)?.value ?? 0);
      const monthName = new Intl.DateTimeFormat("en-NG", {
        timeZone: "Africa/Lagos",
        month: "long",
      }).format(now);
      return { year: value("year"), month: value("month"), day: value("day"), monthName };
    }, []);

    const storageKey = `rimbly.newMonthCelebration.${userId}.${lagosNow.year}-${String(
      lagosNow.month,
    ).padStart(2, "0")}`;
    const eligible = canShow && route === "home" && lagosNow.day <= 7;

    const close = useCallback(() => {
      setOpen(false);
      onVisibilityChange(false);
    }, [onVisibilityChange]);

    useEffect(() => {
      if (!eligible || open) return;
      let seen = false;
      try {
        seen =
          window.localStorage.getItem(storageKey) === "true" ||
          window.sessionStorage.getItem(storageKey) === "true";
      } catch {
        // Storage can be unavailable in hardened browsers. The celebration
        // then shows once per app load, which is acceptable for a greeting.
      }
      if (seen) return;
      const timer = window.setTimeout(() => {
        try {
          window.localStorage.setItem(storageKey, "true");
          window.sessionStorage.setItem(storageKey, "true");
        } catch {
          // The open state still prevents a repeat during this load.
        }
        setOpen(true);
        onVisibilityChange(true);
      }, 900);
      return () => window.clearTimeout(timer);
    }, [eligible, open, onVisibilityChange, storageKey]);

    useEffect(() => {
      if (route === "home" || !open) return;
      close();
    }, [close, open, route]);

    useEffect(() => {
      if (!open) return;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      dialogRef.current?.querySelector<HTMLElement>(".new-month-actions .btn")?.focus();
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          close();
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = previousOverflow;
      };
    }, [close, open]);

    useEffect(() => {
      if (!open || animationsDisabled) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context) return;

      const colors = ["#ffd166", "#a685e2", "#6840c5", "#2fbf71", "#6ea8ff", "#ff8fab"];
      type Particle = {
        x: number;
        y: number;
        vx: number;
        vy: number;
        life: number;
        maxLife: number;
        size: number;
        color: string;
      };
      let particles: Particle[] = [];
      let frame = 0;
      let animationId = 0;
      const startedAt = performance.now();

      const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(window.innerWidth * ratio);
        canvas.height = Math.floor(window.innerHeight * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
      };
      resize();
      window.addEventListener("resize", resize);

      const burst = () => {
        const x = window.innerWidth * (0.15 + Math.random() * 0.7);
        const y = window.innerHeight * (0.12 + Math.random() * 0.38);
        const color = colors[Math.floor(Math.random() * colors.length)];
        const count = 42 + Math.floor(Math.random() * 30);
        for (let index = 0; index < count; index += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.6 + Math.random() * 4.4;
          const maxLife = 55 + Math.random() * 45;
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            life: maxLife,
            maxLife,
            size: 1.6 + Math.random() * 2.2,
            color,
          });
        }
      };

      const tick = () => {
        frame += 1;
        const elapsed = performance.now() - startedAt;
        if (elapsed < 4200 && frame % 26 === 0) burst();
        context.clearRect(0, 0, window.innerWidth, window.innerHeight);
        particles = particles.filter((particle) => particle.life > 0);
        particles.forEach((particle) => {
          particle.life -= 1;
          particle.x += particle.vx;
          particle.y += particle.vy;
          particle.vy += 0.045;
          particle.vx *= 0.985;
          particle.vy *= 0.99;
          context.globalAlpha = Math.max(particle.life / particle.maxLife, 0);
          context.fillStyle = particle.color;
          context.beginPath();
          context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
          context.fill();
        });
        context.globalAlpha = 1;
        if (elapsed < 7000 || particles.length > 0) {
          animationId = window.requestAnimationFrame(tick);
        } else {
          context.clearRect(0, 0, window.innerWidth, window.innerHeight);
        }
      };
      burst();
      animationId = window.requestAnimationFrame(tick);

      return () => {
        window.cancelAnimationFrame(animationId);
        window.removeEventListener("resize", resize);
      };
    }, [animationsDisabled, open]);

    if (!open) return null;

    const isDecember = lagosNow.month === 12;

    return (
      <div
        className="pro-reminder-backdrop new-month-backdrop"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <canvas ref={canvasRef} className="new-month-fireworks" aria-hidden="true" />
        <section
          ref={dialogRef}
          className="rating-prompt-dialog new-month-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-month-title"
          aria-describedby="new-month-description"
        >
          <button
            className="pro-reminder-close"
            type="button"
            aria-label="Close new month greeting"
            onClick={close}
          >
            <Icon name="close" />
          </button>
          <div className="rating-prompt-copy new-month-copy">
            <span className="eyebrow">{lagosNow.monthName} is here</span>
            <h2 id="new-month-title">Happy New Month{firstName ? `, ${firstName}` : ""}!</h2>
            <p id="new-month-description">
              {isDecember
                ? "Welcome to December. A fresh month to finish the term strong, keep your streak alive and walk into your exams ready. We are rooting for you."
                : "A fresh month and a fresh page. Settle into your quizzes, keep your streak alive and make this one count. We are rooting for you."}
            </p>
            <div className="rating-prompt-actions new-month-actions">
              <Button
                onClick={() => {
                  close();
                  onNavigate("practice");
                }}
              >
                Start practising
              </Button>
              <button className="pro-reminder-later" type="button" onClick={close}>
                Maybe later
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  function TrialOfferCard({
    days,
    onStarted,
  }: {
    days: number;
    onStarted: () => void;
  }) {
    const [phone, setPhone] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [startedEndsAt, setStartedEndsAt] = useState<string | null>(null);

    const reasonMessages: Record<string, string> = {
      already_pro: "You already have Pro, so there is no need for a trial.",
      already_used: "Your one free trial has already been used on this account.",
      phone_required: "Enter your phone number to start the trial.",
      phone_invalid: "That phone number does not look complete. Check it and try again.",
      phone_used: "That phone number has already been used for a free trial.",
      device_used: "A free trial has already been started on this device.",
    };

    const handleStart = async () => {
      if (busy) return;
      setBusy(true);
      setError(null);
      try {
        const result = await startMyProTrial(phone.trim(), getOrCreateDeviceId());
        if (result.started) {
          setStartedEndsAt(result.ends_at ?? null);
          onStarted();
        } else {
          setError(
            reasonMessages[result.reason ?? ""] ?? "The trial could not be started.",
          );
          if (result.reason === "already_used" || result.reason === "already_pro") {
            onStarted();
          }
        }
      } catch (startError) {
        setError(
          startError instanceof Error ? startError.message : "The trial could not be started.",
        );
      } finally {
        setBusy(false);
      }
    };

    if (startedEndsAt) {
      return (
        <article className="trial-offer-card">
          <span className="eyebrow">Free Pro trial</span>
          <h3>Your free Pro trial is on.</h3>
          <p>
            Full Pro is unlocked until{" "}
            {new Date(startedEndsAt).toLocaleDateString("en-NG", { dateStyle: "long" })}. No
            card, no charge. Enjoy it.
          </p>
        </article>
      );
    }

    return (
      <article className="trial-offer-card">
        <div>
          <span className="eyebrow">Free Pro trial</span>
          <h3>Try Pro free for {days} days.</h3>
          <p>
            Full Pro, unlocked the moment you tap start. No card needed and nothing to cancel.
            We ask for your phone number once, only to keep the trial to one per student.
          </p>
        </div>
        <label className="trial-phone">
          <span>Phone number</span>
          <input
            inputMode="tel"
            autoComplete="tel"
            placeholder="0803 000 0000"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            disabled={busy}
          />
        </label>
        {error && (
          <p className="app-feedback" role="alert">
            {error}
          </p>
        )}
        <Button disabled={busy || !phone.trim()} onClick={() => void handleStart()}>
          {busy ? "Starting your trial…" : `Start my ${days} day free trial`}
        </Button>
      </article>
    );
  }

  function TrialWelcomePopup({
    route,
    userId,
    firstName,
    billingStatus,
    billingStatusLoading,
    canShow,
    onVisibilityChange,
    onTrialStarted,
    onNavigate,
  }: {
    route: Route;
    userId: string;
    firstName: string;
    billingStatus: RimblyBillingStatus | null;
    billingStatusLoading: boolean;
    canShow: boolean;
    onVisibilityChange: (open: boolean) => void;
    onTrialStarted: () => void;
    onNavigate: (route: Route) => void;
  }) {
    const [open, setOpen] = useState(false);
    const [started, setStarted] = useState(false);
    const dialogRef = useRef<HTMLElement>(null);

    const storageKey = `rimbly.trialWelcome.${userId}`;
    const days = billingStatus?.trial_offer_days ?? 0;
    const eligible =
      canShow &&
      route === "home" &&
      !billingStatusLoading &&
      Boolean(billingStatus?.trial_eligible) &&
      days === 3 &&
      !billingStatus?.is_pro &&
      !billingStatus?.on_trial;

    const close = useCallback(() => {
      setOpen(false);
      onVisibilityChange(false);
    }, [onVisibilityChange]);

    useEffect(() => {
      if (!eligible || open) return;
      let seen = false;
      try {
        seen =
          window.localStorage.getItem(storageKey) === "true" ||
          window.sessionStorage.getItem(storageKey) === "true";
      } catch {
        // Storage can be unavailable in hardened browsers. The popup then
        // shows once per app load, which is acceptable for an offer.
      }
      if (seen) return;
      const timer = window.setTimeout(() => {
        try {
          window.localStorage.setItem(storageKey, "true");
          window.sessionStorage.setItem(storageKey, "true");
        } catch {
          // The open state still prevents a repeat during this load.
        }
        setOpen(true);
        onVisibilityChange(true);
      }, 1600);
      return () => window.clearTimeout(timer);
    }, [eligible, open, onVisibilityChange, storageKey]);

    useEffect(() => {
      if (route === "home" || !open) return;
      close();
    }, [close, open, route]);

    useEffect(() => {
      if (!open) return;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") close();
      };
      window.addEventListener("keydown", handleKeyDown);
      dialogRef.current?.querySelector<HTMLElement>(".pro-reminder-close")?.focus();
      return () => {
        document.body.style.overflow = previousOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }, [close, open]);

    if (!open) return null;

    return (
      <div
        className="pro-reminder-backdrop trial-welcome-backdrop"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <section
          ref={dialogRef}
          className="rating-prompt-dialog trial-welcome-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Free Pro trial offer"
        >
          <button
            className="pro-reminder-close"
            type="button"
            aria-label="Close free trial offer"
            onClick={close}
          >
            <Icon name="close" />
          </button>
          <p className="trial-welcome-greeting">
            Welcome{firstName ? `, ${firstName}` : ""}. Your new account comes with a free taste
            of Pro.
          </p>
          <TrialOfferCard
            days={days}
            onStarted={() => {
              setStarted(true);
              onTrialStarted();
            }}
          />
          {started && (
            <div className="rating-prompt-actions trial-welcome-actions">
              <Button
                onClick={() => {
                  close();
                  onNavigate("practice");
                }}
              >
                Start practising
              </Button>
              <button className="pro-reminder-later" type="button" onClick={close}>
                Maybe later
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  function TrialBanner({
    status,
    userId,
    onNavigate,
  }: {
    status: RimblyBillingStatus | null;
    userId: string;
    onNavigate: (route: Route) => void;
  }) {
    const [dismissedEnd, setDismissedEnd] = useState<string | null>(() => {
      try {
        return window.localStorage.getItem(`rimbly.trialEndedDismissed.${userId}`);
      } catch {
        return null;
      }
    });

    if (!status) return null;

    if (status.on_trial && status.trial_ends_at) {
      const msLeft = new Date(status.trial_ends_at).getTime() - Date.now();
      if (msLeft > 0) {
        const hoursLeft = msLeft / 3_600_000;
        const daysLeft = Math.ceil(hoursLeft / 24);
        const urgent = hoursLeft <= 36;
        const message =
          hoursLeft > 36
            ? `Free Pro trial: ${daysLeft} days left.`
            : hoursLeft > 12
              ? "Your free Pro trial ends tomorrow."
              : "Your free Pro trial ends today.";
        return (
          <div className={`trial-banner${urgent ? " urgent" : ""}`} role="status">
            <p>
              <strong>{message}</strong>{" "}
              {urgent
                ? "Keep Pro going for ₦500 a week."
                : "Full Pro is unlocked while it runs."}
            </p>
            {urgent && (
              <button type="button" onClick={() => onNavigate("subscription")}>
                Continue with Pro
              </button>
            )}
          </div>
        );
      }
    }

    if (
      status.trial_ended_at &&
      !status.is_pro &&
      !status.trial_converted &&
      dismissedEnd !== status.trial_ended_at &&
      Date.now() - new Date(status.trial_ended_at).getTime() < 14 * 24 * 3_600_000
    ) {
      return (
        <div className="trial-banner ended" role="status">
          <p>
            <strong>Your free Pro trial has ended.</strong> Continue with Pro for ₦500 a week
            and keep the momentum.
          </p>
          <div className="trial-banner-actions">
            <button type="button" onClick={() => onNavigate("subscription")}>
              Continue with Pro
            </button>
            <button
              type="button"
              className="trial-banner-dismiss"
              aria-label="Dismiss trial offer"
              onClick={() => {
                try {
                  window.localStorage.setItem(
                    `rimbly.trialEndedDismissed.${userId}`,
                    status.trial_ended_at ?? "",
                  );
                } catch {
                  // The state update below still hides it for this session.
                }
                setDismissedEnd(status.trial_ended_at ?? null);
              }}
            >
              <Icon name="close" />
            </button>
          </div>
        </div>
      );
    }

    return null;
  }

  function ProReminder({
    route,
    userId,
    billingStatus,
    isPro,
    billingStatusLoading,
    isAdmin,
    canShowReminder,
    onNavigate,
  }: {
    route: Route;
    userId: string;
    billingStatus: RimblyBillingStatus | null;
    isPro: boolean;
    billingStatusLoading: boolean;
    isAdmin: boolean;
    canShowReminder: boolean;
    onNavigate: (route: Route) => void;
  }) {
    const [open, setOpen] = useState(false);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const dialogRef = useRef<HTMLElement>(null);
    const reminderKey = `rimbly-pro-reminder:${userId}`;
    const eligible =
      route === "home" &&
      !isPro &&
      !isAdmin &&
      canShowReminder &&
      !billingStatusLoading &&
      billingStatus !== null;

    useEffect(() => {
      if (!eligible) setOpen(false);
    }, [eligible]);

    useEffect(() => {
      if (!eligible || open) return;

      try {
        const lastShown = Number(window.localStorage.getItem(reminderKey));
        if (Number.isFinite(lastShown) && Date.now() - lastShown < 7 * 24 * 60 * 60 * 1000) {
          return;
        }
      } catch (error) {
        console.error("Could not check the Rimbly Pro reminder preference:", error);
      }

      const timer = window.setTimeout(() => {
        setOpen(true);
        try {
          window.localStorage.setItem(reminderKey, String(Date.now()));
        } catch (error) {
          console.error("Could not save the Rimbly Pro reminder preference:", error);
        }
      }, 45_000);

      return () => window.clearTimeout(timer);
    }, [eligible, open, reminderKey]);

    useEffect(() => {
      if (!open) return;

      const previousFocus =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      closeButtonRef.current?.focus();

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setOpen(false);
          return;
        }

        if (event.key !== "Tab") return;
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable?.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!dialogRef.current?.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
          return;
        }
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = previousOverflow;
        previousFocus?.focus();
      };
    }, [open]);

    if (!open) return null;

    return (
      <div
        className="pro-reminder-backdrop"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <section
          ref={dialogRef}
          className="pro-reminder-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pro-reminder-title"
          aria-describedby="pro-reminder-description"
        >
          <button
            ref={closeButtonRef}
            className="pro-reminder-close"
            type="button"
            aria-label="Close Pro reminder"
            onClick={() => setOpen(false)}
          >
            <Icon name="close" />
          </button>
          <div className="pro-reminder-art" aria-hidden="true">
            <span className="pro-reminder-orbit pro-reminder-orbit-one" />
            <span className="pro-reminder-orbit pro-reminder-orbit-two" />
            <span className="pro-reminder-art-mark">
              <Icon name="sparkle" />
            </span>
            <span className="pro-reminder-art-pro">PRO</span>
          </div>
          <div className="pro-reminder-copy">
            <span className="eyebrow">A little more room to grow</span>
            <h2 id="pro-reminder-title">Make your study time go further.</h2>
            <p id="pro-reminder-description">
              Unlock the full past-paper library, unlimited daily practice, and 30-day progress
              insights with Rimbly Pro.
            </p>
            <ul className="pro-reminder-benefits">
              <li>
                <Icon name="check" /> Full past-paper access
              </li>
              <li>
                <Icon name="check" /> Unlimited quiz practice
              </li>
              <li>
                <Icon name="check" /> From ₦500 for 7 days
              </li>
            </ul>
            <div className="pro-reminder-actions">
              <Button
                onClick={() => {
                  setOpen(false);
                  onNavigate("subscription");
                }}
              >
                Explore Pro plans <Icon name="arrow-right" />
              </Button>
              <button className="pro-reminder-later" type="button" onClick={() => setOpen(false)}>
                Maybe later
              </button>
            </div>
            <small className="pro-reminder-note">One-time plans · No automatic renewals</small>
          </div>
        </section>
      </div>
    );
  }

  function RateRimblyPrompt({
    route,
    userId,
    attemptCount,
    canShow,
    onVisibilityChange,
    onNavigate,
  }: {
    route: Route;
    userId: string;
    attemptCount: number;
    canShow: boolean;
    onVisibilityChange: (open: boolean) => void;
    onNavigate: (route: Route) => void;
  }) {
    const [open, setOpen] = useState(false);
    const [stars, setStars] = useState(0);
    const [comment, setComment] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);
    const dialogRef = useRef<HTMLElement>(null);
    const firstStarRef = useRef<HTMLButtonElement>(null);
    const sessionKey = `rimbly-rating-prompt-shown:${userId}`;
    const eligible = route === "home" && attemptCount >= 2 && canShow;

    const closeWithoutSnooze = useCallback(() => {
      setOpen(false);
      onVisibilityChange(false);
    }, [onVisibilityChange]);

    const snoozeAndClose = useCallback(async () => {
      if (busy || submitted) {
        closeWithoutSnooze();
        return;
      }
      setBusy(true);
      setError(null);
      try {
        await snoozeMyRatingPrompt();
        setOpen(false);
        onVisibilityChange(false);
      } catch (snoozeError) {
        setError(
          snoozeError instanceof Error
            ? snoozeError.message
            : "Could not save that choice. Try again.",
        );
      } finally {
        setBusy(false);
      }
    }, [busy, submitted, closeWithoutSnooze, onVisibilityChange]);

    useEffect(() => {
      if (!eligible || open) return;
      let active = true;
      try {
        if (window.sessionStorage.getItem(sessionKey) === "true") return;
      } catch {
        // Session storage can be unavailable in hardened browsers. The server
        // state still prevents repeat prompts after a rating or snooze.
      }

      void getMyRatingState()
        .then((state) => {
          if (!active) return;
          if (state.has_rated || state.is_snoozed) {
            try {
              window.sessionStorage.setItem(sessionKey, "true");
            } catch {
              // The server state remains the source of truth.
            }
            return;
          }
          window.setTimeout(() => {
            if (!active) return;
            try {
              window.sessionStorage.setItem(sessionKey, "true");
            } catch {
              // The server state remains the source of truth.
            }
            setOpen(true);
            onVisibilityChange(true);
          }, 1200);
        })
        .catch(() => {
          try {
            window.sessionStorage.setItem(sessionKey, "true");
          } catch {
            // Do not retry a failed state check during this session.
          }
        });

      return () => {
        active = false;
      };
    }, [eligible, open, onVisibilityChange, sessionKey]);

    useEffect(() => {
      if (route === "home" || !open) return;
      setOpen(false);
      onVisibilityChange(false);
    }, [open, onVisibilityChange, route]);

    useEffect(() => {
      if (!open) return;

      const previousFocus =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      firstStarRef.current?.focus();

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          void snoozeAndClose();
          return;
        }
        if (event.key !== "Tab") return;
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!dialogRef.current?.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
          return;
        }
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = previousOverflow;
        previousFocus?.focus();
      };
    }, [open, snoozeAndClose]);

    const handleSubmit = async () => {
      if (!stars || busy) {
        if (!stars) setError("Choose a star rating first.");
        return;
      }
      setBusy(true);
      setError(null);
      try {
        await submitMyRating(stars, comment.trim() ? comment.trim() : null);
        setSubmitted(true);
      } catch (submitError) {
        setError(
          submitError instanceof Error ? submitError.message : "Could not save your rating.",
        );
      } finally {
        setBusy(false);
      }
    };

    if (!open) return null;

    return (
      <div
        className="pro-reminder-backdrop rating-prompt-backdrop"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) void snoozeAndClose();
        }}
      >
        <section
          ref={dialogRef}
          className="rating-prompt-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rating-prompt-title"
          aria-describedby="rating-prompt-description"
        >
          <button
            className="pro-reminder-close"
            type="button"
            aria-label="Close rating prompt"
            disabled={busy}
            onClick={() => void snoozeAndClose()}
          >
            <Icon name="close" />
          </button>
          {submitted ? (
            <div className="rating-prompt-copy">
              <span className="eyebrow">Rating saved</span>
              <h2 id="rating-prompt-title">Thank you for rating Rimbly.</h2>
              <p id="rating-prompt-description">
                Your rating helps other students know what to expect. Have a little more to say?
                The feedback page is the best place for ideas, missing content and problems.
              </p>
              <div className="rating-prompt-actions">
                <Button
                  onClick={() => {
                    closeWithoutSnooze();
                    onNavigate("suggest");
                  }}
                >
                  Send detailed feedback
                </Button>
                <button
                  className="pro-reminder-later"
                  type="button"
                  onClick={closeWithoutSnooze}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className="rating-prompt-copy">
              <span className="eyebrow">Your voice matters</span>
              <h2 id="rating-prompt-title">How is Rimbly working for you?</h2>
              <p id="rating-prompt-description">
                Rate your experience so far. You can add one short line if something stands out.
              </p>
              <div className="rating-stars" role="group" aria-label="Choose a star rating">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    ref={value === 1 ? firstStarRef : undefined}
                    type="button"
                    className={`rating-star${stars >= value ? " selected" : ""}`}
                    aria-label={`Rate ${value} ${value === 1 ? "star" : "stars"}`}
                    aria-pressed={stars === value}
                    disabled={busy}
                    onClick={() => setStars(value)}
                  >
                    <Icon name="star" />
                  </button>
                ))}
              </div>
              <label className="rating-comment">
                <span>One line comment (optional)</span>
                <input
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  maxLength={240}
                  placeholder="What should we know?"
                  disabled={busy}
                />
              </label>
              {error && (
                <p className="app-feedback rating-prompt-error" role="alert">
                  {error}
                </p>
              )}
              <div className="rating-prompt-actions">
                <Button disabled={busy || !stars} onClick={() => void handleSubmit()}>
                  {busy ? "Saving…" : "Send rating"}
                </Button>
                <button
                  className="pro-reminder-later"
                  type="button"
                  disabled={busy}
                  onClick={() => void snoozeAndClose()}
                >
                  Not now
                </button>
              </div>
              <small className="rating-prompt-note">
                Not now hides this prompt for seven days. A saved rating hides it for good.
              </small>
            </div>
          )}
        </section>
      </div>
    );
  }

  function LegalPage({
    page,
    onNavigate,
  }: {
    page: "terms" | "privacy";
    onNavigate: (route: Route) => void;
  }) {
    const isPrivacy = page === "privacy";
    const title = isPrivacy ? "Privacy Policy" : "Terms of Service";
    const sections = isPrivacy
      ? [
          {
            heading: "Information we collect",
            text: "Depending on how you use Rimbly, we may collect your account details (such as your email address), profile information you provide (such as your name, university, department, and study level), and activity needed to provide the service (such as quiz answers, results, progress, saved courses, and battles). If you submit study materials, we process the files and details you provide. Technical and diagnostic information may also be collected to operate and improve the service.",
          },
          {
            heading: "How we use information",
            text: "We use information to create and secure accounts, provide learning features, save progress, operate leaderboards and battles, review submitted materials, respond to support requests, process subscriptions, prevent abuse, and maintain and improve Rimbly. We use only what is reasonably needed for these purposes.",
          },
          {
            heading: "Analytics and browser storage",
            text: "Rimbly uses Vercel Analytics to understand how the service is used and improve it. The app also stores some preferences and temporary sign-in flow details in your browser's local or session storage. You can clear browser storage in your browser settings; doing so may reset saved preferences or interrupt an in-progress sign-in.",
          },
          {
            heading: "What other people can see",
            text: "Some features are social. Information you choose to display in a profile, leaderboard, or battle may be visible to other users. Materials you submit may be reviewed by our team and, if accepted for the learning library, made available to other users. Do not include personal or confidential information in a submission.",
          },
          {
            heading: "Service providers and sharing",
            text: "We use service providers to support hosting, authentication, database and file storage, analytics, and payments. They may process information on our behalf to provide those services. We do not sell your personal information. We may also disclose information when required by law, to protect users and the service, or as part of a business transfer. We do not share account information with other users except as described above or as you choose.",
          },
          {
            heading: "Storage, security, and retention",
            text: "We use reasonable safeguards designed to protect information, but no online service can guarantee absolute security. We keep information for as long as needed to provide Rimbly, meet legal obligations, resolve disputes, and enforce our agreements. Retention periods may differ for account records, submitted materials, and backups.",
          },
          {
            heading: "Your choices",
            text: "You can update profile details in your account settings and may request account deletion through the service or by contacting us. Some records may need to be retained where the law requires it or for legitimate operational purposes. You can also contact us with questions or requests about your information.",
          },
          {
            heading: "Children and location",
            text: "Rimbly is intended for students and is not designed for children who are below the minimum age at which they may consent to online services in their location. If you believe a child has provided personal information without appropriate consent, contact us. Depending on where you live, you may have additional privacy rights under local law.",
          },
          {
            heading: "Changes and contact",
            text: "We may update this policy as Rimbly changes. We will post the current version on this page and update the date above. For privacy questions or requests, email paul@rizzbase.tech.",
          },
        ]
      : [
          {
            heading: "Using Rimbly",
            text: "Rimbly provides study tools, practice quizzes, learning progress, leaderboards, battles, and a library of academic materials. You may use the service only in compliance with these terms and applicable laws. You must provide accurate account information, keep your sign-in credentials secure, and be responsible for activity under your account.",
          },
          {
            heading: "Study materials and contributions",
            text: "You must have the right to submit any file or information you provide. By submitting materials, you give Rimbly a non-exclusive, worldwide, royalty-free license to host, review, reproduce, and make those materials available through the service for its educational purposes. You retain ownership of your content. Do not submit confidential information, personal data about others, or material that infringes someone else's rights. We may decline or remove submissions.",
          },
          {
            heading: "Acceptable use",
            text: "Do not misuse, disrupt, or attempt to gain unauthorized access to Rimbly; upload malicious code; interfere with other users; or use the service to violate the rights of others or applicable law. Do not misrepresent quiz results, manipulate leaderboards, or use the service to facilitate academic misconduct.",
          },
          {
            heading: "Learning content",
            text: "Rimbly's quizzes and study materials are for learning and practice. They may be incomplete, user-submitted, or differ from current course requirements. They are not official advice or a guarantee of academic results. Check important information against materials provided by your institution.",
          },
          {
            heading: "Accounts and availability",
            text: "You may stop using Rimbly at any time. We may suspend or end access if needed to protect users or the service, address a violation of these terms, or comply with law. We may change or discontinue features, and we do not promise uninterrupted or error-free availability.",
          },
          {
            heading: "Subscriptions and payments",
            text: "Some features may require payment. Prices, billing intervals, and applicable terms will be shown before purchase. Payments may be handled by a third-party provider and are subject to that provider's terms. Cancellation, renewal, and refund details are presented at purchase or in your subscription settings and may depend on the payment provider and applicable law.",
          },
          {
            heading: "Ownership and third-party services",
            text: "Rimbly and its original software, branding, and content are protected by applicable intellectual-property laws. These terms do not transfer ownership to you. The service may link to or rely on third-party services; their own terms and privacy policies apply to your use of them.",
          },
          {
            heading: "Disclaimers and liability",
            text: "To the extent permitted by law, Rimbly is provided as available without warranties beyond those that cannot legally be excluded. To the extent permitted by law, Rimbly is not liable for indirect or consequential loss arising from your use of the service. Nothing in these terms limits rights or liability that cannot be limited under applicable law.",
          },
          {
            heading: "Changes and contact",
            text: "We may update these terms as the service changes. Continued use after updated terms are posted means you accept them to the extent allowed by law. For questions, email paul@rizzbase.tech.",
          },
        ];

    return (
      <div className="legal-page">
        <header className="legal-header">
          <Logo onClick={() => onNavigate("welcome")} />
          <nav aria-label="Account navigation">
            <button type="button" className="legal-nav-link" onClick={() => onNavigate("login")}>
              Sign in
            </button>
            <Button onClick={() => onNavigate("signup")}>Create account</Button>
          </nav>
        </header>
        <main className="legal-content">
          <button className="legal-back-link" type="button" onClick={() => onNavigate("welcome")}>
            <Icon name="arrow-left" /> Back to Rimbly
          </button>
          <div className="legal-intro">
            <span className="eyebrow">Rimbly · Legal</span>
            <h1>{title}</h1>
            <p>Last updated November 25, 2026</p>
          </div>
          {isPrivacy && (
            <p className="legal-summary">
              This policy explains what information we handle when you use Rimbly, why we use it, and
              the choices available to you.
            </p>
          )}
          <div className="legal-sections">
            {sections.map((section, index) => (
              <section key={section.heading}>
                <span className="legal-section-number">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h2>{section.heading}</h2>
                  <p>{section.text}</p>
                </div>
              </section>
            ))}
          </div>
          <div className="legal-switcher">
            <span>Also read</span>
            <button
              type="button"
              className={isPrivacy ? "" : "active"}
              onClick={() => onNavigate("terms")}
            >
              Terms of Service
            </button>
            <button
              type="button"
              className={isPrivacy ? "active" : ""}
              onClick={() => onNavigate("privacy")}
            >
              Privacy Policy
            </button>
          </div>
          <footer className="legal-footer">
            <span>© {new Date().getFullYear()} Rimbly</span>
            <a href="mailto:paul@rizzbase.tech?subject=Rimbly%20legal%20question">
              Contact us
            </a>
          </footer>
        </main>
      </div>
    );
  }

  function OfflinePage() {
    const [message, setMessage] = useState("");

    return (
      <main className="offline-page">
        <section className="offline-card" aria-labelledby="offline-title">
          <div className="offline-mark" aria-hidden="true">
            R
          </div>
          <span className="eyebrow">Connection interrupted</span>
          <h1 id="offline-title">You’re offline.</h1>
          <p>Reconnect to the internet to load your courses and sync your progress.</p>
          <div className="offline-status">
            <span aria-hidden="true" />
            Waiting for connection
          </div>
          <button
            className="btn btn-primary"
            type="button"
            onClick={async () => {
              try {
                const response = await fetch(`/favicon.svg?connection-check=${Date.now()}`, {
                  cache: "no-store",
                });
                if (response.ok) {
                  window.location.reload();
                  return;
                }
              } catch {
                // Fall through to the offline message below.
              }
              setMessage("Still offline. Rimbly will reconnect when your connection returns.");
            }}
          >
            Try again
          </button>
          <p className="offline-message" role="status">
            {message}
          </p>
        </section>
      </main>
    );
  }

  function AuthPage({
    mode,
    busy,
    error,
    referralCode,
    onSubmit,
    onNavigate,
    onClearError,
    onReferralCodeChange,
    configured,
  }: {
    mode: "signup" | "login";
    busy: boolean;
    error: string | null;
    referralCode: string | null;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onNavigate: (route: Route) => void;
    onClearError: () => void;
    onReferralCodeChange: (value: string) => void;
    configured: boolean;
  }) {
    const login = mode === "login";
    const [email, setEmail] = useState("");
    return (
      <div className="auth-form-page">
        <div className="auth-form-wrap">
          <div className="auth-form-head">
            <Logo onClick={() => onNavigate("welcome")} />
            <button type="button" onClick={() => onNavigate("welcome")} aria-label="Close">
              <Icon name="close" />
            </button>
          </div>
          <div className="auth-copy">
            <span className="eyebrow">{login ? "Welcome back" : "Join the climb"}</span>
            <h1>{login ? "Good to see you." : "Create your account."}</h1>
            <p>
              {login
                ? "Sign in to continue where you left off."
                : "Start with email and password. Add your university after you sign in."}
            </p>
          </div>
          {!login && (
            <p className="field-note" role="note">
              We use your email for sign-in, verification, password resets, and to keep your learning
              progress with your account. Rimbly will never ask for your email account password.
            </p>
          )}
          <Feedback error={error} clear={onClearError} />
          <form onSubmit={onSubmit} className="form-stack">
            <label>
              <span>Email address</span>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label>
              <span>Password</span>
              <input
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete={login ? "current-password" : "new-password"}
              />
            </label>
            <small className="field-note">
              This is your Rimbly password, not your email account password.
              {!login && " Create a unique password just for Rimbly."}
            </small>
            {!login && (
              <label>
                <span>Referral code (optional)</span>
                <input
                  name="referralCode"
                  type="text"
                  value={referralCode ?? ""}
                  maxLength={10}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  onChange={(event) => onReferralCodeChange(event.currentTarget.value)}
                  aria-describedby="referral-code-help"
                />
                <small id="referral-code-help" className="field-note">
                  If you opened an invite link, its code is filled in automatically.
                </small>
              </label>
            )}
            {login && (
              <button className="forgot" type="button" onClick={() => onNavigate("forgot-password")}>
                Forgot password?
              </button>
            )}
            <Button type="submit" disabled={busy || !configured}>
              {busy ? "Please wait…" : login ? "Sign in" : "Create account"}
            </Button>
          </form>
          <p className="auth-switch">
            {login ? "New to Rimbly?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => onNavigate(login ? "signup" : "login")}>
              {login ? "Create account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  function ForgotPasswordPage({
    busy,
    error,
    notice,
    onSubmit,
    onNavigate,
    onClearError,
    configured,
  }: {
    busy: boolean;
    error: string | null;
    notice: string | null;
    onSubmit: (email: string) => void;
    onNavigate: (route: Route) => void;
    onClearError: () => void;
    configured: boolean;
  }) {
    const [email, setEmail] = useState("");
    return (
      <div className="auth-form-page">
        <div className="auth-form-wrap">
          <div className="auth-form-head">
            <Logo onClick={() => onNavigate("welcome")} />
          </div>
          <div className="auth-copy">
            <span className="eyebrow">Account recovery</span>
            <h1>Forgot your password?</h1>
            <p>Enter the email address on your account and we’ll send you a secure reset link.</p>
          </div>
          <Feedback error={error} clear={onClearError} />
          {notice && (
            <p className="app-notice" role="status">
              {notice}
            </p>
          )}
          <form
            className="form-stack"
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit(email.trim());
            }}
          >
            <label>
              <span>Email address</span>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <Button type="submit" disabled={busy || !configured}>
              {busy ? "Sending…" : "Send reset link"}
            </Button>
          </form>
          <p className="auth-switch">
            Remembered it?{" "}
            <button type="button" onClick={() => onNavigate("login")}>
              Back to sign in
            </button>
          </p>
        </div>
      </div>
    );
  }

  function PasswordResetPage({
    busy,
    onSubmit,
    onNavigate,
  }: {
    busy: boolean;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onNavigate: (route: Route) => void;
  }) {
    return (
      <div className="auth-form-page">
        <div className="auth-form-wrap">
          <div className="auth-form-head">
            <Logo onClick={() => onNavigate("welcome")} />
          </div>
          <div className="auth-copy">
            <span className="eyebrow">Reset password</span>
            <h1>Choose a new password.</h1>
            <p>Use at least eight characters to secure your account.</p>
          </div>
          <form className="form-stack" onSubmit={onSubmit}>
            <label>
              <span>New password</span>
              <input
                name="password"
                type="password"
                minLength={8}
                required
                autoComplete="new-password"
              />
            </label>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Update password"}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  function VerifyEmailPage({
    email,
    busy,
    error,
    notice,
    onResend,
    onNavigate,
    onClearError,
  }: {
    email: string;
    busy: boolean;
    error: string | null;
    notice: string | null;
    onResend: () => void;
    onNavigate: (route: Route) => void;
    onClearError: () => void;
  }) {
    return (
      <div className="auth-form-page">
        <div className="auth-form-wrap verification-card">
          <div className="auth-form-head">
            <Logo onClick={() => onNavigate("welcome")} />
          </div>
          <div className="verification-icon" aria-hidden="true">
            ✉
          </div>
          <div className="auth-copy">
            <span className="eyebrow">One more step</span>
            <h1>Check your inbox.</h1>
            <p>
              We sent a confirmation link to <strong>{email || "your email address"}</strong>. Open it
              to verify your email and activate your account.
            </p>
            <p className="verification-help">
              If you don’t see it, check your spam folder. The confirmation link may expire.
            </p>
          </div>
          <Feedback error={error} clear={onClearError} />
          {notice && (
            <p className="app-notice" role="status">
              {notice}
            </p>
          )}
          <Button onClick={onResend} disabled={busy || !email}>
            {busy ? "Sending…" : "Resend confirmation email"}
          </Button>
          <Button variant="secondary" onClick={() => onNavigate("explore")}>
            Explore courses while you wait
          </Button>
          <p className="auth-switch">
            Already confirmed?{" "}
            <button type="button" onClick={() => onNavigate("login")}>
              Sign in
            </button>
          </p>
          <button
            className="btn btn-secondary verification-back"
            type="button"
            onClick={() => onNavigate("signup")}
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  function MaintenancePage({
    status,
    signedIn,
    onAdminSignIn,
  }: {
    status: MaintenanceStatus | null;
    signedIn: boolean;
    onAdminSignIn: () => void;
  }) {
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
      const timer = window.setInterval(() => setNow(Date.now()), 1000);
      return () => window.clearInterval(timer);
    }, []);

    const endTime = status?.ends_at ? new Date(status.ends_at).getTime() : null;
    const remaining = endTime ? Math.max(0, endTime - now) : 0;
    const days = Math.floor(remaining / 86_400_000);
    const hours = Math.floor((remaining / 3_600_000) % 24);
    const minutes = Math.floor((remaining / 60_000) % 60);
    const seconds = Math.floor((remaining / 1000) % 60);

    return (
      <main className="maintenance-page">
        <div className="maintenance-orb maintenance-orb-one" aria-hidden="true" />
        <div className="maintenance-orb maintenance-orb-two" aria-hidden="true" />
        <section className="maintenance-card" aria-labelledby="maintenance-title">
          <div className="logo maintenance-logo" aria-label="Rimbly">
            <span className="logo-mark" aria-hidden="true">
              <img src="/rimbly-icon.png" alt="" />
            </span>
            <span>Rimbly</span>
          </div>
          <div className="maintenance-art" aria-hidden="true">
            <div className="maintenance-sun" />
            <div className="maintenance-hill maintenance-hill-back" />
            <div className="maintenance-hill maintenance-hill-front" />
            <div className="maintenance-tool">
              <Icon name="sparkle" />
            </div>
            <div className="maintenance-star maintenance-star-one">
              <Icon name="sparkle" />
            </div>
            <div className="maintenance-star maintenance-star-two">
              <Icon name="sparkle" />
            </div>
          </div>
          <span className="maintenance-label">
            <span className="maintenance-live-dot" />
            A LITTLE SITE MAINTENANCE
          </span>
          <h1 id="maintenance-title">{status?.title || "We’ll be back soon"}</h1>
          <p className="maintenance-message">
            {status?.message || "We’re making Rimbly better. Your account and progress are safe."}
          </p>
          {endTime && remaining > 0 ? (
            <>
              <div className="maintenance-countdown" aria-label="Time remaining">
                {[
                  [days, "days"],
                  [hours, "hours"],
                  [minutes, "minutes"],
                  [seconds, "seconds"],
                ].map(([value, unit]) => (
                  <div className="maintenance-time" key={unit}>
                    <strong>{String(value).padStart(2, "0")}</strong>
                    <span>{unit}</span>
                  </div>
                ))}
              </div>
              <p className="maintenance-end-time">
                Expected back{" "}
                {new Date(endTime).toLocaleString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </p>
            </>
          ) : (
            <div className="maintenance-updating" role="status">
              <span className="loading-spinner" aria-hidden="true" />
              <span>We’re putting the finishing touches on things.</span>
            </div>
          )}
          <div className="maintenance-footer">
            <span>Your account and saved progress are safe.</span>
            <button type="button" className="maintenance-admin-link" onClick={onAdminSignIn}>
              {signedIn ? "Switch to Super Admin" : "Super Admin sign in"}{" "}
              <Icon name="arrow-right" />
            </button>
          </div>
        </section>
      </main>
    );
  }

  function CourseCard({
    course,
    paperCount,
    hasReviewedQuiz = false,
    onClick,
  }: {
    course: Course;
    paperCount: number;
    hasReviewedQuiz?: boolean;
    onClick: () => void;
  }) {
    return (
      <button className="course-card" onClick={onClick}>
        <span className="course-icon tone-purple">
          <Icon name="book" />
        </span>
        <span className="course-copy">
          <span className="course-tags">
            <span className="badge badge-purple">{course.university}</span>
            {course.department && <span className="badge">{course.department}</span>}
            {course.is_verified && <span className="badge badge-green">Verified course</span>}
          </span>
          <strong>{course.code}</strong>
          <small>{course.title}</small>
          <span className="course-readiness-row">
            {hasReviewedQuiz ? (
              <span className="badge badge-green">Reviewed quiz ready</span>
            ) : (
              <strong className="course-readiness-state">
                {paperCount ? "Past papers only" : "No study materials yet"}
              </strong>
            )}
            <em>
              {paperCount} approved {paperCount === 1 ? "paper" : "papers"}
            </em>
          </span>
        </span>
        <Icon name="chevron-right" />
      </button>
    );
  }

  const normalizeCatalogLabel = (value: string | null | undefined) =>
    value?.trim().toLocaleLowerCase() ?? "";

  function studyRelevance(
    department: string | null | undefined,
    university: string | null | undefined,
    profile: Profile | null,
  ) {
    const departmentMatch = Boolean(
      normalizeCatalogLabel(department) &&
      normalizeCatalogLabel(department) === normalizeCatalogLabel(profile?.department),
    );
    const universityMatch = Boolean(
      normalizeCatalogLabel(university) &&
      normalizeCatalogLabel(university) === normalizeCatalogLabel(profile?.university),
    );
    if (departmentMatch && universityMatch) return 0;
    if (departmentMatch) return 1;
    if (universityMatch) return 2;
    return 3;
  }

  function sortCoursesForProfile(
    courses: Course[],
    profile: Profile | null,
    papers: Paper[],
    quizzes: QuizSet[],
  ) {
    const quizPaperIds = new Set(
      quizzes.map((quiz) => quiz.paper_id).filter((paperId): paperId is string => paperId !== null),
    );
    const quizReadyCourseIds = new Set(
      papers.filter((paper) => quizPaperIds.has(paper.id)).map((paper) => paper.course_id),
    );
    return [...courses].sort(
      (first, second) =>
        Number(quizReadyCourseIds.has(second.id)) - Number(quizReadyCourseIds.has(first.id)) ||
        studyRelevance(first.department, first.university, profile) -
          studyRelevance(second.department, second.university, profile) ||
        first.university.localeCompare(second.university) ||
        first.code.localeCompare(second.code),
    );
  }

  function sortQuizSetsForProfile(quizzes: QuizSet[], profile: Profile | null) {
    const priority = (quiz: QuizSet) => {
      const departmentMatch = [quiz.audience_department, quiz.course_department].some(
        (label) =>
          normalizeCatalogLabel(label) &&
          normalizeCatalogLabel(label) === normalizeCatalogLabel(profile?.department),
      );
      const universityMatch = [quiz.audience_university, quiz.university].some(
        (label) =>
          normalizeCatalogLabel(label) &&
          normalizeCatalogLabel(label) === normalizeCatalogLabel(profile?.university),
      );
      if (departmentMatch && universityMatch) return 0;
      if (departmentMatch) return 1;
      if (universityMatch) return 2;
      return 3;
    };

    return [...quizzes].sort(
      (first, second) =>
        priority(first) - priority(second) || second.created_at.localeCompare(first.created_at),
    );
  }

  function courseHasReviewedQuiz(course: Course, papers: Paper[], quizzes: QuizSet[]) {
    const coursePaperIds = new Set(
      papers.filter((paper) => paper.course_id === course.id).map((paper) => paper.id),
    );
    return quizzes.some((quiz) => quiz.paper_id !== null && coursePaperIds.has(quiz.paper_id));
  }

  function QuizCatalogCard({
    quiz,
    busy,
    isPro,
    onTake,
    onSpeedRun,
    onReadSource,
  }: {
    quiz: QuizSet;
    busy: boolean;
    isPro: boolean;
    onTake: () => void;
    onSpeedRun?: () => void;
    onReadSource: () => void;
  }) {
    const departments = [
      ...new Set([quiz.audience_department, quiz.course_department].filter(Boolean)),
    ];
    const universities = [...new Set([quiz.audience_university, quiz.university].filter(Boolean))];
    const courseLabel = [quiz.course_code, quiz.course_title].filter(Boolean).join(" · ");

    return (
      <article className="quiz-catalog-card">
        <span className="quiz-card-mark" aria-hidden="true">
          <Icon name="book" />
        </span>
        <div className="quiz-card-copy">
          {courseLabel && <span className="quiz-card-course">{courseLabel}</span>}
          <h2>{quiz.title}</h2>
          <p>{quiz.description || "Reviewed practice questions"}</p>
          <div className="quiz-card-meta">
            <span className="badge badge-green">Reviewed questions</span>
            <small className="quiz-audience-meta">
              {[
                departments.join(" / ") || "General",
                quiz.audience_level,
                universities.join(" / ") || "University context not provided",
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
            {quiz.source_file_path && (
              <button type="button" className="quiz-source-link" onClick={onReadSource}>
                Read source: {quiz.source_file_name ?? "Source paper"}
              </button>
            )}
          </div>
        </div>
        <div className="quiz-card-actions">
          <span className="quiz-card-question-count">
            {quiz.question_count > 10
              ? `10 questions · bank of ${quiz.question_count} reviewed`
              : `${quiz.question_count} questions`}
          </span>
          <Button disabled={busy} onClick={onTake} ariaLabel={`Start quiz: ${quiz.title}`}>
            {busy ? "Loading…" : "Start quiz"}
            <Icon name="arrow-right" />
          </Button>
          {quiz.question_count >= 20 && onSpeedRun && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={onSpeedRun}
              ariaLabel={`Start Speed Run: ${quiz.title}`}
            >
              Speed Run · 20 Q · 15 min
              {!isPro && <span className="badge badge-purple">PRO</span>}
            </Button>
          )}
        </div>
      </article>
    );
  }

  function QuizSetupPage({
    quizzes,
    courses,
    loading,
    busy,
    isPro,
    onTake,
    onSpeedRun,
    onReadSource,
    onRefresh,
    onBrowseCourses,
    onContribute,
  }: {
    quizzes: QuizSet[];
    courses: Course[];
    loading: boolean;
    busy: boolean;
    isPro: boolean;
    onTake: (quizId: string) => void;
    onSpeedRun: (quizId: string) => void;
    onReadSource: (path: string, title: string) => void;
    onRefresh: () => void;
    onBrowseCourses: () => void;
    onContribute: () => void;
  }) {
    const [search, setSearch] = useState("");
    const [level, setLevel] = useState("");
    const [faculty, setFaculty] = useState("");
    const [department, setDepartment] = useState("");
    const quizEntries = useMemo(
      () =>
        quizzes.map((quiz) => {
          const courseCode = normalizeCatalogLabel(quiz.course_code);
          const matchingCourses = courseCode
            ? courses.filter((course) => normalizeCatalogLabel(course.code) === courseCode)
            : [];
          const course =
            matchingCourses.find(
              (item) =>
                normalizeCatalogLabel(item.university) ===
                normalizeCatalogLabel(quiz.university ?? quiz.audience_university),
            ) ?? matchingCourses[0];
          const departments = [quiz.audience_department, quiz.course_department, course?.department]
            .filter((value): value is string => Boolean(value))
            .filter((value, index, values) => values.indexOf(value) === index);
          const levels = [quiz.audience_level, course?.level]
            .filter((value): value is string => Boolean(value))
            .filter((value, index, values) => values.indexOf(value) === index);
          return { quiz, course, departments, levels };
        }),
      [quizzes, courses],
    );
    const levels = Array.from(new Set(quizEntries.flatMap((entry) => entry.levels))).sort((a, b) =>
      a.localeCompare(b),
    );
    const faculties = Array.from(
      new Set(courses.map((course) => course.faculty).filter((value): value is string => !!value)),
    ).sort((a, b) => a.localeCompare(b));
    const departments = Array.from(new Set(quizEntries.flatMap((entry) => entry.departments))).sort(
      (a, b) => a.localeCompare(b),
    );
    const displayed = quizEntries.filter(
      ({ quiz, course, levels: quizLevels, departments: quizDepartments }) => {
        const matchesSearch =
          `${quiz.course_code ?? ""} ${quiz.course_title ?? ""} ${quiz.title} ${quiz.description} ${quiz.university ?? ""} ${quiz.audience_university ?? ""} ${quizDepartments.join(" ")}`
            .toLowerCase()
            .includes(search.trim().toLowerCase());
        return (
          matchesSearch &&
          (!level || quizLevels.includes(level)) &&
          (!faculty || course?.faculty === faculty) &&
          (!department || quizDepartments.includes(department))
        );
      },
    );
    const hasFilters = Boolean(search.trim() || level || faculty || department);
    const clearFilters = () => {
      setSearch("");
      setLevel("");
      setFaculty("");
      setDepartment("");
    };

    return (
      <>
        <PageHeader
          compact
          eyebrow="Published quizzes"
          title="Choose your challenge."
          text="Your department and university matches appear first, but all published quizzes remain available. A moderator approves each question before it goes live."
        />
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search quizzes by course code, title, department, or university"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search course code, title, department, or university"
          />
        </label>
        <CatalogFilterBar
          groupLabel="Filter quizzes"
          chipsLabel="Active quiz filters"
          levels={levels}
          faculties={faculties}
          departments={departments}
          level={level}
          faculty={faculty}
          department={department}
          search={search}
          onLevelChange={setLevel}
          onFacultyChange={setFaculty}
          onDepartmentChange={setDepartment}
          onSearchClear={() => setSearch("")}
          onClearAll={clearFilters}
        />
        <section>
          <div className="section-title">
            <div>
              <span aria-live="polite" aria-atomic="true">
                {displayed.length} {displayed.length === 1 ? "quiz" : "quizzes"}
              </span>
              <h2>Published quizzes</h2>
            </div>
          </div>
          {loading ? (
            <LoadingCards label="Loading published quizzes" />
          ) : displayed.length ? (
            <div className="course-list quiz-catalog-grid">
              {displayed.map(({ quiz }) => (
                <QuizCatalogCard
                  key={quiz.id}
                  quiz={quiz}
                  busy={busy}
                  isPro={isPro}
                  onTake={() => onTake(quiz.id)}
                  onSpeedRun={() => onSpeedRun(quiz.id)}
                  onReadSource={() => {
                    if (quiz.source_file_path) {
                      onReadSource(quiz.source_file_path, `Original source: ${quiz.title}`);
                    }
                  }}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title={hasFilters ? "No matching quizzes" : "No published quizzes found"}
              text={
                hasFilters
                  ? "Try changing or clearing your filters to see more quizzes."
                  : "A quiz appears after a reviewer approves at least one question with an answer key."
              }
              action={hasFilters ? "Clear filters" : "Browse past questions"}
              onAction={hasFilters ? clearFilters : onBrowseCourses}
            />
          )}
          {!loading && !displayed.length && <ContributeCta onAction={onContribute} />}
          {!loading && !quizzes.length && !hasFilters && (
            <div className="admin-actions">
              <Button variant="secondary" disabled={loading} onClick={onRefresh}>
                Refresh quizzes
              </Button>
            </div>
          )}
        </section>
      </>
    );
  }

  function DailyGoalCard({
    status,
    libraryStatus,
    progress,
    loading,
    error,
    hasQuiz,
    showAction = true,
    onQuiz,
    onPlans,
    onPricing,
  }: {
    status: RimblyBillingStatus | null;
    libraryStatus: LibraryAccessStatus | null;
    progress: GameProgress | null;
    loading: boolean;
    error: string | null;
    hasQuiz: boolean;
    showAction?: boolean;
    onQuiz: () => void;
    onPlans: () => void;
    onPricing: () => void;
  }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
      const interval = window.setInterval(() => setNow(Date.now()), 60_000);
      return () => window.clearInterval(interval);
    }, []);

    const didPractice = status?.did_practice_today ?? false;
    const quizRemaining = status
      ? Math.max(0, status.free_quiz_weekly_limit - status.quizzes_used_this_week)
      : null;
    const weeklyQuizLimitReached = Boolean(
      status &&
        !status.is_pro &&
        status.quizzes_used_this_week >= status.free_quiz_weekly_limit,
    );
    const battleRemaining = status
      ? Math.max(0, status.free_battle_limit - status.battle_invites_used_today)
      : null;
    const nextReset = new Date(now);
    nextReset.setUTCHours(24, 0, 0, 0);
    const minutesUntilReset = Math.max(0, Math.ceil((nextReset.getTime() - now) / 60_000));
    const resetTime = `${Math.floor(minutesUntilReset / 60)}h ${minutesUntilReset % 60}m`;
    const weeklyResetTimestamp = Date.parse(status?.quiz_week_resets_at ?? "");
    const nextQuizReset = Number.isFinite(weeklyResetTimestamp)
      ? weeklyResetTimestamp
      : (() => {
          const nextMonday = new Date(now);
          const daysUntilMonday = (8 - nextMonday.getUTCDay()) % 7 || 7;
          nextMonday.setUTCDate(nextMonday.getUTCDate() + daysUntilMonday);
          nextMonday.setUTCHours(0, 0, 0, 0);
          return nextMonday.getTime();
        })();
    const quizMinutesUntilReset = Math.max(0, Math.ceil((nextQuizReset - now) / 60_000));
    const quizResetTime =
      quizMinutesUntilReset >= 24 * 60
        ? `${Math.floor(quizMinutesUntilReset / (24 * 60))}d ${Math.floor((quizMinutesUntilReset % (24 * 60)) / 60)}h`
        : `${Math.floor(quizMinutesUntilReset / 60)}h ${quizMinutesUntilReset % 60}m`;
    const isEvening = new Date(now).getHours() >= 18;
    const isProtectingStreak = (progress?.current_daily_streak ?? 0) > 0;
    const nextMilestone = [3, 7, 14, 30].find(
      (milestone) => milestone > (progress?.best_daily_streak ?? 0),
    );
    const milestoneProgress = nextMilestone
      ? Math.min(100, ((progress?.current_daily_streak ?? 0) / nextMilestone) * 100)
      : 100;

    return (
      <section
        className={`daily-goal-card ${didPractice ? "completed" : ""} ${progress?.current_daily_streak ? "streak-active" : ""}`}
      >
        <div className="daily-goal-main">
          <span className="daily-goal-icon" aria-hidden="true">
            {didPractice ? (
              <Icon name="check" />
            ) : progress?.current_daily_streak ? (
              <Icon name="flame" />
            ) : (
              <Icon name="sparkle" />
            )}
            {progress?.current_daily_streak ? (
              <strong>{progress.current_daily_streak}</strong>
            ) : !didPractice && progress ? (
              <small>DAY 1</small>
            ) : null}
          </span>
          <div>
            <span className="eyebrow">{didPractice ? "Daily goal complete" : "Your daily goal"}</span>
            <h2>
              {didPractice
                ? "You showed up for yourself today."
                : progress?.current_daily_streak
                  ? "Keep your study streak alive today."
                  : progress?.best_daily_streak
                    ? "Restart your streak with one quiz today."
                    : "Start your first study streak today."}
            </h2>
            <p>
              {progress && progress.current_daily_streak > 0
                ? didPractice
                  ? `Your ${progress.current_daily_streak}-day streak is safe. Come back tomorrow to keep it growing.`
                  : `One reviewed quiz today protects your ${progress.current_daily_streak}-day streak.`
                : didPractice
                  ? "You’ve started your streak. Come back tomorrow to make it two days."
                  : progress?.best_daily_streak
                    ? "Start a new streak today: one reviewed quiz logs day one and shows your score with answer review."
                    : "Your first streak starts today: finish a reviewed quiz to see your score, review answers and log day one."}
            </p>
            {isEvening && isProtectingStreak && !didPractice && (
              <p className="daily-streak-warning" role="status">
                A gentle reminder: one practice session before midnight keeps your streak going.
              </p>
            )}
          </div>
        </div>
        {progress && (
          <div className="daily-streak-milestones">
            <div className="daily-streak-milestone-label">
              <strong>
                {nextMilestone ? `${nextMilestone}-day reward` : "All daily streak rewards unlocked"}
              </strong>
              <span>
                {nextMilestone
                  ? `${Math.max(0, nextMilestone - progress.current_daily_streak)} days to go`
                  : "3 · 7 · 14 · 30 days"}
              </span>
            </div>
            <div
              className="daily-streak-track"
              role="progressbar"
              aria-label={
                nextMilestone
                  ? `Progress to ${nextMilestone}-day streak reward`
                  : "All streak rewards unlocked"
              }
              aria-valuemin={0}
              aria-valuemax={nextMilestone ?? 30}
              aria-valuenow={Math.min(progress.current_daily_streak, nextMilestone ?? 30)}
            >
              <span style={{ width: `${milestoneProgress}%` }} />
            </div>
            <div className="daily-streak-badges" aria-label="Daily streak rewards">
              {[3, 7, 14, 30].map((days) => (
                <span className={progress.best_daily_streak >= days ? "earned" : ""} key={days}>
                  {days} days {progress.best_daily_streak >= days && <Icon name="check" />}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="daily-goal-footer">
          <div className="daily-goal-allowances" aria-label="Free quiz and battle allowances">
            {loading ? (
              <span className="daily-goal-usage" role="status">
                Loading free allowances…
              </span>
            ) : status ? (
              <>
                <span className="daily-goal-usage">
                  {status.is_pro
                    ? `Quizzes: ${status.quizzes_used_this_week} this week`
                    : `Quizzes: ${status.quizzes_used_this_week}/${status.free_quiz_weekly_limit} this week · ${quizRemaining} left`}
                </span>
                <span className="daily-goal-usage">
                  {status.is_pro
                    ? `Battles: ${status.battle_invites_used_today} invites today`
                    : `Battles: ${status.battle_invites_used_today}/${status.free_battle_limit} invites · ${battleRemaining} left`}
                </span>
                {libraryStatus && (
                  <span className="daily-goal-usage">
                    {libraryStatus.is_pro
                      ? "Past papers: full library access"
                      : `Past papers: ${libraryStatus.documents_used}/${libraryStatus.free_document_limit} used · ${libraryStatus.documents_remaining ?? Math.max(0, libraryStatus.free_document_limit - libraryStatus.documents_used)} left`}
                  </span>
                )}
                <span className="daily-goal-usage daily-goal-reset">
                  {status.is_pro
                    ? `Battle invites reset in ${resetTime}`
                    : `Quiz limit resets in ${quizResetTime} UTC · battle invites reset in ${resetTime}`}
                </span>
              </>
            ) : (
              <button type="button" className="daily-goal-usage-link" onClick={onPlans}>
                {error ? "Usage unavailable · Check plans" : "See your weekly quiz limits"}
              </button>
            )}
          </div>
          {showAction && (
            <div className="daily-goal-actions">
              <Button onClick={weeklyQuizLimitReached ? onPricing : onQuiz}>
                {weeklyQuizLimitReached
                  ? "Get unlimited quizzes"
                  : didPractice
                    ? "Take another quiz"
                    : hasQuiz
                      ? "Start today’s quiz"
                      : "Browse quizzes"}
              </Button>
            </div>
          )}
        </div>
        {error && !status && (
          <small className="daily-goal-error" role="status">
            Usage could not load: {error}
          </small>
        )}
        {didPractice && status && !status.is_pro && quizRemaining !== null && quizRemaining > 0 && (
          <small className="daily-goal-bonus" role="status">
            Daily goal complete. You have {quizRemaining}{" "}
            {quizRemaining === 1 ? "free quiz" : "free quizzes"} left this week.
          </small>
        )}
      </section>
    );
  }

  function GiveawayCard() {
    const [status, setStatus] = useState<GiveawayStatus | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [claimOpen, setClaimOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [phone, setPhone] = useState("");
    const [bankName, setBankName] = useState("");
    const [accountName, setAccountName] = useState("");
    const [accountNumber, setAccountNumber] = useState("");
    const [board, setBoard] = useState<GiveawayBoardEntry[]>([]);

    const load = useCallback(async () => {
      try {
        const [nextStatus, nextBoard] = await Promise.all([
          getMyGiveawayStatus(),
          getGiveawayBoard().catch(() => [] as GiveawayBoardEntry[]),
        ]);
        setStatus(nextStatus);
        setBoard(nextBoard);
        setLoadError(null);
      } catch (error) {
        setLoadError(getErrorMessage(error, "Giveaway progress could not load."));
      }
    }, []);

    useEffect(() => {
      void load();
    }, [load]);

    if (loadError) {
      return (
        <section className="giveaway-card" role="status">
          <span className="eyebrow">Streak giveaway</span>
          <p>{loadError}</p>
          <Button variant="secondary" onClick={() => void load()}>
            Retry
          </Button>
        </section>
      );
    }
    if (!status?.campaign) return null;

    const campaign = status.campaign;
    const currentRun = Math.min(status.current_run_days ?? 0, campaign.required_days);
    const bestRun = Math.min(status.best_run_days ?? 0, campaign.required_days);
    const claimStatus = status.claim?.status;
    const reasonText: Record<string, string> = {
      no_campaign: "This giveaway has closed.",
      wrong_university: "This giveaway is for students of the named university only.",
      not_qualified: "Your streak has not reached the required days yet.",
      spots_full: "All winner spots for this giveaway are taken.",
      phone_invalid: "Enter a valid phone number.",
      bank_invalid: "Check your bank name, account name and 10 digit account number.",
      duplicate_claim:
        "That phone, device or bank account already has a claim in this giveaway.",
    };

    const handleClaim = async (event: FormEvent) => {
      event.preventDefault();
      setBusy(true);
      setFormError(null);
      try {
        const result = await submitGiveawayClaim({
          phoneNumber: phone,
          deviceFingerprint: getOrCreateDeviceId(),
          bankName,
          accountName,
          accountNumber,
        });
        if (!result.submitted) {
          setFormError(reasonText[result.reason ?? ""] ?? "Your claim could not be sent.");
          return;
        }
        setClaimOpen(false);
        await load();
      } catch (error) {
        setFormError(getErrorMessage(error, "Your claim could not be sent."));
      } finally {
        setBusy(false);
      }
    };

    const lagosHour = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Lagos",
        hour: "numeric",
        hourCycle: "h23",
      }).format(new Date()),
    );
    const atRisk = !status.studied_today && currentRun > 0 && !status.qualified;
    const checkInText = status.qualified
      ? "Streak complete. You are in the money zone."
      : status.studied_today
        ? `Day ${currentRun} locked in. Come back tomorrow to grow the flame.`
        : atRisk && lagosHour >= 20
          ? `Your ${currentRun} day run ends at midnight. One quiz now saves it.`
          : atRisk
            ? `Your ${currentRun} day run is alive. One quiz today keeps it burning.`
            : "No entry form. Complete one reviewed quiz today and your streak starts.";

    const handleShareCard = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#5233a4";
      ctx.fillRect(0, 0, 1080, 1350);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(0, 1080, 1080, 270);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "bold 64px Arial";
      ctx.fillText("RIMBLY STREAK GIVEAWAY", 540, 180);
      ctx.font = "bold 150px Arial";
      ctx.fillText(`₦${campaign.reward_ngn.toLocaleString("en-NG")}`, 540, 380);
      ctx.font = "56px Arial";
      ctx.fillText(`${campaign.required_days} days in a row wins`, 540, 480);
      ctx.font = "120px Arial";
      ctx.fillText("🔥".repeat(Math.max(currentRun, 1)), 540, 680);
      ctx.font = "bold 72px Arial";
      ctx.fillText(
        currentRun > 0 ? `I am on day ${currentRun}` : "My streak starts today",
        540,
        830,
      );
      ctx.font = "48px Arial";
      ctx.fillText(`${campaign.spots_left ?? 0} winner spots left`, 540, 930);
      ctx.fillStyle = "#202638";
      ctx.font = "bold 60px Arial";
      ctx.fillText("rimbly.vercel.app", 540, 1220);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob) return;
      const file = new File([blob], "rimbly-streak-giveaway.png", {
        type: "image/png",
      });
      const nav = navigator as Navigator & {
        canShare?: (data: { files: File[] }) => boolean;
        share?: (data: { files: File[]; title: string; text: string }) => Promise<void>;
      };
      if (nav.canShare?.({ files: [file] }) && nav.share) {
        await nav.share({
          files: [file],
          title: "Rimbly streak giveaway",
          text: `₦${campaign.reward_ngn.toLocaleString("en-NG")} for a ${campaign.required_days} day study streak on Rimbly. https://rimbly.vercel.app`,
        });
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "rimbly-streak-giveaway.png";
      link.click();
      URL.revokeObjectURL(url);
    };

    return (
      <section className="giveaway-card">
        <div className="giveaway-card-head">
          <div>
            <span className="eyebrow">Streak giveaway</span>
            <h2>{campaign.title}</h2>
            <p>
              Complete a reviewed quiz on {campaign.required_days} days in a row and claim ₦
              {campaign.reward_ngn.toLocaleString("en-NG")}. {campaign.spots_left ?? 0} of{" "}
              {campaign.max_winners} winner spots left. Ends{" "}
              {formatLagosDateTime(campaign.ends_at)} Lagos time.
            </p>
          </div>
          <strong className="giveaway-reward">
            ₦{campaign.reward_ngn.toLocaleString("en-NG")}
          </strong>
        </div>
        <div
          className="giveaway-track"
          role="progressbar"
          aria-label="Giveaway streak progress"
          aria-valuemin={0}
          aria-valuemax={campaign.required_days}
          aria-valuenow={currentRun}
        >
          <span
            style={{ width: `${(currentRun / campaign.required_days) * 100}%` }}
          />
        </div>
        <p className="giveaway-progress-text">
          {claimStatus === "paid"
            ? "Your payout has been sent. Thank you for studying with Rimbly."
            : claimStatus === "approved"
              ? "Your claim passed review. Your payout is being prepared."
              : claimStatus === "pending_review"
                ? "Your claim is in review. We will notify you here once it is checked."
                : claimStatus === "rejected"
                  ? `Your claim was not approved.${status.claim?.rejection_reason ? ` Reason: ${status.claim.rejection_reason}` : ""}`
                  : status.qualified
                    ? `You did it: ${bestRun} days in a row. Claim your reward below.`
                    : `${currentRun} of ${campaign.required_days} days in your current run. One reviewed quiz today keeps it alive.`}
        </p>
        <p className={`giveaway-checkin${atRisk && lagosHour >= 20 ? " giveaway-checkin-risk" : ""}`}>
          {"🔥".repeat(Math.max(currentRun, 1))} {checkInText}
        </p>
        {status.qualified && !status.claim && !claimOpen && (
          <Button onClick={() => setClaimOpen(true)}>Claim my reward</Button>
        )}
        {claimOpen && (
          <form className="giveaway-claim-form" onSubmit={handleClaim}>
            {formError && <Feedback error={formError} clear={() => setFormError(null)} />}
            <label>
              <span>Phone number</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                autoComplete="tel"
                required
              />
            </label>
            <label>
              <span>Bank name</span>
              <input
                value={bankName}
                onChange={(event) => setBankName(event.target.value)}
                autoComplete="off"
                required
              />
            </label>
            <label>
              <span>Account name</span>
              <input
                value={accountName}
                onChange={(event) => setAccountName(event.target.value)}
                autoComplete="name"
                required
              />
            </label>
            <label>
              <span>Account number</span>
              <input
                value={accountNumber}
                onChange={(event) =>
                  setAccountNumber(event.target.value.replace(/[^0-9]/g, "").slice(0, 10))
                }
                inputMode="numeric"
                pattern="[0-9]{10}"
                required
              />
            </label>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending claim…" : "Send claim for review"}
            </Button>
          </form>
        )}
        {board.length > 0 && (
          <div className="giveaway-board">
            <strong>Live streak board</strong>
            <ol>
              {board.map((entry, index) => (
                <li key={`${entry.first_name}-${index}`} className={entry.is_me ? "giveaway-board-me" : ""}>
                  <span>
                    {index + 1}. {entry.first_name}
                    {entry.is_me ? " (you)" : ""}
                  </span>
                  <span>
                    {"🔥".repeat(Math.min(entry.run_days, campaign.required_days))}{" "}
                    {entry.run_days} {entry.run_days === 1 ? "day" : "days"}
                    {entry.qualified ? " · qualified" : ""}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
        <Button variant="secondary" onClick={() => void handleShareCard()}>
          Share my streak card
        </Button>
        <details className="giveaway-terms">
          <summary>Giveaway terms</summary>
          <p>{campaign.terms}</p>
        </details>
      </section>
    );
  }

  function LearningProgressCard({
    attempts,
    papers,
    courses,
    progress,
    progressLoading,
    progressError,
    animationsDisabled,
    onToggleAnimations,
    recoveryBusy,
    onRecoverStreak,
    onQuiz,
    onBattle,
    onLeaderboard,
  }: {
    attempts: QuizAttempt[];
    papers: Paper[];
    courses: Course[];
    progress: GameProgress | null;
    progressLoading: boolean;
    progressError: string | null;
    animationsDisabled: boolean;
    onToggleAnimations: () => void;
    recoveryBusy: boolean;
    onRecoverStreak: () => void;
    onQuiz: () => void;
    onBattle: () => void;
    onLeaderboard: () => void;
  }) {
    const now = new Date();
    const todayKey = now.toDateString();
    const startOfWeek = new Date(now);
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(startOfWeek.getDate() - ((startOfWeek.getDay() + 6) % 7));
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 7);
    const todaysAttempts = attempts.filter(
      (attempt) => new Date(attempt.created_at).toDateString() === todayKey,
    );
    const weeksAttempts = attempts.filter((attempt) => {
      const date = new Date(attempt.created_at);
      return date >= startOfWeek && date < endOfWeek;
    });
    const studyDays = new Set(
      weeksAttempts.map((attempt) => new Date(attempt.created_at).toDateString()),
    );
    const dailyMission = progress?.missions.daily_quiz;
    const weeklyStudyMission = progress?.missions.weekly_study_days;
    const weeklyBattleMission = progress?.missions.weekly_battle;
    const streakRecovery = progress?.streak_recovery;
    const dailyGoalComplete = dailyMission?.completed ?? todaysAttempts.length > 0;
    const weeklyStudyDays = weeklyStudyMission?.progress ?? studyDays.size;
    const attemptsWithPrevious = attempts.map((attempt, index) => {
      const previousAttempt = attempts
        .slice(index + 1)
        .find(
          (candidate) =>
            (attempt.quiz_id && candidate.quiz_id === attempt.quiz_id) ||
            (attempt.paper_id && candidate.paper_id === attempt.paper_id),
        );
      return { attempt, previousAttempt };
    });
    const latestPreviousAttempt = attemptsWithPrevious[0]?.previousAttempt;
    const scoreChange =
      attempts[0] && latestPreviousAttempt
        ? attempts[0].score_percent - latestPreviousAttempt.score_percent
        : null;
    const improvements = attemptsWithPrevious.filter(
      ({ attempt, previousAttempt }) =>
        previousAttempt && attempt.score_percent > previousAttempt.score_percent,
    ).length;
    const courseById = new Map(courses.map((course) => [course.id, course]));
    const paperCourseById = new Map(papers.map((paper) => [paper.id, paper.course_id]));
    const courseScores = new Map<string, { total: number; count: number }>();
    for (const attempt of attempts) {
      const courseId = attempt.paper_id ? paperCourseById.get(attempt.paper_id) : undefined;
      if (!courseId) continue;
      const score = courseScores.get(courseId) ?? { total: 0, count: 0 };
      score.total += attempt.score_percent;
      score.count += 1;
      courseScores.set(courseId, score);
    }
    const rankedCourses = [...courseScores.entries()]
      .map(([courseId, score]) => ({
        course: courseById.get(courseId),
        average: Math.round(score.total / score.count),
        count: score.count,
      }))
      .filter((item): item is { course: Course; average: number; count: number } =>
        Boolean(item.course),
      )
      .sort((first, second) => second.average - first.average);
    const strongestCourse = rankedCourses[0];
    const weakestCourse = rankedCourses.length > 1 ? rankedCourses.at(-1) : undefined;
    const quizzesCompleted = progress?.quizzes_completed ?? attempts.length;
    const points = progress?.points ?? 0;
    const bestStreak = progress?.best_daily_streak ?? 0;
    const rankSteps = [
      { name: "Rookie", points: 0, quizzes: 0, streak: 0, improvements: 0 },
      { name: "Learner", points: 100, quizzes: 3, streak: 2, improvements: 0 },
      { name: "Scholar", points: 300, quizzes: 6, streak: 3, improvements: 1 },
      { name: "Advanced Scholar", points: 700, quizzes: 12, streak: 7, improvements: 1 },
      { name: "Academic Champion", points: 1400, quizzes: 20, streak: 14, improvements: 3 },
      { name: "Elite Scholar", points: 2500, quizzes: 35, streak: 30, improvements: 5 },
    ];
    const qualifies = (step: (typeof rankSteps)[number]) =>
      points >= step.points &&
      quizzesCompleted >= step.quizzes &&
      bestStreak >= step.streak &&
      improvements >= step.improvements;
    let rankIndex = 0;
    for (let index = 1; index < rankSteps.length; index += 1) {
      if (qualifies(rankSteps[index])) rankIndex = index;
    }
    const currentRank = rankSteps[rankIndex];
    const nextRank = rankSteps[rankIndex + 1];
    const quizzesToNextRank = nextRank ? Math.max(0, nextRank.quizzes - quizzesCompleted) : 0;
    const daysToNextRank = nextRank ? Math.max(0, nextRank.streak - bestStreak) : 0;
    const rankProgress = nextRank
      ? Math.min(
          100,
          Math.round(
            Math.min(points / nextRank.points, 1) *
              Math.min(quizzesCompleted / nextRank.quizzes, 1) *
              Math.min(bestStreak / nextRank.streak, 1) *
              (nextRank.improvements ? Math.min(improvements / nextRank.improvements, 1) : 1) *
              100,
          ),
        )
      : 100;
    const weeklyTarget = 3;
    const weeklyDays = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(startOfWeek);
      day.setDate(day.getDate() + index);
      const dayAttempts = weeksAttempts.filter(
        (attempt) => new Date(attempt.created_at).toDateString() === day.toDateString(),
      ).length;
      return {
        label: day.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1),
        count: dayAttempts,
        isToday: day.toDateString() === todayKey,
      };
    });
    const badges: { name: string; icon: IconName; earned: boolean; detail: string }[] = [
      {
        name: "First Steps",
        icon: "sparkle",
        earned:
          progress?.badges.some((badge) => badge.badge_id === "first_steps") ?? attempts.length > 0,
        detail: "Complete your first quiz",
      },
      {
        name: "Consistent Scholar",
        icon: "flame",
        earned:
          (progress?.badges.some((badge) => badge.badge_id === "daily_7") ?? false) ||
          bestStreak >= 7,
        detail: "Study for seven days in a row",
      },
      {
        name: "Comeback",
        icon: "trending-up",
        earned:
          (progress?.badges.some((badge) => badge.badge_id === "comeback") ?? false) ||
          improvements > 0,
        detail: "Improve on a previous score",
      },
      {
        name: "Perfect Run",
        icon: "star",
        earned:
          (progress?.badges.some((badge) => badge.badge_id === "perfect_score") ?? false) ||
          attempts.some((attempt) => attempt.score_percent === 100),
        detail: "Score 100% on a quiz",
      },
      {
        name: "Helpful Contributor",
        icon: "heart",
        earned: progress?.badges.some((badge) => badge.badge_id === "helpful_contributor") ?? false,
        detail: "Share a resource that helps classmates",
      },
      {
        name: "Campus Connector",
        icon: "target",
        earned: progress?.badges.some((badge) => badge.badge_id === "campus_connector") ?? false,
        detail: "Help a classmate get started on Rimbly",
      },
      {
        name: "Night Owl",
        icon: "moon",
        earned: attempts.some((attempt) => {
          const hour = new Date(attempt.created_at).getHours();
          return hour >= 21 || hour < 5;
        }),
        detail: "Complete a late-night study session",
      },
    ];
    return (
      <section className={`learning-progress-card ${animationsDisabled ? "motion-disabled" : ""}`}>
        <header className="learning-progress-heading">
          <div>
            <span className="eyebrow">Your learning journey</span>
            <h2>
              {progressLoading
                ? "Loading progress…"
                : progress
                  ? currentRank.name
                  : "Rank unavailable"}
            </h2>
            <p>Progress is built from practice, consistency and improvement.</p>
          </div>
          <button
            type="button"
            className="celebration-toggle"
            aria-pressed={animationsDisabled}
            onClick={onToggleAnimations}
          >
            {animationsDisabled ? "Animations off" : "Animations on"}
          </button>
        </header>

        <div className="learning-xp-panel">
          <div className="learning-xp-topline">
            <span>
              <strong>{progressLoading ? "…" : progress ? points.toLocaleString() : "—"}</strong> XP
            </span>
            <span>
              {progressLoading
                ? "Syncing your XP"
                : progress
                  ? nextRank
                    ? `${nextRank.name} next`
                    : "Top scholar rank"
                  : "Progress unavailable"}
            </span>
          </div>
          <div
            className="learning-progress-track"
            role="progressbar"
            aria-label="Progress toward next scholar rank"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={rankProgress}
          >
            <span style={{ width: `${rankProgress}%` }} />
          </div>
          <small>
            {progressLoading
              ? "Loading your saved study progress…"
              : progressError
                ? `Game progress could not load: ${progressError}`
                : !progress
                  ? "Your quiz activity is still available below."
                  : nextRank
                    ? `${[
                        // List only the requirements still outstanding. Showing
                        // "0 XP · 0 quizzes" for goals already met reads as if
                        // the student has no XP and no quizzes at all.
                        Math.max(0, nextRank.points - points) > 0
                          ? `${Math.max(0, nextRank.points - points)} XP`
                          : null,
                        quizzesToNextRank > 0
                          ? `${quizzesToNextRank} ${quizzesToNextRank === 1 ? "quiz" : "quizzes"}`
                          : null,
                        daysToNextRank > 0
                          ? `${daysToNextRank} ${daysToNextRank === 1 ? "streak day" : "streak days"}`
                          : null,
                        Math.max(0, nextRank.improvements - improvements) > 0
                          ? `${Math.max(0, nextRank.improvements - improvements)} score improvements`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")} to ${nextRank.name}`
                    : "You’ve reached the highest scholar rank."}
          </small>
        </div>

        {streakRecovery?.eligible ? (
          <div className="streak-recovery-callout" role="status">
            <div>
              <strong>
                {streakRecovery.can_recover
                  ? "Welcome back. Your progress is still here."
                  : "Welcome back. A difficult day doesn’t erase your effort."}
              </strong>
              <p>
                {streakRecovery.can_recover
                  ? `Your ${streakRecovery.eligible_streak_days}-day streak can be restored today. You have ${streakRecovery.tokens} recovery ${streakRecovery.tokens === 1 ? "token" : "tokens"}.`
                  : `You had a ${streakRecovery.eligible_streak_days}-day streak. Start a new one whenever you’re ready.`}
              </p>
            </div>
            {streakRecovery.can_recover && (
              <Button disabled={recoveryBusy} onClick={onRecoverStreak}>
                {recoveryBusy ? "Restoring…" : "Use a recovery token"}
              </Button>
            )}
          </div>
        ) : streakRecovery && streakRecovery.tokens > 0 ? (
          <p className="streak-recovery-note">
            {streakRecovery.tokens} streak{" "}
            {streakRecovery.tokens === 1 ? "recovery token is" : "recovery tokens are"} ready if you
            need a gentle reset.
          </p>
        ) : null}

        <div className="learning-insights">
          <article>
            <span>Latest score</span>
            <strong>{attempts[0] ? `${attempts[0].score_percent}%` : "—"}</strong>
            <small>
              {scoreChange === null
                ? "Your next quiz starts the comparison"
                : `${scoreChange > 0 ? "+" : ""}${scoreChange} points vs. previous`}
            </small>
          </article>
          <article>
            <span>Strongest course</span>
            <strong>{strongestCourse?.course.code ?? "—"}</strong>
            <small>
              {strongestCourse
                ? `${strongestCourse.average}% average`
                : "Scores appear after practice"}
            </small>
          </article>
          <article>
            <span>Focus opportunity</span>
            <strong>{weakestCourse?.course.code ?? "—"}</strong>
            <small>
              {weakestCourse
                ? `${weakestCourse.average}% average · keep building`
                : "Try a course to find your strengths"}
            </small>
          </article>
        </div>

        <div className="learning-weekly">
          <div className="learning-section-label">
            <div>
              <span className="eyebrow">Weekly rhythm</span>
              <strong>
                {Math.min(weeklyStudyDays, weeklyTarget)} of {weeklyTarget} study days
              </strong>
            </div>
            <span>
              {weeksAttempts.length} {weeksAttempts.length === 1 ? "quiz" : "quizzes"} this week
            </span>
          </div>
          <div className="learning-week-bars" aria-label={`${weeklyStudyDays} study days this week`}>
            {weeklyDays.map((day, index) => (
              <span
                className={`${day.count ? "studied" : ""} ${day.isToday ? "today" : ""}`}
                key={`${day.label}-${index}`}
              >
                <i style={{ height: `${day.count ? Math.min(100, 34 + day.count * 24) : 12}%` }} />
                <small>{day.label}</small>
              </span>
            ))}
          </div>
        </div>

        <div className="learning-missions">
          <div className="learning-section-label">
            <div>
              <span className="eyebrow">Small steps, real progress</span>
              <strong>This week’s study missions</strong>
            </div>
          </div>
          <div className="learning-mission-list">
            <article>
              <Icon name="target" />
              <div>
                <strong>Complete today’s study goal</strong>
                <small>
                  {dailyGoalComplete
                    ? `Done · +${dailyMission?.xp_earned ?? dailyMission?.xp_reward ?? 20} XP earned`
                    : `Finish one quiz · +${dailyMission?.xp_reward ?? 20} XP`}
                </small>
              </div>
              <b>{dailyGoalComplete ? <Icon name="check" /> : "Start"}</b>
            </article>
            <article>
              <Icon name="sparkle" />
              <div>
                <strong>Study on three days</strong>
                <small>
                  {Math.min(weeklyStudyDays, weeklyStudyMission?.target ?? weeklyTarget)} of{" "}
                  {weeklyStudyMission?.target ?? weeklyTarget} days · +
                  {weeklyStudyMission?.completed
                    ? `${weeklyStudyMission.xp_earned} XP earned`
                    : `${weeklyStudyMission?.xp_reward ?? 50} XP`}
                </small>
              </div>
              <b>
                {weeklyStudyMission?.completed
                  ? <Icon name="check" />
                  : `${Math.max(0, (weeklyStudyMission?.target ?? weeklyTarget) - weeklyStudyDays)} left`}
              </b>
            </article>
            <article>
              <Icon name="trending-up" />
              <div>
                <strong>
                  {weakestCourse ? `Revisit ${weakestCourse.course.code}` : "Explore a new course"}
                </strong>
                <small>
                  {weakestCourse
                    ? "A little practice can strengthen this area"
                    : "Find a course that interests you"}
                </small>
              </div>
              <b>
                {weakestCourse
                  ? weeksAttempts.some(
                      (attempt) =>
                        attempt.paper_id &&
                        paperCourseById.get(attempt.paper_id) === weakestCourse.course.id,
                    )
                    ? <Icon name="check" />
                    : "Try it"
                  : "Browse"}
              </b>
            </article>
            <article>
              <Icon name="swords" />
              <div>
                <strong>Win a study battle</strong>
                <small>
                  {weeklyBattleMission?.completed
                    ? `Done · +${weeklyBattleMission.xp_earned} XP earned`
                    : `Win once this week · +${weeklyBattleMission?.xp_reward ?? 30} XP`}
                </small>
              </div>
              <button type="button" onClick={onBattle} disabled={weeklyBattleMission?.completed}>
                {weeklyBattleMission?.completed ? "Done" : "Battle"}
              </button>
            </article>
          </div>
          <div className="learning-mission-actions">
            <Button onClick={onQuiz}>Continue studying</Button>
            <Button variant="secondary" onClick={onLeaderboard}>
              See community progress
            </Button>
          </div>
        </div>

        <div className="learning-achievements">
          <div className="learning-section-label">
            <div>
              <span className="eyebrow">Recognition for showing up</span>
              <strong>Your achievements</strong>
            </div>
          </div>
          <div className="learning-badges">
            {badges.map((badge) => (
              <article className={badge.earned ? "earned" : ""} key={badge.name} title={badge.detail}>
                <Icon name={badge.icon} />
                <strong>{badge.name}</strong>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  function DailyChallengeCard({
    quiz,
    leaders,
    leadersLoading,
    leadersError,
    userId,
    onStart,
  }: {
    quiz: QuizSet | null;
    leaders: DailyChallengeLeader[];
    leadersLoading: boolean;
    leadersError: string | null;
    userId: string;
    onStart: () => void;
  }) {
    const myRank = leaders.findIndex((leader) => leader.user_id === userId);

    return (
      <section className="daily-challenge-card">
        <div className="daily-challenge-heading">
          <div>
            <span className="eyebrow">Same questions for everyone today</span>
            <h2>Daily challenge</h2>
          </div>
          <span className="daily-challenge-mark" aria-hidden="true">
            <Icon name="sparkle" />
          </span>
        </div>
        {quiz ? (
          <>
            <div className="daily-challenge-copy">
              <strong>{quiz.title}</strong>
              <span>
                {quiz.course_code ? `${quiz.course_code} · ` : ""}
                10 questions · Challenge changes at 00:00 UTC
              </span>
            </div>
            <div className="daily-challenge-action">
              <Button variant="secondary" onClick={onStart}>
                Take today’s challenge
              </Button>
              {myRank >= 0 && (
                <span>
                  You’re #{myRank + 1} today · {leaders[myRank].correct_count}/
                  {leaders[myRank].total_questions} correct
                </span>
              )}
            </div>
            <div className="daily-challenge-board">
              <strong>Today’s leaderboard</strong>
              {leadersError ? (
                <p className="daily-challenge-error" role="alert">
                  Leaderboard unavailable: {leadersError}
                </p>
              ) : leadersLoading ? (
                <p className="field-note" role="status">
                  Loading today’s scores…
                </p>
              ) : leaders.length ? (
                leaders.slice(0, 3).map((leader, index) => (
                  <div
                    className={`daily-challenge-leader ${leader.user_id === userId ? "me" : ""}`}
                    key={leader.user_id}
                  >
                    <span>
                      #{index + 1} · {leader.full_name || "Student"}
                      {leader.user_id === userId ? " (you)" : ""}
                    </span>
                    <strong>
                      {leader.correct_count}/{leader.total_questions}
                    </strong>
                  </div>
                ))
              ) : (
                <p className="field-note">Be the first to post a score today.</p>
              )}
            </div>
          </>
        ) : (
          <p className="field-note">
            Today’s challenge will appear when a quiz with at least 10 reviewed questions is
            available.
          </p>
        )}
      </section>
    );
  }

  function CampusActivityCard({
    university,
    leaders,
    loading,
    error,
    userId,
  }: {
    university: string | null;
    leaders: Leader[];
    loading: boolean;
    error: string | null;
    userId: string;
  }) {
    const myRank = leaders.findIndex((leader) => leader.user_id === userId);

    return (
      <section className="campus-activity-card" aria-live="polite">
        <span className="eyebrow">Your campus this week</span>
        {error ? (
          <p role="status">Campus activity is unavailable right now.</p>
        ) : loading ? (
          <p role="status">Checking this week’s university rankings…</p>
        ) : leaders.length ? (
          <p>
            {myRank >= 0
              ? `You’re #${myRank + 1} at ${university} this week. ${leaders.length} students have earned points so far.`
              : `${leaders.length} students at ${university} have earned points this week. Join them with a practice session.`}
          </p>
        ) : (
          <p>No one from {university ?? "your university"} has scored this week yet. Be the first.</p>
        )}
      </section>
    );
  }

  function UniversityBattleActivityCard({
    university,
    activity,
    loading,
    error,
  }: {
    university: string | null;
    activity: UniversityBattleActivity | null;
    loading: boolean;
    error: string | null;
  }) {
    return (
      <section className="battle-social-proof card" aria-live="polite">
        <span className="eyebrow">{university || "Your university"} · last 7 days</span>
        {error ? (
          <p>Recent university battle activity is unavailable right now.</p>
        ) : loading ? (
          <p role="status">Checking recent university battles…</p>
        ) : (
          <>
            {activity?.completed_battles_this_week !== null &&
            activity?.completed_battles_this_week !== undefined ? (
              <p>
                <strong>{activity.completed_battles_this_week} battles</strong> completed at your
                university recently. Start one with a classmate or share a link for later.
              </p>
            ) : activity?.recent_battles.length ? (
              <p>Recent students at your university have started finishing battles together.</p>
            ) : (
              <p>
                Every campus battle starts somewhere. Create a shareable invite and be among the first
                students to finish one this week.
              </p>
            )}
            {activity?.recent_battles.length ? (
              <ol className="battle-social-proof-list">
                {activity.recent_battles.map((battle) => (
                  <li key={`${battle.quiz_title}-${battle.completed_at}`}>
                    <span>{battle.quiz_title}</span>
                    <small>{new Date(battle.completed_at).toLocaleDateString()}</small>
                  </li>
                ))}
              </ol>
            ) : null}
          </>
        )}
      </section>
    );
  }

  function WeeklyResetNote() {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
      const interval = window.setInterval(() => setNow(Date.now()), 60_000);
      return () => window.clearInterval(interval);
    }, []);

    const reset = new Date(now);
    const daysUntilMonday = (8 - reset.getUTCDay()) % 7 || 7;
    reset.setUTCDate(reset.getUTCDate() + daysUntilMonday);
    reset.setUTCHours(0, 0, 0, 0);
    const remaining = Math.max(0, reset.getTime() - now);
    const days = Math.floor(remaining / 86_400_000);
    const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
    const minutes = Math.floor((remaining % 3_600_000) / 60_000);
    const timeLeft = days ? `${days}d ${hours}h` : `${hours}h ${minutes}m`;

    return (
      <p
        className="leaderboard-period-note"
        role="timer"
        aria-label={`Weekly leaderboard resets in ${timeLeft}`}
      >
        Weekly leaderboard resets in <strong>{timeLeft}</strong> · every Monday at 00:00 UTC.
      </p>
    );
  }

  function SubscriptionPage({
    status,
    loading,
    error,
    paymentReference,
    checkoutBusy,
    attempts,
    papers,
    courses,
    onRefresh,
    onChoosePlan,
    onPromoRedeemed,
    onTrialStarted,
  }: {
    status: RimblyBillingStatus | null;
    loading: boolean;
    error: string | null;
    paymentReference: string | null;
    checkoutBusy: boolean;
    attempts: QuizAttempt[];
    papers: Paper[];
    courses: Course[];
    onRefresh: () => void;
    onChoosePlan: (planId: RimblyPlanId, promoRedemptionId: string | null) => void;
    onPromoRedeemed: () => void;
    onTrialStarted: () => void;
  }) {
    const [selectedPlanId, setSelectedPlanId] = useState<RimblyPlanId | null>(null);
    const selectedPlan = rimblyProPlans.find((plan) => plan.id === selectedPlanId) ?? null;
    const paymentMatches = Boolean(
      paymentReference && status?.latest_payment_ref === paymentReference,
    );
    const paymentPaid = paymentMatches && status?.latest_payment_status === "paid";
    const paymentFailed = paymentMatches && status?.latest_payment_status === "failed";

    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentAttempts = attempts
      .filter((attempt) => new Date(attempt.created_at).getTime() >= cutoff)
      .sort((first, second) => first.created_at.localeCompare(second.created_at));
    const completedQuestions = recentAttempts.reduce(
      (total, attempt) => total + attempt.total_questions,
      0,
    );
    const correctAnswers = recentAttempts.reduce(
      (total, attempt) => total + attempt.correct_count,
      0,
    );
    const averageScore = recentAttempts.length
      ? Math.round(
          recentAttempts.reduce((total, attempt) => total + attempt.score_percent, 0) /
            recentAttempts.length,
        )
      : 0;
    const paperById = new Map(papers.map((paper) => [paper.id, paper]));
    const courseById = new Map(courses.map((course) => [course.id, course]));
    const courseResults = new Map<string, { label: string; correct: number; total: number }>();
    for (const attempt of recentAttempts) {
      const paper = attempt.paper_id ? paperById.get(attempt.paper_id) : undefined;
      const course = paper ? courseById.get(paper.course_id) : undefined;
      const key = course?.id ?? attempt.quiz_title ?? attempt.id;
      const result = courseResults.get(key) ?? {
        label: course ? `${course.code} · ${course.title}` : (attempt.quiz_title ?? "Practice quiz"),
        correct: 0,
        total: 0,
      };
      result.correct += attempt.correct_count;
      result.total += attempt.total_questions;
      courseResults.set(key, result);
    }
    const courseBreakdown = [...courseResults.values()]
      .map((result) => ({
        ...result,
        accuracy: result.total ? Math.round((result.correct / result.total) * 100) : 0,
      }))
      .sort((first, second) => second.accuracy - first.accuracy)
      .slice(0, 5);

    return (
      <>
        <section className="billing-pro-hero" aria-labelledby="billing-pro-title">
          <div className="billing-pro-hero-copy">
            <span className="billing-pro-kicker">
              <Icon name="sparkle" /> RIMBLY PRO
            </span>
            <h1 id="billing-pro-title">
              {status?.is_pro ? "Keep your study momentum." : "Make more room to improve."}
            </h1>
            <p>
              {status?.is_pro
                ? "Your Pro tools are ready whenever you are: practice without daily limits and keep an eye on your progress."
                : "Practise without daily limits, see how your scores are changing, and show off your Pro Scholar status."}
            </p>
            <div className="billing-pro-benefits">
              <span>Full past-question library access</span>
              <span>Unlimited quiz practice</span>
              <span>30-day performance insights</span>
              <span>Pro Scholar flair</span>
            </div>
            <a className="billing-pro-cta" href="#rimbly-pro-plans">
              {status?.is_pro ? "View plan options" : "Explore Pro plans"}{" "}
              <Icon name="arrow-right" />
            </a>
            <small>Past-question practice stays free · Pro unlocks the full library</small>
          </div>
          <div className="billing-pro-hero-mark" aria-hidden="true">
            <span>STUDY WITH</span>
            <strong>PRO</strong>
            <i>
              <Icon name="sparkle" />
            </i>
            <small>Make every session count</small>
          </div>
        </section>
        {paymentReference && (
          <div className={`billing-payment-message ${paymentFailed ? "failed" : ""}`} role="status">
            <div>
              <strong>
                {paymentPaid
                  ? "Your Rimbly Pro payment is confirmed."
                  : paymentFailed
                    ? "That payment was not completed."
                    : "We’re confirming your payment."}
              </strong>
              <p>
                {paymentPaid
                  ? "Your plan is active. Welcome to Pro."
                  : paymentFailed
                    ? "You have not been charged for an unsuccessful payment. You can try again."
                    : "Access starts only after Flutterwave verifies the payment. This can take a moment."}
              </p>
            </div>
            {!paymentPaid && (
              <Button variant="secondary" onClick={onRefresh}>
                Check status
              </Button>
            )}
          </div>
        )}
        {error && (
          <p className="app-feedback" role="alert">
            Billing request failed: {error}
          </p>
        )}
        <LibraryPlanAccess />
        <section className="billing-current-plan">
          <div>
            <span className="eyebrow">Your plan</span>
            <h2>
              {loading
                ? "Checking your plan…"
                : status?.on_trial
                  ? "Rimbly Pro trial"
                  : status?.is_pro
                    ? "Rimbly Pro"
                    : "Free Forever"}
            </h2>
            <p>
              {status?.on_trial && status.trial_ends_at
                ? `Free trial until ${new Date(status.trial_ends_at).toLocaleDateString(
                    undefined,
                    { dateStyle: "long" },
                  )}. When it ends, Pro locks again unless you choose a plan.`
                : status?.is_pro && status.expires_at
                  ? `Active until ${new Date(status.expires_at).toLocaleDateString(undefined, {
                      dateStyle: "long",
                    })}. Plans do not auto-renew.`
                  : "Core study tools and the past-question library stay free."}
            </p>
          </div>
          {status?.is_pro && <span className="badge badge-purple pro-flair">PRO SCHOLAR</span>}
        </section>

        {status?.trial_eligible && status.trial_offer_days ? (
          <TrialOfferCard days={status.trial_offer_days} onStarted={onTrialStarted} />
        ) : null}

        <section className="billing-usage">
          <div className="section-title">
            <div>
              <span>UTC usage</span>
              <h2>Your plan usage</h2>
            </div>
            {status && <button onClick={onRefresh}>Refresh</button>}
          </div>
          <div className="billing-usage-grid">
            <UsageMeter
              label="Quiz submissions this week"
              used={status?.quizzes_used_this_week ?? 0}
              limit={status?.free_quiz_weekly_limit ?? 5}
              unlimited={Boolean(status?.is_pro)}
            />
            <UsageMeter
              label="Battle invites sent today"
              used={status?.battle_invites_used_today ?? 0}
              limit={status?.free_battle_limit ?? 3}
              unlimited={Boolean(status?.is_pro)}
            />
          </div>
        </section>

        <section className="billing-plans" id="rimbly-pro-plans">
          <div className="section-title">
            <div>
              <span>Choose your term</span>
              <h2>Student-friendly pricing</h2>
            </div>
          </div>
          <div className="billing-plan-grid">
            {rimblyProPlans.map((plan) => (
              <article
                className={`billing-plan-card ${plan.id === "semester" ? "featured" : ""}`}
                key={plan.id}
              >
                {plan.id === "semester" && <span className="badge badge-purple">Best value</span>}
                <h3>{plan.name}</h3>
                <strong className="billing-price">₦{plan.priceNaira.toLocaleString("en-NG")}</strong>
                <small>for {plan.duration}</small>
                <Button
                  disabled={checkoutBusy || loading}
                  onClick={() => setSelectedPlanId(plan.id)}
                >
                  {selectedPlanId === plan.id
                    ? "Selected"
                    : status?.is_pro
                      ? "Add time"
                      : "Get Rimbly Pro"}
                </Button>
              </article>
            ))}
          </div>
          {selectedPlan ? (
            <PromoCheckoutPanel
              key={selectedPlan.id}
              plan={selectedPlan}
              checkoutBusy={checkoutBusy}
              onPay={(promoRedemptionId) => onChoosePlan(selectedPlan.id, promoRedemptionId)}
              onFreeRedeemed={onPromoRedeemed}
            />
          ) : (
            <p className="field-note">
              Choose a plan to continue. If you have a promo code, you can add it on the next step
              before you pay.
            </p>
          )}
          <p className="billing-disclaimer">
            One-time payment per term. No automatic renewals. Access runs to the end of your paid
            term. Refundable within 24 hours if Pro features are unused. Checkout is hosted by
            Flutterwave.
          </p>
        </section>

        <section className="billing-comparison" aria-label="Free and Pro plan comparison">
          <article>
            <span className="eyebrow">Free Forever</span>
            <h2>Strong basics, always free</h2>
            <ul>
              <li>Past questions · 5 free paper unlocks</li>
              <li>5 quiz submissions per UTC week (resets Monday)</li>
              <li>3 one-on-one battle invites per day</li>
              <li>University leaderboard and standard titles</li>
              <li>Basic practice stats</li>
            </ul>
          </article>
          <article className="billing-comparison-pro">
            <span className="eyebrow">Rimbly Pro</span>
            <h2>More room to improve</h2>
            <ul>
              <li>Full past-question library access while Pro is active</li>
              <li>Unlimited quiz submissions and battle invites</li>
              <li>Detailed 30-day performance analytics</li>
              <li>Exclusive Pro Scholar profile and leaderboard flair</li>
              <li>Priority matchmaking when automatic matchmaking is available</li>
            </ul>
          </article>
        </section>

        {status?.is_pro && (
          <section className="pro-analytics">
            <div className="section-title">
              <div>
                <span>Rimbly Pro</span>
                <h2>Your 30-day performance</h2>
              </div>
            </div>
            {recentAttempts.length ? (
              <>
                <div className="pro-analytics-stats">
                  <article>
                    <strong>{recentAttempts.length}</strong>
                    <small>Quiz submissions</small>
                  </article>
                  <article>
                    <strong>{averageScore}%</strong>
                    <small>Average score</small>
                  </article>
                  <article>
                    <strong>
                      {completedQuestions
                        ? Math.round((correctAnswers / completedQuestions) * 100)
                        : 0}
                      %
                    </strong>
                    <small>Question accuracy</small>
                  </article>
                </div>
                <div
                  className="pro-score-trend"
                  role="img"
                  aria-label="Scores for your recent quizzes"
                >
                  {recentAttempts.slice(-12).map((attempt) => (
                    <span
                      key={attempt.id}
                      title={`${attempt.quiz_title ?? "Quiz"}: ${attempt.score_percent}%`}
                      style={{ height: `${Math.max(8, attempt.score_percent)}%` }}
                    />
                  ))}
                </div>
                {courseBreakdown.length > 0 && (
                  <div className="pro-course-breakdown">
                    <h3>Accuracy by course</h3>
                    {courseBreakdown.map((result) => (
                      <div className="pro-course-row" key={result.label}>
                        <span>{result.label}</span>
                        <strong>{result.accuracy}%</strong>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="field-note">
                Complete a quiz to start your 30-day score, accuracy, and course insights.
              </p>
            )}
          </section>
        )}
      </>
    );
  }

  const planComparisonRows: Array<[string, string, string]> = [
    ["Quiz submissions", "5 per week", "Unlimited"],
    ["Past papers", "5 free unlocks", "Full library while Pro is active"],
    ["Battle invites", "3 per day", "Unlimited"],
    ["Performance insights", "Basic practice stats", "Detailed 30-day analytics"],
    ["Profile and leaderboard", "Standard titles", "Pro Scholar flair"],
  ];

  function PlanComparisonTable({ compact = false }: { compact?: boolean }) {
    return (
      <div className={`pricing-compare${compact ? " pricing-compare-compact" : ""}`}>
        <table>
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col">Free</th>
              <th scope="col">Pro</th>
            </tr>
          </thead>
          <tbody>
            {planComparisonRows.map(([feature, free, pro]) => (
              <tr key={feature}>
                <th scope="row">{feature}</th>
                <td>{free}</td>
                <td className="pricing-compare-pro">{pro}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function PricingModal({
    loading,
    error,
    checkoutBusy,
    isPro,
    trialDays,
    onTrialStarted,
    onChoosePlan,
    onPromoRedeemed,
    onClose,
  }: {
    loading: boolean;
    error: string | null;
    checkoutBusy: boolean;
    isPro: boolean;
    trialDays: number | null;
    onTrialStarted: () => void;
    onChoosePlan: (planId: RimblyPlanId, promoRedemptionId: string | null) => void;
    onPromoRedeemed: () => void;
    onClose: () => void;
  }) {
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const dialogRef = useRef<HTMLElement>(null);
    const [selectedPlanId, setSelectedPlanId] = useState<RimblyPlanId | null>(null);
    const selectedPlan = rimblyProPlans.find((plan) => plan.id === selectedPlanId) ?? null;

    useEffect(() => {
      const previousFocus =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      closeButtonRef.current?.focus();

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          onClose();
          return;
        }
        if (event.key !== "Tab") return;
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = previousOverflow;
        previousFocus?.focus();
      };
    }, [onClose]);

    return createPortal(
      <div
        className="pro-reminder-backdrop pricing-modal-backdrop"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section
          ref={dialogRef}
          className="pricing-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pricing-modal-title"
          aria-describedby="pricing-modal-description"
        >
          <header className="pricing-modal-header">
            <div>
              <span className="eyebrow">Your free weekly quiz limit is reached</span>
              <h2 id="pricing-modal-title">Keep your study momentum going.</h2>
              <p id="pricing-modal-description">
                Get unlimited quizzes and more with a one-time Rimbly Pro plan. Choose the duration
                that works for you.
              </p>
            </div>
            <button
              ref={closeButtonRef}
              className="pro-reminder-close"
              type="button"
              aria-label="Close pricing"
              onClick={onClose}
            >
              <Icon name="close" />
            </button>
          </header>
          {error && (
            <p className="app-feedback pricing-modal-error" role="alert">
              Checkout unavailable: {error}
            </p>
          )}
          {trialDays && !isPro && (
            <TrialOfferCard days={trialDays} onStarted={onTrialStarted} />
          )}
          <div className="billing-plan-grid pricing-modal-plans">
            {rimblyProPlans.map((plan) => (
              <article
                className={`billing-plan-card ${plan.id === "semester" ? "featured" : ""}`}
                key={plan.id}
              >
                {plan.id === "semester" && <span className="badge badge-purple">Best value</span>}
                <h3>{plan.name}</h3>
                <strong className="billing-price">₦{plan.priceNaira.toLocaleString("en-NG")}</strong>
                <small>for {plan.duration}</small>
                <Button
                  disabled={checkoutBusy || loading}
                  onClick={() => setSelectedPlanId(plan.id)}
                >
                  {selectedPlanId === plan.id
                    ? "Selected"
                    : isPro
                      ? "Add time"
                      : `Choose ${plan.name}`}
                </Button>
              </article>
            ))}
          </div>
          {selectedPlan ? (
            <PromoCheckoutPanel
              key={selectedPlan.id}
              plan={selectedPlan}
              checkoutBusy={checkoutBusy}
              onPay={(promoRedemptionId) => onChoosePlan(selectedPlan.id, promoRedemptionId)}
              onFreeRedeemed={onPromoRedeemed}
            />
          ) : (
            <p className="field-note">
              Choose a plan to continue. If you have a promo code, you can add it on the next step
              before you pay.
            </p>
          )}
          <section className="pricing-modal-benefits" aria-label="Rimbly Pro includes">
            <h3>Every plan includes</h3>
            <ul>
              <li>Unlimited quiz submissions and battle invites</li>
              <li>Full past-question library access while your plan is active</li>
              <li>30-day performance insights</li>
              <li>Pro Scholar profile and leaderboard flair</li>
            </ul>
          </section>
          <section className="pricing-modal-compare" aria-label="Free versus Pro comparison">
            <h3>Free vs Pro</h3>
            <PlanComparisonTable compact />
          </section>
          <p className="pricing-modal-free-note">
            Free Forever remains available with 5 quiz submissions per week, 3 battle invites per day,
            and 5 free past-paper unlocks.
          </p>
          <p className="billing-disclaimer pricing-modal-disclaimer">
            One-time payment per term · No automatic renewals · Access runs to the end of your paid
            term · Refundable within 24 hours if Pro features are unused · Secure checkout hosted by
            Flutterwave.
          </p>
        </section>
      </div>,
      document.body,
    );
  }

  function LibraryPlanAccess() {
    const [status, setStatus] = useState<LibraryAccessStatus | null>(null);
    const [error, setError] = useState<string | null>(null);
    const hasFullAccess = Boolean(status?.is_pro || status?.is_admin);

    useEffect(() => {
      let active = true;
      void getLibraryAccessStatus()
        .then((result) => {
          if (active) setStatus(result);
        })
        .catch((accessError: unknown) => {
          if (active) {
            setError(
              accessError instanceof Error
                ? accessError.message
                : "Could not load library access details.",
            );
          }
        });
      return () => {
        active = false;
      };
    }, []);

    return (
      <section className="billing-usage" aria-labelledby="library-plan-access-title">
        <div className="section-title">
          <div>
            <span>Past-question library</span>
            <h2 id="library-plan-access-title">Your paper access</h2>
          </div>
        </div>
        {error ? (
          <p className="app-feedback" role="alert">
            {error}
          </p>
        ) : status ? (
          <>
            <div className="billing-current-plan">
              <div>
                <span className={`badge ${hasFullAccess ? "badge-purple" : "badge-green"}`}>
                  {status.is_admin ? "ADMIN" : status.is_pro ? "PRO" : "FREE"}
                </span>
                <h2>
                  {hasFullAccess ? "Full past-question library access" : "Free access: 5 past papers"}
                </h2>
                <p>
                  {status.is_admin
                    ? "Your admin permissions include every published past paper."
                    : status.is_pro
                      ? "Your active Pro plan includes all published past papers."
                      : `${status.documents_used} of ${status.free_document_limit} free past papers used.`}
                </p>
              </div>
              {!hasFullAccess && (
                <a className="billing-pro-cta" href="#rimbly-pro-plans">
                  Unlock with Pro <Icon name="arrow-right" />
                </a>
              )}
            </div>
            <UsageMeter
              label="Document unlocks"
              used={status.documents_used}
              limit={status.free_document_limit}
              unlimited={hasFullAccess}
            />
          </>
        ) : (
          <p className="field-note" role="status">
            Checking library access…
          </p>
        )}
      </section>
    );
  }

  function UsageMeter({
    label,
    used,
    limit,
    unlimited,
  }: {
    label: string;
    used: number;
    limit: number;
    unlimited: boolean;
  }) {
    const progress = limit ? Math.min(100, (used / limit) * 100) : 0;
    return (
      <article className="billing-usage-meter">
        <div>
          <strong>{label}</strong>
          <span>{unlimited ? "Unlimited on Pro" : `${used} of ${limit} used`}</span>
        </div>
        <div className="billing-meter-track" aria-hidden="true">
          <span style={{ width: `${unlimited ? 100 : progress}%` }} />
        </div>
      </article>
    );
  }

  const maintenanceStatusCacheKey = "rimbly-maintenance-status";

  function readCachedMaintenanceStatus(): MaintenanceStatus | null {
    try {
      const cached = window.localStorage.getItem(maintenanceStatusCacheKey);
      if (!cached) return null;

      const value: unknown = JSON.parse(cached);
      if (
        typeof value !== "object" ||
        value === null ||
        !("active" in value) ||
        typeof value.active !== "boolean" ||
        !("title" in value) ||
        typeof value.title !== "string" ||
        !("message" in value) ||
        typeof value.message !== "string" ||
        !("ends_at" in value) ||
        (value.ends_at !== null && typeof value.ends_at !== "string") ||
        !("updated_at" in value) ||
        typeof value.updated_at !== "string"
      ) {
        return null;
      }

      const status = value as MaintenanceStatus;
      const endTime = status.ends_at ? Date.parse(status.ends_at) : Number.NaN;
      return {
        ...status,
        active: status.active && Number.isFinite(endTime) && endTime > Date.now(),
      };
    } catch {
      return null;
    }
  }

  function App() {
    const [route, setRoute] = useState<Route>(routeFromLocation);
    const [isOffline, setIsOffline] = useState(false);
    useEffect(() => {
      let cancelled = false;
      const probeConnection = async () => {
        try {
          const response = await fetch(`/favicon.svg?connection-check=${Date.now()}`, {
            cache: "no-store",
          });
          if (!cancelled) setIsOffline(!response.ok);
        } catch {
          if (!cancelled) setIsOffline(true);
        }
      };
      const handleOnline = () => setIsOffline(false);
      const handleOffline = () => void probeConnection();
      void probeConnection();
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
      return () => {
        cancelled = true;
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }, []);
    const [animationsDisabled, setAnimationsDisabled] = useState(
      () => window.localStorage.getItem("rimbly-disable-celebrations") === "true",
    );
    const toggleAnimations = () => {
      const disabled = !animationsDisabled;
      setAnimationsDisabled(disabled);
      window.localStorage.setItem("rimbly-disable-celebrations", String(disabled));
    };
    const [pendingBattleId, setPendingBattleId] = useState(pendingBattleInviteFromLocation);
    const [pendingReferralCode, setPendingReferralCode] = useState(pendingReferralCodeFromLocation);
    const [verificationEmail, setVerificationEmail] = useState(
      () => window.sessionStorage.getItem("rimbly-verification-email") ?? "",
    );
    const [session, setSession] = useState<Session | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [maintenanceStatus, setMaintenanceStatusState] = useState<MaintenanceStatus | null>(
      readCachedMaintenanceStatus,
    );
    const [maintenanceStatusLoaded, setMaintenanceStatusLoaded] = useState(
      () => readCachedMaintenanceStatus() !== null,
    );
    const [maintenanceStatusError, setMaintenanceStatusError] = useState<string | null>(null);
    const [maintenanceStatusRetry, setMaintenanceStatusRetry] = useState(0);
    const hasUsableMaintenanceStatus = useRef(maintenanceStatus !== null);
    const [loading, setLoading] = useState(false);
    const [adminAccess, setAdminAccess] = useState<AdminAccess | null>(null);
    const [adminAccessLoaded, setAdminAccessLoaded] = useState(false);
    const [adminAccessError, setAdminAccessError] = useState<string | null>(null);
    const [ambassadorDashboard, setAmbassadorDashboard] = useState<AmbassadorDashboard | null>(null);
    const [ambassadorDashboardV2, setAmbassadorDashboardV2] =
      useState<AmbassadorDashboardV2 | null>(null);
    const [ambassadorApplyBusy, setAmbassadorApplyBusy] = useState(false);
    const [ambassadorApplyError, setAmbassadorApplyError] = useState<string | null>(null);
    const [ambassadorPayoutSummary, setAmbassadorPayoutSummary] =
      useState<AmbassadorPayoutSummary | null>(null);
    const [ambassadorLoading, setAmbassadorLoading] = useState(false);
    const [ambassadorError, setAmbassadorError] = useState<string | null>(null);
    const [ambassadorPayoutLoading, setAmbassadorPayoutLoading] = useState(false);
    const [ambassadorPayoutError, setAmbassadorPayoutError] = useState<string | null>(null);
    const [ambassadorBusy, setAmbassadorBusy] = useState(false);
    const [ambassadorPayoutSaving, setAmbassadorPayoutSaving] = useState(false);
    const [ambassadorRetry, setAmbassadorRetry] = useState(0);
    const [busy, setBusy] = useState(false);
    const [progressActionBusy, setProgressActionBusy] = useState(false);
    const [error, setError] = useState<string | null>(supabaseConfigurationError);
    const [notice, setNotice] = useState<string | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [gameProgress, setGameProgress] = useState<GameProgress | null>(null);
    const [gameProgressLoading, setGameProgressLoading] = useState(true);
    const [gameProgressError, setGameProgressError] = useState<string | null>(null);
    const [billingStatus, setBillingStatus] = useState<RimblyBillingStatus | null>(null);
    const [billingStatusLoading, setBillingStatusLoading] = useState(true);
    const [billingStatusError, setBillingStatusError] = useState<string | null>(null);
    const [checkoutBusy, setCheckoutBusy] = useState(false);
    const [pricingModalOpen, setPricingModalOpen] = useState(false);
    const closePricingModal = useCallback(() => setPricingModalOpen(false), []);
    const [libraryAccessStatus, setLibraryAccessStatus] = useState<LibraryAccessStatus | null>(null);
    const updateLibraryAccessStatus = useCallback((result: LibraryDocumentAccessResult) => {
      setLibraryAccessStatus({
        is_pro: result.is_pro,
        is_admin: result.is_admin,
        documents_used: result.documents_used,
        free_document_limit: result.free_document_limit,
        documents_remaining:
          result.is_pro || result.is_admin
            ? null
            : Math.max(0, result.free_document_limit - result.documents_used),
      });
    }, []);
    const [universities, setUniversities] = useState<University[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [papers, setPapers] = useState<Paper[]>([]);
    const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
    const [leaders, setLeaders] = useState<Leader[]>([]);
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [contributions, setContributions] = useState<Contribution[]>([]);
    const quizSubmissionKeyRef = useRef<string | null>(null);
    const contributionSubmissionKeyRef = useRef<string | null>(null);
    const quizSubmissionLockRef = useRef(false);
    const contributionSubmissionLockRef = useRef(false);
    const [savedCourseIds, setSavedCourseIds] = useState<string[]>([]);
    const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
    const [selectedPaperId, setSelectedPaperId] = useState<string | null>(null);
    const [questions, setQuestions] = useState<PublicQuestion[]>([]);
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const [mistakes, setMistakes] = useState<MistakeReviewItem[]>([]);
    const [mistakesLoading, setMistakesLoading] = useState(false);
    const [mistakesError, setMistakesError] = useState<string | null>(null);
    const [mistakesRetry, setMistakesRetry] = useState(0);
    const [lastAttempt, setLastAttempt] = useState<QuizAttempt | null>(null);
    const [lastAttemptReview, setLastAttemptReview] = useState<QuizAttemptReviewItem[]>([]);
    const [lastAttemptReviewLoading, setLastAttemptReviewLoading] = useState(false);
    const [lastAttemptReviewError, setLastAttemptReviewError] = useState<string | null>(null);
    const [paperQuizAvailability, setPaperQuizAvailability] = useState<PaperQuizAvailability | null>(
      null,
    );
    const [publishedQuizSets, setPublishedQuizSets] = useState<QuizSet[]>([]);
    const [publishedQuizSetsLoading, setPublishedQuizSetsLoading] = useState(true);
    const [activeQuizSetId, setActiveQuizSetId] = useState<string | null>(null);
    const [quizMode, setQuizMode] = useState<"practice" | "speed">("practice");
    const [speedSecondsLeft, setSpeedSecondsLeft] = useState<number | null>(null);
    const answersRef = useRef<Record<string, number>>({});
    useEffect(() => {
      answersRef.current = answers;
    }, [answers]);
    const [sourceToRead, setSourceToRead] = useState<{ path: string; title: string } | null>(null);
    const [leaderboardScope, setLeaderboardScope] = useState<"university" | "all">("university");
    const [leaderboardPeriod, setLeaderboardPeriod] = useState<"weekly" | "all-time">("weekly");
    const [leaderboardLoading, setLeaderboardLoading] = useState(false);
    const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
    const [campusLeaders, setCampusLeaders] = useState<Leader[]>([]);
    const [campusLeadersLoading, setCampusLeadersLoading] = useState(false);
    const [campusLeadersError, setCampusLeadersError] = useState<string | null>(null);
    const [dailyChallengeLeaders, setDailyChallengeLeaders] = useState<DailyChallengeLeader[]>([]);
    const [dailyChallengeLeadersLoading, setDailyChallengeLeadersLoading] = useState(false);
    const [dailyChallengeLeadersError, setDailyChallengeLeadersError] = useState<string | null>(null);
    const [utcDate, setUtcDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [homeGuideState, setHomeGuideState] = useState<{
      userId: string | null;
      dismissed: boolean;
    }>({ userId: null, dismissed: true });

    const user = session?.user ?? null;
    const selectedCourse = courses.find((course) => course.id === selectedCourseId) ?? null;
    const selectedPaper = papers.find((paper) => paper.id === selectedPaperId) ?? null;
    const prioritizedCourses = useMemo(
      () => sortCoursesForProfile(courses, profile, papers, publishedQuizSets),
      [courses, papers, profile, publishedQuizSets],
    );
    const prioritizedQuizSets = useMemo(
      () => sortQuizSetsForProfile(publishedQuizSets, profile),
      [publishedQuizSets, profile],
    );
    const dailyChallenge = useMemo(() => {
      const candidates = publishedQuizSets
        .filter((quiz) => quiz.question_count >= 10)
        .sort((first, second) => first.id.localeCompare(second.id));
      if (!candidates.length) return null;
      const dayIndex = Math.floor(Date.parse(`${utcDate}T00:00:00Z`) / 86_400_000);
      return candidates[dayIndex % candidates.length];
    }, [publishedQuizSets, utcDate]);

    const navigate = (next: Route) => {
      setError(null);
      setNotice(null);
      window.history.pushState({ route: next }, "", routeUrl(next));
      setRoute(next);
    };

    const startAmbassadorFlow = () => {
      if (user) {
        if (!profile) window.sessionStorage.setItem(postSignupRouteStorageKey, "ambassador");
        navigate("ambassador");
        return;
      }
      window.sessionStorage.setItem(postSignupRouteStorageKey, "ambassador");
      navigate("signup");
    };

    const startAmbassadorSignIn = () => {
      window.sessionStorage.setItem(postSignupRouteStorageKey, "ambassador");
      navigate("login");
    };

    const dismissHomeGuide = () => {
      if (!user) return;
      window.localStorage.setItem(`rimbly-home-guide-dismissed:${user.id}`, "true");
      setHomeGuideState({ userId: user.id, dismissed: true });
    };

    const clearPendingBattleInvite = () => {
      window.sessionStorage.removeItem(pendingBattleInviteStorageKey);
      setPendingBattleId(null);
    };

    const paymentVerifyInFlightRef = useRef(false);
    // Ask the server to verify a returned checkout with Flutterwave and
    // activate it if the money landed. This is the recovery path for a
    // payment whose webhook never arrived: without it, a paid checkout
    // could sit pending forever while the app only re-read the database.
    const verifyProPayment = async (reference: string) => {
      if (!supabase || paymentVerifyInFlightRef.current) return;
      paymentVerifyInFlightRef.current = true;
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) return;
        await fetch("/api/flutterwave/verify", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ transactionRef: reference }),
        });
      } catch {
        // Best effort only. The webhook remains a parallel path, and the
        // next status refresh reports whatever the database holds.
      } finally {
        paymentVerifyInFlightRef.current = false;
      }
    };

    const startProCheckout = async (planId: RimblyPlanId, promoRedemptionId: string | null = null) => {
      if (!session?.access_token) {
        setBillingStatusError("Sign in again before starting checkout.");
        return;
      }
      setCheckoutBusy(true);
      setBillingStatusError(null);
      void recordLibraryConversionEvent("pro_checkout_started", undefined, planId).catch(
        () => undefined,
      );
      try {
        const response = await fetch("/api/flutterwave/checkout", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            planId,
            ...(promoRedemptionId ? { promoRedemptionId } : {}),
          }),
        });
        const responseText = await response.text();
        let result: { checkoutUrl?: unknown; error?: unknown } | null = null;
        try {
          result = JSON.parse(responseText) as { checkoutUrl?: unknown; error?: unknown };
        } catch {
          throw new Error(
            response.ok
              ? "Checkout returned an unreadable response. Please try again."
              : `Checkout failed before returning a response (HTTP ${response.status}). Please try again.`,
          );
        }
        if (!result || typeof result !== "object") {
          throw new Error("Checkout returned an invalid response. Please try again.");
        }
        if (!response.ok) {
          throw new Error(
            typeof result.error === "string" ? result.error : "Could not start Flutterwave checkout.",
          );
        }
        if (typeof result.checkoutUrl !== "string") {
          throw new Error("Flutterwave returned an invalid checkout link.");
        }
        window.location.assign(result.checkoutUrl);
      } catch (checkoutError) {
        setBillingStatusError(
          checkoutError instanceof Error ? checkoutError.message : "Could not start checkout.",
        );
      } finally {
        setCheckoutBusy(false);
      }
    };

    const handlePromoRedeemed = async () => {
      closePricingModal();
      setNotice("Your promo code worked. Rimbly Pro is now active on your account.");
      await refreshRimblyBillingStatus();
    };

    const refreshRimblyBillingStatus = async () => {
      const returnedPaymentReference = new URLSearchParams(window.location.search).get("payment");
      if (returnedPaymentReference) await verifyProPayment(returnedPaymentReference);
      setBillingStatusLoading(true);
      setBillingStatusError(null);
      try {
        let [billing, library] = await Promise.all([
          getMyRimblyBillingStatus(),
          getLibraryAccessStatus(),
        ]);
        if (
          billing.latest_payment_status === "pending" &&
          billing.latest_payment_ref &&
          billing.latest_payment_ref !== returnedPaymentReference
        ) {
          await verifyProPayment(billing.latest_payment_ref);
          billing = await getMyRimblyBillingStatus();
        }
        setBillingStatus(billing);
        setLibraryAccessStatus(library);
      } catch (statusError) {
        setBillingStatusError(
          statusError instanceof Error ? statusError.message : "Could not load subscription details.",
        );
      } finally {
        setBillingStatusLoading(false);
      }
    };

    const refreshPublishedQuizSets = async (reportEmpty = false) => {
      setPublishedQuizSetsLoading(true);
      setError(null);
      if (reportEmpty) setNotice(null);
      try {
        const refreshedQuizzes = await getPublishedQuizSets();
        setPublishedQuizSets(refreshedQuizzes);
        if (reportEmpty && !refreshedQuizzes.length) {
          setNotice(
            "No quizzes were returned. Confirm a reviewer published the set with at least one approved question and answer key; this list does not filter by department.",
          );
        }
      } catch (loadError) {
        setError(
          loadError instanceof Error ? loadError.message : "Could not load published quizzes.",
        );
      } finally {
        setPublishedQuizSetsLoading(false);
      }
    };

    useEffect(() => {
      const updateRoute = () => setRoute(routeFromLocation());
      window.addEventListener("popstate", updateRoute);

      if (!supabase) {
        setAuthReady(true);
        return () => window.removeEventListener("popstate", updateRoute);
      }

      let active = true;
      const { data: authListener } = supabase.auth.onAuthStateChange((event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        if (event === "PASSWORD_RECOVERY") {
          navigate("reset-password");
        }
        if (!nextSession) {
          setProfile(null);
          setCourses([]);
          setPapers([]);
          setAttempts([]);
          setLeaders([]);
          setNotifications([]);
          setContributions([]);
          setSavedCourseIds([]);
          if (event === "SIGNED_OUT") navigate("welcome");
        }
        setAuthReady(true);
      });

      void supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) setError(sessionError.message);
        setSession(data.session);
        setAuthReady(true);
      });

      return () => {
        active = false;
        authListener.subscription.unsubscribe();
        window.removeEventListener("popstate", updateRoute);
      };
    }, []);

    useEffect(() => {
      if (!supabase) {
        if (!hasUsableMaintenanceStatus.current) {
          setMaintenanceStatusError(
            supabaseConfigurationError ?? "The maintenance status service is unavailable.",
          );
          setMaintenanceStatusLoaded(true);
        }
        return;
      }

      let active = true;
      const refreshStatus = async () => {
        try {
          const status = await getMaintenanceStatus();
          if (!active) return;
          setMaintenanceStatusState(status);
          hasUsableMaintenanceStatus.current = true;
          try {
            window.localStorage.setItem(maintenanceStatusCacheKey, JSON.stringify(status));
          } catch (cacheError) {
            console.warn("Could not cache the latest maintenance status.", cacheError);
          }
          setMaintenanceStatusError(null);
        } catch (statusError) {
          if (!active) return;
          if (!hasUsableMaintenanceStatus.current) {
            setMaintenanceStatusError(
              statusError instanceof Error
                ? statusError.message
                : "Could not check whether the website is under maintenance.",
            );
          }
        } finally {
          if (active) setMaintenanceStatusLoaded(true);
        }
      };

      void refreshStatus();
      const interval = window.setInterval(() => void refreshStatus(), 30_000);
      return () => {
        active = false;
        window.clearInterval(interval);
      };
    }, [maintenanceStatusRetry]);

    useEffect(() => {
      if (!user) {
        setHomeGuideState({ userId: null, dismissed: true });
        return;
      }
      setHomeGuideState({
        userId: user.id,
        dismissed: window.localStorage.getItem(`rimbly-home-guide-dismissed:${user.id}`) === "true",
      });
    }, [user?.id]);

    // Presence heartbeat for the battle picker: touch on load, again
    // whenever the tab becomes visible, and every 5 minutes while it
    // stays visible. Best effort; a failed touch changes nothing.
    useEffect(() => {
      if (!user || !supabase) return;
      const touch = () => {
        if (document.visibilityState !== "visible") return;
        void touchPresence().catch(() => undefined);
      };
      touch();
      const interval = window.setInterval(touch, 5 * 60 * 1000);
      const onVisibilityChange = () => touch();
      document.addEventListener("visibilitychange", onVisibilityChange);
      return () => {
        window.clearInterval(interval);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      };
    }, [user?.id]);

    useEffect(() => {
      if (user && route === "ambassador" && !profile) {
        window.sessionStorage.setItem(postSignupRouteStorageKey, "ambassador");
      }
    }, [profile, route, user?.id]);

    useEffect(() => {
      if (!authReady) return;
      const publicRoutes: Route[] = [
        "welcome",
        "explore",
        "signup",
        "login",
        "forgot-password",
        "verify-email",
        "reset-password",
        "ambassador",
      ];
      if (
        user &&
        publicRoutes.includes(route) &&
        route !== "reset-password" &&
        route !== "ambassador"
      )
        navigate(
          pendingBattleId ? (profile ? "battle" : "onboarding") : profile ? "home" : "onboarding",
        );
      else if (!user && !publicRoutes.includes(route)) navigate("welcome");
    }, [authReady, user, profile, route, pendingBattleId]);

    useEffect(() => {
      if (!user || route !== "battle" || !pendingBattleId) return;
      window.sessionStorage.removeItem(pendingBattleInviteStorageKey);
      setPendingBattleId(null);
    }, [pendingBattleId, route, user?.id]);

    useEffect(() => {
      if (!user || !supabase) return;
      let active = true;
      setMistakesLoading(true);
      void getMyMistakes()
        .then((result) => {
          if (!active) return;
          setMistakes(result);
          setMistakesError(null);
        })
        .catch((loadError: unknown) => {
          if (active) {
            setMistakesError(
              getErrorMessage(loadError, "Could not load your mistake review."),
            );
          }
        })
        .finally(() => {
          if (active) setMistakesLoading(false);
        });
      return () => {
        active = false;
      };
    }, [user?.id, lastAttempt?.id, mistakesRetry]);

    useEffect(() => {
      if (!user || !supabase) return;
      let active = true;
      setLoading(true);
      setError(null);
      void Promise.all([
        getProfile(user.id),
        getUniversities(),
        getCourses(),
        getPapers(),
        getQuizAttempts(user.id),
        getLeaderboard(),
        getNotifications(user.id),
        getContributions(user.id),
        getSavedCourseIds(user.id),
      ])
        .then(
          ([
            nextProfile,
            nextUniversities,
            nextCourses,
            nextPapers,
            nextAttempts,
            nextLeaders,
            nextNotifications,
            nextContributions,
            nextSaved,
          ]) => {
            if (!active) return;
            setProfile(nextProfile);
            setUniversities(nextUniversities);
            setCourses(nextCourses);
            setPapers(nextPapers);
            setAttempts(nextAttempts);
            setLastAttempt(nextAttempts[0] ?? null);
            setLeaders(nextLeaders);
            setNotifications(nextNotifications);
            setContributions(nextContributions);
            setSavedCourseIds(nextSaved);
            if (
              route === "welcome" ||
              route === "signup" ||
              route === "login" ||
              route === "verify-email"
            ) {
              navigate(
                nextProfile?.university && nextProfile.level
                  ? pendingBattleId
                    ? "battle"
                    : "home"
                  : "onboarding",
              );
            }
          },
        )
        .catch((loadError: unknown) => {
          if (active)
            setError(
              loadError instanceof Error ? loadError.message : "Could not load your account data.",
            );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [user?.id]);

    useEffect(() => {
      if (!user) {
        setLibraryAccessStatus(null);
        return;
      }
      let active = true;
      void getLibraryAccessStatus()
        .then((access) => {
          if (active) setLibraryAccessStatus(access);
        })
        .catch(() => {
          if (active) setLibraryAccessStatus(null);
        });
      return () => {
        active = false;
      };
    }, [user?.id]);

    useEffect(() => {
      if (!user) return;
      const interval = window.setInterval(() => {
        const currentDate = new Date().toISOString().slice(0, 10);
        setUtcDate((previousDate) => {
          if (previousDate === currentDate) return previousDate;
          void refreshRimblyBillingStatus();
          return currentDate;
        });
      }, 30_000);
      return () => window.clearInterval(interval);
    }, [user?.id]);

    useEffect(() => {
      if (!user) {
        setGameProgress(null);
        setGameProgressError(null);
        setGameProgressLoading(false);
        return;
      }
      let active = true;
      setGameProgressLoading(true);
      setGameProgressError(null);
      void getGameProgress()
        .then((result) => {
          if (active) setGameProgress(result);
        })
        .catch((progressError: unknown) => {
          if (active) {
            setGameProgressError(
              progressError instanceof Error
                ? progressError.message
                : "Could not load your game progress.",
            );
          }
        })
        .finally(() => {
          if (active) setGameProgressLoading(false);
        });
      return () => {
        active = false;
      };
    }, [user?.id]);

    useEffect(() => {
      if (!user) {
        setBillingStatus(null);
        setBillingStatusError(null);
        setBillingStatusLoading(false);
        return;
      }

      let active = true;
      let pollCount = 0;
      const paymentReference =
        route === "subscription" ? new URLSearchParams(window.location.search).get("payment") : null;
      setBillingStatusLoading(true);
      setBillingStatusError(null);

      const refresh = async () => {
        try {
          if (paymentReference) await verifyProPayment(paymentReference);
          let status = await getMyRimblyBillingStatus();
          // A plain visit carries no payment reference in the URL, but a
          // settled checkout can still be sitting pending behind it when
          // its webhook never landed. Verify that latest payment here
          // too, not only in the manual refresh path, then read the
          // status again so the healed plan shows on this same load.
          if (
            status.latest_payment_status === "pending" &&
            status.latest_payment_ref &&
            status.latest_payment_ref !== paymentReference
          ) {
            await verifyProPayment(status.latest_payment_ref);
            status = await getMyRimblyBillingStatus();
          }
          if (!active) return;
          setBillingStatus(status);
          setBillingStatusError(null);
          void getLibraryAccessStatus()
            .then((libraryStatus) => {
              if (active) setLibraryAccessStatus(libraryStatus);
            })
            .catch(() => undefined);
          if (
            paymentReference &&
            status.latest_payment_ref === paymentReference &&
            status.latest_payment_status !== "pending"
          ) {
            window.clearInterval(pollInterval);
          }
        } catch (statusError) {
          if (active) {
            setBillingStatusError(
              statusError instanceof Error
                ? statusError.message
                : "Could not load subscription details.",
            );
          }
        } finally {
          if (active) setBillingStatusLoading(false);
        }
      };

      void refresh();
      const pollInterval =
        paymentReference && route === "subscription"
          ? window.setInterval(() => {
              pollCount += 1;
              if (pollCount >= 20) {
                window.clearInterval(pollInterval);
                return;
              }
              void refresh();
            }, 3000)
          : undefined;

      return () => {
        active = false;
        if (pollInterval) window.clearInterval(pollInterval);
      };
    }, [route, user?.id]);

    useEffect(() => {
      if (!user || !["home", "practice", "course", "quiz-setup", "paper", "profile"].includes(route))
        return;
      let active = true;
      setPublishedQuizSetsLoading(true);
      void getPublishedQuizSets()
        .then((result) => {
          if (active) setPublishedQuizSets(result);
        })
        .catch((loadError: unknown) => {
          if (active)
            setError(
              loadError instanceof Error ? loadError.message : "Could not load published quizzes.",
            );
        })
        .finally(() => {
          if (active) setPublishedQuizSetsLoading(false);
        });
      return () => {
        active = false;
      };
    }, [route, user?.id]);

    useEffect(() => {
      if (!user || route !== "home" || !profile?.university) {
        setCampusLeaders([]);
        setCampusLeadersError(null);
        return;
      }
      let active = true;
      setCampusLeadersLoading(true);
      setCampusLeadersError(null);
      void getLeaderboard(profile.university, "weekly")
        .then((result) => {
          if (active) setCampusLeaders(result);
        })
        .catch((loadError: unknown) => {
          if (active) {
            setCampusLeadersError(
              loadError instanceof Error ? loadError.message : "Could not load campus activity.",
            );
          }
        })
        .finally(() => {
          if (active) setCampusLeadersLoading(false);
        });
      return () => {
        active = false;
      };
    }, [profile?.university, route, user?.id]);

    useEffect(() => {
      if (!user || route !== "home" || !dailyChallenge) {
        setDailyChallengeLeaders([]);
        setDailyChallengeLeadersError(null);
        setDailyChallengeLeadersLoading(false);
        return;
      }
      let active = true;
      setDailyChallengeLeadersLoading(true);
      setDailyChallengeLeadersError(null);
      void getDailyChallengeLeaderboard(dailyChallenge.id)
        .then((result) => {
          if (active) setDailyChallengeLeaders(result);
        })
        .catch((loadError: unknown) => {
          if (active) {
            setDailyChallengeLeadersError(
              loadError instanceof Error
                ? loadError.message
                : "Could not load today’s challenge leaderboard.",
            );
          }
        })
        .finally(() => {
          if (active) setDailyChallengeLeadersLoading(false);
        });
      return () => {
        active = false;
      };
    }, [attempts.length, dailyChallenge?.id, route, user?.id, utcDate]);

    useEffect(() => {
      if (!user || !profile || route !== "leaderboard") return;
      let active = true;
      setLeaderboardLoading(true);
      setLeaderboardError(null);
      void getLeaderboard(
        leaderboardScope === "university" ? profile.university : null,
        leaderboardPeriod,
      )
        .then((result) => {
          if (active) setLeaders(result);
        })
        .catch((loadError: unknown) => {
          if (active) {
            setLeaderboardError(
              loadError instanceof Error ? loadError.message : "Could not load rankings.",
            );
          }
        })
        .finally(() => {
          if (active) setLeaderboardLoading(false);
        });
      return () => {
        active = false;
      };
    }, [leaderboardPeriod, leaderboardScope, profile?.university, route, user?.id]);

    useEffect(() => {
      if (route !== "paper" || !selectedPaper) {
        setPaperQuizAvailability(null);
        return;
      }

      let active = true;
      setPaperQuizAvailability({ paperId: selectedPaper.id, status: "loading", quizId: null });
      void getPublishedQuizSets()
        .then((quizSets) => {
          if (active) {
            setPublishedQuizSets(quizSets);
            let linkedQuiz = quizSets.find((quiz) => quiz.paper_id === selectedPaper.id);
            if (!linkedQuiz) {
              // Some published quizzes were created without a paper link, so
              // the paper page cannot find them by paper_id alone. Fall back
              // to the paper's course: paperless quizzes report no course
              // code, but their titles lead with it (for example "CSC 112").
              // Only trust the fallback when exactly one quiz matches.
              const paperCourse = courses.find((course) => course.id === selectedPaper.course_id);
              if (paperCourse) {
                const courseCode = paperCourse.code.trim().toLowerCase();
                const compactCode = courseCode.replace(/[^a-z0-9]/g, "");
                const courseMatches = quizSets.filter((quiz) => {
                  const sameUniversity =
                    (quiz.university ?? quiz.audience_university)?.trim().toLowerCase() ===
                    paperCourse.university.trim().toLowerCase();
                  if (!sameUniversity) return false;
                  if (quiz.course_code?.trim().toLowerCase() === courseCode) return true;
                  return quiz.title.toLowerCase().replace(/[^a-z0-9]/g, "").includes(compactCode);
                });
                if (courseMatches.length === 1) linkedQuiz = courseMatches[0];
              }
            }
            setPaperQuizAvailability({
              paperId: selectedPaper.id,
              status: linkedQuiz ? "ready" : "missing",
              quizId: linkedQuiz?.id ?? null,
            });
          }
        })
        .catch((availabilityError: unknown) => {
          if (!active) return;
          setPaperQuizAvailability({ paperId: selectedPaper.id, status: "error", quizId: null });
          setError(
            availabilityError instanceof Error
              ? availabilityError.message
              : "Could not check for a quiz on this paper.",
          );
        });

      return () => {
        active = false;
      };
    }, [route, selectedPaper?.id, courses]);

    useEffect(() => {
      let active = true;
      setAdminAccess(null);
      setAdminAccessError(null);
      if (!user || !supabase) {
        setAdminAccessLoaded(true);
        return () => {
          active = false;
        };
      }

      setAdminAccessLoaded(false);
      void getAdminAccess()
        .then((access) => {
          if (active) setAdminAccess(access);
        })
        .catch((accessError: unknown) => {
          if (active) {
            setAdminAccessError(
              accessError instanceof Error ? accessError.message : "Could not check admin access.",
            );
          }
        })
        .finally(() => {
          if (active) setAdminAccessLoaded(true);
        });

      return () => {
        active = false;
      };
    }, [user?.id]);

    useEffect(() => {
      if (!user || route !== "ambassador") return;
      let active = true;
      setAmbassadorLoading(true);
      setAmbassadorPayoutLoading(true);
      setAmbassadorError(null);
      setAmbassadorPayoutError(null);
      void Promise.allSettled([
        getAmbassadorDashboard(),
        getAmbassadorPayoutSummary(),
        getAmbassadorDashboardV2(),
      ])
        .then(([dashboardResult, payoutResult, dashboardV2Result]) => {
          if (!active) return;
          if (dashboardResult.status === "fulfilled") {
            setAmbassadorDashboard(dashboardResult.value);
          } else {
            setAmbassadorError(
              getErrorMessage(dashboardResult.reason, "Could not load ambassador details."),
            );
          }
          if (dashboardV2Result.status === "fulfilled") {
            setAmbassadorDashboardV2(dashboardV2Result.value);
          }
          if (payoutResult.status === "fulfilled") {
            setAmbassadorPayoutSummary(payoutResult.value);
          } else {
            setAmbassadorPayoutError(
              getErrorMessage(payoutResult.reason, "Could not load payout details."),
            );
          }
        })
        .finally(() => {
          if (active) {
            setAmbassadorLoading(false);
            setAmbassadorPayoutLoading(false);
          }
        });
      return () => {
        active = false;
      };
    }, [ambassadorRetry, route, user?.id]);

    const refreshActivity = async () => {
      if (!user) return;
      const [nextAttempts, nextLeaders, nextNotifications, nextContributions, nextGameProgress] =
        await Promise.all([
          getQuizAttempts(user.id),
          getLeaderboard(
            leaderboardScope === "university" ? profile?.university : null,
            leaderboardPeriod,
          ),
          getNotifications(user.id),
          getContributions(user.id),
          getGameProgress(),
        ]);
      setAttempts(nextAttempts);
      setLastAttempt(nextAttempts[0] ?? null);
      setLeaders(nextLeaders);
      setNotifications(nextNotifications);
      setContributions(nextContributions);
      setGameProgress(nextGameProgress);
      setGameProgressError(null);
      setGameProgressLoading(false);
      setLeaderboardError(null);
      await refreshRimblyBillingStatus();
    };

    const handleStreakRecovery = async () => {
      if (progressActionBusy) return;
      setProgressActionBusy(true);
      setError(null);
      setNotice(null);
      try {
        const result = await useStreakRecoveryToken();
        setNotice(
          `Your ${result.current_daily_streak}-day study streak is restored. Keep going at your own pace.`,
        );
        try {
          await refreshActivity();
        } catch (refreshError) {
          setError(
            `Your streak was restored, but progress could not refresh: ${refreshError instanceof Error ? refreshError.message : "unknown error"}`,
          );
        }
      } catch (recoveryError) {
        setError(
          recoveryError instanceof Error
            ? recoveryError.message
            : "Could not restore your study streak.",
        );
      } finally {
        setProgressActionBusy(false);
      }
    };

    const handleEquipCollectible = async (collectibleId: ProfileCollectibleId | null) => {
      if (progressActionBusy) return;
      setProgressActionBusy(true);
      setError(null);
      setNotice(null);
      try {
        await equipProfileCollectible(collectibleId);
        setNotice(
          collectibleId ? "Your profile collectible is equipped." : "Your profile style is reset.",
        );
        try {
          await refreshActivity();
        } catch (refreshError) {
          setError(
            `Your collectible was equipped, but progress could not refresh: ${refreshError instanceof Error ? refreshError.message : "unknown error"}`,
          );
        }
      } catch (equipError) {
        setError(
          equipError instanceof Error ? equipError.message : "Could not equip that collectible.",
        );
      } finally {
        setProgressActionBusy(false);
      }
    };

    const handleAuth = async (event: FormEvent<HTMLFormElement>, mode: "signup" | "login") => {
      event.preventDefault();
      if (!supabase) return;
      setBusy(true);
      setError(null);
      setNotice(null);
      const form = new FormData(event.currentTarget);
      const email = String(form.get("email") ?? "").trim();
      const password = String(form.get("password") ?? "");
      try {
        if (mode === "signup") {
          const referralCode = String(form.get("referralCode") ?? "")
            .trim()
            .toUpperCase();
          if (referralCode && !/^[A-F0-9]{10}$/.test(referralCode)) {
            throw new Error("Referral codes must be 10 characters using A-F and 0-9.");
          }
          const { data, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: routeUrl("onboarding"),
              data: referralCode ? { rimbly_referral_code: referralCode } : undefined,
            },
          });
          if (authError) throw authError;
          window.sessionStorage.removeItem(pendingReferralCodeStorageKey);
          setPendingReferralCode(null);
          if (!data.session) {
            window.sessionStorage.setItem("rimbly-verification-email", email);
            setVerificationEmail(email);
            navigate("verify-email");
            return;
          }
          window.sessionStorage.removeItem("rimbly-verification-email");
          setVerificationEmail("");
          navigate("onboarding");
        } else {
          const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
          if (authError) throw authError;
          window.sessionStorage.removeItem(pendingReferralCodeStorageKey);
          setPendingReferralCode(null);
          window.sessionStorage.removeItem("rimbly-verification-email");
          setVerificationEmail("");
          const postSignupRoute =
            window.sessionStorage.getItem(postSignupRouteStorageKey) === "ambassador"
              ? "ambassador"
              : null;
          window.sessionStorage.removeItem(postSignupRouteStorageKey);
          navigate(postSignupRoute ?? (pendingBattleId ? "battle" : "home"));
        }
      } catch (authError) {
        setError(authError instanceof Error ? authError.message : "Authentication failed.");
      } finally {
        setBusy(false);
      }
    };

    const handleResendVerification = async () => {
      if (!supabase || !verificationEmail) return;
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const { error: resendError } = await supabase.auth.resend({
          type: "signup",
          email: verificationEmail,
          options: { emailRedirectTo: routeUrl("onboarding") },
        });
        if (resendError) throw resendError;
        setNotice("A new confirmation link has been sent. Check your inbox and spam folder.");
      } catch (resendError) {
        setError(
          resendError instanceof Error
            ? resendError.message
            : "Could not resend the confirmation email.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleResetPassword = async (email: string) => {
      if (!supabase || !email) return;
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: routeUrl("reset-password"),
        });
        if (resetError) throw resetError;
        setNotice("If an account exists for that email, a password reset link is on its way.");
      } catch (resetError) {
        setError(
          resetError instanceof Error ? resetError.message : "Could not request a password reset.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleUpdatePassword = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!supabase) return;
      const form = new FormData(event.currentTarget);
      setBusy(true);
      setError(null);
      try {
        const { error: updateError } = await supabase.auth.updateUser({
          password: String(form.get("password") ?? ""),
        });
        if (updateError) throw updateError;
        setNotice("Your password has been updated.");
        navigate("home");
      } catch (updateError) {
        setError(
          updateError instanceof Error ? updateError.message : "Could not update your password.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!supabase) return;
      const formElement = event.currentTarget;
      const form = new FormData(formElement);
      const password = String(form.get("new_password") ?? "");
      const confirmation = String(form.get("confirm_password") ?? "");
      if (password !== confirmation) {
        setError("The new passwords do not match.");
        return;
      }

      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        formElement.reset();
        setNotice("Your password has been updated.");
      } catch (updateError) {
        setError(
          updateError instanceof Error ? updateError.message : "Could not update your password.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleNotificationPreference = async (enabled: boolean) => {
      if (!supabase) return;
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const { error: updateError } = await supabase.auth.updateUser({
          data: { in_app_notifications_enabled: enabled },
        });
        if (updateError) throw updateError;
        setNotice(enabled ? "In-app notifications are on." : "In-app notifications are hidden.");
      } catch (updateError) {
        setError(
          updateError instanceof Error
            ? updateError.message
            : "Could not update your notification preference.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleDeleteAccount = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!supabase || !user?.email) return;
      const form = new FormData(event.currentTarget);
      const password = String(form.get("current_password") ?? "");
      const confirmation = String(form.get("confirmation") ?? "");
      if (confirmation !== "DELETE") {
        setError('Type "DELETE" to confirm account deletion.');
        return;
      }
      if (!window.confirm("Permanently delete your Rimbly account and personal account data?"))
        return;

      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const { error: reauthError } = await supabase.auth.signInWithPassword({
          email: user.email,
          password,
        });
        if (reauthError) throw new Error("Your current password is incorrect.");
        await deleteOwnAccount();
        const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
        if (signOutError) throw signOutError;
        navigate("welcome");
        setNotice("Your account has been deleted.");
      } catch (deleteError) {
        setError(
          deleteError instanceof Error ? deleteError.message : "Could not delete your account.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!user) return;
      setBusy(true);
      setError(null);
      const form = new FormData(event.currentTarget);
      try {
        const saved = await saveProfile(user, {
          full_name: String(form.get("full_name") ?? "").trim(),
          university: String(form.get("university") ?? "").trim(),
          faculty: String(form.get("faculty") ?? "").trim() || null,
          department: String(form.get("department") ?? "").trim() || null,
          level: String(form.get("level") ?? "").trim(),
        });
        setProfile(saved);
        setNotice("Your profile was saved.");
        const postSignupRoute =
          window.sessionStorage.getItem(postSignupRouteStorageKey) === "ambassador"
            ? "ambassador"
            : null;
        window.sessionStorage.removeItem(postSignupRouteStorageKey);
        navigate(
          route === "onboarding"
            ? (postSignupRoute ?? (pendingBattleId ? "battle" : "home"))
            : "profile",
        );
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : "Could not save your profile.");
      } finally {
        setBusy(false);
      }
    };

    const handleAgreeToAmbassadorTerms = async () => {
      if (!user) {
        startAmbassadorFlow();
        return;
      }
      setAmbassadorBusy(true);
      setAmbassadorError(null);
      try {
        setAmbassadorDashboard(await agreeToAmbassadorTerms());
      } catch (agreementError) {
        setAmbassadorError(
          getErrorMessage(agreementError, "Could not create your ambassador invite link."),
        );
      } finally {
        setAmbassadorBusy(false);
      }
    };

    const handleApplyForAmbassador = async (input: {
      whyPromote: string;
      promotionPlan: string;
      audienceChannels: string;
    }) => {
      if (!user) {
        startAmbassadorFlow();
        return false;
      }
      setAmbassadorApplyBusy(true);
      setAmbassadorApplyError(null);
      try {
        await applyForAmbassador(input);
        setAmbassadorDashboardV2(await getAmbassadorDashboardV2());
        return true;
      } catch (applyError) {
        setAmbassadorApplyError(
          getErrorMessage(applyError, "Could not submit your ambassador application."),
        );
        return false;
      } finally {
        setAmbassadorApplyBusy(false);
      }
    };

    const handleSaveAmbassadorPayoutAccount = async (input: {
      accountName: string;
      bankName: string;
      accountNumber: string;
    }) => {
      if (!user) return false;
      setAmbassadorPayoutSaving(true);
      setAmbassadorPayoutError(null);
      try {
        await saveAmbassadorPayoutAccount(input);
      } catch (saveError) {
        setAmbassadorPayoutError(
          getErrorMessage(saveError, "Could not save your payout account details."),
        );
        setAmbassadorPayoutSaving(false);
        return false;
      }

      try {
        setAmbassadorPayoutSummary(await getAmbassadorPayoutSummary());
        setAmbassadorPayoutError(null);
      } catch (refreshError) {
        setAmbassadorPayoutError(
          `Your account details were saved, but the payout summary could not refresh: ${getErrorMessage(refreshError, "unknown error")}`,
        );
      } finally {
        setAmbassadorPayoutSaving(false);
      }
      return true;
    };

    const handleToggleSaved = async (courseId: string) => {
      if (!user) return;
      const isSaved = savedCourseIds.includes(courseId);
      setBusy(true);
      setError(null);
      try {
        await toggleSavedCourse(user.id, courseId, isSaved);
        setSavedCourseIds((current) =>
          isSaved ? current.filter((id) => id !== courseId) : [...current, courseId],
        );
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : "Could not update saved courses.");
      } finally {
        setBusy(false);
      }
    };

    const handleStartQuiz = async (quizId?: string, mode: "practice" | "speed" = "practice") => {
      if (!quizId) {
        setError("Choose a quiz with approved structured questions.");
        return;
      }
      if (mode === "speed" && billingStatus && !billingStatus.is_pro) {
        setError(
          "Speed Run is a Rimbly Pro feature: 20 questions against a 15 minute clock. Upgrade to Pro to play it.",
        );
        void refreshRimblyBillingStatus();
        setPricingModalOpen(true);
        return;
      }
      if (
        mode === "practice" &&
        billingStatus &&
        !billingStatus.is_pro &&
        billingStatus.quizzes_used_this_week >= billingStatus.free_quiz_weekly_limit
      ) {
        setError(
          "You’ve used all five free quizzes for this UTC week. Your free quizzes reset Monday at 00:00 UTC. Upgrade to Rimbly Pro for unlimited quizzes.",
        );
        void refreshRimblyBillingStatus();
        setPricingModalOpen(true);
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const nextQuestions =
          mode === "speed" ? await getSpeedRunQuestions(quizId) : await getQuizSetQuestions(quizId);
        const expectedCount = mode === "speed" ? 20 : 10;
        if (nextQuestions.length !== expectedCount) {
          setError(
            mode === "speed"
              ? "This quiz needs at least 20 approved questions before you can run it."
              : "This quiz needs at least 10 approved questions before you can take it.",
          );
          return;
        }
        setQuizMode(mode);
        const quizSet = publishedQuizSets.find((item) => item.id === quizId);
        const quizPaper = quizSet?.paper_id
          ? papers.find((paper) => paper.id === quizSet.paper_id)
          : null;
        setSelectedPaperId(quizPaper?.id ?? null);
        setSelectedCourseId(quizPaper?.course_id ?? null);
        quizSubmissionKeyRef.current = crypto.randomUUID();
        setActiveQuizSetId(quizId);
        setQuestions(nextQuestions);
        setAnswers({});
        setLastAttempt(null);
        setLastAttemptReview([]);
        setLastAttemptReviewError(null);
        setQuizStartedAt(Date.now());
        navigate("quiz");
      } catch (questionError) {
        setError(
          questionError instanceof Error ? questionError.message : "Could not load quiz questions.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleSubmitQuiz = async (answersOverride?: Record<string, number>) => {
      if (!activeQuizSetId || !user || quizSubmissionLockRef.current) return;
      const isSpeed = quizMode === "speed";
      const effectiveAnswers = answersOverride ?? answers;
      const answerIds = Object.keys(effectiveAnswers);
      const questionsById = new Map(questions.map((question) => [question.id, question]));
      const answersAreValid = answerIds.every((questionId) => {
        const question = questionsById.get(questionId);
        const answer = effectiveAnswers[questionId];
        return (
          !!question && Number.isInteger(answer) && answer >= 0 && answer < question.options.length
        );
      });
      const hasValidAnswers = isSpeed
        ? questions.length === 20 && answerIds.length >= 1 && answerIds.length <= 20 && answersAreValid
        : questions.length === 10 && answerIds.length === 10 && answersAreValid;
      if (!hasValidAnswers) {
        setError(
          isSpeed
            ? "Answer at least one question before finishing a Speed Run."
            : "Answer all 10 questions before submitting.",
        );
        return;
      }

      quizSubmissionLockRef.current = true;
      setBusy(true);
      setError(null);
      try {
        const duration = Math.max(0, Math.floor((Date.now() - quizStartedAt) / 1000));
        const submissionKey = (quizSubmissionKeyRef.current ??= crypto.randomUUID());
        const attempt = isSpeed
          ? await submitSpeedRun(activeQuizSetId, effectiveAnswers, duration, submissionKey)
          : await submitQuizSet(activeQuizSetId, effectiveAnswers, duration, submissionKey);
        quizSubmissionKeyRef.current = null;
        const activeQuiz = publishedQuizSets.find((quiz) => quiz.id === activeQuizSetId);
        const previousAttempt = attempts.find(
          (item) =>
            item.quiz_id === activeQuizSetId ||
            (!!activeQuiz?.paper_id && item.paper_id === activeQuiz.paper_id),
        );
        setLastAttempt({
          ...attempt,
          points_earned: attempt.points_earned ?? attempt.correct_count * 10,
          previous_score_percent: previousAttempt?.score_percent,
        });
        setLastAttemptReview([]);
        setLastAttemptReviewLoading(true);
        setLastAttemptReviewError(null);
        navigate("results");
        try {
          const review = isSpeed
            ? await getSpeedRunReview(attempt.id)
            : await getQuizAttemptReview(attempt.id);
          // The review RPC returns questions in bank order, but the student met
          // them in the order they were served. Reorder to the served order so
          // "Question 1" in the review is the first question they answered.
          const servedOrder = new Map(questions.map((question, index) => [question.id, index]));
          const orderedReview = [...review].sort(
            (first, second) =>
              (servedOrder.get(first.id) ?? Number.MAX_SAFE_INTEGER) -
              (servedOrder.get(second.id) ?? Number.MAX_SAFE_INTEGER),
          );
          setLastAttemptReview(orderedReview);
          if (review.length) {
            void recordReviewedQuizActivation(attempt.id).catch((activationError: unknown) => {
              console.error("Could not record first reviewed-quiz activation.", activationError);
            });
          }
        } catch (reviewError) {
          setLastAttemptReviewError(
            reviewError instanceof Error
              ? reviewError.message
              : "Your score was saved, but the answer review could not load.",
          );
        } finally {
          setLastAttemptReviewLoading(false);
        }
        try {
          await refreshActivity();
        } catch (refreshError) {
          setError(
            `Your quiz was saved, but the activity summary could not refresh: ${refreshError instanceof Error ? refreshError.message : "unknown error"}`,
          );
        }
      } catch (quizError) {
        const message = getErrorMessage(quizError, "Could not save your quiz.");
        if (message.includes("FREE_QUIZ_WEEKLY_LIMIT")) {
          setError(
            "You’ve used all five free quizzes for this UTC week. Your free quizzes reset Monday at 00:00 UTC. Upgrade to Rimbly Pro for unlimited quizzes.",
          );
          void refreshRimblyBillingStatus();
          setPricingModalOpen(true);
        } else {
          setError(message);
        }
      } finally {
        quizSubmissionLockRef.current = false;
        setBusy(false);
      }
    };

    const [quizStartedAt, setQuizStartedAt] = useState(Date.now());
    const startQuiz = async (quizId?: string, mode: "practice" | "speed" = "practice") => {
      await handleStartQuiz(quizId, mode);
    };

    const handleSpeedTimeout = async () => {
      if (quizSubmissionLockRef.current) return;
      const currentAnswers = answersRef.current;
      if (Object.keys(currentAnswers).length === 0) {
        setError("Time is up. That Speed Run ended with no answers, so nothing was saved.");
        navigate("quiz-setup");
        return;
      }
      await handleSubmitQuiz(currentAnswers);
    };

    useEffect(() => {
      if (route !== "quiz" || quizMode !== "speed") {
        setSpeedSecondsLeft(null);
        return;
      }
      const tick = () => {
        const left = 900 - Math.floor((Date.now() - quizStartedAt) / 1000);
        setSpeedSecondsLeft(Math.max(0, left));
        if (left <= 0) {
          void handleSpeedTimeout();
        }
      };
      tick();
      const timer = window.setInterval(tick, 500);
      return () => window.clearInterval(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [route, quizMode, quizStartedAt, questions]);

    const handleContribution = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!user || contributionSubmissionLockRef.current) return;
      const form = event.currentTarget;
      const data = new FormData(form);
      const file = data.get("file");
      const course = {
        university: String(data.get("university") ?? profile?.university ?? "").trim(),
        course_code: String(data.get("course_code") ?? "").trim(),
        course_title: String(data.get("course_title") ?? "").trim(),
        exam_year: Number(data.get("exam_year")),
        notes: String(data.get("notes") ?? "").trim(),
      };
      const currentYear = new Date().getFullYear();

      if (!(file instanceof File) || file.size === 0) {
        setError("Choose a PDF or image to upload.");
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        setError("The file must be 20 MB or smaller.");
        return;
      }
      if (!file.name || file.name.length > 255 || /[\u0000-\u001f]/u.test(file.name)) {
        setError("Use a file name with 255 characters or fewer and no control characters.");
        return;
      }
      if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
        setError("Upload a PDF, JPG, or PNG file.");
        return;
      }
      if (
        !course.university ||
        course.university.length > 160 ||
        !course.course_code ||
        course.course_code.length > 40 ||
        !course.course_title ||
        course.course_title.length > 200 ||
        !Number.isInteger(course.exam_year) ||
        course.exam_year < 1990 ||
        course.exam_year > currentYear ||
        course.notes.length > 2000
      ) {
        setError("Check the university, course details, exam year, and notes before submitting.");
        return;
      }

      contributionSubmissionLockRef.current = true;
      setBusy(true);
      setError(null);
      try {
        const submissionKey = (contributionSubmissionKeyRef.current ??= crypto.randomUUID());
        await createContribution(
          user.id,
          { name: profile?.full_name || user.user_metadata.full_name || "", email: user.email ?? "" },
          course,
          file,
          submissionKey,
        );
        contributionSubmissionKeyRef.current = null;
        form.reset();
        setNotice("Your contribution was submitted for review.");
        try {
          setContributions(await getContributions(user.id));
        } catch (refreshError) {
          setError(
            `Your contribution was saved, but the list could not refresh: ${refreshError instanceof Error ? refreshError.message : "unknown error"}`,
          );
        }
      } catch (submitError) {
        setError(
          submitError instanceof Error ? submitError.message : "Could not submit your contribution.",
        );
      } finally {
        contributionSubmissionLockRef.current = false;
        setBusy(false);
      }
    };

    const handleSuggestion = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!user) return;
      const formElement = event.currentTarget;
      const form = new FormData(formElement);
      setBusy(true);
      setError(null);
      try {
        await createSuggestion(
          user.id,
          { name: profile?.full_name || user.user_metadata.full_name || "", email: user.email ?? "" },
          String(form.get("category") ?? ""),
          String(form.get("context") ?? "").trim(),
          String(form.get("suggestion") ?? "").trim(),
        );
        formElement.reset();
        setNotice("Thank you — your feedback was saved.");
      } catch (submitError) {
        setError(
          submitError instanceof Error ? submitError.message : "Could not submit your feedback.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleMarkRead = async () => {
      if (!user) return;
      setBusy(true);
      setError(null);
      try {
        await markNotificationsRead(user.id);
        setNotifications((current) =>
          current.map((item) => ({ ...item, read_at: item.read_at ?? new Date().toISOString() })),
        );
      } catch (markError) {
        setError(
          markError instanceof Error ? markError.message : "Could not mark notifications as read.",
        );
      } finally {
        setBusy(false);
      }
    };

    const handleAcceptAdminInvitation = async (notificationId: string) => {
      if (!user) return;
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const acceptedAccess = await getAdminAccess();
        if (!acceptedAccess) {
          throw new Error("This invitation could not be accepted for the signed-in account.");
        }
        setAdminAccess(acceptedAccess);
        setAdminAccessLoaded(true);
        setAdminAccessError(null);
        setNotifications((current) =>
          current.map((item) =>
            item.id === notificationId ? { ...item, read_at: new Date().toISOString() } : item,
          ),
        );
        setNotice("Admin invitation accepted. Your access is now active.");
        try {
          await markNotificationRead(user.id, notificationId);
        } catch (markError) {
          setError(
            `Admin access is active, but the invitation notification could not be marked as read: ${getErrorMessage(markError, "Please refresh and try again.")}`,
          );
        }
      } catch (acceptError) {
        setError(getErrorMessage(acceptError, "Could not accept this admin invitation."));
      } finally {
        setBusy(false);
      }
    };

    const handleSignOut = async () => {
      if (!supabase) return;
      setBusy(true);
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) setError(signOutError.message);
      setBusy(false);
    };

    const handleMaintenanceAdminSignIn = async () => {
      if (user && supabase) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          setError(signOutError.message);
          return;
        }
      }
      navigate("login");
    };

    const pageError = error;
    const configurationBanner = supabaseConfigurationError;

    if (isOffline) {
      return <OfflinePage />;
    }

    if (!authReady || (route !== "login" && !maintenanceStatusLoaded)) {
      return <AppLoadingSkeleton label="Loading Rimbly" />;
    }

    const isSuperAdmin = adminAccess?.role === "super_admin";
    if (route !== "login" && maintenanceStatusError) {
      const maintenanceSetupMissing = maintenanceStatusError.includes(
        "Maintenance controls are not installed yet",
      );
      return (
        <div className="maintenance-error-page" role="alert">
          <span className="eyebrow">Website availability</span>
          <h1>
            {maintenanceSetupMissing ? "Maintenance check needs setup." : "Connection interrupted."}
          </h1>
          <p>{maintenanceStatusError}</p>
          {maintenanceSetupMissing ? (
            <>
              <p>Ask a Super Admin to apply the maintenance setup before continuing.</p>
              <Button onClick={() => void handleMaintenanceAdminSignIn()}>
                {user ? "Switch account" : "Super Admin sign in"}
              </Button>
            </>
          ) : (
            <>
              <p>We couldn’t verify the site status. Check your connection and try again.</p>
              <Button onClick={() => setMaintenanceStatusRetry((attempt) => attempt + 1)}>
                Try again
              </Button>
            </>
          )}
        </div>
      );
    }

    if (route !== "login" && maintenanceStatus?.active && user && !adminAccessLoaded) {
      return <AppLoadingSkeleton label="Checking Super Admin access" />;
    }

    if (route !== "login" && maintenanceStatus?.active && !isSuperAdmin) {
      return (
        <MaintenancePage
          status={maintenanceStatus}
          signedIn={Boolean(user)}
          onAdminSignIn={() => void handleMaintenanceAdminSignIn()}
        />
      );
    }

    if (user && loading && !courses.length && !profile) {
      return <AppLoadingSkeleton label="Loading your study space" />;
    }

    if (route === "admin" && !adminAccessLoaded) {
      return <AppLoadingSkeleton label="Checking administrator access" />;
    }

    if (route === "reset-password") {
      if (!user) {
        return (
          <div className="auth-form-page">
            <div className="auth-form-wrap">
              <h1>Password reset link expired.</h1>
              <p>Request a new link to continue.</p>
              <Feedback error={pageError} clear={() => setError(null)} />
              <Button onClick={() => navigate("login")}>Return to sign in</Button>
            </div>
          </div>
        );
      }
      return (
        <>
          <PasswordResetPage
            busy={busy}
            onSubmit={(event) => void handleUpdatePassword(event)}
            onNavigate={navigate}
          />
          <Feedback error={pageError} clear={() => setError(null)} />
        </>
      );
    }

    if (route === "forgot-password") {
      return (
        <ForgotPasswordPage
          busy={busy}
          error={pageError}
          notice={notice}
          onSubmit={(email) => void handleResetPassword(email)}
          onNavigate={navigate}
          onClearError={() => setError(null)}
          configured={Boolean(supabase)}
        />
      );
    }

    if (route === "verify-email") {
      return (
        <VerifyEmailPage
          email={verificationEmail}
          busy={busy}
          error={pageError}
          notice={notice}
          onResend={() => void handleResendVerification()}
          onNavigate={navigate}
          onClearError={() => setError(null)}
        />
      );
    }

    if (route === "explore") {
      return <GuestExplorePage configured={Boolean(supabase)} onNavigate={navigate} />;
    }

    if (route === "terms" || route === "privacy") {
      return <LegalPage page={route} onNavigate={navigate} />;
    }

    if (route === "ambassador" && !user) {
      return (
        <AmbassadorPage
          signedIn={false}
          dashboard={null}
          dashboardV2={null}
          payoutSummary={null}
          loading={false}
          error={null}
          busy={false}
          applyBusy={false}
          applyError={null}
          payoutLoading={false}
          payoutError={null}
          payoutSaving={false}
          onSavePayoutAccount={async () => false}
          onAgree={() => startAmbassadorFlow()}
          onApply={async () => false}
          onRetry={() => {}}
          onSignIn={startAmbassadorSignIn}
          onNavigate={navigate}
        />
      );
    }

    if (route === "welcome" || route === "signup" || route === "login") {
      if (route === "welcome") {
        return (
          <>
          <div className="auth-shell">
            <section className="auth-art">
              <Logo onClick={() => navigate("welcome")} />
              <div className="welcome-emblem" aria-hidden="true">
                <video
                  className="welcome-cheetah"
                  src="/rimbly-cheetah-hero.mp4"
                  poster="/favicon.png"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                />
              </div>
              <div>
                <span className="badge badge-amber">Built for students</span>
                <h1>
                  Practice.
                  <br />
                  Battle. <em>Climb.</em>
                </h1>
                <p>
                  Real past questions and focused practice, powered by your university’s academic
                  community.
                </p>
                <ul className="welcome-trust-list" aria-label="How Rimbly supports your study">
                  <li>Human-reviewed questions</li>
                  <li>University-focused courses</li>
                  <li>Scores with answer review</li>
                  <li>3 days of Pro free for new accounts</li>
                </ul>
              </div>
            </section>
            <section className="auth-panel">
              <h2>
                Your academic edge
                <br />
                starts here.
              </h2>
              <p>
                Try two exam-style questions and review your answers, then create an account to save
                progress and practise reviewed quizzes.
              </p>
              <QuizPreview onCreateAccount={() => navigate("signup")} />
              {configurationBanner && (
                <p className="app-feedback" role="alert">
                  {configurationBanner}
                </p>
              )}
              <Feedback error={configurationBanner ? null : pageError} clear={() => setError(null)} />
              {notice && (
                <p className="app-notice" role="status">
                  {notice}
                </p>
              )}
              <Button variant="secondary" disabled={!supabase} onClick={() => navigate("login")}>
                I already have an account
              </Button>
              <div className="welcome-link-stack">
                <button
                  className="guest-explore-link"
                  type="button"
                  disabled={!supabase}
                  onClick={() => navigate("signup")}
                >
                  Create a free account <Icon name="arrow-right" />
                </button>
                <button
                  className="guest-explore-link"
                  type="button"
                  onClick={() => navigate("explore")}
                >
                  Explore courses without an account <Icon name="arrow-right" />
                </button>
                <button
                  className="guest-explore-link"
                  type="button"
                  onClick={() => navigate("ambassador")}
                >
                  Ambassador program <Icon name="arrow-right" />
                </button>
                <a
                  className="guest-explore-link"
                  href="https://whatsapp.com/channel/0029VbD4o882v1IsUHxQG03b"
                  target="_blank"
                  rel="noreferrer"
                >
                  Join our WhatsApp channel <Icon name="arrow-right" />
                </a>
                <a className="guest-explore-link" href="/cgpa-calculator">
                  Calculate your CGPA <Icon name="arrow-right" />
                </a>
                <button
                  className="guest-explore-link"
                  type="button"
                  disabled={!supabase}
                  onClick={() => navigate("signup")}
                >
                  Join and add your course materials <Icon name="arrow-right" />
                </button>
              </div>
              <small>Reviewed quizzes · University-focused courses · Score and answer review</small>
              <div className="welcome-legal-links">
                <button type="button" onClick={() => navigate("terms")}>
                  Terms
                </button>
                <button type="button" onClick={() => navigate("privacy")}>
                  Privacy
                </button>
              </div>
            </section>
          </div>
          <section className="welcome-pricing" aria-labelledby="welcome-pricing-title">
            <div className="welcome-pricing-inner">
              <span className="eyebrow">Rimbly Pro pricing</span>
              <h2 id="welcome-pricing-title">Start free. Upgrade when you need more.</h2>
              <p>
                Every account starts free with 5 quiz submissions a week and 5 past paper unlocks.
                Pro removes the limits for one term at a time, with no automatic renewal.
              </p>
              <article className="welcome-trial-banner">
                <div>
                  <span className="eyebrow">New account offer</span>
                  <h3>Your first 3 days of Pro are free.</h3>
                  <p>
                    Create a free account and start a 3 day Pro trial whenever you are ready.
                    Full Pro access, no card needed and nothing to cancel. When the trial ends
                    you return to Free unless you choose a plan.
                  </p>
                </div>
                <Button disabled={!supabase} onClick={() => navigate("signup")}>
                  Create a free account
                </Button>
              </article>
              <PlanComparisonTable />
              <div className="billing-plan-grid welcome-pricing-grid">
                {rimblyProPlans.map((plan) => {
                  const dailyEquivalent = getPlanDailyEquivalent(plan.id, plan.priceNaira);
                  return (
                    <article
                      className={`billing-plan-card ${plan.id === "semester" ? "featured" : ""}`}
                      key={plan.id}
                    >
                      {plan.id === "semester" && (
                        <span className="badge badge-purple">Best value</span>
                      )}
                      <h3>{plan.name}</h3>
                      <strong className="billing-price">
                        ₦{plan.priceNaira.toLocaleString("en-NG")}
                      </strong>
                      <small>for {plan.duration}</small>
                      {dailyEquivalent !== null && (
                        <small className="billing-plan-perday">
                          ≈ ₦{dailyEquivalent} a day
                        </small>
                      )}
                    </article>
                  );
                })}
              </div>
              <p className="welcome-pricing-trust">
                One-time payment per term · No automatic renewals · Access runs to the end of your
                paid term · Refundable within 24 hours if Pro features are unused
              </p>
              <ul className="welcome-pricing-benefits" aria-label="What Rimbly Pro adds">
                <li>Full past question library access while Pro is active</li>
                <li>Unlimited quiz submissions and battle invites</li>
                <li>Performance analytics covering the last 30 days</li>
                <li>Pro Scholar flair on your profile and the leaderboard</li>
              </ul>
              <div className="welcome-pricing-actions">
                <Button disabled={!supabase} onClick={() => navigate("signup")}>
                  Create a free account
                </Button>
                <small>One time payment per term. Checkout is hosted by Flutterwave.</small>
              </div>
            </div>
          </section>
          <section className="welcome-faq" aria-labelledby="welcome-faq-title">
            <div className="welcome-faq-inner">
              <span className="eyebrow">Pricing questions</span>
              <h2 id="welcome-faq-title">Before you pay, know exactly how Pro works.</h2>
              {[
                [
                  "What does Rimbly Pro unlock?",
                  "Unlimited quiz submissions and battle invites, the full past paper library while your plan is active, performance analytics covering the last 30 days, and Pro Scholar flair on your profile and the leaderboard.",
                ],
                [
                  "Can I try Pro before paying?",
                  "Yes. New accounts get a free 3 day trial of Pro. It starts when you tap start, either from the offer shown after you create your account or from the Subscription page. No card is needed, and when the trial ends you return to Free Forever unless you choose a plan.",
                ],
                [
                  "How do I pay?",
                  "Pick a plan and pay once through Flutterwave's secure checkout. Your Pro starts as soon as your payment is confirmed.",
                ],
                [
                  "Does Pro renew on its own?",
                  "No. Every plan is a one-time payment for one term. Nothing is charged again unless you choose to buy another term yourself.",
                ],
                [
                  "What happens when my plan expires?",
                  "You return to Free Forever: 5 quiz submissions a week, 3 battle invites a day and 5 free past paper unlocks. Your points, badges and quiz history stay exactly as they are.",
                ],
                [
                  "How do I upgrade from inside a quiz?",
                  "When you reach the free weekly limit, the quiz itself shows the Pro plans. Pick one, pay with Flutterwave, and carry on from where you stopped.",
                ],
                [
                  "Can I get a refund?",
                  "Yes. Pro is refundable within 24 hours if Pro features are unused.",
                ],
              ].map(([question, answer]) => (
                <details className="welcome-faq-item" key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
          </>
        );
      }
      return (
        <>
          <AuthPage
            mode={route}
            busy={busy}
            error={pageError}
            referralCode={pendingReferralCode}
            onSubmit={(event) => void handleAuth(event, route)}
            onNavigate={navigate}
            onClearError={() => setError(null)}
            onReferralCodeChange={(value) => {
              const referralCode = value.replace(/\s+/g, "").toUpperCase();
              setPendingReferralCode(referralCode);
              if (referralCode) {
                window.sessionStorage.setItem(pendingReferralCodeStorageKey, referralCode);
              } else {
                window.sessionStorage.removeItem(pendingReferralCodeStorageKey);
              }
            }}
            configured={Boolean(supabase)}
          />
          {configurationBanner && (
            <div className="configuration-banner" role="alert">
              {configurationBanner}
            </div>
          )}
          {notice && (
            <div className="configuration-banner" role="status">
              {notice}
            </div>
          )}
        </>
      );
    }

    if (!user) {
      return <AppLoadingSkeleton label="Taking you to sign in" />;
    }

    if (route === "onboarding" || !profile) {
      return (
        <div className="onboarding-page">
          <header>
            <Logo onClick={() => navigate("welcome")} />
          </header>
          <main>
            <span className="eyebrow">Set up your profile</span>
            <h1>Make it yours.</h1>
            <p>Your profile is stored securely with your account.</p>
            <Feedback error={pageError} clear={() => setError(null)} />
            <form className="form-stack" onSubmit={(event) => void handleSaveProfile(event)}>
              <label>
                <span>Full name</span>
                <input
                  name="full_name"
                  required
                  defaultValue={profile?.full_name || String(user.user_metadata.full_name ?? "")}
                />
              </label>
              <label>
                <span>University</span>
                <select
                  name="university"
                  required
                  defaultValue={profile?.university ?? ""}
                  disabled={!universities.length}
                >
                  <option value="" disabled>
                    {universities.length
                      ? "Select your university"
                      : "Load the university directory first"}
                  </option>
                  {universities.map((university) => (
                    <option key={university.id} value={university.name}>
                      {university.name}
                    </option>
                  ))}
                </select>
                {!universities.length && (
                  <small className="field-note">
                    The university list is not available yet. Ask an administrator to finish setting
                    up the directory.
                  </small>
                )}
              </label>
              <label>
                <span>Faculty (optional)</span>
                <input name="faculty" defaultValue={profile?.faculty ?? ""} />
              </label>
              <label>
                <span>Department (optional)</span>
                <input name="department" defaultValue={profile?.department ?? ""} />
              </label>
              <label>
                <span>Current level</span>
                <select name="level" required defaultValue={profile?.level ?? ""}>
                  <option value="" disabled>
                    Select your level
                  </option>
                  {[
                    "100 Level",
                    "200 Level",
                    "300 Level",
                    "400 Level",
                    "500 Level",
                    "Postgraduate",
                  ].map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </main>
      </div>
    );
  }

  if (route === "admin") {
    return (
      <AdminWorkspace
        access={adminAccess}
        accessError={adminAccessError}
        userId={user.id}
        profile={profile}
        universities={universities}
        maintenanceStatus={maintenanceStatus}
        onMaintenanceChange={setMaintenanceStatusState}
        onNavigate={navigate}
      />
    );
  }

  const matchingPapers = selectedCourse
    ? papers.filter((paper) => paper.course_id === selectedCourse.id)
    : [];
  const matchingCourseQuizzes = selectedCourse
    ? publishedQuizSets.filter((quiz) => matchingPapers.some((paper) => paper.id === quiz.paper_id))
    : [];
  const activeQuiz = publishedQuizSets.find((quiz) => quiz.id === activeQuizSetId);
  const activeQuizPaper = papers.find((paper) => paper.id === activeQuiz?.paper_id);
  const activeQuizUniversity =
    activeQuiz?.university ??
    activeQuiz?.audience_university ??
    courses.find((course) => course.id === activeQuizPaper?.course_id)?.university ??
    "University context not provided";
  const showHomeGuide =
    route === "home" &&
    homeGuideState.userId === user.id &&
    !homeGuideState.dismissed &&
    !publishedQuizSetsLoading;
  const paperCount = (courseId: string) =>
    papers.filter((paper) => paper.course_id === courseId).length;

  let title = "Rimbly";
  let content: ReactNode = null;

  switch (route) {
    case "home":
      title = "Home";
      content = (
        <>
          <PageHeader
            eyebrow="Your study space"
            title={`Welcome, ${profile.full_name || "student"}.`}
            text={[profile.university, profile.department, profile.level]
              .filter(Boolean)
              .join(" · ")}
            action={
              <button
                className="desktop-bell"
                onClick={() => navigate("notifications")}
                aria-label="Notifications"
              >
                <Icon name="bell" />
              </button>
            }
          />
          {showHomeGuide && (
            <FirstSessionGuide
              quiz={prioritizedQuizSets[0] ?? null}
              onStart={() => {
                dismissHomeGuide();
                void startQuiz(prioritizedQuizSets[0]?.id);
              }}
              onBrowse={() => navigate("quiz-setup")}
              onBattle={() => {
                dismissHomeGuide();
                navigate("battle");
              }}
              onDismiss={dismissHomeGuide}
            />
          )}
          <DailyGoalCard
            status={billingStatus}
            libraryStatus={libraryAccessStatus}
            progress={gameProgress}
            loading={billingStatusLoading}
            error={billingStatusError}
            hasQuiz={Boolean(dailyChallenge)}
            showAction={!showHomeGuide}
            onQuiz={() =>
              dailyChallenge ? void startQuiz(dailyChallenge.id) : navigate("quiz-setup")
            }
            onPlans={() => navigate("subscription")}
            onPricing={() => setPricingModalOpen(true)}
          />
          <GiveawayCard />
          <LearningProgressCard
            attempts={attempts}
            papers={papers}
            courses={courses}
            progress={gameProgress}
            progressLoading={gameProgressLoading}
            progressError={gameProgressError}
            animationsDisabled={animationsDisabled}
            onToggleAnimations={toggleAnimations}
            recoveryBusy={progressActionBusy}
            onRecoverStreak={() => void handleStreakRecovery()}
            onQuiz={() =>
              dailyChallenge ? void startQuiz(dailyChallenge.id) : navigate("quiz-setup")
            }
            onBattle={() => navigate("battle")}
            onLeaderboard={() => navigate("leaderboard")}
          />
          {mistakes.length > 0 && (
            <section className="mistakes-home-prompt">
              <div>
                <span className="eyebrow">Mistake review</span>
                <strong>
                  {mistakes.length} {mistakes.length === 1 ? "question" : "questions"} waiting for a
                  second look.
                </strong>
                <small>
                  Every question you have missed, gathered in one place with the correct answer
                  and an explanation.
                </small>
              </div>
              <Button variant="secondary" onClick={() => navigate("mistakes")}>
                Review mistakes
              </Button>
            </section>
          )}
          {ambassadorDashboard?.status !== "removed" && (
            <section className="ambassador-home-prompt">
              <div>
                <span className="eyebrow">
                  {ambassadorDashboard ? "Grow with Rimbly" : "Student ambassador program"}
                </span>
                <strong>
                  {ambassadorDashboard
                    ? "Your invite link is ready."
                    : "Invite students. Earn ₦250 for each first quiz."}
                </strong>
              </div>
              <Button variant="secondary" onClick={() => navigate("ambassador")}>
                {ambassadorDashboard ? "View ambassador dashboard" : "Become an ambassador"}
              </Button>
            </section>
          )}
          <details className="home-progress-details home-community-details">
            <summary>
              <span>
                <small>Campus activity</small>
                <strong>Daily challenge and university rankings</strong>
              </span>
              <span className="home-progress-summary">Explore</span>
            </summary>
            <div className="home-community-details-content">
              <DailyChallengeCard
                quiz={dailyChallenge}
                leaders={dailyChallengeLeaders}
                leadersLoading={dailyChallengeLeadersLoading}
                leadersError={dailyChallengeLeadersError}
                userId={user.id}
                onStart={() => void startQuiz(dailyChallenge?.id)}
              />
              <CampusActivityCard
                university={profile.university}
                leaders={campusLeaders}
                loading={campusLeadersLoading}
                error={campusLeadersError}
                userId={user.id}
              />
            </div>
          </details>
          <section>
            <div className="section-title">
              <div>
                <span>From the study library</span>
                <h2>Courses for you</h2>
              </div>
              <button onClick={() => navigate("practice")}>
                Browse all <Icon name="chevron-right" />
              </button>
            </div>
            {prioritizedCourses.length ? (
              <div className="course-list">
                {prioritizedCourses.slice(0, 4).map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    paperCount={paperCount(course.id)}
                    hasReviewedQuiz={courseHasReviewedQuiz(course, papers, publishedQuizSets)}
                    onClick={() => {
                      setSelectedCourseId(course.id);
                      navigate("course");
                    }}
                  />
                ))}
              </div>
            ) : loading ? (
              <LoadingCards label="Loading your university courses" count={3} />
            ) : (
              <EmptyState
                title="No courses yet"
                text="Courses will appear here as they are added to the study library."
                action="Open practice library"
                onAction={() => navigate("practice")}
              />
            )}
          </section>
          <details className="home-progress-details">
            <summary>
              <span>
                <small>Your account</small>
                <strong>Progress and quiz history</strong>
              </span>
              <span className="home-progress-summary">
                {attempts.length
                  ? `${attempts.length} ${attempts.length === 1 ? "quiz" : "quizzes"}`
                  : "Your first score is one quiz away"}
              </span>
            </summary>
            <section>
              <div className="section-title">
                <div>
                  <span>Your account</span>
                  <h2>Practice activity</h2>
                </div>
                <button onClick={() => navigate("quiz-history")}>
                  Quiz history <Icon name="chevron-right" />
                </button>
              </div>
              {attempts.length || gameProgress?.battle_wins ? (
                <div className="stats-grid">
                  {attempts.length > 0 && (
                    <>
                      <Stat icon="check" value={String(attempts.length)} label="Saved quizzes" />
                      <Stat
                        icon="target"
                        value={`${Math.round(attempts.reduce((sum, item) => sum + item.score_percent, 0) / attempts.length)}%`}
                        label="Average score"
                      />
                    </>
                  )}
                  {gameProgress?.battle_wins ? (
                    <>
                      <Stat
                        icon="swords"
                        value={`${gameProgress.current_win_streak} · best ${gameProgress.best_win_streak}`}
                        label="Battle win streak"
                        tone="hot"
                      />
                      <Stat
                        icon="flame"
                        value={`${gameProgress.current_daily_streak} days`}
                        label="Daily streak"
                        tone="hot"
                      />
                    </>
                  ) : null}
                </div>
              ) : null}
              {gameProgressError && (
                <p className="field-note" role="alert">
                  Daily streak unavailable: {gameProgressError}
                </p>
              )}
            </section>
            <section>
              <div className="section-title">
                <div>
                  <span>Saved from the database</span>
                  <h2>Recent quiz results</h2>
                </div>
              </div>
              {attempts.length ? (
                <div className="history-list">
                  {attempts.slice(0, 3).map((attempt) => (
                    <AttemptRow
                      key={attempt.id}
                      attempt={attempt}
                      paper={papers.find((item) => item.id === attempt.paper_id)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="Your first score is one quiz away"
                  text="Finish a reviewed quiz to see your score, review answers and start building your progress."
                  action="Start a reviewed quiz"
                  onAction={() =>
                    dailyChallenge ? void startQuiz(dailyChallenge.id) : navigate("quiz-setup")
                  }
                />
              )}
            </section>
          </details>
        </>
      );
      break;
    case "practice":
      title = "Practice";
      content = (
        <PracticePage
          courses={prioritizedCourses}
          papers={papers}
          quizzes={publishedQuizSets}
          loading={loading || publishedQuizSetsLoading}
          university={profile.university}
          onQuiz={() => navigate("quiz-setup")}
          onSelect={(course) => {
            setSelectedCourseId(course.id);
            navigate("course");
          }}
          onNavigate={navigate}
        />
      );
      break;
    case "course":
      title = "Course";
      content = selectedCourse ? (
        <>
          <PageHeader
            compact
            eyebrow={selectedCourse.university}
            title={selectedCourse.code}
            text={[
              selectedCourse.title,
              selectedCourse.department ? `Department: ${selectedCourse.department}` : null,
              selectedCourse.level ? `Level: ${selectedCourse.level}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <div className="course-actions">
            <Button
              onClick={() =>
                matchingCourseQuizzes.length
                  ? void startQuiz(matchingCourseQuizzes[0].id)
                  : navigate("quiz-setup")
              }
            >
              {matchingCourseQuizzes.length ? "Start a reviewed quiz" : "Find a reviewed quiz"}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => void handleToggleSaved(selectedCourse.id)}
            >
              {savedCourseIds.includes(selectedCourse.id) ? "Remove saved course" : "Save course"}
            </Button>
          </div>
          <section>
            <div className="section-title">
              <div>
                <span>Published in the library</span>
                <h2>Past papers</h2>
              </div>
            </div>
            {matchingPapers.length > 0 && (
              <section className="course-library-nudge" aria-label="Past-paper library access">
                <div>
                  <span className="eyebrow">Take the next step</span>
                  <strong>
                    {matchingPapers.length} real exam{" "}
                    {matchingPapers.length === 1 ? "paper" : "papers"} for this course
                  </strong>
                  <p>
                    {libraryAccessStatus?.is_admin
                      ? "Your admin access includes every available session."
                      : libraryAccessStatus?.is_pro
                        ? "Your Pro plan opens every available session."
                        : libraryAccessStatus
                          ? `${Math.max(0, libraryAccessStatus.free_document_limit - libraryAccessStatus.documents_used)} free unlocks left. Pro opens every available session.`
                          : "Your first 3 paper unlocks are free. Pro opens every available session."}
                  </p>
                </div>
                {!libraryAccessStatus?.is_pro && !libraryAccessStatus?.is_admin && (
                  <Button variant="secondary" onClick={() => navigate("subscription")}>
                    Explore Pro
                  </Button>
                )}
              </section>
            )}
            {matchingPapers.length ? (
              <div className="course-list">
                {matchingPapers.map((paper) => (
                  <PaperRow
                    key={paper.id}
                    paper={paper}
                    course={selectedCourse}
                    onClick={() => {
                      setSelectedPaperId(paper.id);
                      navigate("paper");
                    }}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No papers for this course"
                text="Approved papers will appear here after they are added to the library."
                action="Contribute a paper"
                onAction={() => navigate("contribute")}
              />
            )}
          </section>
          {matchingPapers.length > 0 && matchingCourseQuizzes.length === 0 && (
            <ContributeCta onAction={() => navigate("contribute")} />
          )}
        </>
      ) : (
        <EmptyState
          title="Choose a course"
          text="Select a course in the practice library first."
          action="Browse courses"
          onAction={() => navigate("practice")}
        />
      );
      break;
    case "paper":
      title = "Past paper";
      content =
        selectedPaper && selectedCourse ? (
          <PaperPage
            paper={selectedPaper}
            course={selectedCourse}
            quizStatus={
              paperQuizAvailability?.paperId === selectedPaper.id
                ? paperQuizAvailability.status
                : "loading"
            }
            quizBusy={busy}
            watermark={user.email ?? profile?.full_name ?? "Rimbly user"}
            onQuiz={() =>
              void startQuiz(
                paperQuizAvailability?.paperId === selectedPaper.id
                  ? (paperQuizAvailability.quizId ?? undefined)
                  : undefined,
              )
            }
            onBattle={() => navigate("battle")}
            onUnlock={() => navigate("subscription")}
            onBackToCourse={() => navigate("course")}
            onAccessResult={updateLibraryAccessStatus}
          />
        ) : (
          <EmptyState
            title="Paper not found"
            text="Open a paper from a course to see its details."
            action="Browse courses"
            onAction={() => navigate("practice")}
          />
        );
      break;
    case "quiz-setup":
      title = "Take a quiz";
      content = (
        <QuizSetupPage
          quizzes={prioritizedQuizSets}
          courses={courses}
          loading={publishedQuizSetsLoading}
          busy={busy}
          isPro={Boolean(billingStatus?.is_pro)}
          onTake={(quizId) => void startQuiz(quizId)}
          onSpeedRun={(quizId) => void startQuiz(quizId, "speed")}
          onReadSource={(path, title) => setSourceToRead({ path, title })}
          onRefresh={() => void refreshPublishedQuizSets(true)}
          onBrowseCourses={() => navigate("practice")}
          onContribute={() => navigate("contribute")}
        />
      );
      break;
    case "quiz":
      title = "Quiz";
      content = questions.length ? (
        <QuizPage
          questions={questions}
          quizTitle={activeQuiz?.title ?? "Reviewed quiz"}
          university={activeQuizUniversity}
          answers={answers}
          busy={busy}
          mode={quizMode}
          speedSecondsLeft={speedSecondsLeft}
          setAnswer={(id, choice) => setAnswers((current) => ({ ...current, [id]: choice }))}
          onSubmit={() => void handleSubmitQuiz()}
        />
      ) : (
        <EmptyState
          title="No quiz loaded"
          text="Start a quiz from one of the published papers."
          action="Go to practice"
          onAction={() => navigate("practice")}
        />
      );
      break;
    case "results":
      title = "Quiz results";
      content = lastAttempt ? (
        <ResultsPage
          attempt={lastAttempt}
          paper={papers.find((paper) => paper.id === lastAttempt.paper_id)}
          isPro={Boolean(billingStatus?.is_pro)}
          isAdmin={Boolean(libraryAccessStatus?.is_admin)}
          freePapersUsed={libraryAccessStatus?.documents_used ?? 0}
          freePaperLimit={libraryAccessStatus?.free_document_limit ?? 5}
          review={lastAttemptReview}
          reviewLoading={lastAttemptReviewLoading}
          reviewError={lastAttemptReviewError}
          onRetry={() => void handleStartQuiz(lastAttempt.quiz_id ?? activeQuizSetId ?? undefined)}
          onBrowse={() => navigate("quiz-setup")}
          onHistory={() => navigate("quiz-history")}
          onReadPastPapers={() => {
            const attemptPaper = papers.find((paper) => paper.id === lastAttempt.paper_id);
            if (attemptPaper) {
              setSelectedCourseId(attemptPaper.course_id);
              navigate("course");
            } else {
              navigate("practice");
            }
          }}
          onAmbassador={startAmbassadorFlow}
          onMistakes={() => navigate("mistakes")}
        />
      ) : (
        <EmptyState
          title="No saved result"
          text="Complete a quiz to see its score here."
          action="Browse papers"
          onAction={() => navigate("practice")}
        />
      );
      break;
    case "quiz-history":
      title = "Quiz history";
      content = (
        <>
          <PageHeader
            compact
            eyebrow="Your saved practice record"
            title="Quiz history."
            text="Only your completed practice attempts are shown."
          />
          {attempts.length ? (
            <div className="history-list">
              {attempts.map((attempt) => (
                <AttemptRow
                  key={attempt.id}
                  attempt={attempt}
                  paper={papers.find((paper) => paper.id === attempt.paper_id)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Your first reviewed quiz starts your history"
              text="Complete a quiz to save your score and answer review here."
              action="Browse reviewed quizzes"
              onAction={() => navigate("quiz-setup")}
            />
          )}
        </>
      );
      break;
    case "mistakes":
      title = "Mistake review";
      content = (
        <MistakesPage
          items={mistakes}
          loading={mistakesLoading}
          error={mistakesError}
          onRetryLoad={() => setMistakesRetry((current) => current + 1)}
          onTakeQuiz={(quizId) => void startQuiz(quizId)}
          onBrowseQuizzes={() => navigate("quiz-setup")}
        />
      );
      break;
    case "battle":
      title = "Battle";
      content = (
        <BattlePage
          userId={user.id}
          university={profile.university}
          onActivityRefresh={refreshActivity}
          onBillingRefresh={refreshRimblyBillingStatus}
        />
      );
      break;
    case "leaderboard":
      title = "Leaderboard";
      content = (
        <>
          <PageHeader
            eyebrow="Community rankings"
            title="Climb the board."
            text="Earn 10 points per correct answer, plus 25 for a battle win or 8 for a draw. Build consecutive wins to climb the title ladder."
          />
          <div className="segment" aria-label="Leaderboard scope">
            <button
              className={leaderboardScope === "university" ? "active" : ""}
              aria-pressed={leaderboardScope === "university"}
              onClick={() => setLeaderboardScope("university")}
            >
              My university
            </button>
            <button
              className={leaderboardScope === "all" ? "active" : ""}
              aria-pressed={leaderboardScope === "all"}
              onClick={() => setLeaderboardScope("all")}
            >
              All universities
            </button>
          </div>
          <div className="segment leaderboard-period" aria-label="Leaderboard period">
            <button
              className={leaderboardPeriod === "weekly" ? "active" : ""}
              aria-pressed={leaderboardPeriod === "weekly"}
              onClick={() => setLeaderboardPeriod("weekly")}
            >
              This week
            </button>
            <button
              className={leaderboardPeriod === "all-time" ? "active" : ""}
              aria-pressed={leaderboardPeriod === "all-time"}
              onClick={() => setLeaderboardPeriod("all-time")}
            >
              All time
            </button>
          </div>
          {leaderboardPeriod === "weekly" && <WeeklyResetNote />}
          <section className="title-preview">
            <div className="section-title">
              <div>
                <span>Earn your title</span>
                <h2>Battle badges</h2>
              </div>
            </div>
            <div className="title-preview-grid">
              <article>
                <Icon name="sparkle" />
                <strong>Rookie</strong>
                <small>Your starting title</small>
              </article>
              <article>
                <Icon name="swords" />
                <strong>Contender</strong>
                <small>Win your first battle</small>
              </article>
              <article>
                <Icon name="sparkle" />
                <strong>Elite</strong>
                <small>Reach a 3-win streak</small>
              </article>
              <article>
                <Icon name="diamond" />
                <strong>Grandmaster</strong>
                <small>Reach a 5-win streak</small>
              </article>
              <article>
                <Icon name="star" />
                <strong>Campus Legend</strong>
                <small>Reach a 10-win streak</small>
              </article>
            </div>
          </section>
          {leaderboardError && (
            <p className="app-feedback" role="alert">
              {leaderboardError}
            </p>
          )}
          {leaderboardLoading ? (
            <p className="field-note" role="status">
              Loading {leaderboardPeriod === "weekly" ? "this week’s" : "all-time"} rankings…
            </p>
          ) : leaders.length ? (
            <div className="ranking-list page-section">
              {leaders.map((leader, index) => (
                <LeaderRow
                  key={leader.user_id}
                  leader={leader}
                  rank={index + 1}
                  isMe={leader.user_id === user.id}
                />
              ))}
            </div>
          ) : (
            <div className="page-section">
              <EmptyState
                title="No rankings yet"
                text={
                  leaderboardPeriod === "weekly"
                    ? "Play a quiz or battle this week to earn a place on the weekly board. It resets every Monday."
                    : "Take a reviewed quiz or win a battle to earn points and appear on the all-time board."
                }
                action="Find a quiz"
                onAction={() => navigate("quiz-setup")}
              />
            </div>
          )}
        </>
      );
      break;
    case "settings":
      title = "Settings";
      content = (
        <div className="settings-page">
          <PageHeader
            compact
            eyebrow="Account preferences"
            title="Settings"
            text="Manage your sign-in, notifications, and account."
          />
          <section className="settings-card">
            <div className="section-title">
              <div>
                <span>Security</span>
                <h2>Change password</h2>
              </div>
            </div>
            <form
              className="form-stack profile-edit"
              onSubmit={(event) => void handleChangePassword(event)}
            >
              <label>
                <span>New password</span>
                <input
                  type="password"
                  name="new_password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
              <label>
                <span>Confirm new password</span>
                <input
                  type="password"
                  name="confirm_password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Update password"}
              </Button>
            </form>
          </section>
          <section className="settings-card">
            <div className="section-title">
              <div>
                <span>Preferences</span>
                <h2>Notifications</h2>
              </div>
            </div>
            <label className="settings-toggle">
              <span>
                <strong>Show in-app notifications</strong>
                <small>
                  When off, your saved notifications are hidden here and can be shown again any
                  time.
                </small>
              </span>
              <input
                type="checkbox"
                checked={user?.user_metadata.in_app_notifications_enabled !== false}
                disabled={busy}
                onChange={(event) => void handleNotificationPreference(event.currentTarget.checked)}
              />
            </label>
          </section>
          <section className="settings-card settings-danger">
            <div className="section-title">
              <div>
                <span>Permanent action</span>
                <h2>Delete account</h2>
              </div>
            </div>
            <p>
              Your profile, quiz and battle history, saved courses, progress, and notifications will
              be removed. Unpublished quizzes will be archived; published shared quizzes and papers
              may remain available without your account identity.
            </p>
            <form
              className="form-stack profile-edit"
              onSubmit={(event) => void handleDeleteAccount(event)}
            >
              <label>
                <span>Current password</span>
                <input
                  type="password"
                  name="current_password"
                  required
                  autoComplete="current-password"
                />
              </label>
              <label>
                <span>Type DELETE to confirm</span>
                <input name="confirmation" required autoComplete="off" />
              </label>
              <Button type="submit" disabled={busy}>
                {busy ? "Deleting…" : "Delete my account"}
              </Button>
            </form>
          </section>
        </div>
      );
      break;
    case "profile":
      title = "Profile";
      content = (
        <>
          <PageHeader compact eyebrow="Your account" title={profile.full_name} text={user.email} />
          <GameProgressPanel
            progress={gameProgress}
            loading={gameProgressLoading}
            error={gameProgressError}
            isPro={Boolean(billingStatus?.is_pro)}
            onEquipCollectible={(collectibleId) => void handleEquipCollectible(collectibleId)}
          />
          {ambassadorDashboard?.status !== "removed" && (
            <button className="ambassador-profile-link" onClick={() => navigate("ambassador")}>
              <span>
                <strong>
                  {ambassadorDashboard ? "Ambassador dashboard" : "Become a Rimbly Ambassador"}
                </strong>
                <small>
                  {ambassadorDashboard
                    ? "Share your link and track your rewards"
                    : "Earn ₦250 for every new student who completes their first quiz"}
                </small>
              </span>
              <Icon name="arrow-right" />
            </button>
          )}
          <section>
            <div className="section-title">
              <div>
                <span>Your account</span>
                <h2>Profile details</h2>
              </div>
            </div>
            <form
              className="form-stack profile-edit"
              onSubmit={(event) => void handleSaveProfile(event)}
            >
              <label>
                <span>Full name</span>
                <input name="full_name" required defaultValue={profile.full_name} />
              </label>
            <label>
              <span>University</span>
              <select
                name="university"
                required
                defaultValue={profile.university ?? ""}
                disabled={!universities.length}
              >
                <option value="" disabled>
                  Select your university
                </option>
                {universities.map((university) => (
                  <option key={university.id} value={university.name}>
                    {university.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Faculty</span>
              <input name="faculty" defaultValue={profile.faculty ?? ""} />
            </label>
            <label>
              <span>Department</span>
              <input name="department" defaultValue={profile.department ?? ""} />
            </label>
            <label>
              <span>Level</span>
              <select name="level" required defaultValue={profile.level ?? ""}>
                <option value="" disabled>
                  Select your level
                </option>
                {[
                  "100 Level",
                  "200 Level",
                  "300 Level",
                  "400 Level",
                  "500 Level",
                  "Postgraduate",
                ].map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </label>
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save profile"}
              </Button>
            </form>
          </section>
          <section>
            <div className="section-title">
              <div>
                <span>Saved in your account</span>
                <h2>Saved courses</h2>
              </div>
            </div>
            {savedCourseIds.length ? (
              <div className="course-list">
                {courses
                  .filter((course) => savedCourseIds.includes(course.id))
                  .map((course) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      paperCount={paperCount(course.id)}
                      hasReviewedQuiz={courseHasReviewedQuiz(course, papers, publishedQuizSets)}
                      onClick={() => {
                        setSelectedCourseId(course.id);
                        navigate("course");
                      }}
                    />
                  ))}
              </div>
            ) : (
              <EmptyState
                title="Build your personal course list"
                text="Save a course to keep its papers and quiz-ready status close at hand."
                action="Browse courses"
                onAction={() => navigate("practice")}
              />
            )}
          </section>
          <section>
            <div className="section-title">
              <div>
                <span>Available across departments and universities</span>
                <h2>Published quizzes</h2>
              </div>
              <button onClick={() => navigate("quiz-setup")}>
                Browse all <Icon name="chevron-right" />
              </button>
            </div>
            {publishedQuizSetsLoading ? (
              <LoadingCards label="Loading published quizzes" />
            ) : prioritizedQuizSets.length ? (
              <div className="course-list quiz-catalog-grid">
                {prioritizedQuizSets.map((quiz) => (
                  <QuizCatalogCard
                    key={quiz.id}
                    quiz={quiz}
                    busy={busy}
                    isPro={Boolean(billingStatus?.is_pro)}
                    onTake={() => void startQuiz(quiz.id)}
                    onSpeedRun={() => void startQuiz(quiz.id, "speed")}
                    onReadSource={() =>
                      setSourceToRead({
                        path: quiz.source_file_path!,
                        title: `Original source: ${quiz.title}`,
                      })
                    }
                  />
                ))}
              </div>
            ) : (
              <>
                <EmptyState
                  title="No published quizzes found"
                  text="Published quizzes from every department appear here after review."
                  action="Browse quizzes"
                  onAction={() => navigate("quiz-setup")}
                />
                <div className="admin-actions">
                  <Button
                    variant="secondary"
                    disabled={publishedQuizSetsLoading}
                    onClick={() => void refreshPublishedQuizSets(true)}
                  >
                    {publishedQuizSetsLoading ? "Refreshing…" : "Refresh quizzes"}
                  </Button>
                </div>
              </>
            )}
          </section>
          <section>
            <div className="section-title">
              <div>
                <span>Account & tools</span>
                <h2>Quick links</h2>
              </div>
            </div>
            <div className="profile-menu">
              <button onClick={() => navigate("subscription")}>
                <span className="profile-menu-icon" aria-hidden="true">
                  <Icon name="sparkle" />
                </span>
                <span className="profile-menu-copy">
                  <strong>Rimbly Pro</strong>
                  <small>
                    {billingStatus?.is_pro
                      ? "Manage your plan and view detailed analytics"
                      : "See plans, daily limits, and Pro benefits"}
                  </small>
                </span>
                <span className="profile-menu-arrow" aria-hidden="true">
                  <Icon name="chevron-right" />
                </span>
              </button>
              <button onClick={() => navigate("mistakes")}>
                <span className="profile-menu-icon" aria-hidden="true">
                  <Icon name="target" />
                </span>
                <span className="profile-menu-copy">
                  <strong>Mistake review</strong>
                  <small>
                    {mistakes.length
                      ? `${mistakes.length} ${mistakes.length === 1 ? "question" : "questions"} you missed, ready to practise again`
                      : "Questions you missed, gathered with the correct answers"}
                  </small>
                </span>
                <span className="profile-menu-arrow" aria-hidden="true">
                  <Icon name="chevron-right" />
                </span>
              </button>
              <button onClick={() => navigate("settings")}>
                <span className="profile-menu-icon" aria-hidden="true">
                  <Icon name="settings" />
                </span>
                <span className="profile-menu-copy">
                  <strong>Settings</strong>
                  <small>Update your password, notification preference, or account</small>
                </span>
                <span className="profile-menu-arrow" aria-hidden="true">
                  <Icon name="chevron-right" />
                </span>
              </button>
              <button onClick={() => navigate("contribute")}>
                <span className="profile-menu-icon" aria-hidden="true">
                  <Icon name="upload" />
                </span>
                <span className="profile-menu-copy">
                  <strong>My contributions</strong>
                  <small>
                    {contributions.length}{" "}
                    {contributions.length === 1 ? "submission" : "submissions"} · Track review
                    status
                  </small>
                </span>
                <span className="profile-menu-arrow" aria-hidden="true">
                  <Icon name="chevron-right" />
                </span>
              </button>
              {adminAccess?.permissions.includes("dashboard.access") && (
                <button className="profile-menu-admin" onClick={() => navigate("admin")}>
                  <span className="profile-menu-icon" aria-hidden="true">
                    <Icon name="settings" />
                  </span>
                  <span className="profile-menu-copy">
                    <strong>Admin workspace</strong>
                    <small>Manage content, accounts, and your team</small>
                  </span>
                  <span className="profile-menu-arrow" aria-hidden="true">
                    <Icon name="chevron-right" />
                  </span>
                </button>
              )}
              <button onClick={() => navigate("suggest")}>
                <span className="profile-menu-icon" aria-hidden="true">
                  <Icon name="sparkle" />
                </span>
                <span className="profile-menu-copy">
                  <strong>Send feedback</strong>
                  <small>Share an idea or report an issue</small>
                </span>
                <span className="profile-menu-arrow" aria-hidden="true">
                  <Icon name="chevron-right" />
                </span>
              </button>
              <button className="logout" disabled={busy} onClick={() => void handleSignOut()}>
                <span className="profile-menu-icon" aria-hidden="true">
                  <Icon name="log-out" />
                </span>
                <span className="profile-menu-copy">
                  <strong>Sign out</strong>
                  <small>End your current session</small>
                </span>
                <span className="profile-menu-arrow" aria-hidden="true">
                  <Icon name="chevron-right" />
                </span>
              </button>
            </div>
          </section>
        </>
      );
      break;
    case "ambassador":
      title = "Ambassador";
      content = (
        <AmbassadorPage
          signedIn
          dashboard={ambassadorDashboard}
          dashboardV2={ambassadorDashboardV2}
          payoutSummary={ambassadorPayoutSummary}
          loading={ambassadorLoading}
          error={ambassadorError}
          busy={ambassadorBusy}
          applyBusy={ambassadorApplyBusy}
          applyError={ambassadorApplyError}
          payoutLoading={ambassadorPayoutLoading}
          payoutError={ambassadorPayoutError}
          payoutSaving={ambassadorPayoutSaving}
          onSavePayoutAccount={handleSaveAmbassadorPayoutAccount}
          onAgree={() => void handleAgreeToAmbassadorTerms()}
          onApply={handleApplyForAmbassador}
          onRetry={() => setAmbassadorRetry((retry) => retry + 1)}
          onSignIn={() => navigate("login")}
          onNavigate={navigate}
        />
      );
      break;
    case "subscription":
      title = "Rimbly Pro";
      content = (
        <SubscriptionPage
          status={billingStatus}
          loading={billingStatusLoading}
          error={billingStatusError}
          paymentReference={new URLSearchParams(window.location.search).get("payment")}
          checkoutBusy={checkoutBusy}
          attempts={attempts}
          papers={papers}
          courses={courses}
          onRefresh={() => void refreshRimblyBillingStatus()}
          onChoosePlan={(planId, promoRedemptionId) =>
            void startProCheckout(planId, promoRedemptionId)
          }
          onPromoRedeemed={() => void handlePromoRedeemed()}
          onTrialStarted={() => void refreshRimblyBillingStatus()}
        />
      );
      break;
    case "contribute":
      title = "Contribute";
      content = (
        <ContributionPage
          profile={profile}
          universities={universities}
          busy={busy}
          contributions={contributions}
          error={pageError}
          onSubmit={(event) => void handleContribution(event)}
          onClearError={() => setError(null)}
        />
      );
      break;
    case "suggest":
      title = "Feedback";
      content = (
        <>
          <PageHeader
            compact
            eyebrow="Help improve Rimbly"
            title="Send feedback."
            text="Your suggestion is saved for the Rimbly team to review."
          />
          <form className="contribution-form" onSubmit={(event) => void handleSuggestion(event)}>
            <label>
              <span>Category</span>
              <select name="category" required>
                <option>Product suggestion</option>
                <option>Missing academic content</option>
                <option>Incorrect content</option>
                <option>Something else</option>
              </select>
            </label>
            <label>
              <span>University or course context</span>
              <input name="context" />
            </label>
            <label>
              <span>Your suggestion</span>
              <textarea name="suggestion" required minLength={5} />
            </label>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send feedback"}
            </Button>
          </form>
        </>
      );
      break;
    case "notifications":
      title = "Notifications";
      content = (
        <>
          <PageHeader
            compact
            eyebrow="Account updates"
            title="Notifications."
            action={
              user?.user_metadata.in_app_notifications_enabled !== false &&
              notifications.some((item) => !item.read_at) ? (
                <Button variant="secondary" disabled={busy} onClick={() => void handleMarkRead()}>
                  {busy ? "Saving…" : "Mark all as read"}
                </Button>
              ) : undefined
            }
          />
          {user?.user_metadata.in_app_notifications_enabled === false ? (
            <section className="settings-card">
              <p>In-app notifications are hidden in your settings.</p>
              <Button variant="secondary" onClick={() => navigate("settings")}>
                Open notification settings
              </Button>
            </section>
          ) : notifications.length ? (
            <div className="activity-feed">
              {notifications.map((item) => (
                <article
                  key={item.id}
                  className={item.read_at ? "notification-read" : "notification-unread"}
                >
                  <b>{item.title}</b>
                  <p>{item.body}</p>
                  <small>{new Date(item.created_at).toLocaleString()}</small>
                  {item.type === "admin_invitation" && !adminAccess && (
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void handleAcceptAdminInvitation(item.id)}
                    >
                      {busy ? "Accepting…" : "Accept admin invitation"}
                    </Button>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No notifications"
              text="Updates saved for your account will appear here."
            />
          )}
        </>
      );
      break;
    default:
      content = (
        <EmptyState
          title="Page not found"
          text="Choose a page from the navigation."
          action="Home"
          onAction={() => navigate("home")}
        />
      );
  }

  return (
    <>
      <Feedback error={pageError} clear={() => setError(null)} />
      {notice && (
        <div className="app-notice" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} aria-label="Dismiss">
            <Icon name="close" />
          </button>
        </div>
      )}
      <AppShell
        route={route}
        title={title}
        adminAvailable={Boolean(adminAccess?.permissions.includes("dashboard.access"))}
        ambassadorAvailable={
          ambassadorDashboard !== null && ambassadorDashboard.status !== "removed"
        }
        animationsDisabled={animationsDisabled}
        userId={user.id}
        firstName={(profile?.full_name || user.user_metadata.full_name || "")
          .trim()
          .split(/\s+/)[0]}
        billingStatus={billingStatus}
        billingStatusLoading={billingStatusLoading}
        isAdmin={Boolean(
          libraryAccessStatus?.is_admin || adminAccess?.permissions.includes("dashboard.access"),
        )}
        canShowReminder={!sourceToRead && !showHomeGuide && !pricingModalOpen}
        attemptCount={attempts.length}
        onNavigate={navigate}
        onTrialStarted={() => void refreshRimblyBillingStatus()}
      >
        {content}
      </AppShell>
      {pricingModalOpen && (
        <PricingModal
          loading={billingStatusLoading}
          error={billingStatusError}
          checkoutBusy={checkoutBusy}
          isPro={Boolean(billingStatus?.is_pro)}
          trialDays={
            billingStatus?.trial_eligible ? (billingStatus.trial_offer_days ?? null) : null
          }
          onTrialStarted={() => void refreshRimblyBillingStatus()}
          onChoosePlan={(planId, promoRedemptionId) =>
            void startProCheckout(planId, promoRedemptionId)
          }
          onPromoRedeemed={() => void handlePromoRedeemed()}
          onClose={closePricingModal}
        />
      )}
      {sourceToRead && (
        <SourceDocumentDialog
          path={sourceToRead.path}
          title={sourceToRead.title}
          watermark={user.email ?? profile?.full_name ?? "Rimbly user"}
          onClose={() => setSourceToRead(null)}
          onUnlock={() => {
            setSourceToRead(null);
            navigate("subscription");
          }}
          onAccessResult={updateLibraryAccessStatus}
        />
      )}
    </>
  );
}

function AmbassadorPage({
  signedIn,
  dashboard,
  dashboardV2,
  payoutSummary,
  loading,
  error,
  busy,
  applyBusy,
  applyError,
  payoutLoading,
  payoutError,
  payoutSaving,
  onSavePayoutAccount,
  onAgree,
  onApply,
  onRetry,
  onSignIn,
  onNavigate,
}: {
  signedIn: boolean;
  dashboard: AmbassadorDashboard | null;
  dashboardV2: AmbassadorDashboardV2 | null;
  payoutSummary: AmbassadorPayoutSummary | null;
  loading: boolean;
  error: string | null;
  busy: boolean;
  applyBusy: boolean;
  applyError: string | null;
  payoutLoading: boolean;
  payoutError: string | null;
  payoutSaving: boolean;
  onSavePayoutAccount: (input: {
    accountName: string;
    bankName: string;
    accountNumber: string;
  }) => Promise<boolean>;
  onAgree: () => void;
  onApply: (input: {
    whyPromote: string;
    promotionPlan: string;
    audienceChannels: string;
  }) => Promise<boolean>;
  onRetry: () => void;
  onSignIn: () => void;
  onNavigate: (route: Route) => void;
}) {
  const rewardPerActivation = 250;
  const rewardPerConversion = 300;
  const isV2 = dashboardV2?.terms_version === "2026-11-v2";
  const showV1 = Boolean(dashboard) && !isV2;
  const [accepted, setAccepted] = useState(false);
  const [acceptedV2, setAcceptedV2] = useState(false);
  const [applyWhy, setApplyWhy] = useState("");
  const [applyPlan, setApplyPlan] = useState("");
  const [applyAudience, setApplyAudience] = useState("");
  const [copyError, setCopyError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const [payoutAccountName, setPayoutAccountName] = useState("");
  const [payoutBankName, setPayoutBankName] = useState("");
  const [payoutAccountNumber, setPayoutAccountNumber] = useState("");
  const [payoutNotice, setPayoutNotice] = useState<string | null>(null);
  useEffect(() => {
    setPayoutAccountName(payoutSummary?.account_name ?? "");
    setPayoutBankName(payoutSummary?.bank_name ?? "");
    setPayoutAccountNumber(payoutSummary?.account_number ?? "");
  }, [payoutSummary?.account_updated_at]);
  const pendingReferrals = dashboard
    ? Math.max(0, dashboard.total_signups - dashboard.total_activated)
    : 0;
  const pendingReward = pendingReferrals * rewardPerActivation;
  const inviteUrl = dashboard
    ? `${window.location.origin}/?route=signup&ref=${encodeURIComponent(dashboard.invite_code)}`
    : "";
  const shareText = `Join me on Rimbly for university-focused past questions and reviewed quizzes: ${inviteUrl}`;
  const v2InviteUrl = dashboardV2?.invite_code
    ? `${window.location.origin}/?route=signup&ref=${encodeURIComponent(dashboardV2.invite_code)}`
    : "";
  const v2ShareText = `Join me on Rimbly for university-focused past questions and reviewed quizzes: ${v2InviteUrl}`;
  const ambassadorMilestones: Array<[number, number, string]> = [
    [5, 500, "plus 1 month of Pro free"],
    [10, 1000, ""],
    [25, 2500, ""],
    [50, 7500, ""],
    [100, 15000, ""],
    [250, 50000, ""],
  ];
  const nextPayoutDate = payoutSummary
    ? new Date(`${payoutSummary.next_payout_date}T12:00:00+01:00`).toLocaleDateString("en-NG", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "Africa/Lagos",
      })
    : null;

  const submitApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onApply({
      whyPromote: applyWhy.trim(),
      promotionPlan: applyPlan.trim(),
      audienceChannels: applyAudience.trim(),
    });
  };

  const submitPayoutDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPayoutNotice(null);
    const saved = await onSavePayoutAccount({
      accountName: payoutAccountName.trim(),
      bankName: payoutBankName.trim(),
      accountNumber: payoutAccountNumber,
    });
    if (saved) setPayoutNotice("Your payout account details were saved.");
  };

  const copyText = async (value: string, copiedItem: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(copiedItem);
      setCopyError(null);
      window.setTimeout(() => setCopied(null), 2000);
    } catch (copyFailure) {
      setCopyError(
        `${getErrorMessage(copyFailure, "Clipboard access is unavailable.")} Select and copy the ${copiedItem} manually.`,
      );
    }
  };

  const terms = [
    "Refer real students who are new to Rimbly.",
    "No fake, duplicate, or self-referrals.",
    "Rimbly may pause or change the program.",
    "Fraudulent referrals mean removal and no reward.",
  ];

  const v2Terms = [
    "Pay is ₦300 for every referred student who buys Rimbly Pro. Signups and free activity pay nothing.",
    "Milestone bonuses: ₦500 plus 1 month of Pro free at 5 conversions, ₦1,000 at 10, ₦2,500 at 25, ₦7,500 at 50, ₦15,000 at 100 and ₦50,000 at 250.",
    "Your invite link is issued only after your application is approved.",
    "If you stop promoting, you simply earn nothing. Inactive ambassadors are not paid.",
    "Refer real students who are new to Rimbly. No fake, duplicate, or self-referrals.",
    "Fraudulent referrals mean removal and no reward.",
    "Rimbly may pause or change the program.",
  ];

  return (
    <div className={`ambassador-page${signedIn ? " embedded" : ""}`}>
      {!signedIn && (
        <header className="ambassador-page-header">
          <button className="logo" onClick={() => onNavigate("welcome")}>
            <span className="logo-mark" aria-hidden="true">
              <img src="/rimbly-icon.png" alt="" />
            </span>
            <span>Rimbly</span>
          </button>
          <button className="ambassador-signin" onClick={onSignIn}>
            Already a student? Sign in
          </button>
        </header>
      )}

      <main>
        <section className="ambassador-hero">
          <span className="eyebrow">Rimbly Student Ambassador Program</span>
          {showV1 ? (
            <>
              <h1>Invite students. Earn ₦250 for every first quiz.</h1>
              <p>
                Earn ₦250 for every new student who joins with your link and completes their first
                reviewed quiz. Empty accounts don’t earn a reward.
              </p>
              <div className="ambassador-reward-highlight">
                <strong>₦250</strong>
                <span>per activated student</span>
                <small>Activated = signed up and completed at least one reviewed quiz.</small>
              </div>
            </>
          ) : (
            <>
              <h1>Invite students. Earn ₦300 for every Pro conversion.</h1>
              <p>
                Apply to become a Rimbly ambassador. Once you are approved you get an invite link,
                and you earn ₦300 every time a student you referred pays for Rimbly Pro. Signups
                alone pay nothing, so only real growth earns.
              </p>
              <div className="ambassador-reward-highlight">
                <strong>₦300</strong>
                <span>per Pro conversion</span>
                <small>
                  Plus milestone bonuses up to ₦50,000, and a free month of Pro at your 5th
                  conversion.
                </small>
              </div>
            </>
          )}
          {showV1 ? (
            <>
          {loading ? (
            <p className="field-note" role="status">
              Checking your ambassador status…
            </p>
          ) : dashboard?.status === "active" ? (
            <a className="btn btn-primary ambassador-dashboard-jump" href="#ambassador-dashboard">
              Open your invite dashboard <Icon name="arrow-down" />
            </a>
          ) : signedIn && dashboard?.status === "paused" ? (
            <p className="ambassador-status-message" role="status">
              Your ambassador account is paused. Your existing referral history is safe, but your
              invite link can’t bring in new referrals right now.
            </p>
          ) : signedIn && dashboard?.status === "removed" ? (
            <p className="ambassador-status-message removed" role="status">
              Your ambassador access has been removed. Contact Rimbly support if you think this was
              a mistake.
            </p>
          ) : signedIn && dashboard ? (
            <p className="ambassador-status-message" role="status">
              Your invite link is inactive while the program is paused.
            </p>
          ) : signedIn && error ? (
            <div className="ambassador-consent">
              <p className="app-feedback" role="alert">
                {error}
              </p>
              <Button variant="secondary" onClick={onRetry}>
                Try again
              </Button>
            </div>
          ) : signedIn ? (
            <div className="ambassador-consent">
              <label>
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(event) => setAccepted(event.target.checked)}
                />
                <span>I agree to the Ambassador rules below.</span>
              </label>
              <Button disabled={!accepted || busy} onClick={onAgree}>
                {busy ? "Creating your invite link…" : "Agree & Get My Invite Link"}
              </Button>
              {error && (
                <p className="app-feedback" role="alert">
                  {error}
                </p>
              )}
            </div>
          ) : (
            <Button onClick={onAgree}>Start application</Button>
          )}
            </>
          ) : (
            <>
          {loading ? (
            <p className="field-note" role="status">
              Checking your ambassador status…
            </p>
          ) : isV2 && dashboardV2?.status === "pending" ? (
            <p className="ambassador-status-message" role="status">
              Your application has been received and is waiting for review. If you are approved,
              your invite code and dashboard will appear on this page.
            </p>
          ) : isV2 && dashboardV2?.status === "active" ? (
            <a className="btn btn-primary ambassador-dashboard-jump" href="#ambassador-dashboard">
              Open your invite dashboard <Icon name="arrow-down" />
            </a>
          ) : isV2 && dashboardV2?.status === "paused" ? (
            <p className="ambassador-status-message" role="status">
              Your ambassador account is paused. Your existing referral history is safe, but your
              invite link can’t bring in new referrals right now.
            </p>
          ) : isV2 && dashboardV2?.status === "removed" ? (
            <p className="ambassador-status-message removed" role="status">
              Your ambassador access has been removed. Contact Rimbly support if you think this was
              a mistake.
            </p>
          ) : signedIn && error ? (
            <div className="ambassador-consent">
              <p className="app-feedback" role="alert">
                {error}
              </p>
              <Button variant="secondary" onClick={onRetry}>
                Try again
              </Button>
            </div>
          ) : signedIn ? (
            <a className="btn btn-primary ambassador-dashboard-jump" href="#ambassador-apply">
              Apply to become an ambassador <Icon name="arrow-down" />
            </a>
          ) : (
            <Button onClick={onAgree}>Start application</Button>
          )}
            </>
          )}
        </section>

        {showV1 && dashboard?.status === "active" && (
          <section className="ambassador-dashboard" id="ambassador-dashboard">
            <div className="section-title">
              <div>
                <span>Welcome to the program</span>
                <h2>Your ambassador dashboard</h2>
              </div>
              <span className="badge badge-green">Active</span>
            </div>
            <div className="ambassador-invite-card">
              <div>
                <span className="eyebrow">Your invite code</span>
                <strong className="ambassador-code">{dashboard.invite_code}</strong>
              </div>
              <label>
                <span>Your unique invite link</span>
                <input aria-label="Your unique invite link" readOnly value={inviteUrl} />
              </label>
              <div className="ambassador-share-actions">
                <Button variant="secondary" onClick={() => void copyText(inviteUrl, "link")}>
                  {copied === "link" ? (
                    <>
                      Link copied <Icon name="check" />
                    </>
                  ) : (
                    "Copy invite link"
                  )}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void copyText(dashboard.invite_code, "code")}
                >
                  {copied === "code" ? (
                    <>
                      Code copied <Icon name="check" />
                    </>
                  ) : (
                    "Copy code"
                  )}
                </Button>
                <a
                  className="btn btn-secondary"
                  href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Share on WhatsApp
                </a>
                <a
                  className="btn btn-secondary"
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Share on X
                </a>
              </div>
              {copyError && (
                <p className="app-feedback" role="alert">
                  {copyError}
                </p>
              )}
              <small>
                Earn only after a new student signs up with this link and completes their first
                reviewed quiz.
              </small>
            </div>
            <div className="ambassador-stats">
              <article>
                <strong>{dashboard.total_signups.toLocaleString()}</strong>
                <span>Signups</span>
              </article>
              <article>
                <strong>{dashboard.total_activated.toLocaleString()}</strong>
                <span>Activated students</span>
              </article>
              <article className="ambassador-pending-stat">
                <strong>₦{pendingReward.toLocaleString("en-NG")}</strong>
                <span>Potential pending reward</span>
                <small>
                  {pendingReferrals.toLocaleString()} still need their first reviewed quiz
                </small>
              </article>
              <article>
                <strong>₦{dashboard.total_earned.toLocaleString("en-NG")}</strong>
                <span>Confirmed earned</span>
              </article>
            </div>
            <p className="ambassador-payout-note">
              Potential pending rewards are estimates, not earnings. Each referral is confirmed only
              after the student completes a reviewed quiz. Payment arrangements are communicated by
              Rimbly.
            </p>
          </section>
        )}

        {signedIn && !dashboard && !isV2 && !loading && (
          <section className="ambassador-apply" id="ambassador-apply">
            <div className="section-title">
              <div>
                <span>Ambassador application</span>
                <h2>Tell us how you will grow Rimbly</h2>
              </div>
            </div>
            <p className="ambassador-apply-intro">
              Every application is reviewed by a Rimbly admin. Your invite link is issued only if
              you are approved, and from then on you earn ₦{rewardPerConversion} for every referred
              student who buys Rimbly Pro.
            </p>
            <form
              className="ambassador-apply-form"
              onSubmit={(event) => void submitApplication(event)}
            >
              <label>
                <span>Why do you want to be a Rimbly ambassador?</span>
                <textarea
                  maxLength={2000}
                  required
                  rows={4}
                  value={applyWhy}
                  onChange={(event) => setApplyWhy(event.target.value)}
                />
              </label>
              <label>
                <span>How will you promote Rimbly?</span>
                <textarea
                  maxLength={2000}
                  required
                  rows={4}
                  value={applyPlan}
                  onChange={(event) => setApplyPlan(event.target.value)}
                />
              </label>
              <label>
                <span>Where is your audience?</span>
                <textarea
                  maxLength={2000}
                  required
                  rows={3}
                  placeholder="Your class group, faculty chat, hostel, social pages…"
                  value={applyAudience}
                  onChange={(event) => setApplyAudience(event.target.value)}
                />
              </label>
              <label className="ambassador-apply-agree">
                <input
                  type="checkbox"
                  checked={acceptedV2}
                  onChange={(event) => setAcceptedV2(event.target.checked)}
                />
                <span>I agree to the Ambassador rules below.</span>
              </label>
              {applyError && (
                <p className="app-feedback" role="alert">
                  {applyError}
                </p>
              )}
              <Button type="submit" disabled={!acceptedV2 || applyBusy}>
                {applyBusy ? "Sending your application…" : "Submit application"}
              </Button>
              <small>
                Applying does not make you an ambassador. Nothing is issued and nothing can be
                earned until an admin approves your application.
              </small>
            </form>
          </section>
        )}

        {isV2 && dashboardV2?.status === "pending" && (
          <section className="ambassador-pending">
            <div className="section-title">
              <div>
                <span>Application received</span>
                <h2>You are on the list</h2>
              </div>
              <span className="badge badge-amber">Pending review</span>
            </div>
            <p>
              Thanks for applying. A Rimbly admin reviews every application by hand, so this can
              take a little while. If you are approved, your invite code and dashboard will appear
              on this page. There is nothing else you need to do right now.
            </p>
          </section>
        )}

        {isV2 && dashboardV2?.status === "active" && dashboardV2.invite_code && (
          <section className="ambassador-dashboard" id="ambassador-dashboard">
            <div className="section-title">
              <div>
                <span>Welcome to the program</span>
                <h2>Your ambassador dashboard</h2>
              </div>
              <span className="badge badge-green">Active</span>
            </div>
            <div className="ambassador-invite-card">
              <div>
                <span className="eyebrow">Your invite code</span>
                <strong className="ambassador-code">{dashboardV2.invite_code}</strong>
              </div>
              <label>
                <span>Your unique invite link</span>
                <input aria-label="Your unique invite link" readOnly value={v2InviteUrl} />
              </label>
              <div className="ambassador-share-actions">
                <Button variant="secondary" onClick={() => void copyText(v2InviteUrl, "link")}>
                  {copied === "link" ? (
                    <>
                      Link copied <Icon name="check" />
                    </>
                  ) : (
                    "Copy invite link"
                  )}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void copyText(dashboardV2.invite_code ?? "", "code")}
                >
                  {copied === "code" ? (
                    <>
                      Code copied <Icon name="check" />
                    </>
                  ) : (
                    "Copy code"
                  )}
                </Button>
                <a
                  className="btn btn-secondary"
                  href={`https://wa.me/?text=${encodeURIComponent(v2ShareText)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Share on WhatsApp
                </a>
                <a
                  className="btn btn-secondary"
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(v2ShareText)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Share on X
                </a>
              </div>
              {copyError && (
                <p className="app-feedback" role="alert">
                  {copyError}
                </p>
              )}
              <small>
                You earn ₦{rewardPerConversion} only when a new student who joined with this link
                pays for Rimbly Pro.
              </small>
            </div>
            <div className="ambassador-stats">
              <article>
                <strong>{dashboardV2.total_signups.toLocaleString()}</strong>
                <span>Signups</span>
              </article>
              <article>
                <strong>{dashboardV2.total_conversions.toLocaleString()}</strong>
                <span>Pro conversions</span>
              </article>
              <article>
                <strong>₦{dashboardV2.conversion_earnings.toLocaleString("en-NG")}</strong>
                <span>Conversion earnings</span>
                <small>₦{rewardPerConversion} per conversion</small>
              </article>
              <article>
                <strong>₦{dashboardV2.milestone_earnings.toLocaleString("en-NG")}</strong>
                <span>Milestone bonuses</span>
              </article>
              <article>
                <strong>₦{dashboardV2.total_earned.toLocaleString("en-NG")}</strong>
                <span>Confirmed earned</span>
              </article>
            </div>
            <div className="ambassador-ladder">
              <h3>Milestone ladder</h3>
              <ol>
                {ambassadorMilestones.map(([threshold, bonus, extra]) => {
                  const reached = dashboardV2.total_conversions >= threshold;
                  return (
                    <li className={reached ? "reached" : ""} key={threshold}>
                      <strong>
                        {threshold.toLocaleString()} conversions
                      </strong>
                      <span>
                        ₦{bonus.toLocaleString("en-NG")} bonus{extra ? ` · ${extra}` : ""}
                      </span>
                      <span className="ambassador-ladder-state">
                        {reached ? "Unlocked" : "Locked"}
                      </span>
                    </li>
                  );
                })}
              </ol>
              {dashboardV2.free_pro_unlocked && (
                <p className="ambassador-ladder-note">
                  Your free month of Pro from the 5 conversion milestone has been added to your
                  account.
                </p>
              )}
              {dashboardV2.next_milestone !== null && dashboardV2.next_milestone_bonus !== null && (
                <p className="ambassador-ladder-note">
                  Next bonus at {dashboardV2.next_milestone.toLocaleString()} conversions: ₦
                  {dashboardV2.next_milestone_bonus.toLocaleString("en-NG")}. You are{" "}
                  {(dashboardV2.next_milestone - dashboardV2.total_conversions).toLocaleString()}{" "}
                  away.
                </p>
              )}
            </div>
            <p className="ambassador-payout-note">
              Confirmed earnings come only from real Pro payments and milestone bonuses. Signups
              that never pay earn nothing. Payment arrangements are communicated by Rimbly.
            </p>
          </section>
        )}

        {signedIn && dashboard && !isV2 && (
          <section className="ambassador-payout-section">
            <div className="section-title">
              <div>
                <span>Paid every Sunday · ₦5,000 minimum</span>
                <h2>Payout account</h2>
              </div>
            </div>
            <p className="ambassador-payout-intro">
              Confirmed rewards build in your balance. Rimbly arranges transfers manually each
              Sunday once your unpaid balance reaches ₦5,000. Below-minimum balances roll over.
            </p>
            {payoutLoading ? (
              <p className="field-note" role="status">
                Loading payout details…
              </p>
            ) : (
              payoutSummary && (
                <>
                  <div className="ambassador-payout-summary">
                    <article>
                      <span>Confirmed earned</span>
                      <strong>₦{payoutSummary.total_earned.toLocaleString("en-NG")}</strong>
                    </article>
                    <article>
                      <span>Paid to date</span>
                      <strong>₦{payoutSummary.total_paid.toLocaleString("en-NG")}</strong>
                    </article>
                    <article>
                      <span>Available balance</span>
                      <strong>₦{payoutSummary.available_balance.toLocaleString("en-NG")}</strong>
                    </article>
                  </div>
                  <p className="ambassador-payout-schedule">
                    {payoutSummary.payout_window_open
                      ? "Today is payout Sunday."
                      : `Next payout day: Sunday, ${nextPayoutDate}.`}
                    {payoutSummary.available_balance >= payoutSummary.minimum_payout
                      ? " Your balance meets the minimum."
                      : ` Your balance needs ₦${(payoutSummary.minimum_payout - payoutSummary.available_balance).toLocaleString("en-NG")} more to reach the minimum.`}
                  </p>
                </>
              )
            )}
            {payoutError && (
              <p className="app-feedback" role="alert">
                {payoutError}
              </p>
            )}
            {payoutNotice && (
              <p className="app-notice" role="status">
                {payoutNotice}
              </p>
            )}
            <form
              className="ambassador-payout-form"
              onSubmit={(event) => void submitPayoutDetails(event)}
            >
              <div className="ambassador-payout-form-grid">
                <label>
                  <span>Account name</span>
                  <input
                    autoComplete="name"
                    maxLength={100}
                    required
                    value={payoutAccountName}
                    onChange={(event) => {
                      setPayoutNotice(null);
                      setPayoutAccountName(event.target.value);
                    }}
                  />
                </label>
                <label>
                  <span>Bank name</span>
                  <input
                    autoComplete="off"
                    maxLength={100}
                    required
                    value={payoutBankName}
                    onChange={(event) => {
                      setPayoutNotice(null);
                      setPayoutBankName(event.target.value);
                    }}
                  />
                </label>
                <label>
                  <span>10-digit account number</span>
                  <input
                    autoComplete="off"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    required
                    value={payoutAccountNumber}
                    onChange={(event) => {
                      setPayoutNotice(null);
                      setPayoutAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10));
                    }}
                  />
                </label>
              </div>
              <Button type="submit" disabled={payoutSaving || payoutLoading}>
                {payoutSaving ? "Saving details…" : "Save payout account"}
              </Button>
              <small>
                Use the exact account name registered with your bank. Only you and Rimbly Super
                Admins can view the full account number.
              </small>
            </form>
          </section>
        )}

        <section className="ambassador-how">
          <div className="section-title">
            <div>
              <span>Simple and transparent</span>
              <h2>How it works</h2>
            </div>
          </div>
          <div className="ambassador-steps">
            {(showV1
              ? [
                  [
                    "01",
                    "Get your invite link",
                    "Agree to the rules and get your unique link and code.",
                  ],
                  [
                    "02",
                    "Share with students",
                    "Send it to course mates and students at your university.",
                  ],
                  [
                    "03",
                    "Earn ₦250",
                    "Get credited when a new student completes their first reviewed quiz.",
                  ],
                ]
              : [
                  [
                    "01",
                    "Apply and get approved",
                    "Tell us why you want in and how you will promote Rimbly. An admin reviews every application, and approved ambassadors get an invite link.",
                  ],
                  [
                    "02",
                    "Share with students",
                    "Send your link to course mates and students at your university.",
                  ],
                  [
                    "03",
                    "Earn ₦300 per conversion",
                    "Get credited when a student you referred pays for Rimbly Pro, plus milestone bonuses as your conversions grow.",
                  ],
                ]
            ).map(([number, title, description]) => (
              <article key={number}>
                <span>{number}</span>
                <strong>{title}</strong>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="ambassador-rules">
          <div>
            <span className="eyebrow">Clear rules</span>
            <h2>Built on trust.</h2>
            <p>
              {showV1
                ? "Only genuine new students and completed first quizzes count."
                : "Only genuine new students who actually pay for Pro count."}
            </p>
          </div>
          <ul>
            {(showV1 ? terms : v2Terms).map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        </section>
      </main>
      {!signedIn && (
        <footer className="ambassador-footer">
          <button onClick={() => onNavigate("welcome")}>
            <Icon name="arrow-left" /> Back to Rimbly
          </button>
          <button onClick={onSignIn}>Sign in to your account</button>
        </footer>
      )}
    </div>
  );
}

function AdminActivationMetricsPanel() {
  const [metrics, setMetrics] = useState<AdminActivationMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMetrics(await getAdminActivationMetrics());
    } catch (loadError) {
      setError(getErrorMessage(loadError, "Could not load activation metrics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const medianSeconds = metrics?.median_seconds_to_activation ?? null;

  return (
    <section className="activation-metrics-panel" aria-labelledby="activation-metrics-title">
      <header className="admin-section-heading">
        <div>
          <span className="eyebrow">Activation measurement</span>
          <h2 id="activation-metrics-title">First reviewed quiz</h2>
        </div>
        <Button variant="secondary" disabled={loading} onClick={() => void loadMetrics()}>
          {loading ? "Refreshing…" : "Refresh"}
        </Button>
      </header>
      {error ? (
        <div className="activation-metrics-error" role="alert">
          <p>{error}</p>
          <small>
            Apply <code>activation-measurement.sql</code> after the quiz migrations to enable this
            report.
          </small>
        </div>
      ) : loading ? (
        <p className="field-note" role="status">
          Loading first-quiz activation…
        </p>
      ) : metrics ? (
        <>
          <div className="activation-metrics-grid">
            <article>
              <small>Eligible signups (90s+)</small>
              <strong>{metrics.total_signups.toLocaleString()}</strong>
            </article>
            <article>
              <small>Completed a reviewed quiz</small>
              <strong>
                {metrics.activated_students.toLocaleString()} ·{" "}
                {metrics.activation_rate_percent.toFixed(1)}%
              </strong>
            </article>
            <article>
              <small>Median signup to answer review</small>
              <strong>
                {medianSeconds === null
                  ? "—"
                  : medianSeconds < 60
                    ? `${Math.round(medianSeconds)} sec`
                    : `${(medianSeconds / 60).toFixed(1)} min`}
              </strong>
            </article>
            <article>
              <small>Activated within 90 seconds</small>
              <strong>
                {metrics.under_90_seconds_percent === null
                  ? "—"
                  : `${metrics.under_90_seconds_percent.toFixed(1)}%`}
              </strong>
            </article>
          </div>
          <p className="activation-metrics-note">
            Activation means completing a reviewed quiz and successfully loading its answer review.
            The rate includes accounts created after tracking began with at least 90 seconds to
            activate. A private account ID deduplicates events; reports are aggregate and contain no
            answer content.
          </p>
        </>
      ) : (
        <p className="field-note">No activation report is available.</p>
      )}
    </section>
  );
}

function AdminAudiencePanel() {
  const [stats, setStats] = useState<AdminAudienceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await adminGetAudienceStats());
    } catch (loadError) {
      setError(getErrorMessage(loadError, "Could not load audience stats."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <section className="activation-metrics-panel" aria-labelledby="audience-stats-title">
      <header className="admin-section-heading">
        <div>
          <span className="eyebrow">Audience</span>
          <h2 id="audience-stats-title">Users and daily activity</h2>
        </div>
        <Button variant="secondary" disabled={loading} onClick={() => void loadStats()}>
          {loading ? "Refreshing…" : "Refresh"}
        </Button>
      </header>
      {error ? (
        <div className="activation-metrics-error" role="alert">
          <p>{error}</p>
          <small>
            Apply <code>admin-audience-stats.sql</code> to enable this report.
          </small>
        </div>
      ) : loading ? (
        <p className="field-note" role="status">
          Loading audience stats…
        </p>
      ) : stats ? (
        <>
          <div className="activation-metrics-grid">
            <article>
              <small>Total registered students</small>
              <strong>{stats.total_users.toLocaleString()}</strong>
            </article>
            <article>
              <small>Active today</small>
              <strong>{stats.active_today.toLocaleString()}</strong>
            </article>
            <article>
              <small>Active in the last 7 days</small>
              <strong>{stats.active_7d.toLocaleString()}</strong>
            </article>
            <article>
              <small>Active in the last 15 minutes</small>
              <strong>{stats.active_now.toLocaleString()}</strong>
            </article>
            <article>
              <small>New accounts today</small>
              <strong>{stats.new_today.toLocaleString()}</strong>
            </article>
            <article>
              <small>New accounts in the last 7 days</small>
              <strong>{stats.new_7d.toLocaleString()}</strong>
            </article>
          </div>
          <p className="activation-metrics-note">
            Active means a signed in student opened the app; presence refreshes while the app
            stays open. Students who browse without an account are not counted here, because
            Vercel Analytics holds those visits. Days follow Africa/Lagos time.
          </p>
        </>
      ) : (
        <p className="field-note">No audience report is available.</p>
      )}
    </section>
  );
}

function AdminPaperEditor({
  paper,
  universities,
  saving,
  onCancel,
  onSave,
}: {
  paper: AdminPaper;
  universities: University[];
  saving: boolean;
  onCancel: () => void;
  onSave: (values: Omit<AdminPaperUpdateInput, "paperId">, file: File | null) => void;
}) {
  const standardLevels = [
    "100 Level",
    "200 Level",
    "300 Level",
    "400 Level",
    "500 Level",
    "Postgraduate",
  ];
  const levels = paper.course_level
    ? [...new Set([paper.course_level, ...standardLevels])]
    : standardLevels;
  const semesters = (current: string | null) =>
    current && !["First Semester", "Second Semester"].includes(current)
      ? [current, "First Semester", "Second Semester"]
      : ["First Semester", "Second Semester"];

  return (
    <form
      className="admin-form admin-paper-edit"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        const file = values.get("replacement_file");
        onSave(
          {
            university: String(values.get("university") ?? ""),
            courseCode: String(values.get("course_code") ?? ""),
            courseTitle: String(values.get("course_title") ?? ""),
            faculty: String(values.get("faculty") ?? ""),
            department: String(values.get("department") ?? ""),
            level: String(values.get("level") ?? ""),
            courseSemester: String(values.get("course_semester") ?? ""),
            courseVerified: values.get("course_verified") === "on",
            academicSession: String(values.get("academic_session") ?? ""),
            semester: String(values.get("semester") ?? ""),
            examYear: Number(values.get("exam_year")),
            paperVerified: values.get("paper_verified") === "on",
          },
          file instanceof File && file.size ? file : null,
        );
      }}
    >
      <div>
        <h3>Edit past question</h3>
        <p>Course details are shared: changing them updates every paper linked to this course.</p>
      </div>
      <label>
        <span>University</span>
        <select name="university" required defaultValue={paper.university}>
          <option value="" disabled>
            Select university
          </option>
          {!universities.some((university) => university.name === paper.university) && (
            <option value={paper.university}>{paper.university}</option>
          )}
          {universities.map((university) => (
            <option value={university.name} key={university.id}>
              {university.name}
            </option>
          ))}
        </select>
      </label>
      <div className="form-two">
        <label>
          <span>Course code</span>
          <input name="course_code" required maxLength={40} defaultValue={paper.course_code} />
        </label>
        <label>
          <span>Course title</span>
          <input name="course_title" required maxLength={200} defaultValue={paper.course_title} />
        </label>
      </div>
      <div className="form-two">
        <label>
          <span>Faculty</span>
          <input name="faculty" maxLength={120} defaultValue={paper.course_faculty ?? ""} />
        </label>
        <label>
          <span>Department</span>
          <input name="department" maxLength={120} defaultValue={paper.course_department ?? ""} />
        </label>
      </div>
      <div className="form-two">
        <label>
          <span>Course level</span>
          <select name="level" defaultValue={paper.course_level ?? ""}>
            <option value="">Not specified</option>
            {levels.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Course semester</span>
          <select name="course_semester" defaultValue={paper.course_semester ?? ""}>
            <option value="">Not specified</option>
            {semesters(paper.course_semester).map((semester) => (
              <option key={semester}>{semester}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-two">
        <label>
          <span>Academic session</span>
          <input
            name="academic_session"
            required
            maxLength={40}
            defaultValue={paper.academic_session}
          />
        </label>
        <label>
          <span>Exam year</span>
          <input
            name="exam_year"
            type="number"
            min="1990"
            max={new Date().getFullYear() + 1}
            required
            defaultValue={paper.exam_year ?? ""}
          />
        </label>
      </div>
      <label>
        <span>Paper semester</span>
        <select name="semester" defaultValue={paper.semester ?? ""}>
          <option value="">Not specified</option>
          {semesters(paper.semester).map((semester) => (
            <option key={semester}>{semester}</option>
          ))}
        </select>
      </label>
      <label className="upload-area">
        <input
          name="replacement_file"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        />
        <b>Replace source file (optional)</b>
        <small>Leave empty to keep the current file · PDF, JPG, or PNG · Up to 20 MB</small>
      </label>
      <div className="admin-paper-verification">
        <label>
          <input name="course_verified" type="checkbox" defaultChecked={paper.course_is_verified} />
          <span>Verified course listing</span>
        </label>
        <label>
          <input name="paper_verified" type="checkbox" defaultChecked={paper.paper_is_verified} />
          <span>Verified past paper</span>
        </label>
      </div>
      <div className="admin-actions">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving changes…" : "Save past question changes"}
        </Button>
        <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function AdminWorkspace({
  access,
  accessError,
  userId,
  profile,
  universities,
  maintenanceStatus,
  onMaintenanceChange,
  onNavigate,
}: {
  access: AdminAccess | null;
  accessError: string | null;
  userId: string;
  profile: Profile;
  universities: University[];
  maintenanceStatus: MaintenanceStatus | null;
  onMaintenanceChange: (status: MaintenanceStatus) => void;
  onNavigate: (route: Route) => void;
}) {
  const [section, setSection] = useState<
    | "overview"
    | "contributions"
    | "papers"
    | "quizzes"
    | "students"
    | "broadcast"
    | "team"
    | "ambassadors"
    | "giveaway"
    | "promos"
    | "ratings"
    | "trials"
    | "linking"
    | "academics"
    | "maintenance"
    | "audit"
  >("overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [contributions, setContributions] = useState<AdminContribution[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [papers, setPapers] = useState<AdminPaper[]>([]);
  const [editingPaperId, setEditingPaperId] = useState<string | null>(null);
  const [paperSearch, setPaperSearch] = useState("");
  const [quizPapers, setQuizPapers] = useState<AdminQuizPaper[]>([]);
  const [adminQuizzes, setAdminQuizzes] = useState<AdminQuizSet[]>([]);
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [team, setTeam] = useState<AdminTeamMember[]>([]);
  const [ambassadors, setAmbassadors] = useState<AdminAmbassador[]>([]);
  const [ambassadorsLoading, setAmbassadorsLoading] = useState(false);
  const [ambassadorsError, setAmbassadorsError] = useState<string | null>(null);
  const [ambassadorsRetry, setAmbassadorsRetry] = useState(0);
  const [promos, setPromos] = useState<AdminPromoCode[]>([]);
  const [promosLoading, setPromosLoading] = useState(false);
  const [promosError, setPromosError] = useState<string | null>(null);
  const [promosRetry, setPromosRetry] = useState(0);
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoFormError, setPromoFormError] = useState<string | null>(null);
  const [promoCodeText, setPromoCodeText] = useState("");
  const [promoPercent, setPromoPercent] = useState("10");
  const [promoPlans, setPromoPlans] = useState<string[]>(["weekly", "monthly", "semester"]);
  const [promoMaxUses, setPromoMaxUses] = useState("");
  const [promoExpiresAt, setPromoExpiresAt] = useState("");
  const [giveawayCampaigns, setGiveawayCampaigns] = useState<GiveawayCampaign[]>([]);
  const [giveawayClaims, setGiveawayClaims] = useState<AdminGiveawayClaim[]>([]);
  const [giveawayLoading, setGiveawayLoading] = useState(false);
  const [giveawayError, setGiveawayError] = useState<string | null>(null);
  const [giveawayRetry, setGiveawayRetry] = useState(0);
  const [giveawayBusy, setGiveawayBusy] = useState(false);
  const [giveawayTitle, setGiveawayTitle] = useState("BIU exams streak giveaway");
  const [giveawayReward, setGiveawayReward] = useState("5000");
  const [giveawayDays, setGiveawayDays] = useState("7");
  const [giveawayMaxWinners, setGiveawayMaxWinners] = useState("20");
  const [giveawayUniversity, setGiveawayUniversity] = useState("Benson Idahosa");
  const [giveawayStartsAt, setGiveawayStartsAt] = useState("");
  const [giveawayEndsAt, setGiveawayEndsAt] = useState("");
  const [giveawayTerms, setGiveawayTerms] = useState(
    "Open to Benson Idahosa University students on Rimbly. Complete a reviewed quiz on 7 consecutive Africa/Lagos calendar days inside the campaign window. Streak recovery tokens do not count. One claim per account, phone, device and bank account. The first 20 verified claims win ₦5,000 each. Claims are reviewed before payout and Rimbly may reject duplicate or fraudulent claims.",
  );
  const [ratingsSummary, setRatingsSummary] = useState<AdminRatingsSummary | null>(null);
  const [ratings, setRatings] = useState<AdminRating[]>([]);
  const [ratingsLoading, setRatingsLoading] = useState(false);
  const [ratingsError, setRatingsError] = useState<string | null>(null);
  const [ratingsRetry, setRatingsRetry] = useState(0);
  const [trialStats, setTrialStats] = useState<AdminProTrialStats | null>(null);
  const [trialStatsLoading, setTrialStatsLoading] = useState(false);
  const [trialStatsError, setTrialStatsError] = useState<string | null>(null);
  const [trialStatsRetry, setTrialStatsRetry] = useState(0);
  const [linkData, setLinkData] = useState<AdminQuizPaperLinks | null>(null);
  const [linksLoading, setLinksLoading] = useState(false);
  const [linksError, setLinksError] = useState<string | null>(null);
  const [linksRetry, setLinksRetry] = useState(0);
  const [linkBusyId, setLinkBusyId] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [manualPaperByQuiz, setManualPaperByQuiz] = useState<Record<string, string>>({});
  const [manualQuizByPaper, setManualQuizByPaper] = useState<Record<string, string>>({});
  const [adminUniversities, setAdminUniversities] = useState<
    Array<{ id: string; name: string; is_active?: boolean }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null);
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(maintenanceStatus?.active ?? false);
  const [maintenanceTitle, setMaintenanceTitle] = useState(
    maintenanceStatus?.title ?? "We’ll be back soon",
  );
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    maintenanceStatus?.message ?? "We’re making Rimbly better. Your account and progress are safe.",
  );
  const [maintenanceEndsAt, setMaintenanceEndsAt] = useState(() =>
    toLocalDateTimeInput(maintenanceStatus?.ends_at),
  );

  const canReview = Boolean(access?.permissions.includes("contributions.review"));
  const canViewAudit = Boolean(access?.permissions.includes("audit.view"));
  const canViewDashboard = Boolean(access?.permissions.includes("dashboard.access"));
  const canViewAnalytics = Boolean(access?.permissions.includes("analytics.view"));
  const canManagePapers = Boolean(access?.permissions.includes("papers.manage"));
  const canEditAllContent = access?.role === "super_admin";
  const canManageQuizzes = Boolean(
    access?.permissions.includes("quiz.manage") || access?.permissions.includes("quiz.review"),
  );
  const canCreateQuizzes = Boolean(access?.permissions.includes("quiz.manage"));
  const canReviewQuizzes = Boolean(access?.permissions.includes("quiz.review"));
  const canManageStudents = Boolean(access?.permissions.includes("students.manage"));
  const canManageTeam = Boolean(access?.permissions.includes("team.manage"));
  const canManageAcademics = Boolean(access?.permissions.includes("academics.manage"));
  const canManageMaintenance = access?.role === "super_admin";
  const canManageAmbassadors = access?.role === "super_admin";
  const canManagePromos = access?.role === "super_admin";
  const canManageGiveaway = access?.role === "super_admin";
  const canViewRatings = access?.role === "super_admin" || access?.role === "admin";
  const canViewTrials = access?.role === "super_admin" || access?.role === "admin";
  const canLinkQuizPapers = Boolean(access?.permissions.includes("quiz.manage"));
  const ambassadorPayoutMetrics = ambassadors.reduce(
    (totals, ambassador) => {
      totals.signups += ambassador.total_signups;
      totals.activated += ambassador.total_activated;
      totals.pending += Math.max(0, ambassador.total_signups - ambassador.total_activated);
      totals.earned += ambassador.total_earned;
      totals.paid += ambassador.total_paid;
      totals.balance += ambassador.available_balance;
      if (ambassador.payout_eligible) totals.minimumReached += 1;
      if (
        ambassador.payout_window_open &&
        ambassador.payout_eligible &&
        ambassador.payout_account_number
      ) {
        totals.readyToday += ambassador.available_balance;
      }
      return totals;
    },
    {
      signups: 0,
      activated: 0,
      pending: 0,
      earned: 0,
      paid: 0,
      balance: 0,
      minimumReached: 0,
      readyToday: 0,
    },
  );

  useEffect(() => {
    setMaintenanceEnabled(maintenanceStatus?.active ?? false);
    setMaintenanceTitle(maintenanceStatus?.title ?? "We’ll be back soon");
    setMaintenanceMessage(
      maintenanceStatus?.message ??
        "We’re making Rimbly better. Your account and progress are safe.",
    );
    setMaintenanceEndsAt(toLocalDateTimeInput(maintenanceStatus?.ends_at));
  }, [maintenanceStatus?.updated_at]);

  useEffect(() => {
    let active = true;
    if (!access) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    void Promise.all([
      canViewDashboard ? getAdminOverview() : Promise.resolve(null),
      canReview ? getAdminContributions() : Promise.resolve([]),
      canViewAudit ? getAdminAuditLogs() : Promise.resolve([]),
    ])
      .then(([nextOverview, nextContributions, nextAuditLogs]) => {
        if (!active) return;
        setOverview(nextOverview);
        setContributions(nextContributions);
        setAuditLogs(nextAuditLogs);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load admin workspace.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [access, canReview, canViewAudit, canViewDashboard]);

  useEffect(() => {
    if (!access || !canManageStudents || section !== "students") return;
    let active = true;
    setStudentsLoading(true);
    setStudentsError(null);
    const timer = window.setTimeout(() => {
      void getAdminStudents(studentSearch)
        .then((result) => {
          if (active) {
            setStudents(result);
            setStudentsLoading(false);
          }
        })
        .catch((searchError: unknown) => {
          if (active) {
            setStudentsError(getErrorMessage(searchError, "Could not search students."));
            setStudentsLoading(false);
          }
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [access, canManageStudents, section, studentSearch]);

  useEffect(() => {
    if (!access || section !== "papers" || !canManagePapers) return;
    let active = true;
    void getAdminPapers()
      .then((result) => {
        if (active) setPapers(result);
      })
      .catch((loadError: unknown) => {
        if (active)
          setError(loadError instanceof Error ? loadError.message : "Could not load past papers.");
      });
    return () => {
      active = false;
    };
  }, [access, canManagePapers, section]);

  useEffect(() => {
    if (!access || section !== "quizzes" || !canManageQuizzes) return;
    let active = true;
    void Promise.all([getAdminQuizSets(), getAdminQuizPapers()])
      .then(([nextQuizzes, nextPapers]) => {
        if (!active) return;
        setAdminQuizzes(nextQuizzes);
        setQuizPapers(nextPapers);
      })
      .catch((loadError: unknown) => {
        if (active)
          setError(loadError instanceof Error ? loadError.message : "Could not load quiz content.");
      });
    return () => {
      active = false;
    };
  }, [access, canManageQuizzes, section]);

  useEffect(() => {
    if (!access || section !== "team" || !canManageTeam) return;
    let active = true;
    void getAdminTeam()
      .then((result) => {
        if (active) setTeam(result);
      })
      .catch((loadError: unknown) => {
        if (active)
          setError(
            loadError instanceof Error ? loadError.message : "Could not load the admin team.",
          );
      });
    return () => {
      active = false;
    };
  }, [access, canManageTeam, section]);

  useEffect(() => {
    if (!access || section !== "ambassadors" || !canManageAmbassadors) return;
    let active = true;
    setAmbassadorsLoading(true);
    setAmbassadorsError(null);
    void getAdminAmbassadors()
      .then((result) => {
        if (active) setAmbassadors(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setAmbassadorsError(getErrorMessage(loadError, "Could not load ambassadors."));
        }
      })
      .finally(() => {
        if (active) setAmbassadorsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [access, ambassadorsRetry, canManageAmbassadors, section]);

  useEffect(() => {
    if (!access || section !== "promos" || !canManagePromos) return;
    let active = true;
    setPromosLoading(true);
    setPromosError(null);
    void adminListPromoCodes()
      .then((result) => {
        if (active) setPromos(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setPromosError(getErrorMessage(loadError, "Could not load promo codes."));
        }
      })
      .finally(() => {
        if (active) setPromosLoading(false);
      });
    return () => {
      active = false;
    };
  }, [access, promosRetry, canManagePromos, section]);

  useEffect(() => {
    if (!access || section !== "giveaway" || !canManageGiveaway) return;
    let active = true;
    setGiveawayLoading(true);
    setGiveawayError(null);
    void adminListGiveaways()
      .then((result) => {
        if (!active) return;
        setGiveawayCampaigns(result.campaigns);
        setGiveawayClaims(result.claims);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setGiveawayError(getErrorMessage(loadError, "Could not load the giveaway."));
        }
      })
      .finally(() => {
        if (active) setGiveawayLoading(false);
      });
    return () => {
      active = false;
    };
  }, [access, giveawayRetry, canManageGiveaway, section]);

  useEffect(() => {
    if (!access || section !== "ratings" || !canViewRatings) return;
    let active = true;
    setRatingsLoading(true);
    setRatingsError(null);
    void Promise.all([adminGetRatingsSummary(), adminListRatings(50, 0)])
      .then(([summary, latest]) => {
        if (!active) return;
        setRatingsSummary(summary);
        setRatings(latest);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setRatingsError(getErrorMessage(loadError, "Could not load student ratings."));
        }
      })
      .finally(() => {
        if (active) setRatingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [access, ratingsRetry, canViewRatings, section]);

  useEffect(() => {
    if (!access || section !== "trials" || !canViewTrials) return;
    let active = true;
    setTrialStatsLoading(true);
    setTrialStatsError(null);
    void adminGetProTrialStats()
      .then((stats) => {
        if (active) setTrialStats(stats);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setTrialStatsError(getErrorMessage(loadError, "Could not load trial stats."));
        }
      })
      .finally(() => {
        if (active) setTrialStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [access, trialStatsRetry, canViewTrials, section]);

  useEffect(() => {
    if (!access || section !== "linking" || !canLinkQuizPapers) return;
    let active = true;
    setLinksLoading(true);
    setLinksError(null);
    void getAdminQuizPaperLinks()
      .then((result) => {
        if (active) setLinkData(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setLinksError(getErrorMessage(loadError, "Could not load quiz and paper links."));
        }
      })
      .finally(() => {
        if (active) setLinksLoading(false);
      });
    return () => {
      active = false;
    };
  }, [access, linksRetry, canLinkQuizPapers, section]);

  const refreshQuizPaperLinks = async () => {
    setLinkData(await getAdminQuizPaperLinks());
  };

  const handleLinkQuizToPaper = async (quizId: string, paperId: string, quizTitle: string) => {
    if (!paperId) return;
    setLinkBusyId(`link:${quizId}`);
    setLinkError(null);
    setNotice(null);
    try {
      const pair = await adminLinkQuizToPaper(quizId, paperId);
      await refreshQuizPaperLinks();
      setNotice(
        `Linked “${quizTitle}” to ${pair.course_code ?? "its past paper"}${pair.academic_session ? ` (${pair.academic_session})` : ""}. The paper page and the course page can now find this quiz.`,
      );
    } catch (linkActionError) {
      setLinkError(getErrorMessage(linkActionError, "Could not link that quiz to the paper."));
    } finally {
      setLinkBusyId(null);
    }
  };

  const handleUnlinkQuizFromPaper = async (quizId: string, quizTitle: string) => {
    setLinkBusyId(`unlink:${quizId}`);
    setLinkError(null);
    setNotice(null);
    try {
      await adminUnlinkQuizFromPaper(quizId);
      await refreshQuizPaperLinks();
      setNotice(
        `Unlinked “${quizTitle}”. The quiz keeps all of its questions and now stands on its own.`,
      );
    } catch (unlinkError) {
      setLinkError(getErrorMessage(unlinkError, "Could not unlink that quiz."));
    } finally {
      setLinkBusyId(null);
    }
  };

  const handleCreatePromoCode = async (event: FormEvent) => {
    event.preventDefault();
    setPromoFormError(null);
    const percent = Number(promoPercent);
    if (!promoCodeText.trim()) {
      setPromoFormError("Enter a code.");
      return;
    }
    if (!Number.isInteger(percent) || percent < 1 || percent > 100) {
      setPromoFormError("Discount percent must be a whole number between 1 and 100.");
      return;
    }
    if (!promoPlans.length) {
      setPromoFormError("Choose at least one plan for this code.");
      return;
    }
    const maxUses = promoMaxUses.trim() ? Number(promoMaxUses) : null;
    if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses <= 0)) {
      setPromoFormError("Maximum uses must be a positive whole number, or left empty.");
      return;
    }
    setPromoBusy(true);
    try {
      await adminCreatePromoCode({
        code: promoCodeText,
        discountPercent: percent,
        planIds: promoPlans,
        maxUses,
        expiresAt: promoExpiresAt ? new Date(promoExpiresAt).toISOString() : null,
      });
      setPromoCodeText("");
      setPromoMaxUses("");
      setPromoExpiresAt("");
      setNotice("Promo code created.");
      setPromosRetry((current) => current + 1);
    } catch (createError) {
      setPromoFormError(getErrorMessage(createError, "Could not create that promo code."));
    } finally {
      setPromoBusy(false);
    }
  };

  const handleTogglePromoCode = async (promo: AdminPromoCode) => {
    setPromoBusy(true);
    setPromosError(null);
    try {
      await adminSetPromoCodeActive(promo.id, !promo.is_active);
      setPromos((current) =>
        current.map((item) =>
          item.id === promo.id ? { ...item, is_active: !promo.is_active } : item,
        ),
      );
    } catch (toggleError) {
      setPromosError(getErrorMessage(toggleError, "Could not update that promo code."));
    } finally {
      setPromoBusy(false);
    }
  };

  useEffect(() => {
    if (!access || section !== "academics" || !canManageAcademics) return;
    let active = true;
    void getAdminUniversities()
      .then((result) => {
        if (active) setAdminUniversities(result);
      })
      .catch((loadError: unknown) => {
        if (active)
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load the academic directory.",
          );
      });
    return () => {
      active = false;
    };
  }, [access, canManageAcademics, section]);

  const openContribution = async (path: string | null) => {
    if (!path) {
      setError("This submission has no stored document path.");
      return;
    }
    setError(null);
    try {
      setPreviewUrl(await getAdminContributionUrl(path));
    } catch (previewError) {
      setError(
        previewError instanceof Error ? previewError.message : "Could not open the submission.",
      );
    }
  };

  const reviewContribution = async (item: AdminContribution, decision: "approved" | "rejected") => {
    const reason =
      decision === "rejected"
        ? window.prompt("Enter a reason for rejecting this contribution:")?.trim()
        : null;
    if (decision === "rejected" && !reason) {
      setError("A rejection reason is required.");
      return;
    }

    setBusyId(item.id);
    setError(null);
    try {
      await reviewAdminContribution(item.id, decision, reason ?? null);
      const [nextContributions, nextOverview, nextAuditLogs] = await Promise.all([
        canReview ? getAdminContributions() : Promise.resolve([]),
        canViewDashboard ? getAdminOverview() : Promise.resolve(null),
        canViewAudit ? getAdminAuditLogs() : Promise.resolve([]),
      ]);
      setContributions(nextContributions);
      setOverview(nextOverview);
      setAuditLogs(nextAuditLogs);
    } catch (reviewError) {
      setError(
        reviewError instanceof Error ? reviewError.message : "Could not review this contribution.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const role = parseAdminRole(String(values.get("role") ?? ""));
    if (!role) {
      setError("Choose a valid team role.");
      return;
    }
    setBusyId("invite");
    setError(null);
    setNotice(null);
    try {
      await inviteAdmin(String(values.get("email") ?? ""), role);
      setTeam(await getAdminTeam());
      setNotice("Invitation email sent. Privileged access activates after the invite is accepted.");
      form.reset();
    } catch (inviteError) {
      setError(
        inviteError instanceof Error ? inviteError.message : "Could not invite this team member.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleTeamUpdate = async (
    member: AdminTeamMember,
    role: AdminAccess["role"],
    status: AdminTeamMember["status"],
  ) => {
    if (member.user_id === userId) {
      setError("You cannot change your own administrator access.");
      return;
    }
    setBusyId(member.user_id);
    setError(null);
    try {
      await updateAdminTeamMember(member.user_id, role, status);
      setTeam(await getAdminTeam());
      setNotice(`${member.email}'s access was updated.`);
    } catch (updateError) {
      setError(
        updateError instanceof Error ? updateError.message : "Could not update this team member.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleStudentAccess = async (student: AdminStudent) => {
    const suspended = !student.suspended;
    const action = suspended ? "suspend" : "restore";
    if (
      !window.confirm(`Are you sure you want to ${action} ${student.full_name || student.email}?`)
    )
      return;
    setBusyId(student.user_id);
    setError(null);
    setNotice(null);
    try {
      await setAdminStudentSuspension(student.user_id, suspended);
      setStudents(await getAdminStudents(studentSearch));
      setNotice(`Student account ${suspended ? "suspended" : "restored"}.`);
    } catch (accessChangeError) {
      setError(
        accessChangeError instanceof Error
          ? accessChangeError.message
          : "Could not update student access.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleStudentAdminInvite = async (student: AdminStudent) => {
    if (!canManageTeam) {
      setError("Team management permission is required to invite an admin.");
      return;
    }
    if (
      !window.confirm(
        `Invite ${student.full_name || student.email} as an Admin? They will receive an invitation in their Rimbly Notifications tab and must accept it before access is active.`,
      )
    ) {
      return;
    }

    setBusyId(student.user_id);
    setError(null);
    setNotice(null);
    try {
      await inviteStudentAsAdmin(student.user_id, student.email);
      setStudents((current) => current.filter((item) => item.user_id !== student.user_id));
      setNotice(`Admin invitation sent to ${student.email}.`);
      try {
        setStudents(await getAdminStudents(studentSearch));
      } catch (refreshError) {
        setError(
          `The invitation was sent, but the student list could not refresh: ${getErrorMessage(refreshError, "Please reload the page.")}`,
        );
      }
    } catch (inviteError) {
      setError(getErrorMessage(inviteError, "Could not invite this student as an admin."));
    } finally {
      setBusyId(null);
    }
  };

  const handleBroadcastNotification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const title = String(values.get("title") ?? "").trim();
    const body = String(values.get("body") ?? "").trim();
    if (!title || !body) {
      setError("Enter both a notification title and message.");
      return;
    }
    if (
      !window.confirm(
        "Send this notification to every registered Rimbly user? This action cannot be undone.",
      )
    ) {
      return;
    }

    setBusyId("broadcast");
    setError(null);
    setNotice(null);
    try {
      const recipientCount = await sendAdminBroadcastNotification(title, body);
      form.reset();
      setNotice(`Notification sent to ${recipientCount.toLocaleString()} users.`);
    } catch (sendError) {
      setError(getErrorMessage(sendError, "Could not send this notification."));
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminPaperUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const file = values.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose a paper document to upload.");
      return;
    }
    if (
      file.size > 20 * 1024 * 1024 ||
      !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
    ) {
      setError("Choose a PDF, JPG, or PNG file up to 20 MB.");
      return;
    }
    setBusyId("paper-upload");
    setError(null);
    setNotice(null);
    try {
      await publishAdminPaper(
        {
          university: String(values.get("university") ?? ""),
          courseCode: String(values.get("course_code") ?? ""),
          courseTitle: String(values.get("course_title") ?? ""),
          level: String(values.get("level") ?? ""),
          semester: String(values.get("semester") ?? ""),
          academicSession: String(values.get("academic_session") ?? ""),
          examYear: Number(values.get("exam_year")),
        },
        file,
      );
      setPapers(await getAdminPapers());
      setNotice("Paper uploaded and published to the student library.");
      form.reset();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "Could not publish this paper.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminPaperUpdate = async (
    paperId: string,
    values: Omit<AdminPaperUpdateInput, "paperId">,
    file: File | null,
  ) => {
    const paper = papers.find((item) => item.id === paperId);
    if (!paper) {
      setError("This past question is no longer available. Refresh and try again.");
      return;
    }

    setBusyId(`paper-edit:${paperId}`);
    setError(null);
    setNotice(null);
    let replacementPath: string | null = null;
    try {
      if (file) replacementPath = await uploadAdminPaperReplacement(file);
      try {
        await updateAdminPaper({
          ...values,
          paperId,
          replacementFilePath: replacementPath,
        });
      } catch (saveError) {
        let cleanupError: unknown = null;
        if (replacementPath) {
          try {
            await removeAdminPaperFile(replacementPath);
          } catch (error) {
            cleanupError = error;
          }
        }
        if (cleanupError) {
          console.error("Could not remove the unlinked replacement paper.", cleanupError);
          throw new Error(
            `${getErrorMessage(saveError, "Could not update this past question.")} The replacement upload could not be removed; contact support to clean up the unused file.`,
          );
        }
        throw saveError;
      }

      setEditingPaperId(null);
      setNotice("Past question details saved and recorded in the admin audit log.");
      try {
        setPapers(await getAdminPapers());
      } catch (refreshError) {
        setError(
          `Changes were saved, but the paper list could not be refreshed: ${getErrorMessage(refreshError, "reload the page")}`,
        );
      }
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Could not update this past question."));
    } finally {
      setBusyId(null);
    }
  };

  const visibleAdminPapers = papers.filter((paper) =>
    [paper.university, paper.course_code, paper.course_title, paper.academic_session, paper.status]
      .join(" ")
      .toLowerCase()
      .includes(paperSearch.trim().toLowerCase()),
  );

  const refreshAdminQuizzes = async () => {
    setAdminQuizzes(await getAdminQuizSets());
  };

  const handleCreateUniversity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusyId("university");
    setError(null);
    try {
      await saveAdminUniversity(null, String(values.get("name") ?? ""), true);
      setAdminUniversities(await getAdminUniversities());
      setNotice("University added to the academic directory.");
      form.reset();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not add this university.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMaintenanceSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const active = values.get("maintenance_active") === "on";
    const localEndTime = String(values.get("ends_at") ?? "");
    if (active && !localEndTime) {
      setMaintenanceError("Choose when maintenance should end.");
      return;
    }

    setMaintenanceSaving(true);
    setMaintenanceError(null);
    setNotice(null);
    try {
      const nextStatus = await setMaintenanceStatus({
        active,
        endsAt: active ? new Date(localEndTime).toISOString() : null,
        title: String(values.get("title") ?? ""),
        message: String(values.get("message") ?? ""),
      });
      onMaintenanceChange(nextStatus);
      setNotice(
        nextStatus.active
          ? "Maintenance mode is on. Students will see the countdown page; Super Admins can keep using the full website."
          : "Maintenance mode is off. The website is open to everyone.",
      );
    } catch (saveError) {
      setMaintenanceError(
        saveError instanceof Error ? saveError.message : "Could not update maintenance settings.",
      );
    } finally {
      setMaintenanceSaving(false);
    }
  };

  const handleAmbassadorStatus = async (
    ambassador: AdminAmbassador,
    status: "active" | "paused" | "removed",
  ) => {
    const confirmed =
      status !== "removed" ||
      window.confirm(`Remove ambassador access for ${ambassador.full_name}?`);
    if (!confirmed) return;
    setBusyId(`ambassador:${ambassador.user_id}`);
    setAmbassadorsError(null);
    setNotice(null);
    try {
      await setAdminAmbassadorStatus(ambassador.user_id, status);
      setAmbassadors(await getAdminAmbassadors());
      setNotice(`Ambassador status updated to ${status}.`);
    } catch (statusError) {
      setAmbassadorsError(
        statusError instanceof Error ? statusError.message : "Could not update ambassador status.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRecordAmbassadorPayout = async (ambassador: AdminAmbassador) => {
    if (
      !ambassador.payout_window_open ||
      !ambassador.payout_eligible ||
      !ambassador.payout_account_number
    ) {
      return;
    }
    const formattedAmount = `₦${ambassador.available_balance.toLocaleString("en-NG")}`;
    if (
      !window.confirm(
        `Confirm you have transferred ${formattedAmount} to ${ambassador.full_name} using the account shown below.`,
      )
    ) {
      return;
    }
    const transferReference = window
      .prompt("Enter the bank transfer reference for this completed payout.")
      ?.trim();
    if (!transferReference) return;

    setBusyId(`payout:${ambassador.user_id}`);
    setAmbassadorsError(null);
    setNotice(null);
    try {
      const amount = await recordAmbassadorPayout(ambassador.user_id, transferReference);
      setNotice(`₦${amount.toLocaleString("en-NG")} payout recorded for ${ambassador.full_name}.`);
      try {
        setAmbassadors(await getAdminAmbassadors());
      } catch (refreshError) {
        setAmbassadorsError(
          `Payout was recorded, but the ambassador list could not be refreshed: ${getErrorMessage(refreshError, "Please reload the page.")}`,
        );
      }
    } catch (payoutError) {
      setAmbassadorsError(getErrorMessage(payoutError, "Could not record the ambassador payout."));
    } finally {
      setBusyId(null);
    }
  };

  const refreshGiveaway = async () => {
    const result = await adminListGiveaways();
    setGiveawayCampaigns(result.campaigns);
    setGiveawayClaims(result.claims);
  };

  const handleCreateGiveaway = async (event: FormEvent) => {
    event.preventDefault();
    setGiveawayBusy(true);
    setGiveawayError(null);
    setNotice(null);
    try {
      await adminCreateGiveawayCampaign({
        title: giveawayTitle,
        rewardNgn: Number(giveawayReward),
        requiredDays: Number(giveawayDays),
        startsAt: new Date(giveawayStartsAt).toISOString(),
        endsAt: new Date(giveawayEndsAt).toISOString(),
        maxWinners: Number(giveawayMaxWinners),
        universityFilter: giveawayUniversity.trim() || null,
        terms: giveawayTerms,
      });
      await refreshGiveaway();
      setNotice("Giveaway campaign created as a draft. Activate it when you are ready to announce.");
    } catch (createError) {
      setGiveawayError(getErrorMessage(createError, "Could not create the campaign."));
    } finally {
      setGiveawayBusy(false);
    }
  };

  const handleToggleGiveaway = async (campaign: GiveawayCampaign) => {
    setGiveawayBusy(true);
    setGiveawayError(null);
    setNotice(null);
    try {
      await adminSetGiveawayActive(campaign.id, !campaign.is_active);
      await refreshGiveaway();
      setNotice(
        campaign.is_active
          ? "Giveaway campaign paused. Students no longer see it."
          : "Giveaway campaign is live for students inside its window.",
      );
    } catch (toggleError) {
      setGiveawayError(getErrorMessage(toggleError, "Could not change the campaign."));
    } finally {
      setGiveawayBusy(false);
    }
  };

  const handleReviewGiveawayClaim = async (
    claim: AdminGiveawayClaim,
    decision: "approved" | "rejected",
  ) => {
    const reason =
      decision === "rejected"
        ? window.prompt("Reason for rejecting this claim")?.trim()
        : null;
    if (decision === "rejected" && !reason) return;
    setGiveawayBusy(true);
    setGiveawayError(null);
    setNotice(null);
    try {
      await adminReviewGiveawayClaim(claim.id, decision, reason ?? null);
      await refreshGiveaway();
      setNotice(`Claim ${decision} for ${claim.full_name ?? "student"}.`);
    } catch (reviewError) {
      setGiveawayError(getErrorMessage(reviewError, "Could not review the claim."));
    } finally {
      setGiveawayBusy(false);
    }
  };

  const handleMarkGiveawayPaid = async (claim: AdminGiveawayClaim) => {
    if (
      !window.confirm(
        `Confirm you have transferred ₦${claim.reward_ngn.toLocaleString("en-NG")} to ${claim.account_name} at ${claim.bank_name}.`,
      )
    ) {
      return;
    }
    const reference = window
      .prompt("Enter the bank transfer reference for this completed payout.")
      ?.trim();
    if (!reference) return;
    setGiveawayBusy(true);
    setGiveawayError(null);
    setNotice(null);
    try {
      await adminMarkGiveawayPaid(claim.id, reference);
      await refreshGiveaway();
      setNotice(`Payout recorded for ${claim.full_name ?? "student"}.`);
    } catch (paidError) {
      setGiveawayError(getErrorMessage(paidError, "Could not record the payout."));
    } finally {
      setGiveawayBusy(false);
    }
  };

  const adminNav: { key: typeof section; label: string; visible: boolean }[] = [
    { key: "overview", label: "Overview", visible: canViewDashboard },
    { key: "contributions", label: "Review queue", visible: canReview },
    { key: "papers", label: "Past questions", visible: canManagePapers },
    { key: "quizzes", label: "Quiz authoring", visible: canManageQuizzes },
    { key: "students", label: "Students", visible: canManageStudents },
    { key: "broadcast", label: "Notifications", visible: canManageStudents },
    { key: "team", label: "Team", visible: canManageTeam },
    { key: "ambassadors", label: "Ambassadors", visible: canManageAmbassadors },
    { key: "giveaway", label: "Streak giveaway", visible: canManageGiveaway },
    { key: "promos", label: "Promo codes", visible: canManagePromos },
    { key: "ratings", label: "Ratings", visible: canViewRatings },
    { key: "trials", label: "Pro trials", visible: canViewTrials },
    { key: "linking", label: "Quiz and paper links", visible: canLinkQuizPapers },
    { key: "academics", label: "Academics", visible: canManageAcademics },
    { key: "maintenance", label: "Maintenance", visible: canManageMaintenance },
    { key: "audit", label: "Audit logs", visible: canViewAudit },
  ];

  if (accessError) {
    return (
      <div className="admin-access-page">
        <h1>Admin setup required</h1>
        <p>
          Admin access could not be checked. Apply the admin foundation SQL migration, then reload.
        </p>
        <pre>{accessError}</pre>
        <p>
          Run <code>supabase/admin-foundation.sql</code> in the Supabase SQL Editor.
        </p>
        <button
          type="button"
          className="btn btn-secondary admin-return-link"
          onClick={() => onNavigate("home")}
        >
          Return to Rimbly
        </button>
      </div>
    );
  }

  if (!access || !canViewDashboard) {
    return (
      <div className="admin-access-page">
        <span className="eyebrow">Restricted workspace</span>
        <h1>Administrator access required.</h1>
        <p>
          Admin access is granted by a trusted project owner. Student accounts cannot enable
          administrator access themselves.
        </p>
        <button
          type="button"
          className="btn btn-secondary admin-return-link"
          onClick={() => onNavigate("home")}
        >
          Return to Rimbly
        </button>
      </div>
    );
  }

  const title = adminNav.find((item) => item.key === section)?.label ?? "Admin";

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Logo onClick={() => onNavigate("home")} />
        <span className="admin-sidebar-label">ADMINISTRATION</span>
        <nav aria-label="Admin navigation">
          {adminNav
            .filter((item) => item.visible)
            .map((item) => (
              <button
                key={item.key}
                type="button"
                className={section === item.key ? "active" : ""}
                aria-current={section === item.key ? "page" : undefined}
                onClick={() => setSection(item.key)}
              >
                {item.label}
              </button>
            ))}
        </nav>
        <button type="button" className="admin-back-link" onClick={() => onNavigate("home")}>
          <Icon name="arrow-left" />
          Student app
        </button>
      </aside>
      <main className="admin-content">
        <header className="admin-header">
          <div>
            <span className="eyebrow">{access.role.replace("_", " ")}</span>
            <h1>{title}</h1>
          </div>
          <span className="admin-secure-label">Server-verified access</span>
        </header>
        {error && <Feedback error={error} clear={() => setError(null)} />}
        {notice && (
          <p className="app-notice admin-notice" role="status">
            {notice}
          </p>
        )}
        {loading ? (
          <div className="admin-loading" role="status">
            <span className="loading-spinner" aria-hidden="true" />
            Loading admin workspace…
          </div>
        ) : (
          <>
            {section === "overview" && overview && (
              <>
                <section className="admin-metrics" aria-label="Platform metrics">
                  {[
                    ["Students", overview.students],
                    ["Courses", overview.courses],
                    ["Published papers", overview.published_papers],
                    ["Pending reviews", overview.pending_contributions],
                    ["Quiz attempts", overview.quiz_attempts],
                    ["Active admins", overview.active_admins],
                  ].map(([label, value]) => (
                    <article className="admin-metric" key={label}>
                      <small>{label}</small>
                      <strong>{Number(value).toLocaleString()}</strong>
                    </article>
                  ))}
                  {canReview && (
                    <button className="btn btn-primary" onClick={() => setSection("contributions")}>
                      Review pending contributions
                    </button>
                  )}
                  {canManagePapers && (
                    <button className="btn btn-secondary" onClick={() => setSection("papers")}>
                      Upload a past paper
                    </button>
                  )}
                </section>
                {canViewAnalytics && <AdminActivationMetricsPanel />}
                {canViewAnalytics && <AdminAudiencePanel />}
              </>
            )}
            {section === "contributions" && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Content moderation</span>
                    <h2>Contribution queue</h2>
                  </div>
                  <span>
                    {contributions.filter((item) => item.status === "pending").length} pending
                  </span>
                </div>
                {contributions.length ? (
                  contributions.map((item) => (
                    <article className="admin-contribution" key={item.id}>
                      <div className="admin-contribution-heading">
                        <div>
                          <strong>
                            {item.course_code} · {item.course_title}
                          </strong>
                          <small>
                            {item.university} · {item.level || "Level not provided"} ·{" "}
                            {item.semester || "Semester not provided"} ·{" "}
                            {item.academic_session || item.exam_year}
                          </small>
                        </div>
                        <span
                          className={`badge badge-${item.status === "approved" ? "green" : item.status === "rejected" ? "red" : "amber"}`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p>
                        Submitted by {item.contributor_name} ({item.contributor_email}) on{" "}
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                      {item.notes && <p>{item.notes}</p>}
                      {item.rejection_reason && <p>Reason: {item.rejection_reason}</p>}
                      <div className="admin-actions">
                        {item.storage_path && (
                          <button
                            className="btn btn-secondary"
                            onClick={() => void openContribution(item.storage_path)}
                          >
                            Preview document
                          </button>
                        )}
                        {item.status === "pending" && (
                          <>
                            <button
                              className="btn btn-primary"
                              disabled={busyId === item.id}
                              onClick={() => void reviewContribution(item, "approved")}
                            >
                              {busyId === item.id ? "Saving…" : "Approve"}
                            </button>
                            <button
                              className="btn btn-secondary"
                              disabled={busyId === item.id}
                              onClick={() => void reviewContribution(item, "rejected")}
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  ))
                ) : (
                  <EmptyState
                    title="No contributions yet"
                    text="Student submissions will appear here for review."
                  />
                )}
              </section>
            )}
            {section === "papers" && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Content library</span>
                    <h2>Upload and publish a past paper</h2>
                  </div>
                  <span>{papers.length} recent papers</span>
                </div>
                <form
                  className="admin-form"
                  onSubmit={(event) => void handleAdminPaperUpload(event)}
                >
                  <label>
                    <span>University</span>
                    <select name="university" required defaultValue={profile.university ?? ""}>
                      <option value="" disabled>
                        Select university
                      </option>
                      {universities.map((university) => (
                        <option key={university.id} value={university.name}>
                          {university.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="form-two">
                    <label>
                      <span>Course code</span>
                      <input name="course_code" required placeholder="CSC 101" />
                    </label>
                    <label>
                      <span>Course title</span>
                      <input name="course_title" required placeholder="Introduction to Computing" />
                    </label>
                  </div>
                  <div className="form-two">
                    <label>
                      <span>Academic session</span>
                      <input name="academic_session" required placeholder="2024/2025" />
                    </label>
                    <label>
                      <span>Exam year</span>
                      <input
                        name="exam_year"
                        type="number"
                        min="1990"
                        max={new Date().getFullYear() + 1}
                        required
                      />
                    </label>
                  </div>
                  <div className="form-two">
                    <label>
                      <span>Level</span>
                      <select name="level" defaultValue="">
                        <option value="">Not specified</option>
                        {[
                          "100 Level",
                          "200 Level",
                          "300 Level",
                          "400 Level",
                          "500 Level",
                          "Postgraduate",
                        ].map((level) => (
                          <option key={level}>{level}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>Semester</span>
                      <select name="semester" defaultValue="">
                        <option value="">Not specified</option>
                        <option>First Semester</option>
                        <option>Second Semester</option>
                      </select>
                    </label>
                  </div>
                  <label className="upload-area">
                    <input
                      name="file"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      required
                    />
                    <b>Choose a past paper</b>
                    <small>PDF, JPG, or PNG · Up to 20 MB</small>
                  </label>
                  <button
                    className="btn btn-primary"
                    type="submit"
                    disabled={busyId === "paper-upload"}
                  >
                    {busyId === "paper-upload" ? "Uploading…" : "Upload and publish"}
                  </button>
                </form>
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Latest content</span>
                    <h2>Recently added papers</h2>
                  </div>
                  <span>{visibleAdminPapers.length} shown</span>
                </div>
                <label className="admin-search">
                  <span className="sr-only">Search past questions</span>
                  <input
                    value={paperSearch}
                    onChange={(event) => setPaperSearch(event.target.value)}
                    placeholder="Search university, course, session, or status"
                  />
                </label>
                {visibleAdminPapers.length ? (
                  visibleAdminPapers.map((paper) => (
                    <div className="admin-paper-item" key={paper.id}>
                      <article className="admin-contribution">
                        <div>
                          <strong>
                            {paper.course_code} · {paper.course_title}
                          </strong>
                          <small>
                            {paper.university} · {paper.academic_session} · {paper.status}
                          </small>
                        </div>
                        {canEditAllContent && (
                          <Button
                            variant="secondary"
                            disabled={Boolean(busyId)}
                            onClick={() =>
                              setEditingPaperId((current) =>
                                current === paper.id ? null : paper.id,
                              )
                            }
                          >
                            {editingPaperId === paper.id ? "Close editor" : "Edit"}
                          </Button>
                        )}
                      </article>
                      {canEditAllContent && editingPaperId === paper.id && (
                        <AdminPaperEditor
                          paper={paper}
                          universities={universities}
                          saving={busyId === `paper-edit:${paper.id}`}
                          onCancel={() => setEditingPaperId(null)}
                          onSave={(values, file) =>
                            void handleAdminPaperUpdate(paper.id, values, file)
                          }
                        />
                      )}
                    </div>
                  ))
                ) : papers.length ? (
                  <EmptyState
                    title="No matching past questions"
                    text="Try another university, course code, title, session, or status."
                  />
                ) : (
                  <EmptyState
                    title="No past papers yet"
                    text="Papers you publish will appear here and in the student library."
                  />
                )}
              </section>
            )}
            {section === "quizzes" && (
              <AdminQuizWorkspace
                quizzes={adminQuizzes}
                papers={quizPapers}
                universities={universities}
                userId={userId}
                canManage={canCreateQuizzes}
                canReview={canReviewQuizzes}
                canEditAll={canEditAllContent}
                onRefresh={refreshAdminQuizzes}
              />
            )}
            {section === "students" && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Account management</span>
                    <h2>Student accounts</h2>
                  </div>
                  <span>Showing up to 100 matches</span>
                </div>
                <label className="search-field admin-search">
                  <span aria-hidden="true">⌕</span>
                  <input
                    value={studentSearch}
                    onChange={(event) => setStudentSearch(event.target.value)}
                    placeholder="Search by name or email"
                  />
                </label>
                {studentsLoading ? (
                  <div className="admin-loading" role="status">
                    <span className="loading-spinner" aria-hidden="true" />
                    Searching student accounts…
                  </div>
                ) : studentsError ? (
                  <EmptyState title="Could not load student accounts" text={studentsError} />
                ) : students.length ? (
                  students.map((student) => (
                    <article className="admin-student-row" key={student.user_id}>
                      <div className="admin-student-avatar">
                        {(student.full_name || student.email || "S").slice(0, 1).toUpperCase()}
                      </div>
                      <div className="admin-student-info">
                        <strong>{student.full_name || "Student"}</strong>
                        <span>{student.email}</span>
                        <small>
                          {[student.university, student.department, student.level]
                            .filter(Boolean)
                            .join(" · ") || "Profile incomplete"}
                        </small>
                      </div>
                      <span className={`badge badge-${student.suspended ? "red" : "green"}`}>
                        {student.suspended ? "Suspended" : "Active"}
                      </span>
                      <button
                        className={`btn ${student.suspended ? "btn-secondary" : "btn-ghost"}`}
                        disabled={busyId === student.user_id}
                        onClick={() => void handleStudentAccess(student)}
                      >
                        {busyId === student.user_id
                          ? "Saving…"
                          : student.suspended
                            ? "Restore"
                            : "Suspend"}
                      </button>
                      {canManageTeam && (
                        <button
                          className="btn btn-secondary"
                          disabled={busyId === student.user_id || student.suspended}
                          onClick={() => void handleStudentAdminInvite(student)}
                        >
                          {busyId === student.user_id ? "Sending…" : "Invite as Admin"}
                        </button>
                      )}
                    </article>
                  ))
                ) : (
                  <EmptyState title="No matching students" text="Try another name or email." />
                )}
              </section>
            )}
            {section === "broadcast" && canManageStudents && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Platform updates</span>
                    <h2>Send a notification</h2>
                  </div>
                </div>
                <form
                  className="admin-invite-form"
                  onSubmit={(event) => void handleBroadcastNotification(event)}
                >
                  <div>
                    <h3>Notify every registered user</h3>
                    <p>
                      This message will appear in the Notifications tab for all Rimbly accounts.
                      Sending cannot be undone.
                    </p>
                  </div>
                  <label>
                    <span>Title</span>
                    <input
                      name="title"
                      required
                      maxLength={100}
                      placeholder="A short, clear headline"
                    />
                  </label>
                  <label>
                    <span>Message</span>
                    <textarea
                      name="body"
                      required
                      maxLength={1000}
                      rows={5}
                      placeholder="Write the message users will see in their notification inbox."
                    />
                  </label>
                  <div className="admin-invite-actions">
                    <button
                      className="btn btn-primary"
                      type="submit"
                      disabled={busyId === "broadcast"}
                    >
                      {busyId === "broadcast" ? "Sending…" : "Send to all users"}
                    </button>
                  </div>
                </form>
              </section>
            )}
            {section === "team" && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Privileged access</span>
                    <h2>Administrators & moderators</h2>
                  </div>
                  <span>{team.filter((member) => member.status === "active").length} active</span>
                </div>
                <form className="admin-invite-form" onSubmit={(event) => void handleInvite(event)}>
                  <div>
                    <h3>Invite a team member</h3>
                    <p>
                      They receive an email invitation. Admin access stays inactive until they
                      accept it.
                    </p>
                  </div>
                  <label>
                    <span>Email address</span>
                    <input name="email" type="email" required placeholder="name@example.com" />
                  </label>
                  <div className="admin-invite-actions">
                    <label>
                      <span>Role</span>
                      <select name="role" defaultValue="moderator">
                        <option value="moderator">Moderator</option>
                        <option value="admin">Admin</option>
                        {access.role === "super_admin" && (
                          <option value="super_admin">Super Admin</option>
                        )}
                      </select>
                    </label>
                    <button
                      className="btn btn-primary"
                      type="submit"
                      disabled={busyId === "invite"}
                    >
                      {busyId === "invite" ? "Sending…" : "Send invite"}
                    </button>
                  </div>
                </form>
                <div className="admin-team-list">
                  {team.map((member) => {
                    const isSelf = member.user_id === userId;
                    const actorCanManage =
                      !isSelf &&
                      (access.role === "super_admin" || member.role_id !== "super_admin");
                    return (
                      <article className="admin-team-row" key={member.user_id}>
                        <div className="admin-team-avatar">
                          {(member.full_name || member.email || "A").slice(0, 1).toUpperCase()}
                        </div>
                        <div className="admin-team-member-info">
                          <strong>{member.full_name || member.email}</strong>
                          <span>
                            {member.email}
                            {isSelf ? " · You" : ""}
                          </span>
                          <small>
                            {member.accepted_at
                              ? `Joined ${new Date(member.accepted_at).toLocaleDateString()}`
                              : "Invitation not accepted yet"}
                          </small>
                        </div>
                        <span className="badge badge-purple">
                          {member.role_id.replace("_", " ")}
                        </span>
                        <span
                          className={`badge badge-${member.status === "active" ? "green" : member.status === "revoked" ? "red" : "amber"}`}
                        >
                          {member.status}
                        </span>
                        {actorCanManage && (
                          <div className="admin-team-actions">
                            <select
                              aria-label={`Role for ${member.email}`}
                              value={member.role_id}
                              disabled={busyId === member.user_id}
                              onChange={(event) => {
                                const nextRole = parseAdminRole(event.target.value);
                                if (nextRole)
                                  void handleTeamUpdate(member, nextRole, member.status);
                              }}
                            >
                              <option value="moderator">Moderator</option>
                              <option value="admin">Admin</option>
                              {access.role === "super_admin" && (
                                <option value="super_admin">Super Admin</option>
                              )}
                            </select>
                            {member.status === "active" || member.status === "suspended" ? (
                              <>
                                <button
                                  disabled={busyId === member.user_id}
                                  onClick={() =>
                                    void handleTeamUpdate(
                                      member,
                                      member.role_id,
                                      member.status === "suspended" ? "active" : "suspended",
                                    )
                                  }
                                >
                                  {member.status === "suspended" ? "Restore" : "Suspend"}
                                </button>
                                <button
                                  className="admin-revoke-action"
                                  disabled={busyId === member.user_id}
                                  onClick={() => {
                                    if (window.confirm(`Revoke admin access for ${member.email}?`))
                                      void handleTeamUpdate(member, member.role_id, "revoked");
                                  }}
                                >
                                  Revoke
                                </button>
                              </>
                            ) : member.status === "invited" ? (
                              <button
                                className="admin-revoke-action"
                                disabled={busyId === member.user_id}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Revoke the pending invitation for ${member.email}?`,
                                    )
                                  )
                                    void handleTeamUpdate(member, member.role_id, "revoked");
                                }}
                              >
                                Revoke invite
                              </button>
                            ) : (
                              <button
                                disabled={busyId === member.user_id}
                                onClick={() =>
                                  void handleTeamUpdate(
                                    member,
                                    member.role_id,
                                    member.accepted_at ? "active" : "invited",
                                  )
                                }
                              >
                                {member.accepted_at ? "Restore access" : "Restore invite"}
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
            {section === "ambassadors" && canManageAmbassadors && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Student referral program</span>
                    <h2>Ambassadors</h2>
                  </div>
                  <span>
                    {ambassadorsLoading
                      ? "Loading…"
                      : ambassadorsError
                        ? "Load failed"
                        : `${ambassadors.length} ambassadors`}
                  </span>
                </div>
                {!ambassadorsLoading && !ambassadorsError && (
                  <div className="ambassador-admin-metrics">
                    <article>
                      <small>Ambassadors</small>
                      <strong>{ambassadors.length.toLocaleString()}</strong>
                    </article>
                    <article>
                      <small>Signups</small>
                      <strong>{ambassadorPayoutMetrics.signups.toLocaleString()}</strong>
                    </article>
                    <article>
                      <small>First-quiz activations</small>
                      <strong>{ambassadorPayoutMetrics.activated.toLocaleString()}</strong>
                    </article>
                    <article>
                      <small>Pending referrals · potential only</small>
                      <strong>
                        {ambassadorPayoutMetrics.pending.toLocaleString()} · up to ₦
                        {(ambassadorPayoutMetrics.pending * 250).toLocaleString("en-NG")}
                      </strong>
                    </article>
                    <article>
                      <small>Confirmed earned</small>
                      <strong>₦{ambassadorPayoutMetrics.earned.toLocaleString("en-NG")}</strong>
                    </article>
                    <article>
                      <small>Paid to date</small>
                      <strong>₦{ambassadorPayoutMetrics.paid.toLocaleString("en-NG")}</strong>
                    </article>
                    <article>
                      <small>Outstanding</small>
                      <strong>₦{ambassadorPayoutMetrics.balance.toLocaleString("en-NG")}</strong>
                    </article>
                    <article>
                      <small>Reached ₦5,000 minimum</small>
                      <strong>{ambassadorPayoutMetrics.minimumReached.toLocaleString()}</strong>
                    </article>
                    <article>
                      <small>Ready to pay today</small>
                      <strong>₦{ambassadorPayoutMetrics.readyToday.toLocaleString("en-NG")}</strong>
                    </article>
                  </div>
                )}
                <p className="ambassador-admin-payout-note">
                  Payouts are manual bank transfers, recorded here only after they are sent.
                  Transfers can be recorded on Sundays (Africa/Lagos time), at a minimum of ₦5,000
                  per ambassador.
                </p>
                {ambassadorsError && (
                  <>
                    <p className="app-feedback" role="alert">
                      {ambassadorsError}
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={ambassadorsLoading}
                      onClick={() => setAmbassadorsRetry((current) => current + 1)}
                    >
                      Try loading again
                    </button>
                  </>
                )}
                {ambassadorsLoading ? (
                  <p className="field-note" role="status">
                    Loading ambassador accounts…
                  </p>
                ) : ambassadors.length ? (
                  ambassadors.map((ambassador) => (
                    <article
                      className="admin-contribution admin-ambassador-row"
                      key={ambassador.user_id}
                    >
                      <div>
                        <strong>{ambassador.full_name}</strong>
                        <small>
                          {ambassador.email} · {ambassador.invite_code} · Joined program{" "}
                          {new Date(ambassador.agreed_at).toLocaleDateString()}
                        </small>
                        <small>
                          {ambassador.total_signups} signups · {ambassador.total_activated}{" "}
                          activated
                          {" · "}₦{ambassador.total_earned.toLocaleString("en-NG")} earned
                          {" · "}₦{ambassador.total_paid.toLocaleString("en-NG")} paid
                          {" · "}₦{ambassador.available_balance.toLocaleString("en-NG")} outstanding
                        </small>
                        <small>
                          {Math.max(0, ambassador.total_signups - ambassador.total_activated)}{" "}
                          pending · up to ₦
                          {(
                            Math.max(0, ambassador.total_signups - ambassador.total_activated) * 250
                          ).toLocaleString("en-NG")}{" "}
                          potential only, not earned
                        </small>
                      </div>
                      <span
                        className={`badge ${ambassador.status === "active" ? "badge-green" : "badge-amber"}`}
                      >
                        {ambassador.status}
                      </span>
                      <div className="admin-ambassador-payout-details">
                        <strong>Payout account</strong>
                        {ambassador.payout_account_number ? (
                          <>
                            <span>
                              {ambassador.payout_account_name} · {ambassador.payout_bank_name}
                            </span>
                            <span>Account number: {ambassador.payout_account_number}</span>
                            {ambassador.payout_account_updated_at && (
                              <small>
                                Last updated{" "}
                                {new Date(ambassador.payout_account_updated_at).toLocaleString()}
                              </small>
                            )}
                          </>
                        ) : (
                          <small>Ambassador has not added payout account details.</small>
                        )}
                        {ambassador.last_paid_at && (
                          <small>
                            Last payout: {new Date(ambassador.last_paid_at).toLocaleString()}
                          </small>
                        )}
                        {ambassador.last_transfer_reference && (
                          <small>
                            Last transfer reference: {ambassador.last_transfer_reference}
                          </small>
                        )}
                      </div>
                      <div className="admin-actions">
                        <Button
                          variant="secondary"
                          disabled={
                            Boolean(busyId) ||
                            !ambassador.payout_window_open ||
                            !ambassador.payout_eligible ||
                            !ambassador.payout_account_number
                          }
                          onClick={() => void handleRecordAmbassadorPayout(ambassador)}
                        >
                          {busyId === `payout:${ambassador.user_id}`
                            ? "Recording payout…"
                            : !ambassador.payout_account_number
                              ? "Awaiting bank details"
                              : !ambassador.payout_eligible
                                ? "Below ₦5,000 minimum"
                                : !ambassador.payout_window_open
                                  ? "Record on Sunday"
                                  : "Record completed transfer"}
                        </Button>
                        {ambassador.status !== "active" && (
                          <Button
                            variant="secondary"
                            disabled={Boolean(busyId)}
                            onClick={() => void handleAmbassadorStatus(ambassador, "active")}
                          >
                            Restore
                          </Button>
                        )}
                        {ambassador.status === "active" && (
                          <Button
                            variant="secondary"
                            disabled={Boolean(busyId)}
                            onClick={() => void handleAmbassadorStatus(ambassador, "paused")}
                          >
                            Pause
                          </Button>
                        )}
                        {ambassador.status !== "removed" && (
                          <Button
                            variant="secondary"
                            disabled={Boolean(busyId)}
                            onClick={() => void handleAmbassadorStatus(ambassador, "removed")}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    </article>
                  ))
                ) : ambassadorsError ? null : (
                  <EmptyState
                    title="No ambassadors yet"
                    text="Students who agree to the program rules will appear here."
                  />
                )}
              </section>
            )}
            {section === "giveaway" && canManageGiveaway && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Super Admin controls</span>
                    <h2>Streak giveaway</h2>
                  </div>
                  <span>
                    {giveawayLoading
                      ? "Loading…"
                      : `${giveawayClaims.filter((claim) => claim.status === "pending_review").length} claims in review`}
                  </span>
                </div>
                <p className="ambassador-admin-payout-note">
                  Campaigns start as drafts. Students see a campaign only while it is active
                  and inside its window. Qualification is checked on the server from real quiz
                  days in Lagos time, and the winner cap is enforced when a claim is sent.
                </p>
                {giveawayError && (
                  <>
                    <Feedback error={giveawayError} clear={() => setGiveawayError(null)} />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={giveawayLoading}
                      onClick={() => setGiveawayRetry((current) => current + 1)}
                    >
                      Retry
                    </button>
                  </>
                )}
                <form className="admin-form giveaway-create-form" onSubmit={handleCreateGiveaway}>
                  <label>
                    <span>Title</span>
                    <input
                      value={giveawayTitle}
                      onChange={(event) => setGiveawayTitle(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    <span>Reward in naira</span>
                    <input
                      type="number"
                      min={1}
                      value={giveawayReward}
                      onChange={(event) => setGiveawayReward(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    <span>Streak days required</span>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      value={giveawayDays}
                      onChange={(event) => setGiveawayDays(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    <span>Winner cap</span>
                    <input
                      type="number"
                      min={1}
                      value={giveawayMaxWinners}
                      onChange={(event) => setGiveawayMaxWinners(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    <span>University filter</span>
                    <input
                      value={giveawayUniversity}
                      onChange={(event) => setGiveawayUniversity(event.target.value)}
                      placeholder="Leave blank for all universities"
                    />
                  </label>
                  <label>
                    <span>Starts</span>
                    <input
                      type="datetime-local"
                      value={giveawayStartsAt}
                      onChange={(event) => setGiveawayStartsAt(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    <span>Ends</span>
                    <input
                      type="datetime-local"
                      value={giveawayEndsAt}
                      onChange={(event) => setGiveawayEndsAt(event.target.value)}
                      required
                    />
                  </label>
                  <label className="giveaway-terms-field">
                    <span>Terms shown to students</span>
                    <textarea
                      value={giveawayTerms}
                      onChange={(event) => setGiveawayTerms(event.target.value)}
                      rows={4}
                      required
                    />
                  </label>
                  <Button type="submit" disabled={giveawayBusy}>
                    {giveawayBusy ? "Working…" : "Create draft campaign"}
                  </Button>
                </form>
                <div className="promo-admin-list">
                  {giveawayCampaigns.map((campaign) => {
                    const claims = giveawayClaims.filter(
                      (claim) => claim.campaign_id === campaign.id,
                    );
                    const taken = claims.filter((claim) => claim.status !== "rejected").length;
                    return (
                      <article key={campaign.id} className="promo-admin-row">
                        <div>
                          <strong>{campaign.title}</strong>
                          <small>
                            ₦{campaign.reward_ngn.toLocaleString("en-NG")} ·{" "}
                            {campaign.required_days} days · {taken} of {campaign.max_winners}{" "}
                            spots taken
                          </small>
                          <small>
                            {formatLagosDateTime(campaign.starts_at)} to{" "}
                            {formatLagosDateTime(campaign.ends_at)} Lagos time
                            {campaign.university_filter
                              ? ` · ${campaign.university_filter}`
                              : ""}
                          </small>
                        </div>
                        <span
                          className={`badge ${campaign.is_active ? "badge-green" : "badge-amber"}`}
                        >
                          {campaign.is_active ? "Live" : "Draft"}
                        </span>
                        <Button
                          variant="secondary"
                          disabled={giveawayBusy}
                          onClick={() => void handleToggleGiveaway(campaign)}
                        >
                          {campaign.is_active ? "Pause" : "Activate"}
                        </Button>
                      </article>
                    );
                  })}
                </div>
                <h3>Claims</h3>
                {giveawayClaims.length ? (
                  <div className="promo-admin-list">
                    {giveawayClaims.map((claim) => (
                      <article key={claim.id} className="promo-admin-row giveaway-claim-row">
                        <div>
                          <strong>{claim.full_name ?? "Student"}</strong>
                          <small>
                            {claim.campaign_title} · {claim.qualified_run_days} day streak ·{" "}
                            {claim.university ?? "No university"}
                            {claim.department ? ` · ${claim.department}` : ""}
                            {claim.level ? ` · ${claim.level}` : ""}
                          </small>
                          <small>
                            {claim.email ?? "No email"} · {claim.phone_number}
                          </small>
                          <small>
                            {claim.bank_name} · {claim.account_name} · {claim.account_number}
                          </small>
                          {claim.transfer_reference && (
                            <small>Transfer reference: {claim.transfer_reference}</small>
                          )}
                          {claim.rejection_reason && (
                            <small>Rejection reason: {claim.rejection_reason}</small>
                          )}
                        </div>
                        <span
                          className={`badge ${claim.status === "paid" || claim.status === "approved" ? "badge-green" : claim.status === "rejected" ? "badge-red" : "badge-amber"}`}
                        >
                          {claim.status.replace("_", " ")}
                        </span>
                        <div className="giveaway-claim-actions">
                          {claim.status === "pending_review" && (
                            <>
                              <Button
                                disabled={giveawayBusy}
                                onClick={() => void handleReviewGiveawayClaim(claim, "approved")}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="secondary"
                                disabled={giveawayBusy}
                                onClick={() => void handleReviewGiveawayClaim(claim, "rejected")}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {claim.status === "approved" && (
                            <Button
                              disabled={giveawayBusy}
                              onClick={() => void handleMarkGiveawayPaid(claim)}
                            >
                              Record payout
                            </Button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    title="No claims yet"
                    text="Verified streak claims will appear here for review and payout."
                  />
                )}
              </section>
            )}
            {section === "promos" && canManagePromos && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Super Admin controls</span>
                    <h2>Promo codes</h2>
                  </div>
                  <span>
                    {promosLoading
                      ? "Loading…"
                      : promosError
                        ? "Load failed"
                        : `${promos.length} ${promos.length === 1 ? "code" : "codes"}`}
                  </span>
                </div>
                <p className="ambassador-admin-payout-note">
                  A code takes a percent off the plans you choose. 100 percent means the plan is
                  free. Each student can use a code once. Discounts are checked and applied on the
                  server at checkout, never in the browser.
                </p>
                {promoFormError && (
                  <Feedback error={promoFormError} clear={() => setPromoFormError(null)} />
                )}
                <form className="admin-form promo-create-form" onSubmit={handleCreatePromoCode}>
                  <label>
                    <span>Code</span>
                    <input
                      value={promoCodeText}
                      onChange={(event) => setPromoCodeText(event.target.value.toUpperCase())}
                      placeholder="For example LAUNCH50"
                      autoComplete="off"
                      autoCapitalize="characters"
                      required
                    />
                  </label>
                  <label>
                    <span>Discount percent</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={promoPercent}
                      onChange={(event) => setPromoPercent(event.target.value)}
                      required
                    />
                  </label>
                  <fieldset className="promo-plan-fieldset">
                    <legend>Applies to plans</legend>
                    {rimblyProPlans.map((plan) => (
                      <label key={plan.id} className="promo-plan-option">
                        <input
                          type="checkbox"
                          checked={promoPlans.includes(plan.id)}
                          onChange={(event) =>
                            setPromoPlans((current) =>
                              event.target.checked
                                ? [...current, plan.id]
                                : current.filter((id) => id !== plan.id),
                            )
                          }
                        />
                        <span>{plan.name}</span>
                      </label>
                    ))}
                  </fieldset>
                  <label>
                    <span>Maximum total uses (optional)</span>
                    <input
                      type="number"
                      min={1}
                      value={promoMaxUses}
                      onChange={(event) => setPromoMaxUses(event.target.value)}
                      placeholder="No limit"
                    />
                  </label>
                  <label>
                    <span>Expiry (optional)</span>
                    <input
                      type="datetime-local"
                      value={promoExpiresAt}
                      onChange={(event) => setPromoExpiresAt(event.target.value)}
                    />
                  </label>
                  <Button type="submit" disabled={promoBusy}>
                    {promoBusy ? "Creating…" : "Create promo code"}
                  </Button>
                </form>
                {promosError && (
                  <>
                    <p className="app-feedback" role="alert">
                      {promosError}
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={promosLoading}
                      onClick={() => setPromosRetry((current) => current + 1)}
                    >
                      Retry
                    </button>
                  </>
                )}
                {promosLoading ? (
                  <p className="field-note" role="status">
                    Loading promo codes…
                  </p>
                ) : promos.length ? (
                  <div className="promo-admin-list">
                    {promos.map((promo) => {
                      const expired =
                        promo.expires_at !== null && new Date(promo.expires_at) <= new Date();
                      const status = !promo.is_active
                        ? "Deactivated"
                        : expired
                          ? "Expired"
                          : promo.max_uses !== null &&
                              promo.redeemed_count + promo.reserved_count >= promo.max_uses
                            ? "Used up"
                            : "Active";
                      return (
                        <article key={promo.id} className="promo-admin-row">
                          <div>
                            <strong>{promo.code}</strong>
                            <small>
                              {promo.discount_percent}% off ·{" "}
                              {promo.plan_ids
                                .map(
                                  (planId) =>
                                    rimblyProPlans.find((plan) => plan.id === planId)?.name ??
                                    planId,
                                )
                                .join(", ")}
                            </small>
                            <small>
                              Used {promo.redeemed_count}
                              {promo.max_uses !== null ? ` of ${promo.max_uses}` : ""} times
                              {promo.reserved_count > 0
                                ? ` · ${promo.reserved_count} in checkout now`
                                : ""}
                              {promo.expires_at
                                ? ` · Expires ${formatLagosDateTime(promo.expires_at)}`
                                : " · No expiry"}
                            </small>
                          </div>
                          <span
                            className={`badge ${status === "Active" ? "badge-green" : status === "Deactivated" ? "badge-red" : "badge-amber"}`}
                          >
                            {status}
                          </span>
                          <Button
                            variant="secondary"
                            disabled={promoBusy}
                            onClick={() => void handleTogglePromoCode(promo)}
                          >
                            {promo.is_active ? "Deactivate" : "Reactivate"}
                          </Button>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    title="No promo codes yet"
                    text="Create your first code above. It can be used at checkout as soon as it exists."
                  />
                )}
              </section>
            )}
            {section === "trials" && canViewTrials && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Free Pro trial</span>
                    <h2>Trial funnel</h2>
                  </div>
                  <span>
                    {trialStatsLoading
                      ? "Loading…"
                      : trialStatsError
                        ? "Load failed"
                        : `${trialStats?.total_starts ?? 0} ${
                            (trialStats?.total_starts ?? 0) === 1 ? "start" : "starts"
                          }`}
                  </span>
                </div>
                {trialStatsError && (
                  <>
                    <p className="app-feedback" role="alert">
                      {trialStatsError}
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={trialStatsLoading}
                      onClick={() => setTrialStatsRetry((current) => current + 1)}
                    >
                      Retry
                    </button>
                  </>
                )}
                {trialStatsLoading ? (
                  <p className="field-note" role="status">
                    Loading trial stats…
                  </p>
                ) : trialStats ? (
                  <>
                    <div className="ratings-summary-grid">
                      <article className="card">
                        <small>Total starts</small>
                        <strong className="ratings-total">
                          {trialStats.total_starts.toLocaleString()}
                        </strong>
                      </article>
                      <article className="card">
                        <small>Starts in the last 14 days</small>
                        <strong className="ratings-total">
                          {trialStats.starts_last_14_days.toLocaleString()}
                        </strong>
                      </article>
                      <article className="card">
                        <small>Active right now</small>
                        <strong className="ratings-total">
                          {trialStats.active_now.toLocaleString()}
                        </strong>
                      </article>
                      <article className="card">
                        <small>Converted to paid</small>
                        <strong className="ratings-total">
                          {trialStats.converted.toLocaleString()}
                        </strong>
                      </article>
                      <article className="card">
                        <small>Conversion rate</small>
                        <strong className="ratings-total">
                          {trialStats.conversion_rate === null
                            ? "No starts yet"
                            : `${trialStats.conversion_rate}%`}
                        </strong>
                      </article>
                      <article className="card">
                        <small>New versus existing accounts</small>
                        <strong className="ratings-total">
                          {trialStats.new_starts.toLocaleString()} new ·{" "}
                          {trialStats.existing_starts.toLocaleString()} existing
                        </strong>
                      </article>
                    </div>
                    <p className="field-note">
                      Targets: 50 or more starts in the first 2 weeks and a conversion rate
                      of 15 percent or more. New accounts get 3 days, older accounts that
                      never trialled get 2 days.
                    </p>
                  </>
                ) : null}
              </section>
            )}

            {section === "ratings" && canViewRatings && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Student ratings</span>
                    <h2>Rate Rimbly</h2>
                  </div>
                  <span>
                    {ratingsLoading
                      ? "Loading…"
                      : ratingsError
                        ? "Load failed"
                        : `${ratingsSummary?.total_count ?? 0} ${
                            (ratingsSummary?.total_count ?? 0) === 1 ? "rating" : "ratings"
                          }`}
                  </span>
                </div>
                {ratingsError && (
                  <>
                    <p className="app-feedback" role="alert">
                      {ratingsError}
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={ratingsLoading}
                      onClick={() => setRatingsRetry((current) => current + 1)}
                    >
                      Retry
                    </button>
                  </>
                )}
                {ratingsLoading ? (
                  <p className="field-note" role="status">
                    Loading student ratings…
                  </p>
                ) : ratingsSummary ? (
                  <>
                    <div className="ratings-summary-grid">
                      <article className="card ratings-average-card">
                        <small>Average rating</small>
                        <div>
                          <RatingStars
                            value={ratingsSummary.average_rating ?? 0}
                            label={
                              ratingsSummary.average_rating === null
                                ? "No ratings yet"
                                : `Average rating ${ratingsSummary.average_rating} out of 5`
                            }
                          />
                          <strong>
                            {ratingsSummary.average_rating === null
                              ? "No ratings yet"
                              : `${Number(ratingsSummary.average_rating).toFixed(2)} out of 5`}
                          </strong>
                        </div>
                      </article>
                      <article className="card">
                        <small>Total ratings</small>
                        <strong className="ratings-total">
                          {ratingsSummary.total_count.toLocaleString()}
                        </strong>
                      </article>
                      <article className="card ratings-distribution-card">
                        <small>Star distribution</small>
                        <div className="ratings-distribution">
                          {[5, 4, 3, 2, 1].map((star) => {
                            const count =
                              ratingsSummary.distribution[
                                String(star) as keyof AdminRatingsSummary["distribution"]
                              ] ?? 0;
                            const percent = ratingsSummary.total_count
                              ? Math.round((count / ratingsSummary.total_count) * 100)
                              : 0;
                            return (
                              <div key={star}>
                                <span>
                                  {star} {star === 1 ? "star" : "stars"}
                                </span>
                                <span
                                  className="ratings-distribution-track"
                                  role="img"
                                  aria-label={`${count} ratings with ${star} stars`}
                                >
                                  <span style={{ width: `${percent}%` }} />
                                </span>
                                <strong>{count}</strong>
                              </div>
                            );
                          })}
                        </div>
                      </article>
                    </div>
                    {ratings.length ? (
                      <div className="ratings-admin-list">
                        {ratings.map((rating) => (
                          <article key={rating.id} className="card ratings-admin-row">
                            <div>
                              <strong>{rating.full_name || "Student"}</strong>
                              <small>
                                {rating.university || "University not provided"} ·{" "}
                                {formatLagosDateTime(rating.updated_at)}
                              </small>
                              {rating.comment && <p>{rating.comment}</p>}
                            </div>
                            <RatingStars
                              value={rating.stars}
                              label={`${rating.stars} out of 5 stars`}
                            />
                          </article>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        compact
                        title="No ratings yet"
                        text="Student ratings will appear here after the first student rates Rimbly."
                      />
                    )}
                  </>
                ) : null}
              </section>
            )}
            {section === "linking" && canLinkQuizPapers && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Content links</span>
                    <h2>Link quizzes and past papers</h2>
                  </div>
                  <span>
                    {linksLoading
                      ? "Loading…"
                      : linksError
                        ? "Load failed"
                        : linkData
                          ? `${linkData.counts.linked_pairs} ${linkData.counts.linked_pairs === 1 ? "link" : "links"}`
                          : ""}
                  </span>
                </div>
                <p className="ambassador-admin-payout-note">
                  Some quizzes and past papers are the same material living in two places. When a
                  quiz has no paper linked, its paper page cannot offer the Take a quiz button and
                  the public course page cannot list it. Link them here and both sides find each
                  other. A paper can carry more than one quiz, and a quiz carries at most one
                  paper.
                </p>
                {linkError && <Feedback error={linkError} clear={() => setLinkError(null)} />}
                {linksError && (
                  <>
                    <p className="app-feedback" role="alert">
                      {linksError}
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={linksLoading}
                      onClick={() => setLinksRetry((current) => current + 1)}
                    >
                      Retry
                    </button>
                  </>
                )}
                {linksLoading ? (
                  <p className="field-note" role="status">
                    Loading quizzes and past papers…
                  </p>
                ) : linkData ? (
                  <>
                    <div className="quiz-link-summary">
                      <article className="stat-card">
                        <b>{linkData.counts.unlinked_quizzes}</b>
                        <small>Quizzes with no paper linked</small>
                      </article>
                      <article className="stat-card">
                        <b>{linkData.counts.unlinked_papers}</b>
                        <small>Approved papers with no quiz linked</small>
                      </article>
                      <article className="stat-card">
                        <b>{linkData.counts.linked_pairs}</b>
                        <small>Quizzes linked to a paper</small>
                      </article>
                    </div>

                    <h3 className="quiz-link-subheading">Quizzes with no paper</h3>
                    {linkData.unlinked_quizzes.length ? (
                      <div className="quiz-link-list">
                        {linkData.unlinked_quizzes.map((quiz) => {
                          const context = [
                            quiz.audience_university,
                            quiz.audience_department,
                            quiz.audience_level,
                          ]
                            .filter(Boolean)
                            .join(" · ");
                          const manualPaperId = manualPaperByQuiz[quiz.id] ?? "";
                          return (
                            <article key={quiz.id} className="quiz-link-row">
                              <div className="quiz-link-row-head">
                                <div>
                                  <strong>{quiz.title}</strong>
                                  <small>
                                    {quiz.status} · {quiz.question_count}{" "}
                                    {quiz.question_count === 1 ? "question" : "questions"}
                                    {context ? ` · ${context}` : " · No audience labels set"}
                                  </small>
                                </div>
                              </div>
                              {quiz.suggestions.length ? (
                                <div className="quiz-link-suggestions">
                                  <span className="quiz-link-suggestions-label">
                                    Suggested matches
                                  </span>
                                  {quiz.suggestions.map((suggestion) => (
                                    <div key={suggestion.paper_id} className="quiz-link-suggestion">
                                      <div>
                                        <strong>
                                          {suggestion.course_code} ·{" "}
                                          {suggestion.academic_session ??
                                            suggestion.exam_year ??
                                            suggestion.semester ??
                                            "Past paper"}
                                        </strong>
                                        <small>
                                          {suggestion.course_title} · {suggestion.university}
                                          {suggestion.reason ? ` · ${suggestion.reason}` : ""}
                                          {suggestion.linked_quiz_count > 0
                                            ? ` · Already linked to ${suggestion.linked_quiz_count} ${suggestion.linked_quiz_count === 1 ? "quiz" : "quizzes"}`
                                            : ""}
                                        </small>
                                      </div>
                                      <Button
                                        disabled={Boolean(linkBusyId)}
                                        onClick={() =>
                                          void handleLinkQuizToPaper(
                                            quiz.id,
                                            suggestion.paper_id,
                                            quiz.title,
                                          )
                                        }
                                      >
                                        {linkBusyId === `link:${quiz.id}` ? "Linking…" : "Link"}
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="field-note">
                                  No confident match found. Choose the paper yourself below.
                                </p>
                              )}
                              <div className="quiz-link-manual">
                                <label>
                                  <span>Or choose a past paper</span>
                                  <select
                                    value={manualPaperId}
                                    onChange={(event) =>
                                      setManualPaperByQuiz((current) => ({
                                        ...current,
                                        [quiz.id]: event.target.value,
                                      }))
                                    }
                                  >
                                    <option value="">Choose a past paper</option>
                                    {linkData.all_papers.map((paper) => (
                                      <option key={paper.id} value={paper.id}>
                                        {paper.course_code} ·{" "}
                                        {paper.academic_session ??
                                          paper.exam_year ??
                                          paper.semester ??
                                          "Past paper"}{" "}
                                        · {paper.university}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <Button
                                  variant="secondary"
                                  disabled={!manualPaperId || Boolean(linkBusyId)}
                                  onClick={() =>
                                    void handleLinkQuizToPaper(quiz.id, manualPaperId, quiz.title)
                                  }
                                >
                                  Link chosen paper
                                </Button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ) : (
                      <EmptyState
                        compact
                        title="Every quiz has a paper"
                        text="There are no quizzes waiting for a paper link right now."
                      />
                    )}

                    <h3 className="quiz-link-subheading">Papers with no quiz</h3>
                    {linkData.unlinked_papers.length ? (
                      <div className="quiz-link-list">
                        {linkData.unlinked_papers.map((paper) => {
                          const manualQuizId = manualQuizByPaper[paper.id] ?? "";
                          return (
                            <article key={paper.id} className="quiz-link-row">
                              <div className="quiz-link-row-head">
                                <div>
                                  <strong>
                                    {paper.course_code} ·{" "}
                                    {paper.academic_session ??
                                      paper.exam_year ??
                                      paper.semester ??
                                      "Past paper"}
                                  </strong>
                                  <small>
                                    {paper.course_title} · {paper.university}
                                  </small>
                                </div>
                              </div>
                              {paper.suggestions.length ? (
                                <div className="quiz-link-suggestions">
                                  <span className="quiz-link-suggestions-label">
                                    Suggested quizzes
                                  </span>
                                  {paper.suggestions.map((suggestion) => (
                                    <div key={suggestion.quiz_id} className="quiz-link-suggestion">
                                      <div>
                                        <strong>{suggestion.title}</strong>
                                        <small>
                                          {suggestion.status} · {suggestion.question_count}{" "}
                                          {suggestion.question_count === 1
                                            ? "question"
                                            : "questions"}
                                          {suggestion.reason ? ` · ${suggestion.reason}` : ""}
                                        </small>
                                      </div>
                                      <Button
                                        disabled={Boolean(linkBusyId)}
                                        onClick={() =>
                                          void handleLinkQuizToPaper(
                                            suggestion.quiz_id,
                                            paper.id,
                                            suggestion.title,
                                          )
                                        }
                                      >
                                        {linkBusyId === `link:${suggestion.quiz_id}`
                                          ? "Linking…"
                                          : "Link"}
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="field-note">
                                  No confident quiz match found. Choose the quiz yourself below.
                                </p>
                              )}
                              <div className="quiz-link-manual">
                                <label>
                                  <span>Or choose a quiz</span>
                                  <select
                                    value={manualQuizId}
                                    onChange={(event) =>
                                      setManualQuizByPaper((current) => ({
                                        ...current,
                                        [paper.id]: event.target.value,
                                      }))
                                    }
                                  >
                                    <option value="">Choose a quiz</option>
                                    {linkData.unlinked_quizzes.map((quiz) => (
                                      <option key={quiz.id} value={quiz.id}>
                                        {quiz.title}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <Button
                                  variant="secondary"
                                  disabled={!manualQuizId || Boolean(linkBusyId)}
                                  onClick={() => {
                                    const chosen = linkData.unlinked_quizzes.find(
                                      (quiz) => quiz.id === manualQuizId,
                                    );
                                    void handleLinkQuizToPaper(
                                      manualQuizId,
                                      paper.id,
                                      chosen?.title ?? "Quiz",
                                    );
                                  }}
                                >
                                  Link chosen quiz
                                </Button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ) : (
                      <EmptyState
                        compact
                        title="Every paper has a quiz"
                        text="There are no approved papers waiting for a quiz link right now."
                      />
                    )}

                    <h3 className="quiz-link-subheading">Linked pairs</h3>
                    {linkData.linked_pairs.length ? (
                      <div className="quiz-link-list">
                        {linkData.linked_pairs.map((pair) => (
                          <article key={pair.quiz_id} className="quiz-link-pair">
                            <div>
                              <strong>{pair.quiz_title}</strong>
                              <small>
                                Linked to {pair.course_code ?? "a past paper"} ·{" "}
                                {pair.academic_session ??
                                  pair.exam_year ??
                                  pair.semester ??
                                  "Past paper"}
                                {pair.course_title ? ` · ${pair.course_title}` : ""}
                              </small>
                            </div>
                            <Button
                              variant="secondary"
                              disabled={Boolean(linkBusyId)}
                              onClick={() =>
                                void handleUnlinkQuizFromPaper(pair.quiz_id, pair.quiz_title)
                              }
                            >
                              {linkBusyId === `unlink:${pair.quiz_id}` ? "Unlinking…" : "Unlink"}
                            </Button>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        compact
                        title="No links yet"
                        text="Links you make above will appear here, and you can undo any of them from this list."
                      />
                    )}
                  </>
                ) : null}
              </section>
            )}
            {section === "academics" && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Academic structure</span>
                    <h2>University directory</h2>
                  </div>
                  <span>{adminUniversities.length} universities</span>
                </div>
                <form
                  className="admin-inline-form"
                  onSubmit={(event) => void handleCreateUniversity(event)}
                >
                  <label>
                    <span>Add a university</span>
                    <input name="name" required placeholder="University name" />
                  </label>
                  <button
                    className="btn btn-primary"
                    type="submit"
                    disabled={busyId === "university"}
                  >
                    {busyId === "university" ? "Saving…" : "Add university"}
                  </button>
                </form>
                <div className="admin-university-list">
                  {adminUniversities.map((university) => (
                    <article key={university.id}>
                      <span>{university.name}</span>
                      <small>Available in student profile and contribution forms</small>
                    </article>
                  ))}
                </div>
              </section>
            )}
            {section === "maintenance" && canManageMaintenance && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Super Admin controls</span>
                    <h2>Website maintenance</h2>
                  </div>
                  <span className={`badge badge-${maintenanceStatus?.active ? "amber" : "green"}`}>
                    {maintenanceStatus?.active ? "Maintenance on" : "Website open"}
                  </span>
                </div>
                <div className="maintenance-admin-callout">
                  <Icon name="sparkle" />
                  <p>
                    Turning this on shows students a polished maintenance page with a live
                    countdown. <strong>Your Super Admin account keeps full access</strong> to the
                    whole website and these controls.
                  </p>
                </div>
                {maintenanceError && (
                  <Feedback error={maintenanceError} clear={() => setMaintenanceError(null)} />
                )}
                <form
                  className="admin-form maintenance-settings-form"
                  onSubmit={(event) => void handleMaintenanceSave(event)}
                >
                  <label className="maintenance-toggle">
                    <span className="maintenance-toggle-copy">
                      <strong>Put the website into maintenance</strong>
                      <small>
                        Only active Super Admin accounts can access the full website while this is
                        on.
                      </small>
                    </span>
                    <input
                      name="maintenance_active"
                      type="checkbox"
                      checked={maintenanceEnabled}
                      onChange={(event) => setMaintenanceEnabled(event.target.checked)}
                    />
                  </label>
                  <label>
                    <span>Maintenance page heading</span>
                    <input
                      name="title"
                      required
                      maxLength={100}
                      value={maintenanceTitle}
                      onChange={(event) => setMaintenanceTitle(event.target.value)}
                    />
                  </label>
                  <label>
                    <span>Message for students</span>
                    <textarea
                      name="message"
                      required
                      maxLength={500}
                      rows={3}
                      value={maintenanceMessage}
                      onChange={(event) => setMaintenanceMessage(event.target.value)}
                    />
                  </label>
                  <label>
                    <span>Expected maintenance end</span>
                    <input
                      name="ends_at"
                      type="datetime-local"
                      value={maintenanceEndsAt}
                      onChange={(event) => setMaintenanceEndsAt(event.target.value)}
                      required={maintenanceEnabled}
                      min={toLocalDateTimeInput(new Date().toISOString())}
                    />
                    <small className="field-note">
                      Uses your local timezone. The site automatically reopens at this time.
                    </small>
                  </label>
                  <button className="btn btn-primary" type="submit" disabled={maintenanceSaving}>
                    {maintenanceSaving
                      ? "Saving…"
                      : maintenanceStatus?.active
                        ? "Save maintenance settings"
                        : "Save website settings"}
                  </button>
                </form>
                {maintenanceStatus?.active && maintenanceStatus.ends_at && (
                  <p className="maintenance-current-state">
                    Currently scheduled to reopen{" "}
                    <strong>
                      {new Date(maintenanceStatus.ends_at).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </strong>
                    .
                  </p>
                )}
              </section>
            )}
            {section === "audit" && (
              <section className="admin-review-list">
                <div className="admin-section-heading">
                  <div>
                    <span className="eyebrow">Accountability</span>
                    <h2>Recent administrative actions</h2>
                  </div>
                </div>
                {auditLogs.length ? (
                  auditLogs.map((entry) => (
                    <article className="admin-audit-row" key={entry.id}>
                      <strong>{entry.action}</strong>
                      <span>
                        {entry.actor_name} · {entry.resource_type}
                        {entry.resource_id ? ` ${entry.resource_id}` : ""}
                      </span>
                      <small>{new Date(entry.created_at).toLocaleString()}</small>
                      <pre>{JSON.stringify(entry.details, null, 2)}</pre>
                    </article>
                  ))
                ) : (
                  <EmptyState
                    title="No audit events"
                    text="Sensitive admin actions are recorded here."
                  />
                )}
              </section>
            )}
          </>
        )}
        {previewUrl && (
          <div
            className="admin-preview-backdrop"
            role="presentation"
            onClick={() => setPreviewUrl(null)}
          >
            <section
              className="admin-document-preview"
              role="dialog"
              aria-modal="true"
              aria-label="Contribution document preview"
              onClick={(event) => event.stopPropagation()}
            >
              <header>
                <strong>Submission preview</strong>
                <div>
                  <a
                    className="btn btn-secondary"
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open in new tab
                  </a>
                  <button onClick={() => setPreviewUrl(null)} aria-label="Close preview">
                    <Icon name="close" />
                  </button>
                </div>
              </header>
              <iframe src={previewUrl} title="Uploaded contribution" />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function Stat({
  icon,
  value,
  label,
  tone,
}: {
  icon: IconName;
  value: string;
  label: string;
  tone?: "hot";
}) {
  return (
    <div className={`stat-card ${tone ?? ""}`}>
      <Icon name={icon} />
      <b>{value}</b>
      <small>{label}</small>
    </div>
  );
}

function AdminQuizWorkspace({
  quizzes,
  papers,
  universities,
  userId,
  canManage,
  canReview,
  canEditAll,
  onRefresh,
}: {
  quizzes: AdminQuizSet[];
  papers: AdminQuizPaper[];
  universities: University[];
  userId: string;
  canManage: boolean;
  canReview: boolean;
  canEditAll: boolean;
  onRefresh: () => Promise<void>;
}) {
  type DraftQuestion = {
    prompt: string;
    options: string[];
    correct_index: number | null;
    explanation: string;
    review_status: QuizQuestionReviewStatus;
    source_page: string;
    source_note: string;
  };
  const emptyQuestion = (): DraftQuestion => ({
    prompt: "",
    options: ["", "", "", ""],
    correct_index: 0,
    explanation: "",
    review_status: "pending",
    source_page: "",
    source_note: "",
  });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [paperId, setPaperId] = useState("");
  const [audienceUniversity, setAudienceUniversity] = useState("");
  const [audienceDepartment, setAudienceDepartment] = useState("");
  const [audienceLevel, setAudienceLevel] = useState("");
  const studyLevels = ["100 Level", "200 Level", "300 Level", "400 Level", "500 Level"];
  const [questions, setQuestions] = useState<DraftQuestion[]>([emptyQuestion()]);
  const [savedQuizId, setSavedQuizId] = useState<string | null>(null);
  const [revisionParentId, setRevisionParentId] = useState<string | null>(null);
  const [revisionSaved, setRevisionSaved] = useState(false);
  const [reviewingQuiz, setReviewingQuiz] = useState(false);
  const [reviewChangesSaved, setReviewChangesSaved] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractionProgress, setExtractionProgress] = useState<string | null>(null);
  const [aiQuestionJson, setAiQuestionJson] = useState("");
  const [promptCopied, setPromptCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sourceToView, setSourceToView] = useState<{ path: string; title: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const selectedPaper = papers.find((paper) => paper.id === paperId) ?? null;

  const saveDraft = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const submitForReview =
      submitter instanceof HTMLButtonElement && submitter.value === "request_review";
    const publishImmediately =
      submitter instanceof HTMLButtonElement && submitter.value === "publish_quiz";
    const publishConfirmation = revisionParentId
      ? "Publish this revision now? This skips the second-reviewer step and archives the previous version. Confirm that you have checked every question, answer, and explanation."
      : "Publish this quiz now? This skips the second-reviewer step. Confirm that you have checked every question, answer, and explanation.";
    if (publishImmediately && !window.confirm(publishConfirmation)) return;

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const savedId = await saveAdminQuizDraft({
        id: savedQuizId,
        title: String(values.get("title") ?? ""),
        description: String(values.get("description") ?? ""),
        paperId: paperId || null,
        audienceUniversity: String(values.get("audience_university") ?? ""),
        audienceDepartment: String(values.get("audience_department") ?? "").trim(),
        audienceLevel: String(values.get("audience_level") ?? ""),
        questions: questions.map((question) => ({
          prompt: question.prompt,
          options: question.options,
          correct_index: question.correct_index,
          explanation: question.explanation,
          review_status: question.review_status,
          source_page: question.source_page ? Number(question.source_page) : null,
          source_note: question.source_note,
        })),
      });
      setSavedQuizId(savedId);
      setRevisionSaved(true);
      if (reviewingQuiz) setReviewChangesSaved(true);

      if (submitForReview) {
        await requestAdminQuizReview(savedId);
        await onRefresh();
        const isRevision = Boolean(revisionParentId);
        setSavedQuizId(null);
        setTitle("");
        setDescription("");
        setPaperId("");
        setAudienceUniversity("");
        setAudienceDepartment("");
        setAudienceLevel("");
        setRevisionParentId(null);
        setRevisionSaved(false);
        setReviewingQuiz(false);
        setReviewChangesSaved(false);
        setQuestions([emptyQuestion()]);
        form.reset();
        setNotice(
          isRevision
            ? "Revision submitted for review. The current published quiz stays available until a reviewer publishes the revision."
            : "Submitted for human review. A different reviewer must approve it before students can see it.",
        );
      } else if (publishImmediately) {
        await publishAdminQuiz(savedId);
        await onRefresh();
        const isRevision = Boolean(revisionParentId);
        setSavedQuizId(null);
        setTitle("");
        setDescription("");
        setPaperId("");
        setAudienceUniversity("");
        setAudienceDepartment("");
        setAudienceLevel("");
        setRevisionParentId(null);
        setRevisionSaved(false);
        setReviewingQuiz(false);
        setReviewChangesSaved(false);
        setQuestions([emptyQuestion()]);
        form.reset();
        setNotice(
          isRevision
            ? "Quiz revision published. The previous version was archived and its history preserved."
            : "Quiz published and available to students across departments and universities.",
        );
      } else {
        await onRefresh();
        setNotice(
          reviewingQuiz
            ? "Review edits saved. Only questions marked approved can be published."
            : revisionParentId
              ? "Revision draft saved. The current published quiz stays available until you publish this revision or a reviewer approves it."
              : "Draft saved. It will not be visible to students until you request publication.",
        );
      }
    } catch (saveError) {
      const serverMessage =
        saveError instanceof Error
          ? saveError.message
          : typeof saveError === "object" &&
              saveError !== null &&
              "message" in saveError &&
              typeof (saveError as { message: unknown }).message === "string"
            ? (saveError as { message: string }).message
            : null;
      setError(
        serverMessage ??
          (submitForReview
            ? "Could not save and submit this quiz for review."
            : publishImmediately
              ? "Could not publish this quiz. Check that every question has a correct answer."
              : "Could not save this quiz draft."),
      );
    } finally {
      setSaving(false);
    }
  };

  const requestReview = async (quizId: string) => {
    if (quizId === savedQuizId && revisionParentId && !revisionSaved) {
      setError("Save the revision changes before requesting review.");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await requestAdminQuizReview(quizId);
      await onRefresh();
      if (quizId === savedQuizId) {
        setSavedQuizId(null);
        setTitle("");
        setDescription("");
        setPaperId("");
        setAudienceUniversity("");
        setAudienceDepartment("");
        setAudienceLevel("");
        setRevisionParentId(null);
        setRevisionSaved(false);
        setReviewingQuiz(false);
        setReviewChangesSaved(false);
        setQuestions([emptyQuestion()]);
        formRef.current?.reset();
      }
      setNotice(
        revisionParentId
          ? "Revision submitted for human review. The current published quiz stays available until another reviewer approves this revision."
          : "Submitted for human review. The quiz remains unpublished until a different reviewer approves it.",
      );
    } catch (reviewError) {
      setError(
        reviewError instanceof Error ? reviewError.message : "Could not request quiz review.",
      );
    } finally {
      setSaving(false);
    }
  };

  const review = async (quizId: string, decision: "publish" | "needs_revision") => {
    if (decision === "publish" && !reviewChangesSaved) {
      setError("Save your per-question review decisions before publishing.");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await reviewAdminQuiz(quizId, decision);
      await onRefresh();
      if (quizId === savedQuizId) {
        setSavedQuizId(null);
        setReviewingQuiz(false);
        setReviewChangesSaved(false);
        setAudienceUniversity("");
        setAudienceDepartment("");
        setAudienceLevel("");
        setQuestions([emptyQuestion()]);
        formRef.current?.reset();
      }
      setNotice(
        decision === "publish"
          ? revisionParentId
            ? "Revision published. The previous quiz version is archived, and its attempt history is preserved."
            : "Approved questions are now available for practice and battles."
          : "Returned to the quiz creator for revision.",
      );
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Could not review this quiz.");
    } finally {
      setSaving(false);
    }
  };

  const editDraft = async (quizId: string, forReview = false, createRevision = false) => {
    setSaving(true);
    setError(null);
    try {
      const draftId = createRevision ? await createAdminQuizRevision(quizId) : quizId;
      if (createRevision && canEditAll) await takeOverAdminQuizDraft(draftId);
      if (createRevision) await onRefresh();
      const draft = await getAdminQuizDraft(draftId);
      setSavedQuizId(draft.id);
      setRevisionParentId(draft.replaces_quiz_id ?? null);
      setRevisionSaved(true);
      setReviewingQuiz(forReview);
      setReviewChangesSaved(!forReview);
      setTitle(draft.title);
      setDescription(draft.description);
      setPaperId(draft.paper_id ?? "");
      setAudienceUniversity(draft.audience_university ?? "");
      setAudienceDepartment(draft.audience_department ?? "");
      setAudienceLevel(draft.audience_level ?? "");
      setQuestions(
        draft.questions.map((question) => ({
          ...question,
          correct_index: question.correct_index,
          explanation: question.explanation,
          review_status: question.review_status,
          source_page: question.source_page ? String(question.source_page) : "",
        })),
      );
      setNotice(
        forReview
          ? "Review each question and answer key, and check any attached source. Save your decisions before publishing."
          : draft.replaces_quiz_id
            ? "Edit this revision, then publish it yourself or send it for a separate review. The current version stays live until the revision is published."
            : "Draft loaded for editing.",
      );
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load this quiz draft.");
    } finally {
      setSaving(false);
    }
  };

  const editQuiz = async (quiz: AdminQuizSet) => {
    const anotherCreator = quiz.created_by !== userId;
    if (anotherCreator && canEditAll && ["draft", "needs_revision"].includes(quiz.status)) {
      setSaving(true);
      setError(null);
      setNotice(null);
      try {
        await takeOverAdminQuizDraft(quiz.id);
        await onRefresh();
        await editDraft(quiz.id);
      } catch (takeoverError) {
        setError(
          takeoverError instanceof Error
            ? takeoverError.message
            : "Could not take over this quiz draft.",
        );
        setSaving(false);
      }
      return;
    }

    await editDraft(quiz.id, false, quiz.status === "published");
  };

  const archiveQuiz = async (quizId: string, quizTitle: string) => {
    const confirmed = window.confirm(
      `Delete “${quizTitle}” and its revisions from the quiz catalog? Attempts and battle history will be preserved.`,
    );
    if (!confirmed) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await archiveAdminQuizSet(quizId);
      await onRefresh();
      if (savedQuizId === quizId || revisionParentId === quizId) {
        setSavedQuizId(null);
        setTitle("");
        setDescription("");
        setPaperId("");
        setAudienceUniversity("");
        setAudienceDepartment("");
        setAudienceLevel("");
        setRevisionParentId(null);
        setRevisionSaved(false);
        setReviewingQuiz(false);
        setReviewChangesSaved(false);
        setQuestions([emptyQuestion()]);
        formRef.current?.reset();
      }
      setNotice("Quiz deleted from the catalog. Its attempts and battle history are preserved.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this quiz.");
    } finally {
      setSaving(false);
    }
  };

  const updateQuestion = (index: number, patch: Partial<DraftQuestion>) => {
    if (reviewingQuiz) setReviewChangesSaved(false);
    if (revisionParentId) setRevisionSaved(false);
    setQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question,
      ),
    );
  };

  const copyQuestionPrompt = async () => {
    try {
      await navigator.clipboard.writeText(adminQuestionPrompt);
      setPromptCopied(true);
      setNotice(
        "AI prompt copied. Attach the source PDF in your AI tool, then paste its JSON result below.",
      );
    } catch {
      setError("Could not access the clipboard. Open “View AI prompt” and copy the text manually.");
    }
  };

  const importAiQuestions = () => {
    setError(null);
    setNotice(null);
    try {
      const source = aiQuestionJson
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
      const parsed: unknown = JSON.parse(source);
      const candidates = Array.isArray(parsed)
        ? parsed
        : typeof parsed === "object" && parsed !== null && "questions" in parsed
          ? (parsed as { questions?: unknown }).questions
          : null;
      if (!Array.isArray(candidates) || candidates.length === 0) {
        throw new Error("Paste a JSON array of questions or an object with a questions array.");
      }

      const imported = candidates.map((candidate, index): DraftQuestion => {
        if (typeof candidate !== "object" || candidate === null) {
          throw new Error(`Question ${index + 1} is not a valid object.`);
        }
        const item = candidate as Record<string, unknown>;
        const prompt = typeof item.prompt === "string" ? item.prompt.trim() : "";
        const options = Array.isArray(item.options)
          ? item.options.map((option) => (typeof option === "string" ? option.trim() : ""))
          : [];
        const answer = item.correct_index ?? null;
        const page =
          item.source_page == null || item.source_page === "" ? null : Number(item.source_page);
        const explanation = typeof item.explanation === "string" ? item.explanation.trim() : "";
        const sourceNote = typeof item.source_note === "string" ? item.source_note.trim() : "";
        if (!prompt || prompt.length > 2000 || options.length < 2 || options.length > 6) {
          throw new Error(`Question ${index + 1} needs text and 2–6 answer options.`);
        }
        if (options.some((option) => !option || option.length > 500)) {
          throw new Error(`Question ${index + 1} has an empty or overlong answer option.`);
        }
        if (explanation.length > 2000 || sourceNote.length > 500) {
          throw new Error(`Question ${index + 1} has an overlong explanation or source note.`);
        }
        if (
          answer !== null &&
          (!Number.isInteger(answer) || Number(answer) < 0 || Number(answer) >= options.length)
        ) {
          throw new Error(`Question ${index + 1} has an invalid zero-based correct_index.`);
        }
        if (page !== null && (!Number.isInteger(page) || page < 1)) {
          throw new Error(`Question ${index + 1} has an invalid source_page.`);
        }

        return {
          prompt,
          options,
          correct_index: answer === null ? null : Number(answer),
          explanation,
          review_status: "pending",
          source_page: page === null ? "" : String(page),
          source_note: sourceNote,
        };
      });

      const hasBlankStarter =
        questions.length === 1 &&
        !questions[0].prompt.trim() &&
        questions[0].options.every((option) => !option.trim());
      const currentQuestionCount = hasBlankStarter ? 0 : questions.length;
      if (currentQuestionCount + imported.length > 500) {
        throw new Error("A quiz can contain at most 500 questions.");
      }
      setQuestions((current) => {
        const replaceBlankStarter =
          current.length === 1 &&
          !current[0].prompt.trim() &&
          current[0].options.every((option) => !option.trim());
        return replaceBlankStarter ? imported : [...current, ...imported];
      });
      if (revisionParentId) setRevisionSaved(false);
      setAiQuestionJson("");
      setNotice(
        `${imported.length} AI suggestions added as pending questions. Check each against the original before saving.`,
      );
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (importError) {
      setError(getErrorMessage(importError, "Could not import the AI question output."));
    }
  };

  const extractQuestions = async () => {
    if (!paperId || !selectedPaper) return;
    setExtracting(true);
    setExtractionProgress("Preparing the source paper…");
    setError(null);
    setNotice(null);
    try {
      const { questions: extracted, warning } = await extractAdminQuizQuestions(
        paperId,
        selectedPaper.file_path,
        setExtractionProgress,
      );
      if (!extracted.length) {
        if (warning) setError(warning);
        else
          setNotice("No clear questions were found. Add questions manually or try another source.");
        return;
      }
      if (questions.length + extracted.length > 500) {
        throw new Error(
          "Extraction would exceed the 500-question limit. Remove questions and retry.",
        );
      }
      if (revisionParentId) setRevisionSaved(false);
      setQuestions((current) => [
        ...current,
        ...extracted.map((question) => ({
          ...question,
          review_status: "pending" as const,
          source_page: question.source_page ? String(question.source_page) : "",
        })),
      ]);
      if (warning) {
        setError(warning);
        setNotice(`${extracted.length} suggestions added as pending questions.`);
      } else {
        setNotice(
          `${extracted.length} suggestions added as pending questions. Verify every prompt, option, answer, and explanation against the original paper.`,
        );
      }
    } catch (extractError) {
      setError(
        extractError instanceof Error ? extractError.message : "Could not extract questions.",
      );
    } finally {
      setExtracting(false);
      setExtractionProgress(null);
    }
  };

  return (
    <>
      <section className="admin-review-list">
        <div className="admin-section-heading">
          <div>
            <span className="eyebrow">
              {reviewingQuiz
                ? "Human question review"
                : revisionParentId
                  ? "Published quiz revision"
                  : canManage
                    ? "Quiz authoring"
                    : "Review queue"}
            </span>
            <h2>
              {reviewingQuiz
                ? "Review questions and attached sources"
                : revisionParentId
                  ? "Edit published quiz"
                  : canManage
                    ? "Create a question set"
                    : "Pending question sets"}
            </h2>
          </div>
          <span>
            {quizzes.length} {quizzes.length === 1 ? "quiz" : "quizzes"}
          </span>
        </div>
        {(canManage || (canReview && reviewingQuiz)) && (
          <p className="admin-quiz-guidance">
            A source paper is optional. Link one to review against an original PDF or use
            Groq&apos;s page extraction; otherwise create questions manually or paste AI-generated
            JSON. Saving alone leaves a draft. Use “Save and request review” for another reviewer,
            or use “Publish quiz” after confirming the question and answer key yourself.
            {revisionParentId && " Publishing this revision archives the previous version."}
          </p>
        )}
        {canManage && !reviewingQuiz && (
          <section className="admin-ai-toolkit" aria-labelledby="admin-ai-toolkit-title">
            <div className="admin-ai-toolkit-header">
              <div>
                <span className="eyebrow">AI-assisted authoring</span>
                <h3 id="admin-ai-toolkit-title">Create questions from a PDF</h3>
              </div>
              <Button type="button" variant="secondary" onClick={() => void copyQuestionPrompt()}>
                {promptCopied ? "Prompt copied" : "Copy AI prompt"}
              </Button>
            </div>
            <p>
              For Groq page extraction, upload a PDF under <strong>Past questions</strong> and
              select it below. Source papers are optional for manual quizzes and pasted AI JSON.
            </p>
            <details>
              <summary>View the reusable AI prompt</summary>
              <pre>{adminQuestionPrompt}</pre>
            </details>
            <details className="admin-ai-import">
              <summary>Paste AI JSON to fill the question fields</summary>
              <label htmlFor="admin-ai-question-json">AI-generated JSON</label>
              <textarea
                id="admin-ai-question-json"
                rows={6}
                value={aiQuestionJson}
                onChange={(event) => setAiQuestionJson(event.target.value)}
                placeholder='Paste a JSON object with a "questions" array.'
              />
              <Button
                type="button"
                variant="secondary"
                disabled={!aiQuestionJson.trim()}
                onClick={importAiQuestions}
              >
                Import as pending questions
              </Button>
            </details>
            {promptCopied && (
              <span className="sr-only" role="status">
                AI prompt copied to clipboard.
              </span>
            )}
          </section>
        )}
        {error && (
          <p className="app-feedback" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="app-notice" role="status">
            {notice}
          </p>
        )}
        {(canManage || (canReview && reviewingQuiz)) && (
          <form
            ref={formRef}
            className="admin-form"
            onChange={() => {
              if (revisionParentId) setRevisionSaved(false);
            }}
            onSubmit={(event) => void saveDraft(event)}
          >
            <label>
              <span>Quiz title</span>
              <input
                name="title"
                required
                maxLength={160}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. CSC 101 · 2024/25 revision"
              />
            </label>
            <label>
              <span>Description (optional)</span>
              <textarea
                name="description"
                maxLength={2000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={3}
              />
            </label>
            <fieldset className="quiz-audience-targeting">
              <legend>Audience labels</legend>
              <p className="field-note">
                These labels are informational only and never restrict who can view or take a quiz.
              </p>
              <div className="quiz-audience-fields">
                <label>
                  <span>University label</span>
                  <select
                    name="audience_university"
                    value={audienceUniversity}
                    onChange={(event) => setAudienceUniversity(event.target.value)}
                  >
                    <option value="">No university label</option>
                    {universities.map((university) => (
                      <option key={university.id} value={university.name}>
                        {university.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Department label (optional)</span>
                  <input
                    name="audience_department"
                    maxLength={120}
                    value={audienceDepartment}
                    onChange={(event) => setAudienceDepartment(event.target.value)}
                    placeholder="Department name"
                  />
                </label>
                <label>
                  <span>Year / level label (optional)</span>
                  <select
                    name="audience_level"
                    value={audienceLevel}
                    onChange={(event) => setAudienceLevel(event.target.value)}
                  >
                    <option value="">No year label</option>
                    {studyLevels.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </fieldset>
            <label>
              <span>Reference paper (optional)</span>
              <select
                value={paperId}
                disabled={Boolean(savedQuizId && paperId)}
                onChange={(event) => setPaperId(event.target.value)}
              >
                <option value="">No source paper</option>
                {papers.map((paper) => (
                  <option key={paper.id} value={paper.id}>
                    {paper.university} · {paper.course_code} · {paper.academic_session}
                  </option>
                ))}
              </select>
              <small className="field-note">
                Optional. You can add a paper later, but once linked it cannot be changed. A source
                enables the original viewer and Groq page extraction.
              </small>
            </label>
            {selectedPaper && (
              <div className="admin-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    setSourceToView({
                      path: selectedPaper.file_path,
                      title: `${selectedPaper.university} · ${selectedPaper.course_code} · ${selectedPaper.academic_session}`,
                    })
                  }
                >
                  View original paper
                </Button>
                {canManage && !reviewingQuiz && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={extracting}
                      onClick={() => void extractQuestions()}
                    >
                      {extracting
                        ? (extractionProgress ?? "Extracting suggestions…")
                        : "Extract questions (AI assist)"}
                    </Button>
                    <small className="field-note">
                      This sends rendered pages of the selected paper to Groq for extraction.
                      Suggestions remain pending until reviewed.
                    </small>
                  </>
                )}
              </div>
            )}
            {questions.map((question, questionIndex) => (
              <fieldset className="quiz-question-editor" key={questionIndex}>
                <legend>
                  Question {questionIndex + 1}
                  {reviewingQuiz ? ` · ${question.review_status}` : ""}
                </legend>
                {questions.length > 1 && (
                  <button
                    type="button"
                    className="quiz-remove-question"
                    onClick={() => {
                      if (reviewingQuiz) setReviewChangesSaved(false);
                      if (revisionParentId) setRevisionSaved(false);
                      setQuestions((current) =>
                        current.filter((_, index) => index !== questionIndex),
                      );
                    }}
                  >
                    Remove question
                  </button>
                )}
                <label>
                  <span>Question text</span>
                  <textarea
                    required
                    maxLength={2000}
                    value={question.prompt}
                    onChange={(event) =>
                      updateQuestion(questionIndex, { prompt: event.target.value })
                    }
                    rows={3}
                  />
                </label>
                <div className="quiz-answer-options">
                  {question.options.map((option, optionIndex) => (
                    <label key={optionIndex}>
                      <span>Option {String.fromCharCode(65 + optionIndex)}</span>
                      <span className="quiz-option-input">
                        <input
                          required
                          maxLength={500}
                          value={option}
                          onChange={(event) =>
                            updateQuestion(questionIndex, {
                              options: question.options.map((value, index) =>
                                index === optionIndex ? event.target.value : value,
                              ),
                            })
                          }
                        />
                        {question.options.length > 2 && (
                          <button
                            type="button"
                            aria-label={`Remove option ${String.fromCharCode(65 + optionIndex)}`}
                            onClick={() =>
                              updateQuestion(questionIndex, {
                                options: question.options.filter(
                                  (_, index) => index !== optionIndex,
                                ),
                                correct_index:
                                  question.correct_index === null
                                    ? null
                                    : question.correct_index === optionIndex
                                      ? 0
                                      : question.correct_index > optionIndex
                                        ? question.correct_index - 1
                                        : question.correct_index,
                              })
                            }
                          >
                            <Icon name="close" />
                          </button>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
                {question.options.length < 6 && (
                  <button
                    type="button"
                    className="quiz-add-option"
                    onClick={() =>
                      updateQuestion(questionIndex, { options: [...question.options, ""] })
                    }
                  >
                    Add answer option
                  </button>
                )}
                <div className="form-two">
                  <label>
                    <span>Correct answer</span>
                    <select
                      required={reviewingQuiz && question.review_status === "approved"}
                      value={question.correct_index ?? ""}
                      onChange={(event) =>
                        updateQuestion(questionIndex, {
                          correct_index: event.target.value ? Number(event.target.value) : null,
                        })
                      }
                    >
                      <option value="">Select correct answer</option>
                      {question.options.map((_, optionIndex) => (
                        <option key={optionIndex} value={optionIndex}>
                          Option {String.fromCharCode(65 + optionIndex)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Source page (optional)</span>
                    <input
                      type="number"
                      min="1"
                      value={question.source_page}
                      onChange={(event) =>
                        updateQuestion(questionIndex, { source_page: event.target.value })
                      }
                    />
                  </label>
                </div>
                <label>
                  <span>Explanation (optional)</span>
                  <textarea
                    maxLength={2000}
                    value={question.explanation}
                    onChange={(event) =>
                      updateQuestion(questionIndex, { explanation: event.target.value })
                    }
                    rows={2}
                  />
                </label>
                <label>
                  <span>Source note (optional)</span>
                  <input
                    value={question.source_note}
                    maxLength={500}
                    onChange={(event) =>
                      updateQuestion(questionIndex, { source_note: event.target.value })
                    }
                    placeholder="Reference to the original paper or marking guide"
                  />
                </label>
                {reviewingQuiz && (
                  <label>
                    <span>Question review decision</span>
                    <select
                      value={question.review_status}
                      onChange={(event) =>
                        updateQuestion(questionIndex, {
                          review_status: event.target.value as QuizQuestionReviewStatus,
                        })
                      }
                    >
                      <option value="pending">Pending review</option>
                      <option value="approved">Approve question</option>
                      <option value="rejected">Reject question</option>
                    </select>
                  </label>
                )}
              </fieldset>
            ))}
            <div className="admin-actions">
              <Button
                variant="secondary"
                disabled={saving || questions.length >= 500}
                onClick={() => {
                  if (reviewingQuiz) setReviewChangesSaved(false);
                  if (revisionParentId) setRevisionSaved(false);
                  setQuestions((current) => [...current, emptyQuestion()]);
                }}
              >
                Add question
              </Button>
              <Button type="submit" variant="secondary" disabled={saving}>
                {saving
                  ? "Saving…"
                  : reviewingQuiz
                    ? "Save review decisions"
                    : revisionParentId
                      ? "Save revision draft"
                      : savedQuizId
                        ? "Save draft changes"
                        : "Save quiz draft"}
              </Button>
              {canManage && !reviewingQuiz && (
                <>
                  <Button
                    type="submit"
                    variant="secondary"
                    name="submit_action"
                    value="request_review"
                    disabled={saving}
                  >
                    {saving ? "Submitting…" : "Save and request review"}
                  </Button>
                  <Button type="submit" name="submit_action" value="publish_quiz" disabled={saving}>
                    {saving ? "Publishing…" : "Publish quiz"}
                  </Button>
                </>
              )}
              {reviewingQuiz && savedQuizId && (
                <>
                  <Button
                    type="button"
                    disabled={saving || !reviewChangesSaved}
                    onClick={() => void review(savedQuizId, "publish")}
                  >
                    Publish quiz
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={saving}
                    onClick={() => void review(savedQuizId, "needs_revision")}
                  >
                    Return set for edits
                  </Button>
                </>
              )}
            </div>
          </form>
        )}

        <div className="admin-section-heading">
          <div>
            <span className="eyebrow">Review workflow</span>
            <h2>Quiz question sets</h2>
          </div>
        </div>
        {quizzes.length ? (
          quizzes.map((quiz) => (
            <article className="admin-contribution admin-quiz-row" key={quiz.id}>
              <div>
                <strong>{quiz.title}</strong>
                <small>
                  {quiz.paper_id
                    ? (papers.find((paper) => paper.id === quiz.paper_id)?.course_code ??
                      "Linked past paper")
                    : "No source paper"}{" "}
                  · {quiz.question_count} questions · Labels:{" "}
                  {[quiz.audience_university, quiz.audience_department, quiz.audience_level]
                    .filter(Boolean)
                    .join(" · ") || "No audience labels"}{" "}
                  · Created by {quiz.created_by ? quiz.creator_name : "Former member"}
                </small>
                {quiz.replaces_quiz_id && (
                  <small className="field-note">
                    Revision draft. The current version remains available until this revision is
                    published.
                  </small>
                )}
              </div>
              {quiz.paper_id && papers.some((paper) => paper.id === quiz.paper_id) && (
                <Button
                  variant="secondary"
                  disabled={saving}
                  onClick={() => {
                    const sourcePaper = papers.find((paper) => paper.id === quiz.paper_id);
                    if (sourcePaper) {
                      setSourceToView({
                        path: sourcePaper.file_path,
                        title: `${sourcePaper.university} · ${sourcePaper.course_code} · ${sourcePaper.academic_session}`,
                      });
                    }
                  }}
                >
                  View original
                </Button>
              )}
              <span
                className={`badge ${quiz.status === "published" ? "badge-green" : "badge-amber"}`}
              >
                {quiz.status.replace("_", " ")}
              </span>
              {(canManage || canEditAll) &&
                (quiz.created_by === userId || canEditAll) &&
                ["draft", "needs_revision"].includes(quiz.status) && (
                  <>
                    <Button
                      variant="secondary"
                      disabled={saving || quiz.id === savedQuizId}
                      onClick={() => void editQuiz(quiz)}
                    >
                      {quiz.replaces_quiz_id ? "Edit revision" : "Edit draft"}
                    </Button>
                    <Button
                      disabled={
                        saving ||
                        (quiz.id === savedQuizId &&
                          Boolean(quiz.replaces_quiz_id) &&
                          !revisionSaved)
                      }
                      onClick={() => void requestReview(quiz.id)}
                    >
                      {quiz.replaces_quiz_id ? "Request revision review" : "Request review"}
                    </Button>
                  </>
                )}
              {(canManage || canEditAll) &&
                (quiz.created_by === userId || canEditAll) &&
                quiz.status === "published" &&
                !quizzes.some(
                  (revision) =>
                    revision.replaces_quiz_id === quiz.id &&
                    ["draft", "needs_revision", "pending_review"].includes(revision.status),
                ) && (
                  <Button variant="secondary" disabled={saving} onClick={() => void editQuiz(quiz)}>
                    Edit quiz
                  </Button>
                )}
              {(canManage || canEditAll) && (quiz.created_by === userId || canEditAll) && (
                <Button
                  variant="secondary"
                  disabled={saving}
                  onClick={() => void archiveQuiz(quiz.id, quiz.title)}
                >
                  Delete quiz
                </Button>
              )}
              {canReview && quiz.created_by !== userId && quiz.status === "pending_review" && (
                <Button disabled={saving} onClick={() => void editDraft(quiz.id, true)}>
                  Review questions
                </Button>
              )}
            </article>
          ))
        ) : (
          <EmptyState
            title="No quiz sets yet"
            text="Create a question set with or without a source paper. Save and request review, or publish it yourself after checking every answer."
          />
        )}
      </section>
      {sourceToView && (
        <SourceDocumentDialog
          path={sourceToView.path}
          title={sourceToView.title}
          watermark="Rimbly moderator"
          onClose={() => setSourceToView(null)}
        />
      )}
    </>
  );
}

function PracticePage({
  courses,
  papers,
  quizzes,
  loading,
  university,
  onQuiz,
  onSelect,
  onNavigate,
}: {
  courses: Course[];
  papers: Paper[];
  quizzes: QuizSet[];
  loading: boolean;
  university: string | null;
  onQuiz: () => void;
  onSelect: (course: Course) => void;
  onNavigate: (route: Route) => void;
}) {
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [faculty, setFaculty] = useState("");
  const [department, setDepartment] = useState("");
  const [scope, setScope] = useState<"university" | "all">(university ? "university" : "all");
  const levels = Array.from(
    new Set(courses.map((course) => course.level).filter((value): value is string => !!value)),
  ).sort((a, b) => a.localeCompare(b));
  const faculties = Array.from(
    new Set(courses.map((course) => course.faculty).filter((value): value is string => !!value)),
  ).sort((a, b) => a.localeCompare(b));
  const departments = Array.from(
    new Set(courses.map((course) => course.department).filter((value): value is string => !!value)),
  ).sort((a, b) => a.localeCompare(b));
  const displayed = courses.filter((course) => {
    const matchesSearch =
      `${course.code} ${course.title} ${course.department ?? ""} ${course.university}`
        .toLowerCase()
        .includes(search.trim().toLowerCase());
    return (
      (scope === "all" ||
        normalizeCatalogLabel(course.university) === normalizeCatalogLabel(university)) &&
      matchesSearch &&
      (!level || course.level === level) &&
      (!faculty || course.faculty === faculty) &&
      (!department || course.department === department)
    );
  });
  const universityCourseCount = courses.filter(
    (course) => normalizeCatalogLabel(course.university) === normalizeCatalogLabel(university),
  ).length;
  const hasUniversityCourses = universityCourseCount > 0;
  const clearFilters = () => {
    setSearch("");
    setLevel("");
    setFaculty("");
    setDepartment("");
  };
  return (
    <>
      <PageHeader
        eyebrow="Past questions library"
        title="Find your next practice."
        text="Start with courses at your university, or switch to the full library."
        action={<Button onClick={onQuiz}>Take a published quiz</Button>}
      />
      <div className="segment course-scope-toggle" role="group" aria-label="Course library scope">
        <button
          type="button"
          className={scope === "university" ? "active" : ""}
          aria-pressed={scope === "university"}
          onClick={() => setScope("university")}
        >
          My university
        </button>
        <button
          type="button"
          className={scope === "all" ? "active" : ""}
          aria-pressed={scope === "all"}
          onClick={() => setScope("all")}
        >
          All universities
        </button>
      </div>
      <label className="search-field">
        <span aria-hidden="true">⌕</span>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search course code, title, department, or university"
        />
      </label>
      <CatalogFilterBar
        groupLabel="Filter courses"
        chipsLabel="Active course filters"
        levels={levels}
        faculties={faculties}
        departments={departments}
        level={level}
        faculty={faculty}
        department={department}
        search={search}
        onLevelChange={setLevel}
        onFacultyChange={setFaculty}
        onDepartmentChange={setDepartment}
        onSearchClear={() => setSearch("")}
        onClearAll={clearFilters}
      />
      <section>
        <div className="section-title">
          <div>
            <span>
              {displayed.length} {displayed.length === 1 ? "course" : "courses"}
            </span>
            <h2>Courses in the library</h2>
          </div>
        </div>
        {displayed.length ? (
          <div className="course-list">
            {displayed.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                paperCount={papers.filter((paper) => paper.course_id === course.id).length}
                hasReviewedQuiz={courseHasReviewedQuiz(course, papers, quizzes)}
                onClick={() => onSelect(course)}
              />
            ))}
          </div>
        ) : loading ? (
          <LoadingCards label="Loading courses in the practice library" />
        ) : (
          <EmptyState
            title={
              !courses.length
                ? "The library is empty"
                : scope === "university" && !hasUniversityCourses
                  ? "No courses at your university yet"
                  : "No matching courses"
            }
            text={
              !courses.length
                ? "You can be the one who adds the first course materials for your university."
                : scope === "university" && !hasUniversityCourses
                  ? "Explore courses from other universities while your local library grows."
                  : "Try a different search term or adjust your filters."
            }
            action={
              !courses.length
                ? "Contribute a paper"
                : scope === "university" && !hasUniversityCourses
                  ? "Browse all universities"
                  : "Clear filters"
            }
            onAction={() =>
              !courses.length
                ? onNavigate("contribute")
                : scope === "university" && !hasUniversityCourses
                  ? setScope("all")
                  : clearFilters()
            }
          />
        )}
        {!loading &&
          ((displayed.length > 0 && scope === "university" && universityCourseCount <= 3) ||
            (!displayed.length && scope === "university" && !hasUniversityCourses)) && (
            <ContributeCta onAction={() => onNavigate("contribute")} />
          )}
      </section>
    </>
  );
}

function BattlePage({
  userId,
  university,
  onActivityRefresh,
  onBillingRefresh,
}: {
  userId: string;
  university: string | null;
  onActivityRefresh: () => Promise<void>;
  onBillingRefresh: () => Promise<void>;
}) {
  const [quizzes, setQuizzes] = useState<QuizSet[]>([]);
  const [opponents, setOpponents] = useState<Awaited<ReturnType<typeof getBattleOpponents>>>([]);
  const [opponentsLoading, setOpponentsLoading] = useState(false);
  const [opponentsOpen, setOpponentsOpen] = useState(false);
  const [battles, setBattles] = useState<Battle[]>([]);
  const [battlesLoading, setBattlesLoading] = useState(true);
  const [universityBattleActivity, setUniversityBattleActivity] =
    useState<UniversityBattleActivity | null>(null);
  const [universityBattleActivityLoading, setUniversityBattleActivityLoading] = useState(true);
  const [universityBattleActivityError, setUniversityBattleActivityError] = useState<string | null>(
    null,
  );
  const [linkedInvite, setLinkedInvite] = useState<{
    battleId: string;
    invite: OpenBattleInvite;
  } | null>(null);
  const [linkedInviteLoading, setLinkedInviteLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [quizId, setQuizId] = useState("");
  const [activeBattleId, setActiveBattleId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const linkedChallengeId = new URLSearchParams(window.location.search).get("challenge");
  const previousBattlesRef = useRef<Battle[]>([]);
  const opponentSearchRef = useRef<HTMLInputElement | null>(null);
  const linkedInviteRequestedRef = useRef<string | null>(null);

  const refreshUniversityBattleActivity = async () => {
    try {
      setUniversityBattleActivity(await getUniversityBattleActivity());
      setUniversityBattleActivityError(null);
    } catch (activityError) {
      setUniversityBattleActivityError(
        activityError instanceof Error
          ? activityError.message
          : "Could not load university battle activity.",
      );
    } finally {
      setUniversityBattleActivityLoading(false);
    }
  };

  const refreshBattles = async () => {
    setBattles(await getBattles());
  };

  const refreshBattlesAfterAction = async (action: string) => {
    try {
      await refreshBattles();
    } catch (refreshError) {
      setError(
        `${action}, but the battle list could not refresh: ${refreshError instanceof Error ? refreshError.message : "unknown error"}`,
      );
    }
  };

  const refreshActivitySummary = async () => {
    try {
      await onActivityRefresh();
    } catch (refreshError) {
      setError(
        `Battle result saved, but your progress could not refresh: ${refreshError instanceof Error ? refreshError.message : "unknown error"}`,
      );
    }
  };

  const copyChallengeLink = async (
    battleId: string,
    openInvite = battles.find((battle) => battle.id === battleId)?.challenged_id === null,
  ) => {
    const inviteUrl = new URL(window.location.href);
    inviteUrl.searchParams.set("route", "battle");
    inviteUrl.searchParams.set("challenge", battleId);
    try {
      await navigator.clipboard.writeText(inviteUrl.toString());
      setError(null);
      setNotice(
        openInvite
          ? "Challenge link copied. Share it with an active student at your university; the invite expires in 7 days."
          : "Challenge link copied. Share it with the classmate you challenged.",
      );
    } catch (copyError) {
      setError(
        copyError instanceof Error
          ? `The challenge is ready, but the link could not be copied: ${copyError.message}`
          : "The challenge is ready, but this browser could not copy the link.",
      );
    }
  };

  useEffect(() => {
    if (!linkedChallengeId || !battles.length) return;
    document
      .getElementById(`battle-${linkedChallengeId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [battles.length, linkedChallengeId]);

  useEffect(() => {
    if (!linkedChallengeId || battlesLoading) return;
    if (battles.some((battle) => battle.id === linkedChallengeId)) {
      setLinkedInvite(null);
      return;
    }
    if (linkedInviteRequestedRef.current === linkedChallengeId) return;

    let active = true;
    linkedInviteRequestedRef.current = linkedChallengeId;
    setLinkedInviteLoading(true);
    void getOpenBattleChallenge(linkedChallengeId)
      .then((invite) => {
        if (active) setLinkedInvite({ battleId: linkedChallengeId, invite });
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load this battle invite.",
          );
        }
      })
      .finally(() => {
        if (active) setLinkedInviteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [battles, battlesLoading, linkedChallengeId]);

  useEffect(() => {
    let active = true;
    void Promise.all([getPublishedQuizSets(), getBattles()])
      .then(([nextQuizzes, nextBattles]) => {
        if (!active) return;
        setQuizzes(nextQuizzes);
        previousBattlesRef.current = nextBattles;
        setBattles(nextBattles);
      })
      .catch((loadError: unknown) => {
        if (active)
          setError(
            loadError instanceof Error ? loadError.message : "Could not load the battle arena.",
          );
      })
      .finally(() => {
        if (active) setBattlesLoading(false);
      });
    const interval = window.setInterval(() => {
      void getBattles()
        .then((result) => {
          if (!active) return;
          const newlyCompleted = result.some(
            (battle) =>
              battle.status === "completed" &&
              previousBattlesRef.current.some(
                (previous) => previous.id === battle.id && previous.status !== "completed",
              ),
          );
          previousBattlesRef.current = result;
          setBattles(result);
          if (newlyCompleted) {
            void refreshActivitySummary();
            void refreshUniversityBattleActivity();
          }
        })
        .catch((refreshError: unknown) => {
          if (active)
            setError(
              refreshError instanceof Error ? refreshError.message : "Could not refresh battles.",
            );
        });
    }, 15_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let active = true;
    setUniversityBattleActivityLoading(true);
    setUniversityBattleActivityError(null);
    void getUniversityBattleActivity()
      .then((activity) => {
        if (active) setUniversityBattleActivity(activity);
      })
      .catch((activityError: unknown) => {
        if (active) {
          setUniversityBattleActivityError(
            activityError instanceof Error
              ? activityError.message
              : "Could not load university battle activity.",
          );
        }
      })
      .finally(() => {
        if (active) setUniversityBattleActivityLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!opponentsOpen) return;
    let active = true;
    setOpponentsLoading(true);
    const timer = window.setTimeout(() => {
      void getBattleOpponents(search)
        .then((result) => {
          if (active) setOpponents(result);
        })
        .catch((searchError: unknown) => {
          if (active)
            setError(
              searchError instanceof Error ? searchError.message : "Could not find players.",
            );
        })
        .finally(() => {
          if (active) setOpponentsLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [opponentsOpen, search]);

  const respond = async (battleId: string, accept: boolean) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await respondToBattle(battleId, accept);
      setNotice(
        accept ? "Challenge accepted. You can start the shared quiz now." : "Challenge declined.",
      );
      await refreshBattlesAfterAction(accept ? "Challenge accepted" : "Challenge declined");
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : "Could not respond to challenge.",
      );
    } finally {
      setBusy(false);
    }
  };

  const challenge = async (opponentId: string) => {
    if (!quizId) {
      setError("Choose a published quiz for your challenge.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await createBattle(quizId, opponentId);
      await refreshBattlesAfterAction("Challenge sent");
      await onBillingRefresh();
      setNotice("Challenge sent. Your opponent will get the same questions when they accept.");
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : "Could not send this challenge.",
      );
    } finally {
      setBusy(false);
    }
  };

  const createOpenInvite = async () => {
    if (!quizId) {
      setError("Choose a published quiz for your challenge.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const battleId = await createOpenBattleChallenge(quizId);
      await refreshBattlesAfterAction("Invite created");
      await onBillingRefresh();
      await copyChallengeLink(battleId, true);
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : "Could not create this battle invite.",
      );
    } finally {
      setBusy(false);
    }
  };

  const acceptLinkedInvite = async () => {
    if (!linkedInvite || linkedInvite.invite.status !== "open") return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await acceptOpenBattleChallenge(linkedInvite.battleId);
      setLinkedInvite(null);
      await refreshBattlesAfterAction("Battle invite accepted");
      setNotice("Invite accepted. Start the shared quiz from your recent battles.");
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : "Could not accept this battle invite.",
      );
    } finally {
      setBusy(false);
    }
  };

  const rematch = async (battle: Battle) => {
    if (!battle.challenged_id) return;
    const opponentId =
      battle.challenger_id === userId ? battle.challenged_id : battle.challenger_id;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await createBattle(battle.quiz_id, opponentId);
      await refreshBattlesAfterAction("Rematch sent");
      await onBillingRefresh();
      setNotice(
        `Rematch requested with ${battle.challenger_id === userId ? battle.challenged_name : battle.challenger_name}.`,
      );
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not send this rematch.");
    } finally {
      setBusy(false);
    }
  };

  const startBattle = async (battleId: string) => {
    setBusy(true);
    setError(null);
    try {
      const nextQuestions = await getBattleQuestions(battleId);
      setQuestions(nextQuestions);
      setAnswers({});
      setActiveBattleId(battleId);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load battle questions.");
    } finally {
      setBusy(false);
    }
  };

  const submitAnswers = async () => {
    if (!activeBattleId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await submitBattle(activeBattleId, answers);
      setActiveBattleId(null);
      setQuestions([]);
      setNotice(
        result.status === "waiting_for_opponent"
          ? `Submitted ${result.correct_count}/${result.total_questions} correct. Waiting for your opponent.`
          : result.is_draw
            ? `Both players tied on correct answers and time. It’s a draw; you earned ${result.points_earned} ${result.points_earned === 1 ? "point" : "points"}.`
            : result.winner_id === userId
              ? `You won ${result.points_earned} points! Your current win streak is ${result.your_streak}.`
              : `Battle complete. You earned ${result.points_earned} ${result.points_earned === 1 ? "point" : "points"}. Check the results below.`,
      );
      await refreshBattlesAfterAction("Battle answers saved");
      await refreshActivitySummary();
      await refreshUniversityBattleActivity();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Could not submit battle answers.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (activeBattleId && questions.length) {
    return (
      <section className="battle-workspace">
        <PageHeader
          compact
          eyebrow={`${university || "University"} · one-on-one · same questions`}
          title="Battle in progress."
          text="More correct answers wins; equal scores are decided by faster time."
        />
        {questions.map((question, questionIndex) => (
          <article className="battle-question" key={question.id}>
            <h2>
              Question {questionIndex + 1} of {questions.length}: {question.prompt}
            </h2>
            <div className="answer-list">
              {question.options.map((option, index) => (
                <button
                  type="button"
                  key={`${question.id}-${index}`}
                  className={answers[question.id] === index ? "selected" : ""}
                  aria-pressed={answers[question.id] === index}
                  onClick={() => setAnswers((current) => ({ ...current, [question.id]: index }))}
                >
                  <i>{String.fromCharCode(65 + index)}</i>
                  <span>{option}</span>
                  <em>{answers[question.id] === index && <Icon name="check" />}</em>
                </button>
              ))}
            </div>
          </article>
        ))}
        <div className="battle-submit">
          <span>
            {Object.keys(answers).length} of {questions.length} answered
          </span>
          <Button
            disabled={busy || Object.keys(answers).length !== questions.length}
            onClick={() => void submitAnswers()}
          >
            {busy ? "Submitting…" : "Submit battle"}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className="battle-workspace">
      <PageHeader
        eyebrow="One-on-one battle arena"
        title="Challenge a classmate."
        text="Same reviewed quiz for both players. Earn 10 points per correct answer, plus 25 for a win or 8 for a draw. Correct answers decide the winner, then faster time."
      />
      {error && (
        <p className="app-feedback" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="app-notice" role="status">
          {notice}
        </p>
      )}
      <UniversityBattleActivityCard
        university={university}
        activity={universityBattleActivity}
        loading={universityBattleActivityLoading}
        error={universityBattleActivityError}
      />
      <section className="battle-create page-section">
        <section className="battle-challenge-panel card card-featured">
          <div>
            <span className="eyebrow">Start a battle</span>
            <h2>{university || "Complete your university profile to find players"}</h2>
            <p>Direct challenges wait for a response. Shareable invite links expire after 7 days.</p>
          </div>
          <div className="steps">
            {[
              [
                "01",
                "Pick a course",
                "Choose a published quiz below. Both players answer the same reviewed questions.",
              ],
              [
                "02",
                "Pick an opponent, or create a link",
                "Challenge a classmate who is around now, or create a link and share it anywhere.",
              ],
              [
                "03",
                "Send the challenge",
                "Your opponent plays the same questions when they accept. Correct answers win, then faster time.",
              ],
            ].map(([number, title, description]) => (
              <article key={number}>
                <span>{number}</span>
                <strong>{title}</strong>
                <p>{description}</p>
              </article>
            ))}
          </div>
          <label>
            <span>Shared quiz</span>
            <select value={quizId} onChange={(event) => setQuizId(event.target.value)}>
              <option value="">Choose a published quiz</option>
              {quizzes.map((quiz) => (
                <option key={quiz.id} value={quiz.id}>
                  {quiz.title} · {quiz.question_count} questions
                </option>
              ))}
            </select>
          </label>
          {!quizId && (
            <p className="field-note">
              Choose a published quiz above to enable direct challenges and invite links.
            </p>
          )}
        </section>
        <div className="battle-paths">
          <section className="battle-path-card card" aria-label="Challenge a student now">
            <div className="battle-path-head">
              <span className="eyebrow">Path one</span>
              <h3>Challenge someone now</h3>
              <p>Send a direct challenge to a classmate at your university.</p>
            </div>
            <details
              className="battle-opponent-disclosure"
              open={opponentsOpen}
              onToggle={(event) => setOpponentsOpen(event.currentTarget.open)}
            >
              <summary>
                <span>Find a classmate</span>
                <small>Browse classmates at your university</small>
              </summary>
              <label className="search-field">
                <span className="sr-only">Find a player at your university</span>
                <span aria-hidden="true">⌕</span>
                <input
                  ref={opponentSearchRef}
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Find a player at your university"
                />
              </label>
              {opponentsLoading ? (
                <p className="field-note" role="status">
                  Finding students at your university…
                </p>
              ) : opponents.length ? (
                <>
                  <p className="battle-opponent-list-label">
                    {search.trim()
                      ? "Matching students · active first"
                      : opponents[0].presence_state === "now"
                        ? "Active now"
                        : "Active today"}
                  </p>
                  <div className="battle-opponent-list">
                    {opponents.map((opponent) => {
                      const lastSeenOrActive = freshestActivityAt(opponent);
                      return (
                        <article key={opponent.user_id}>
                          <span className="avatar">
                            {(opponent.full_name || "S").slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <strong>{opponent.full_name || "Student"}</strong>
                            <small>
                              {lastSeenOrActive ? (
                                <span className="battle-opponent-presence">
                                  {opponent.presence_state === "now" && (
                                    <span className="live-dot" aria-hidden="true" />
                                  )}
                                  Active {formatLastActive(lastSeenOrActive)}
                                </span>
                              ) : (
                                opponent.university
                              )}
                            </small>
                          </div>
                          <Button
                            disabled={busy || !quizId}
                            onClick={() => void challenge(opponent.user_id)}
                          >
                            Challenge
                          </Button>
                        </article>
                      );
                    })}
                  </div>
                </>
              ) : search.trim() ? (
                <EmptyState
                  compact
                  title="No classmates match that name"
                  text="Check the spelling, or clear the search to see who is active at your university."
                />
              ) : (
                <EmptyState
                  compact
                  title="Nobody is around right now"
                  text="No classmates at your university have been active in the last day. Create a shareable link instead and challenge someone later."
                />
              )}
            </details>
          </section>
          <section className="battle-path-card card" aria-label="Create a battle link">
            <div className="battle-path-head">
              <span className="eyebrow">Path two</span>
              <h3>Create a link</h3>
              <p>Create a shareable invite link and send it anywhere.</p>
            </div>
            <div className="battle-open-invite-action">
              <Button
                variant="secondary"
                disabled={busy || !quizId}
                onClick={() => void createOpenInvite()}
              >
                Create shareable invite link
              </Button>
              <small>Anyone with the link at your university can accept the challenge.</small>
            </div>
          </section>
        </div>
      </section>
      {linkedInviteLoading && (
        <p className="field-note" role="status">
          Checking this battle invite…
        </p>
      )}
      {linkedInvite && (
        <section className="battle-linked-invite card card-featured page-section">
          <span className="eyebrow">University battle invite</span>
          <h2>
            {linkedInvite.invite.status === "open"
              ? "You’ve been challenged."
              : linkedInvite.invite.status === "owner"
                ? "This is your invite link."
                : linkedInvite.invite.status === "expired"
                  ? "This invite has expired."
                  : linkedInvite.invite.status === "claimed"
                    ? "This invite has already been claimed."
                    : "This invite is no longer available."}
          </h2>
          <p>
            {linkedInvite.invite.quiz_title} · {linkedInvite.invite.challenger_name} ·{" "}
            {linkedInvite.invite.university}
          </p>
          {linkedInvite.invite.status === "open" && (
            <Button disabled={busy} onClick={() => void acceptLinkedInvite()}>
              {busy ? "Accepting…" : "Accept and play"}
            </Button>
          )}
          {linkedInvite.invite.status === "owner" && (
            <Button
              variant="secondary"
              onClick={() => void copyChallengeLink(linkedInvite.battleId, true)}
            >
              Copy invite link
            </Button>
          )}
          {linkedInvite.invite.status === "expired" && (
            <small>Invite links can be accepted within 7 days of being created.</small>
          )}
        </section>
      )}
      <section className="battle-matches page-section">
        <div className="section-title">
          <div>
            <span>Your activity</span>
            <h2>Recent battles</h2>
          </div>
          <Button variant="secondary" disabled={busy} onClick={() => void refreshBattles()}>
            Refresh
          </Button>
        </div>
        {battlesLoading ? (
          <p className="field-note" role="status">
            Loading your recent battles…
          </p>
        ) : battles.length ? (
          battles.map((battle) => {
            const incoming = battle.challenged_id === userId && battle.status === "pending";
            const outgoing = battle.challenger_id === userId && battle.status === "pending";
            const otherName =
              battle.challenger_id === userId
                ? battle.challenged_name || "a classmate"
                : battle.challenger_name;
            const statusLabel = incoming
              ? "Your turn"
              : outgoing
                ? battle.challenged_id
                  ? "Waiting for response"
                  : "Open invite · 7 days"
                : battle.status === "active"
                  ? "In progress"
                  : battle.status === "completed"
                    ? "Completed"
                    : battle.status === "expired"
                      ? "Expired"
                      : battle.status === "declined"
                        ? "Declined"
                        : "Cancelled";
            return (
              <article
                className={`battle-match-row ${battle.id === linkedChallengeId ? "battle-invite-target" : ""} ${battle.status === "completed" && battle.winner_id === userId ? "battle-won" : ""}`}
                id={`battle-${battle.id}`}
                key={battle.id}
              >
                <div>
                  <strong>{battle.quiz_title}</strong>
                  <small>
                    {incoming ? `${otherName} challenged you` : `Challenge with ${otherName}`}
                    {" · "}
                    {new Date(battle.created_at).toLocaleDateString()}
                  </small>
                </div>
                <span
                  className={`badge ${battle.status === "completed" ? "badge-purple" : battle.status === "expired" || battle.status === "cancelled" ? "badge-red" : "badge-amber"}`}
                  aria-label={`Battle status: ${statusLabel}`}
                >
                  {statusLabel}
                </span>
                {incoming && (
                  <>
                    <Button
                      disabled={busy}
                      ariaLabel={`Accept challenge from ${otherName}`}
                      onClick={() => void respond(battle.id, true)}
                    >
                      Accept
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      ariaLabel={`Decline challenge from ${otherName}`}
                      onClick={() => void respond(battle.id, false)}
                    >
                      Decline
                    </Button>
                  </>
                )}
                {outgoing && (
                  <>
                    <Button
                      variant="secondary"
                      ariaLabel={
                        battle.challenged_id
                          ? `Copy invite link for ${otherName}`
                          : "Copy university battle invite link"
                      }
                      onClick={() => void copyChallengeLink(battle.id)}
                    >
                      Copy invite link
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setError(null);
                        try {
                          await cancelBattle(battle.id);
                          await refreshBattlesAfterAction("Challenge cancelled");
                        } catch (cancelError) {
                          setError(
                            cancelError instanceof Error
                              ? cancelError.message
                              : "Could not cancel this challenge.",
                          );
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Cancel
                    </Button>
                  </>
                )}
                {battle.status === "active" && !battle.your_submission && (
                  <Button
                    disabled={busy}
                    ariaLabel={`Play battle with ${otherName}`}
                    onClick={() => void startBattle(battle.id)}
                  >
                    Play
                  </Button>
                )}
                {battle.status === "active" && battle.your_submission && (
                  <small>
                    {battle.opponent_submission
                      ? "Your opponent has submitted · waiting for results"
                      : "You’ve submitted · waiting for your opponent"}
                  </small>
                )}
                {battle.status === "active" &&
                  !battle.your_submission &&
                  battle.opponent_submission && (
                    <small>Your opponent has submitted · it’s your turn</small>
                  )}
                {battle.status === "completed" && (
                  <>
                    <div className="battle-match-result">
                      <strong>
                        {battle.is_draw
                          ? "Draw"
                          : battle.winner_id === userId
                            ? "Victory"
                            : "Defeat"}
                      </strong>
                      {battle.winner_id === userId && (
                        <span className="battle-victory-check" aria-label="Victory">
                          <Icon name="check" />
                        </span>
                      )}
                      <small>
                        You {battle.your_correct_count ?? 0} correct in{" "}
                        {(battle.your_duration_seconds ?? 0).toFixed(2)}s{" · "}
                        opponent {battle.opponent_correct_count ?? 0} correct in{" "}
                        {(battle.opponent_duration_seconds ?? 0).toFixed(2)}s
                      </small>
                    </div>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      ariaLabel={`Rematch ${otherName} in ${battle.quiz_title}`}
                      onClick={() => void rematch(battle)}
                    >
                      Rematch
                    </Button>
                  </>
                )}
              </article>
            );
          })
        ) : (
          <EmptyState
            compact
            title="Be the first to start a battle"
            text="Start a direct challenge or create a shareable university invite link for someone to accept later."
            action="Find a classmate"
            onAction={() => {
              setOpponentsOpen(true);
              window.setTimeout(() => opponentSearchRef.current?.focus(), 0);
            }}
          />
        )}
      </section>
    </div>
  );
}

function PaperRow({
  paper,
  course,
  onClick,
}: {
  paper: Paper;
  course: Course;
  onClick: () => void;
}) {
  return (
    <button className="paper-row" onClick={onClick}>
      <span className="file-tile">
        <Icon name="file" />
      </span>
      <span className="paper-row-copy">
        <span className="paper-row-course">
          {course.code} · {course.title}
        </span>
        <strong className="paper-row-session">
          {paper.academic_session || (paper.exam_year ? `${paper.exam_year} Exam` : "Past paper")}
        </strong>
        <span className="paper-row-meta">
          {paper.semester && <span>{paper.semester}</span>}
          {paper.exam_year && <span>{paper.exam_year} exam</span>}
          {course.level && <span>{course.level}</span>}
          {course.department && <span>{course.department}</span>}
          <span className={paper.is_verified ? "verified" : "unverified"}>
            {paper.is_verified ? "Verified" : "Not verified"}
          </span>
        </span>
      </span>
      <span className="paper-row-action">
        View past paper
        <Icon name="chevron-right" />
      </span>
    </button>
  );
}

function PaperPage({
  paper,
  course,
  quizStatus,
  quizBusy,
  watermark,
  onQuiz,
  onBattle,
  onUnlock,
  onBackToCourse,
  onAccessResult,
}: {
  paper: Paper;
  course: Course;
  quizStatus: PaperQuizAvailability["status"];
  quizBusy: boolean;
  watermark: string;
  onQuiz: () => void;
  onBattle: () => void;
  onUnlock: () => void;
  onBackToCourse: () => void;
  onAccessResult: (result: LibraryDocumentAccessResult) => void;
}) {
  const [access, setAccess] = useState<"checking" | "allowed" | "paywall" | "error">("checking");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setAccess("checking");
    setPreviewUrl(null);
    setPreviewError(null);
    void requestPastPaperAccess(paper.id)
      .then(async (result) => {
        if (!active) return;
        onAccessResult(result);
        if (!result.allowed) {
          setAccess("paywall");
          return;
        }
        const url = await getPastPaperReaderUrl(paper.id);
        if (active) {
          setPreviewUrl(url);
          setAccess("allowed");
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setPreviewError(
            loadError instanceof Error ? loadError.message : "Could not read the original paper.",
          );
          setAccess("error");
        }
      });
    return () => {
      active = false;
    };
  }, [onAccessResult, paper.id, paper.file_path]);

  return (
    <>
      <div className="paper-meta-head">
        <div>
          <span className="badge badge-purple">
            {course.university} · {course.code}
          </span>
          <h1>{paper.academic_session || "Past paper"}</h1>
          <p>
            {course.title} · Department: {course.department || "Not specified"} · Level:{" "}
            {course.level || "Not specified"}
          </p>
        </div>
      </div>
      <section className="metadata-card">
        <h3>Document details</h3>
        <dl>
          <div>
            <dt>University</dt>
            <dd>{course.university}</dd>
          </div>
          <div>
            <dt>Department</dt>
            <dd>{course.department || "Not specified"}</dd>
          </div>
          <div>
            <dt>Course</dt>
            <dd>
              {course.code} · {course.title}
            </dd>
          </div>
          <div>
            <dt>Level</dt>
            <dd>{course.level || "Not specified"}</dd>
          </div>
          <div>
            <dt>Academic session</dt>
            <dd>{paper.academic_session || "Not specified"}</dd>
          </div>
          <div>
            <dt>Exam year</dt>
            <dd>{paper.exam_year ?? "Not specified"}</dd>
          </div>
          <div>
            <dt>Semester</dt>
            <dd>{paper.semester || course.semester || "Not specified"}</dd>
          </div>
          <div>
            <dt>Pages</dt>
            <dd>{paper.page_count ?? "Not specified"}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{paper.is_verified ? "Verified source paper" : "Published source paper"}</dd>
          </div>
          <div>
            <dt>Question set</dt>
            <dd>
              {quizStatus === "ready"
                ? "Reviewed questions available"
                : quizStatus === "missing"
                  ? "Original paper only · no reviewed quiz yet"
                  : quizStatus === "error"
                    ? "Could not check for reviewed questions"
                    : "Checking for reviewed questions…"}
            </dd>
          </div>
        </dl>
      </section>
      <section className="past-paper-reader" aria-label="Original past paper">
        <div>
          <span className="eyebrow">Original source</span>
          <h2>Read the past paper</h2>
          <p>Unchanged source document. Quiz questions are entered and reviewed separately.</p>
        </div>
        {access === "allowed" && previewUrl ? (
          /\.pdf(?:$|[?#])/i.test(paper.file_path) ? (
            <PdfDocumentViewer
              documentId={paper.id}
              src={previewUrl}
              title={`Original ${course.code} past paper`}
              watermark={watermark}
            />
          ) : (
            <ProtectedDocumentSurface
              src={previewUrl}
              title={`Original ${course.code} past paper`}
              isPdf={false}
              watermark={watermark}
            />
          )
        ) : access === "paywall" ? (
          <section
            className="library-paywall"
            role="alert"
            aria-labelledby="past-paper-paywall-title"
          >
            <span className="badge badge-purple">Free allowance complete</span>
            <h2 id="past-paper-paywall-title">You’ve used all 5 free paper unlocks</h2>
            <p>
              Keep your study momentum going. Pro opens every available past-paper session for this
              course, with no automatic renewal.
            </p>
            <ul>
              <li>Access every published past paper</li>
              <li>Keep reading progress across your study sessions</li>
              <li>Choose the plan length that fits your exam schedule</li>
            </ul>
            <div className="library-paywall-actions">
              <Button onClick={onUnlock}>See Pro options</Button>
              <Button variant="secondary" onClick={onBackToCourse}>
                Maybe later
              </Button>
            </div>
          </section>
        ) : (
          <p
            className={previewError ? "reader-error" : "reader-loading"}
            role={previewError ? "alert" : "status"}
          >
            {previewError || "Checking past-paper access…"}
          </p>
        )}
      </section>
      <div className="paper-cta">
        <div>
          <h3>Ready to practise?</h3>
          <p>
            Take the reviewed quiz when available, or create a shareable university battle invite.
          </p>
        </div>
        <Button
          disabled={
            quizBusy ||
            quizStatus === "loading" ||
            quizStatus === "missing" ||
            quizStatus === "error"
          }
          onClick={onQuiz}
        >
          {quizBusy || quizStatus === "loading"
            ? "Checking quiz…"
            : quizStatus === "ready"
              ? "Take quiz"
              : quizStatus === "missing"
                ? "Quiz not ready yet"
                : quizStatus === "error"
                  ? "Quiz check failed"
                  : "Retry quiz check"}
        </Button>
        <Button variant="secondary" onClick={onBattle}>
          Challenge in Battle
        </Button>
      </div>
    </>
  );
}

function SourceDocumentDialog({
  path,
  title,
  watermark,
  onClose,
  onUnlock,
  onAccessResult,
}: {
  path: string;
  title: string;
  watermark: string;
  onClose: () => void;
  onUnlock?: () => void;
  onAccessResult?: (result: LibraryDocumentAccessResult) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paywall, setPaywall] = useState(false);
  useEffect(() => {
    let active = true;
    setSrc(null);
    setError(null);
    setPaywall(false);
    void (async () => {
      try {
        const paperId = await getPastPaperIdByPath(path);
        let url: string;
        if (paperId) {
          const access = await requestPastPaperAccess(paperId);
          if (!active) return;
          onAccessResult?.(access);
          if (!access.allowed) {
            setPaywall(true);
            return;
          }
          url = await getPastPaperReaderUrl(paperId);
        } else {
          url = await getPaperReaderUrl(path);
        }
        if (active) setSrc(url);
      } catch (loadError) {
        if (active)
          setError(
            loadError instanceof Error ? loadError.message : "Could not open the original source.",
          );
      }
    })();
    return () => {
      active = false;
    };
  }, [onAccessResult, path]);

  return (
    <div className="source-dialog-backdrop" role="presentation" onClick={onClose}>
      <section
        className="source-document-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <header>
          <strong>{title}</strong>
          <button type="button" onClick={onClose} aria-label="Close source viewer">
           <Icon name="close" />
          </button>
        </header>
        {src ? (
          <ProtectedDocumentSurface
            src={src}
            title={title}
            isPdf={/\.pdf(?:$|[?#])/i.test(path)}
            watermark={watermark}
          />
        ) : paywall ? (
          <section className="library-paywall" role="alert" aria-labelledby="source-paywall-title">
            <span className="badge badge-purple">Free allowance complete</span>
            <h2 id="source-paywall-title">Unlock this past-paper source</h2>
            <p>Your free past-paper unlocks are used. Pro opens every available paper.</p>
            <div className="library-paywall-actions">
              {onUnlock && <Button onClick={onUnlock}>See Pro options</Button>}
              <Button variant="secondary" onClick={onClose}>
                Maybe later
              </Button>
            </div>
          </section>
        ) : (
          <p
            className={error ? "reader-error" : "reader-loading"}
            role={error ? "alert" : "status"}
          >
            {error || "Loading the source document…"}
          </p>
        )}
      </section>
    </div>
  );
}

function PdfDocumentViewer({
  documentId,
  src,
  title,
  watermark,
}: {
  documentId: string;
  title: string;
  src: string;
  watermark: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfRef = useRef<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const [pdfModule, workerModule] = await Promise.all([
          import("pdfjs-dist"),
          import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
        ]);
        pdfModule.GlobalWorkerOptions.workerSrc = workerModule.default;
        const pdf = await pdfModule.getDocument({ url: src }).promise;
        if (!active) return;
        pdfRef.current = pdf;
        setPageCount(pdf.numPages);
        const progress = await getPastPaperProgress(documentId);
        if (active) setPage(Math.min(Math.max(progress.last_page, 1), pdf.numPages));
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load this PDF.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [documentId, src]);

  useEffect(() => {
    if (!pdfRef.current || !canvasRef.current || loading) return;
    let active = true;
    void (async () => {
      try {
        const pdfPage = await pdfRef.current!.getPage(page);
        if (!active) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) return;
        const containerWidth = canvas.parentElement?.getBoundingClientRect().width ?? 800;
        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const scale = Math.max(0.5, Math.min(2.5, (containerWidth - 32) / baseViewport.width));
        const viewport = pdfPage.getViewport({ scale });
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        await pdfPage.render({
          canvas,
          canvasContext: context,
          viewport,
        }).promise;
      } catch (renderError) {
        if (active) {
          setError(
            renderError instanceof Error ? renderError.message : "Could not render this page.",
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [page, pageCount, loading]);

  useEffect(() => {
    if (loading || pageCount < 1) return;
    let active = true;
    setProgressError(null);
    const timeout = window.setTimeout(() => {
      void savePastPaperProgress(documentId, page, pageCount).catch((saveError: unknown) => {
        if (active) {
          setProgressError(
            saveError instanceof Error ? saveError.message : "Could not save reading progress.",
          );
        }
      });
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [documentId, page, pageCount, loading]);

  useEffect(() => {
    const preventProtectedKeys = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && ["p", "s"].includes(event.key.toLowerCase())) {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", preventProtectedKeys);
    return () => window.removeEventListener("keydown", preventProtectedKeys);
  }, []);

  const progress = pageCount ? Math.round((page / pageCount) * 100) : 0;

  return (
    <section
      className="library-pdf-viewer protected-document"
      aria-label={title}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="viewer-toolbar" aria-label="PDF viewer controls">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          aria-label="Previous page"
        >
          <Icon name="chevron-left" />
        </button>
        <span>
          Page {page} of {pageCount}
        </span>
        <button
          type="button"
          disabled={page >= pageCount || loading}
          onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
          aria-label="Next page"
        >
          <Icon name="chevron-right" />
        </button>
        <i />
        <strong>{progress}% read</strong>
      </div>
      <div className="library-pdf-progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      {progressError && (
        <p className="reader-error" role="alert">
          Could not save reading progress: {progressError}
        </p>
      )}
      {error ? (
        <p className="reader-error" role="alert">
          {error}
        </p>
      ) : loading ? (
        <p className="reader-loading" role="status">
          Rendering protected PDF…
        </p>
      ) : (
        <div className="library-pdf-canvas-wrap">
          <canvas ref={canvasRef} aria-label={`Page ${page} of ${title}`} />
          <div className="document-watermark" aria-hidden="true">
            {Array.from({ length: 9 }, (_, index) => (
              <span key={index}>{watermark} · RIMBLY</span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function ProtectedDocumentSurface({
  src,
  title,
  isPdf,
  watermark,
}: {
  src: string;
  title: string;
  isPdf: boolean;
  watermark: string;
}) {
  return (
    <div className="protected-document">
      {isPdf ? <iframe src={src} title={title} /> : <img src={src} alt={title} />}
      <div className="document-watermark" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <span key={index}>{watermark} · RIMBLY</span>
        ))}
      </div>
    </div>
  );
}

function QuizPage({
  questions,
  quizTitle,
  university,
  answers,
  busy,
  mode = "practice",
  speedSecondsLeft = null,
  setAnswer,
  onSubmit,
}: {
  questions: PublicQuestion[];
  quizTitle: string;
  university: string;
  answers: Record<string, number>;
  busy: boolean;
  mode?: "practice" | "speed";
  speedSecondsLeft?: number | null;
  setAnswer: (questionId: string, index: number) => void;
  onSubmit: () => void;
}) {
  const [index, setIndex] = useState(0);
  const question = questions[index];
  const options = Array.isArray(question.options) ? question.options : [];
  const answered = Object.keys(answers).length;
  const isSpeed = mode === "speed";
  const clockLabel =
    speedSecondsLeft === null
      ? "15:00"
      : `${Math.floor(speedSecondsLeft / 60)}:${String(speedSecondsLeft % 60).padStart(2, "0")}`;
  const clockUrgent = isSpeed && speedSecondsLeft !== null && speedSecondsLeft <= 60;
  const firstUnansweredIndex = questions.findIndex((item) => answers[item.id] === undefined);
  const progressPercent = ((index + 1) / questions.length) * 100;
  // Moving to another question must restart at the top. Without this, the
  // scroll position from a long answer list carries over and the next
  // question's heading starts hidden beneath the sticky app top bar.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [index]);
  return (
    <div className="focus-page">
      <header>
        <div className="quiz-session-context">
          <strong>{quizTitle}</strong>
          <small>{university}</small>
        </div>
        <div className="quiz-progress-meta">
          <span>
            Question {index + 1} of {questions.length}
          </span>
          {isSpeed && (
            <span
              className={clockUrgent ? "speed-clock urgent" : "speed-clock"}
              role="timer"
              aria-label="Time left in this Speed Run"
            >
              {clockLabel}
            </span>
          )}
          <div
            className="progress"
            role="progressbar"
            aria-label="Quiz question progress"
            aria-valuemin={1}
            aria-valuemax={questions.length}
            aria-valuenow={index + 1}
          >
            <span style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => {
            if (!answered || window.confirm("Exit this quiz? Your answers will not be saved.")) {
              window.history.back();
            }
          }}
        >
          Exit
        </button>
      </header>
      <nav className="quiz-question-nav" aria-label="Jump to question">
        {questions.map((item, questionIndex) => (
          <button
            type="button"
            key={item.id}
            className={`${questionIndex === index ? "current" : ""} ${answers[item.id] !== undefined ? "answered" : ""}`}
            aria-label={`Question ${questionIndex + 1}${answers[item.id] !== undefined ? ", answered" : ", unanswered"}`}
            aria-current={questionIndex === index ? "step" : undefined}
            onClick={() => setIndex(questionIndex)}
          >
            {questionIndex + 1}
          </button>
        ))}
      </nav>
      <main className="question-wrap">
        <h1>{question.prompt}</h1>
        <div className="answer-list">
          {options.map((option, choice) => (
            <button
              type="button"
              key={`${question.id}-${choice}`}
              className={answers[question.id] === choice ? "selected" : ""}
              aria-pressed={answers[question.id] === choice}
              onClick={() => setAnswer(question.id, choice)}
            >
              <i>{String.fromCharCode(65 + choice)}</i>
              <span>{option}</span>
              <em>{answers[question.id] === choice && <Icon name="check" />}</em>
            </button>
          ))}
        </div>
      </main>
      <footer>
        <span>
          {answered} of {questions.length} answered
        </span>
        <div>
          {isSpeed && (
            <Button variant="secondary" disabled={answered === 0 || busy} onClick={onSubmit}>
              Finish now
            </Button>
          )}
          {index > 0 && (
            <Button variant="secondary" onClick={() => setIndex(index - 1)}>
              Previous
            </Button>
          )}
          {index < questions.length - 1 ? (
            <Button onClick={() => setIndex(index + 1)}>Next</Button>
          ) : (
            <Button
              disabled={(isSpeed ? answered === 0 : answered !== questions.length) || busy}
              onClick={onSubmit}
            >
              {busy ? "Saving…" : isSpeed ? "Finish run" : "Submit answers"}
            </Button>
          )}
        </div>
      </footer>
      {answered < questions.length && (
        <div className="quiz-unanswered-note" role="status">
          <span>
            {questions.length - answered}{" "}
            {questions.length - answered === 1 ? "question" : "questions"} left unanswered.{" "}
            {isSpeed
              ? "Unanswered questions count as missed when the clock runs out."
              : "Answer every question to unlock submit."}
          </span>
          {firstUnansweredIndex >= 0 && firstUnansweredIndex !== index && (
            <button
              type="button"
              className="quiz-unanswered-jump"
              onClick={() => setIndex(firstUnansweredIndex)}
            >
              Go to question {firstUnansweredIndex + 1}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ResultsPage({
  attempt,
  paper,
  isPro,
  isAdmin,
  freePapersUsed,
  freePaperLimit,
  review,
  reviewLoading,
  reviewError,
  onRetry,
  onBrowse,
  onHistory,
  onReadPastPapers,
  onAmbassador,
  onMistakes,
}: {
  attempt: QuizAttempt;
  paper?: Paper;
  isPro: boolean;
  isAdmin: boolean;
  freePapersUsed: number;
  freePaperLimit: number;
  review: QuizAttemptReviewItem[];
  reviewLoading: boolean;
  reviewError: string | null;
  onRetry: () => void;
  onBrowse: () => void;
  onHistory: () => void;
  onReadPastPapers: () => void;
  onAmbassador: () => void;
  onMistakes: () => void;
}) {
  const missedInThisAttempt = review.filter(
    (item) => item.selected_index !== item.correct_index,
  ).length;
  const nextStep =
    attempt.score_percent >= 80
      ? "Great accuracy. Try another quiz in this course to check that you can repeat the result."
      : attempt.score_percent >= 60
        ? "Good foundation. Review the questions below, then retry to improve your score."
        : "Take it one question at a time. Review the answers below, then practise this quiz again.";
  const improvement =
    attempt.previous_score_percent === undefined
      ? null
      : attempt.score_percent - attempt.previous_score_percent;

  return (
    <>
      <div className={`result-hero ${attempt.score_percent === 100 ? "perfect-score" : ""}`}>
        {attempt.score_percent === 100 && (
          <div className="score-celebration" aria-hidden="true">
            <Icon name="sparkle" />
            <Icon name="sparkle" />
            <Icon name="sparkle" />
            <Icon name="sparkle" />
          </div>
        )}
        <span className="result-complete-mark" aria-hidden="true">
          <Icon name="check" />
        </span>
        <span className="badge badge-green">
          {attempt.score_percent === 100 ? "Perfect score · Quiz saved" : "Quiz saved"}
        </span>
        <h1>{attempt.score_percent}%</h1>
        <p>
          {attempt.correct_count} correct out of {attempt.total_questions}
          {attempt.quiz_title
            ? ` · ${attempt.quiz_title}`
            : paper
              ? ` · ${paper.academic_session}`
              : ""}
        </p>
        <div className="xp-pill">
          {Math.round(attempt.duration_seconds / 60)} min · recorded{" "}
          {formatLagosDateTime(attempt.created_at)}
        </div>
        {attempt.points_earned !== undefined && (
          <div className="xp-pill">
            {attempt.points_earned} points earned · 10 per correct answer
          </div>
        )}
        {improvement !== null && (
          <p className="score-comparison" role="status">
            {improvement > 0
              ? `You beat your last score by ${improvement} percentage points.`
              : improvement === 0
                ? "You matched your last score. Keep building on it."
                : `Your last score was ${attempt.previous_score_percent}%. Keep practising to turn missed questions into progress.`}
          </p>
        )}
      </div>
      <div className="result-actions">
        <Button onClick={onRetry}>Retry this quiz</Button>
        <Button variant="secondary" onClick={onBrowse}>
          Choose another quiz
        </Button>
        <Button variant="secondary" onClick={onHistory}>
          View quiz history
        </Button>
        {missedInThisAttempt > 0 && (
          <Button variant="secondary" onClick={onMistakes}>
            Review your mistakes ({missedInThisAttempt} from this quiz)
          </Button>
        )}
      </div>
      <section className="quiz-next-step">
        <span className="eyebrow">Your next step</span>
        <p>{nextStep}</p>
      </section>
      {attempt.score_percent >= 80 && paper && (
        <section
          className="quiz-library-nudge"
          aria-label="Continue your progress with past papers"
        >
          <div>
            <span className="eyebrow">Keep your momentum</span>
            <h2>You’re ready to take on a real past paper.</h2>
            <p>
              You’ve built a strong foundation. Apply it to past exam sessions for this course.
              {isAdmin
                ? " Your admin access includes every available paper."
                : isPro
                  ? " Your Pro access includes every available paper."
                  : ` ${Math.max(0, freePaperLimit - freePapersUsed)} free paper unlocks remaining.`}
            </p>
          </div>
          <Button onClick={onReadPastPapers}>Explore past papers</Button>
        </section>
      )}
      <section className="quiz-ambassador-prompt">
        <div>
          <span className="eyebrow">Help your course mates</span>
          <h2>Earn ₦250 when a new student completes their first quiz.</h2>
        </div>
        <Button variant="secondary" onClick={onAmbassador}>
          Explore the Ambassador Program
        </Button>
      </section>
      <section className="quiz-review">
        <div className="section-title">
          <div>
            <span>Learn from every attempt</span>
            <h2>Answer review</h2>
          </div>
        </div>
        {reviewLoading ? (
          <p className="field-note" role="status">
            Loading your answer review…
          </p>
        ) : reviewError ? (
          <p className="app-feedback" role="alert">
            Answer review is unavailable: {reviewError}
          </p>
        ) : review.length ? (
          <div className="quiz-review-list">
            {review.map((item, reviewIndex) => {
              const isCorrect = item.selected_index === item.correct_index;
              return (
                <article
                  className={`quiz-review-item ${isCorrect ? "correct" : "incorrect"}`}
                  key={item.id}
                >
                  <div className="quiz-review-heading">
                    <span>Question {reviewIndex + 1}</span>
                    <strong>{isCorrect ? "Correct" : "Review this one"}</strong>
                  </div>
                  <h3>{item.prompt}</h3>
                  <p>
                    Your answer:{" "}
                    <strong>{item.options[item.selected_index] ?? "Not answered"}</strong>
                  </p>
                  {!isCorrect && (
                    <p>
                      Correct answer: <strong>{item.options[item.correct_index]}</strong>
                    </p>
                  )}
                  <ol className="quiz-review-options">
                    {item.options.map((option, optionIndex) => (
                      <li
                        key={`${item.id}-${optionIndex}`}
                        className={[
                          optionIndex === item.correct_index ? "correct-option" : "",
                          optionIndex === item.selected_index && !isCorrect ? "selected-wrong" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        <span>{String.fromCharCode(65 + optionIndex)}</span>
                        <span>{option}</span>
                        {optionIndex === item.correct_index && <strong>Correct</strong>}
                        {optionIndex === item.selected_index && <small>Your answer</small>}
                      </li>
                    ))}
                  </ol>
                  {item.explanation && <small>{item.explanation}</small>}
                </article>
              );
            })}
          </div>
        ) : (
          <p className="field-note">No answer review is available for this attempt.</p>
        )}
      </section>
    </>
  );
}

function MistakeCard({
  item,
  onTakeQuiz,
}: {
  item: MistakeReviewItem;
  onTakeQuiz: (quizId: string) => void;
}) {
  const [practising, setPractising] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const pickedCorrect = picked !== null && picked === item.correct_index;

  return (
    <article className="quiz-review-item incorrect mistake-card">
      <div className="quiz-review-heading">
        <span>
          Missed {item.times_missed} {item.times_missed === 1 ? "time" : "times"} · last on{" "}
          {formatLagosDateTime(item.last_missed_at)}
        </span>
        <strong>Review this one</strong>
      </div>
      <h3>{item.prompt}</h3>
      {practising ? (
        <>
          <div className="mistake-practise-options" role="group" aria-label="Choose your answer">
            {item.options.map((option, optionIndex) => {
              const isPicked = picked === optionIndex;
              const showCorrect = picked !== null && optionIndex === item.correct_index;
              const showWrong = isPicked && picked !== item.correct_index;
              return (
                <button
                  type="button"
                  key={`${item.question_id}-${optionIndex}`}
                  className={[
                    isPicked ? "picked" : "",
                    showCorrect ? "correct" : "",
                    showWrong ? "wrong" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  disabled={picked !== null}
                  aria-pressed={isPicked}
                  onClick={() => setPicked(optionIndex)}
                >
                  <span>{String.fromCharCode(65 + optionIndex)}</span>
                  <span>{option}</span>
                  {showCorrect && <strong>Correct</strong>}
                  {showWrong && <small>Your answer</small>}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <p className="mistake-practise-feedback" role="status">
              {pickedCorrect
                ? "Correct this time. This one is starting to stick."
                : "Not yet. Read the explanation below, then try the full quiz again when you are ready."}
            </p>
          )}
          <div className="mistake-card-actions">
            <Button
              variant="secondary"
              onClick={() => {
                setPractising(false);
                setPicked(null);
              }}
            >
              Back to the review
            </Button>
            {picked !== null && !pickedCorrect && (
              <Button
                variant="secondary"
                onClick={() => setPicked(null)}
              >
                Try again
              </Button>
            )}
          </div>
          {picked !== null && item.explanation && <small>{item.explanation}</small>}
        </>
      ) : (
        <>
          <p>
            Your answer:{" "}
            <strong>
              {item.selected_index !== null
                ? (item.options[item.selected_index] ?? "Not answered")
                : "Not answered"}
            </strong>
          </p>
          <p>
            Correct answer: <strong>{item.options[item.correct_index]}</strong>
          </p>
          <ol className="quiz-review-options">
            {item.options.map((option, optionIndex) => (
              <li
                key={`${item.question_id}-${optionIndex}`}
                className={[
                  optionIndex === item.correct_index ? "correct-option" : "",
                  optionIndex === item.selected_index ? "selected-wrong" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span>{String.fromCharCode(65 + optionIndex)}</span>
                <span>{option}</span>
                {optionIndex === item.correct_index && <strong>Correct</strong>}
                {optionIndex === item.selected_index && <small>Your answer</small>}
              </li>
            ))}
          </ol>
          {item.explanation && <small>{item.explanation}</small>}
          <div className="mistake-card-actions">
            <Button onClick={() => setPractising(true)}>Practise this question</Button>
            <Button variant="secondary" onClick={() => onTakeQuiz(item.quiz_id)}>
              Retry the full quiz
            </Button>
          </div>
        </>
      )}
    </article>
  );
}

function MistakesPage({
  items,
  loading,
  error,
  onRetryLoad,
  onTakeQuiz,
  onBrowseQuizzes,
}: {
  items: MistakeReviewItem[];
  loading: boolean;
  error: string | null;
  onRetryLoad: () => void;
  onTakeQuiz: (quizId: string) => void;
  onBrowseQuizzes: () => void;
}) {
  const courseGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        code: string | null;
        title: string | null;
        quizzes: Map<string, { quizId: string; quizTitle: string; items: MistakeReviewItem[] }>;
        count: number;
      }
    >();
    for (const item of items) {
      const key = item.course_id ?? "unlinked";
      let group = groups.get(key);
      if (!group) {
        group = {
          key,
          code: item.course_code,
          title: item.course_title,
          quizzes: new Map(),
          count: 0,
        };
        groups.set(key, group);
      }
      group.count += 1;
      let quizGroup = group.quizzes.get(item.quiz_id);
      if (!quizGroup) {
        quizGroup = { quizId: item.quiz_id, quizTitle: item.quiz_title, items: [] };
        group.quizzes.set(item.quiz_id, quizGroup);
      }
      quizGroup.items.push(item);
    }
    return [...groups.values()].sort((first, second) => second.count - first.count);
  }, [items]);

  const weakestCourse = courseGroups[0];

  return (
    <>
      <PageHeader
        eyebrow="Learn from every attempt"
        title="Mistake review."
        text="Every question you have answered incorrectly, gathered in one place with the correct answer and an explanation. Free for every account, always."
      />
      {loading && !items.length ? (
        <p className="field-note" role="status">
          Loading your mistake review…
        </p>
      ) : error ? (
        <>
          <p className="app-feedback" role="alert">
            {error}
          </p>
          <Button variant="secondary" onClick={onRetryLoad}>
            Try again
          </Button>
        </>
      ) : items.length ? (
        <>
          <div className="stats-grid mistakes-stats">
            <Stat icon="target" value={String(items.length)} label="Questions to revisit" />
            <Stat
              icon="book"
              value={String(courseGroups.length)}
              label={courseGroups.length === 1 ? "Course affected" : "Courses affected"}
            />
            {weakestCourse && (
              <Stat
                icon="flame"
                value={String(weakestCourse.count)}
                label={`Missed in ${weakestCourse.code ?? "one course"}`}
                tone="hot"
              />
            )}
          </div>
          {courseGroups.map((group) => (
            <section key={group.key} className="mistakes-course-group">
              <div className="section-title">
                <div>
                  <span>{group.code ?? "Course"}</span>
                  <h2>{group.title ?? "Questions from your quizzes"}</h2>
                </div>
                <span className="badge badge-red">
                  {group.count} {group.count === 1 ? "mistake" : "mistakes"}
                </span>
              </div>
              {[...group.quizzes.values()].map((quizGroup) => (
                <div key={quizGroup.quizId} className="mistakes-quiz-group">
                  <div className="mistakes-quiz-heading">
                    <h3>{quizGroup.quizTitle}</h3>
                    <Button variant="secondary" onClick={() => onTakeQuiz(quizGroup.quizId)}>
                      Retry this quiz
                    </Button>
                  </div>
                  <div className="quiz-review-list">
                    {quizGroup.items.map((item) => (
                      <MistakeCard key={item.question_id} item={item} onTakeQuiz={onTakeQuiz} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </>
      ) : (
        <EmptyState
          title="No mistakes to review yet"
          text="When you miss a question in a quiz, it will wait for you here with the correct answer and an explanation, ready to practise again."
          action="Take a quiz"
          onAction={onBrowseQuizzes}
        />
      )}
    </>
  );
}

const formatNairaFromKobo = (kobo: number) =>
  kobo % 100 === 0
    ? `₦${(kobo / 100).toLocaleString("en-NG")}`
    : `₦${(kobo / 100).toLocaleString("en-NG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

function PromoCheckoutPanel({
  plan,
  checkoutBusy,
  onPay,
  onFreeRedeemed,
}: {
  plan: (typeof rimblyProPlans)[number];
  checkoutBusy: boolean;
  onPay: (promoRedemptionId: string | null) => void;
  onFreeRedeemed: () => void;
}) {
  const [codeText, setCodeText] = useState("");
  const [applied, setApplied] = useState<PromoCodeValidation | null>(null);
  const [applying, setApplying] = useState(false);
  const [applyMessage, setApplyMessage] = useState<string | null>(null);
  const [reserving, setReserving] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [redeemed, setRedeemed] = useState(false);

  const trimmedCode = codeText.trim();
  const hasUnappliedCode = trimmedCode.length > 0 && !applied;
  const busy = checkoutBusy || reserving || redeeming;

  const applyCode = async () => {
    if (!trimmedCode) return;
    setApplying(true);
    setApplyMessage(null);
    setActionError(null);
    try {
      const result = await validatePromoCode(trimmedCode, plan.id);
      if (result.valid) {
        setApplied(result);
        setApplyMessage(`Code applied: ${result.discount_percent}% off this plan.`);
      } else {
        setApplied(null);
        setApplyMessage(result.reason ?? "This code cannot be used on this plan.");
      }
    } catch (applyError) {
      setApplied(null);
      setApplyMessage(
        applyError instanceof Error ? applyError.message : "Could not check that code.",
      );
    } finally {
      setApplying(false);
    }
  };

  const continueToPayment = async () => {
    setActionError(null);
    if (!applied) {
      onPay(null);
      return;
    }
    setReserving(true);
    try {
      const reservation = await reservePromoRedemption(trimmedCode, plan.id);
      onPay(reservation.redemption_id);
    } catch (reserveError) {
      setActionError(
        reserveError instanceof Error
          ? reserveError.message
          : "Could not hold that promo code. Try again.",
      );
    } finally {
      setReserving(false);
    }
  };

  const activateFree = async () => {
    setActionError(null);
    setRedeeming(true);
    try {
      await redeemPromoCode(trimmedCode, plan.id);
      setRedeemed(true);
      onFreeRedeemed();
    } catch (redeemError) {
      setActionError(
        redeemError instanceof Error
          ? redeemError.message
          : "Could not activate Pro with that code. Try again.",
      );
    } finally {
      setRedeeming(false);
    }
  };

  if (redeemed) {
    return (
      <section className="promo-panel" aria-label="Promo code applied">
        <p className="promo-success" role="status">
          Your code worked. Rimbly Pro is now active on your account for the {plan.name} plan.
        </p>
      </section>
    );
  }

  const finalIsFree = applied?.valid && (applied.final_amount_kobo ?? 1) <= 0;

  return (
    <section className="promo-panel" aria-label={`Checkout for the ${plan.name} plan`}>
      <div className="promo-panel-heading">
        <h3>
          {plan.name} plan · {formatNairaFromKobo(plan.priceKobo)}
        </h3>
        <span>for {plan.duration}</span>
      </div>
      <label className="promo-field">
        <span>Promo code (optional)</span>
        <div className="promo-field-row">
          <input
            value={codeText}
            onChange={(event) => {
              setCodeText(event.target.value.toUpperCase());
              setApplied(null);
              setApplyMessage(null);
            }}
            placeholder="Enter a code if you have one"
            autoComplete="off"
            autoCapitalize="characters"
            disabled={busy}
          />
          <Button
            variant="secondary"
            disabled={busy || applying || !trimmedCode}
            onClick={() => void applyCode()}
          >
            {applying ? "Checking…" : "Apply"}
          </Button>
        </div>
      </label>
      {applyMessage && (
        <p className={applied ? "promo-success" : "promo-note"} role="status">
          {applyMessage}
        </p>
      )}
      {applied?.valid && (
        <dl className="promo-breakdown">
          <div>
            <dt>Plan price</dt>
            <dd>{formatNairaFromKobo(applied.original_amount_kobo ?? plan.priceKobo)}</dd>
          </div>
          <div>
            <dt>Promo discount ({applied.code}, {applied.discount_percent}% off)</dt>
            <dd>−{formatNairaFromKobo(applied.discount_kobo ?? 0)}</dd>
          </div>
          <div className="promo-total">
            <dt>You pay</dt>
            <dd>{formatNairaFromKobo(applied.final_amount_kobo ?? plan.priceKobo)}</dd>
          </div>
        </dl>
      )}
      {hasUnappliedCode && (
        <p className="promo-note">
          Tap Apply to check your code first, or clear the field to pay the full price.
        </p>
      )}
      {actionError && (
        <p className="app-feedback" role="alert">
          {actionError}
        </p>
      )}
      {finalIsFree ? (
        <Button disabled={busy} onClick={() => void activateFree()}>
          {redeeming ? "Activating…" : "Activate Pro free with this code"}
        </Button>
      ) : (
        <Button disabled={busy || hasUnappliedCode} onClick={() => void continueToPayment()}>
          {reserving
            ? "Holding your code…"
            : checkoutBusy
              ? "Opening checkout…"
              : applied
                ? `Continue to payment · ${formatNairaFromKobo(applied.final_amount_kobo ?? plan.priceKobo)}`
                : "Continue to payment"}
        </Button>
      )}
    </section>
  );
}

function AttemptRow({ attempt, paper }: { attempt: QuizAttempt; paper?: Paper }) {
  return (
    <article className="attempt-row">
      <span
        className={`score-box ${attempt.score_percent >= 80 ? "great" : attempt.score_percent >= 60 ? "good" : "fair"}`}
      >
        {attempt.score_percent}%
      </span>
      <span>
        <b>{attempt.quiz_title ?? paper?.academic_session ?? "Past paper"}</b>
        <small>
          {attempt.correct_count}/{attempt.total_questions} correct ·{" "}
          {Math.ceil(attempt.duration_seconds / 60)} min
        </small>
        <em>{formatLagosDateTime(attempt.created_at)}</em>
      </span>
    </article>
  );
}

function LeaderRow({ leader, rank, isMe }: { leader: Leader; rank: number; isMe: boolean }) {
  return (
    <div className={`ranking-row ${isMe ? "me" : ""}`}>
      <b className="ranking-rank">{rank}</b>
      <span className="avatar">
        {leader.full_name
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase()}
      </span>
      <span>
        <strong>
          {leader.full_name || "Student"}
          {isMe && rank <= 10 && <em>Top 10</em>}
          {leader.is_pro && <em className="pro-flair">Pro</em>}
        </strong>
        <small>
          {leader.university ?? "University not set"} · {leader.title || "Rookie"} ·{" "}
          {leader.quizzes_completed} {leader.quizzes_completed === 1 ? "quiz" : "quizzes"}
          {leader.current_win_streak ? ` · ${leader.current_win_streak} win streak` : ""}
        </small>
      </span>
      <b className="ranking-points">{leader.points.toLocaleString()} pts</b>
    </div>
  );
}

function GameProgressPanel({
  progress,
  loading,
  error,
  isPro,
  onEquipCollectible,
}: {
  progress: GameProgress | null;
  loading: boolean;
  error: string | null;
  isPro: boolean;
  onEquipCollectible: (collectibleId: ProfileCollectibleId | null) => void;
}) {
  const badgeDefinitions = [
    {
      id: "first_steps",
      name: "First Steps",
      description: "Complete your first quiz",
      icon: "sparkle",
    },
    {
      id: "comeback",
      name: "Comeback",
      description: "Improve on a previous quiz score",
      icon: "trending-up",
    },
    {
      id: "helpful_contributor",
      name: "Helpful Contributor",
      description: "Share a resource approved for classmates",
      icon: "heart",
    },
    {
      id: "campus_connector",
      name: "Campus Connector",
      description: "Help a classmate complete their first quiz",
      icon: "target",
    },
    {
      id: "first_win",
      name: "First Victory",
      description: "Win your first battle",
      icon: "swords",
    },
    {
      id: "perfect_score",
      name: "Perfect Score",
      description: "Answer every quiz question correctly",
      icon: "check",
    },
    {
      id: "speed_demon",
      name: "Speed Demon",
      description: "Perfect score at 10 seconds per question or faster",
      icon: "bolt",
    },
    {
      id: "daily_3",
      name: "3-day Starter",
      description: "Practice 3 days in a row",
      icon: "sparkle",
    },
    {
      id: "daily_7",
      name: "7-day Scholar",
      description: "Practice 7 days in a row",
      icon: "flame",
    },
    {
      id: "daily_14",
      name: "14-day Achiever",
      description: "Practice 14 days in a row",
      icon: "diamond",
    },
    {
      id: "daily_30",
      name: "30-day Scholar",
      description: "Practice 30 days in a row",
      icon: "star",
    },
  ] as const;
  const earnedBadgeIds = new Set(progress?.badges.map((badge) => badge.badge_id) ?? []);
  const collectibleDefinitions: Array<{
    id: ProfileCollectibleId;
    category: "frame" | "theme";
    name: string;
    description: string;
    icon: IconName;
  }> = [
    {
      id: "fresh_frame",
      category: "frame",
      name: "Fresh Start",
      description: "Earned with your first quiz",
      icon: "sparkle",
    },
    {
      id: "community_frame",
      category: "frame",
      name: "Community",
      description: "Earned by helping a classmate",
      icon: "heart",
    },
    {
      id: "focus_theme",
      category: "theme",
      name: "Focus",
      description: "Earned with a seven-day study streak",
      icon: "flame",
    },
    {
      id: "comeback_theme",
      category: "theme",
      name: "Comeback",
      description: "Earned by improving a previous score",
      icon: "trending-up",
    },
  ];
  const equippedFrame = progress?.collectibles.find(
    (collectible) => collectible.category === "frame" && collectible.equipped,
  );
  const equippedTheme = progress?.collectibles.find(
    (collectible) => collectible.category === "theme" && collectible.equipped,
  );
  const collectibleClasses = [
    equippedFrame?.collectible_id === "fresh_frame" ? "collectible-frame-fresh" : "",
    equippedFrame?.collectible_id === "community_frame" ? "collectible-frame-community" : "",
    equippedTheme?.collectible_id === "focus_theme" ? "collectible-theme-focus" : "",
    equippedTheme?.collectible_id === "comeback_theme" ? "collectible-theme-comeback" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={`game-progress-panel ${collectibleClasses}`}>
      <div className="section-title">
        <div>
          <span>Your progress</span>
          <h2>{loading ? "Loading rewards…" : (progress?.title ?? "Game progress")}</h2>
        </div>
        {progress && (
          <span className="badge badge-purple">{progress.points.toLocaleString()} pts</span>
        )}
        {isPro && <span className="badge badge-purple pro-flair">PRO SCHOLAR</span>}
      </div>
      {error ? (
        <p className="app-feedback" role="alert">
          Game progress could not load: {error}
        </p>
      ) : loading ? (
        <p className="field-note" role="status">
          Loading your streaks and badges…
        </p>
      ) : progress ? (
        <>
          <div className="game-progress-stats">
            <div>
              <strong>{progress.current_daily_streak} days</strong>
              <small>
                Daily streak · best {progress.best_daily_streak}{" "}
                {progress.best_daily_streak === 1 ? "day" : "days"}
              </small>
            </div>
            <div>
              <strong>{progress.current_win_streak}</strong>
              <small>Battle win streak</small>
            </div>
            <div>
              <strong>{progress.battle_wins}</strong>
              <small>Battle wins</small>
            </div>
            <div>
              <strong>{progress.quizzes_completed}</strong>
              <small>Quizzes completed</small>
            </div>
          </div>
          <TitleProgress progress={progress} />
          <div className="game-badge-list" aria-label="Badges">
            {badgeDefinitions.map((badge) => {
              const milestoneDays = badge.id.startsWith("daily_")
                ? Number(badge.id.slice("daily_".length))
                : null;
              const isEarned =
                earnedBadgeIds.has(badge.id) ||
                (milestoneDays !== null && progress.best_daily_streak >= milestoneDays);
              const earnedAt = progress?.badges.find(
                (item) => item.badge_id === badge.id,
              )?.earned_at;
              return (
                <article className={isEarned ? "earned" : "locked"} key={badge.id}>
                  <Icon name={badge.icon} />
                  <div>
                    <strong>{badge.name}</strong>
                    <small>
                      {isEarned && earnedAt
                        ? `Earned ${new Date(earnedAt).toLocaleDateString()}`
                        : isEarned
                          ? "Unlocked with your best daily streak"
                          : badge.description}
                    </small>
                  </div>
                  {isEarned && (
                    <b aria-label="Earned">
                      <Icon name="check" />
                    </b>
                  )}
                </article>
              );
            })}
          </div>
          <section className="profile-collectibles">
            <div className="learning-section-label">
              <div>
                <span className="eyebrow">Make it yours</span>
                <strong>Profile collectibles</strong>
              </div>
              {(equippedFrame || equippedTheme) && (
                <button
                  type="button"
                  className="profile-collectible-reset"
                  disabled={loading}
                  onClick={() => onEquipCollectible(null)}
                >
                  Reset style
                </button>
              )}
            </div>
            <div className="profile-collectible-grid">
              {collectibleDefinitions.map((definition) => {
                const collectible = progress.collectibles.find(
                  (item) => item.collectible_id === definition.id,
                );
                return (
                  <article className={collectible ? "unlocked" : "locked"} key={definition.id}>
                    <Icon name={definition.icon} />
                    <div>
                      <strong>
                        {definition.name} · {definition.category === "frame" ? "Frame" : "Theme"}
                      </strong>
                      <small>{definition.description}</small>
                    </div>
                    <button
                      type="button"
                      aria-pressed={collectible?.equipped ?? false}
                      disabled={!collectible || collectible.equipped}
                      onClick={() => onEquipCollectible(definition.id)}
                    >
                      {collectible?.equipped ? "Equipped" : collectible ? "Equip" : "Locked"}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      ) : null}
    </section>
  );
}

function TitleProgress({ progress }: { progress: GameProgress }) {
  const milestones = [
    { title: "Contender", wins: 1 },
    { title: "Elite", wins: 3 },
    { title: "Grandmaster", wins: 5 },
    { title: "Campus Legend", wins: 10 },
  ];
  const nextMilestone = milestones.find((milestone) => progress.best_win_streak < milestone.wins);
  const progressPercent = nextMilestone
    ? Math.min(100, (progress.best_win_streak / nextMilestone.wins) * 100)
    : 100;

  return (
    <div className="title-progress">
      <div>
        <strong>
          {nextMilestone ? `Next title: ${nextMilestone.title}` : "Top title unlocked"}
        </strong>
        <span>
          {nextMilestone
            ? `${Math.max(0, nextMilestone.wins - progress.best_win_streak)} more best-streak ${
                nextMilestone.wins - progress.best_win_streak === 1 ? "win" : "wins"
              } needed`
            : "You’ve reached Campus Legend"}
        </span>
      </div>
      <div
        className="title-progress-track"
        role="progressbar"
        aria-label={nextMilestone ? `Progress to ${nextMilestone.title}` : "Title ladder complete"}
        aria-valuemin={0}
        aria-valuemax={nextMilestone?.wins ?? 10}
        aria-valuenow={Math.min(progress.best_win_streak, nextMilestone?.wins ?? 10)}
      >
        <span style={{ width: `${progressPercent}%` }} />
      </div>
      <small>Titles are earned by setting a new best consecutive battle-win streak.</small>
    </div>
  );
}

function ContributionPage({
  profile,
  universities,
  busy,
  contributions,
  error,
  onSubmit,
  onClearError,
}: {
  profile: Profile;
  universities: University[];
  busy: boolean;
  contributions: Contribution[];
  error: string | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClearError: () => void;
}) {
  const [tab, setTab] = useState<"new" | "mine">("new");
  return (
    <>
      <PageHeader
        compact
        eyebrow="Grow the archive"
        title="Your papers. Everyone’s edge."
        text="Files are uploaded privately and reviewed before they are published."
      />
      <div className="segment">
        <button className={tab === "new" ? "active" : ""} onClick={() => setTab("new")}>
          New contribution
        </button>
        <button className={tab === "mine" ? "active" : ""} onClick={() => setTab("mine")}>
          My contributions ({contributions.length})
        </button>
      </div>
      {tab === "mine" ? (
        contributions.length ? (
          <div className="contribution-list">
            {contributions.map((item) => (
              <article key={item.id}>
                <span className="file-tile">
                  <Icon name="file" />
                </span>
                <span>
                  <b>
                    {item.course_code} · {item.exam_year}
                  </b>
                  <small>
                    {item.course_title} · {new Date(item.created_at).toLocaleDateString()}
                  </small>
                </span>
                <span
                  className={`badge badge-${item.status === "approved" ? "green" : item.status === "rejected" ? "red" : "amber"}`}
                >
                  {item.status}
                </span>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No submissions yet"
            text="Your contribution status will appear here after you upload a paper."
          />
        )
      ) : (
        <form className="contribution-form" onSubmit={onSubmit}>
          <Feedback error={error} clear={onClearError} />
          <label>
            <span>University</span>
            <select
              name="university"
              required
              defaultValue={profile.university ?? ""}
              disabled={!universities.length}
            >
              <option value="" disabled>
                Select your university
              </option>
              {universities.map((university) => (
                <option key={university.id} value={university.name}>
                  {university.name}
                </option>
              ))}
            </select>
          </label>
          <div className="form-two">
            <label>
              <span>Course code</span>
              <input name="course_code" required placeholder="e.g. CSC 301" />
            </label>
            <label>
              <span>Exam year</span>
              <input
                name="exam_year"
                type="number"
                min="1990"
                max={new Date().getFullYear()}
                required
              />
            </label>
          </div>
          <label>
            <span>Course title</span>
            <input name="course_title" required />
          </label>
          <label className="upload-area">
            <input
              name="file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              required
            />
            <b>Upload PDF or image</b>
            <small>PDF, JPG or PNG · Up to 20 MB</small>
          </label>
          <label>
            <span>Notes (optional)</span>
            <textarea name="notes" />
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? "Uploading…" : "Submit for review"}
          </Button>
        </form>
      )}
    </>
  );
}

export default App;
