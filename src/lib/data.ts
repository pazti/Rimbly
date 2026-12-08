import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { RimblyPlanId } from "./monetization";

export interface Profile {
  id: string;
  full_name: string;
  university: string | null;
  faculty: string | null;
  department: string | null;
  level: string | null;
  created_at: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  university: string;
  faculty: string | null;
  department: string | null;
  level: string | null;
  semester: string | null;
  is_verified: boolean;
}

export interface GuestExploreCourse {
  id: string;
  code: string;
  title: string;
  university: string;
  faculty: string | null;
  department: string | null;
  level: string | null;
  is_verified: boolean;
  paper_count: number;
  has_reviewed_quiz: boolean;
}

export interface GuestExploreQuiz {
  id: string;
  title: string;
  description: string;
  course_code: string | null;
  course_title: string | null;
  university: string | null;
  question_count: number;
}

export interface GuestExploreCatalog {
  courses: GuestExploreCourse[];
  quizzes: GuestExploreQuiz[];
}

export interface Paper {
  id: string;
  course_id: string;
  academic_session: string;
  semester: string | null;
  exam_year: number | null;
  file_path: string;
  page_count: number | null;
  is_verified: boolean;
  created_at: string;
}

export interface PublicQuestion {
  id: string;
  paper_id: string | null;
  quiz_id?: string | null;
  position: number;
  prompt: string;
  options: string[];
  explanation?: string | null;
}

export type QuizQuestionReviewStatus = "pending" | "approved" | "rejected";

export interface QuizSet {
  id: string;
  title: string;
  description: string;
  paper_id: string | null;
  course_code: string | null;
  course_title: string | null;
  course_department: string | null;
  university: string | null;
  audience_university: string | null;
  audience_department: string | null;
  audience_level: string | null;
  source_file_path: string | null;
  source_file_name: string | null;
  question_count: number;
  created_at: string;
}

export interface AdminQuizSet {
  id: string;
  title: string;
  description: string;
  paper_id: string | null;
  replaces_quiz_id: string | null;
  question_count: number;
  created_at: string;
  audience_university: string | null;
  audience_department: string | null;
  audience_level: string | null;
  status: "draft" | "pending_review" | "needs_revision" | "published" | "archived";
  created_by: string | null;
  creator_name: string;
}

export interface AdminQuizDraft {
  id: string;
  title: string;
  description: string;
  paper_id: string | null;
  replaces_quiz_id: string | null;
  audience_university: string | null;
  audience_department: string | null;
  audience_level: string | null;
  source_file_path: string | null;
  source_file_name: string | null;
  review_status: AdminQuizSet["status"];
  questions: Array<{
    prompt: string;
    options: string[];
    correct_index: number | null;
    explanation: string;
    review_status: QuizQuestionReviewStatus;
    source_page: number | null;
    source_note: string;
  }>;
}

export type AdminQuizPaper = AdminPaper;

export interface QuizAttempt {
  id: string;
  paper_id: string | null;
  quiz_id?: string | null;
  quiz_title?: string | null;
  score_percent: number;
  previous_score_percent?: number;
  correct_count: number;
  total_questions: number;
  duration_seconds: number;
  created_at: string;
  points_earned?: number;
}

export interface Leader {
  user_id: string;
  full_name: string;
  university: string | null;
  points: number;
  quizzes_completed: number;
  battle_wins?: number;
  battle_losses?: number;
  current_win_streak?: number;
  best_win_streak?: number;
  title?: string;
  is_pro?: boolean;
}

export interface DailyChallengeLeader {
  user_id: string;
  full_name: string;
  score_percent: number;
  correct_count: number;
  total_questions: number;
  duration_seconds: number;
}

export interface RimblyBillingStatus {
  is_pro: boolean;
  plan_id: RimblyPlanId | "free" | "trial";
  expires_at: string | null;
  quizzes_used_today: number;
  free_quiz_limit: number;
  quizzes_used_this_week: number;
  free_quiz_weekly_limit: number;
  quiz_week_resets_at: string;
  battle_invites_used_today: number;
  free_battle_limit: number;
  completed_battles_today: number;
  did_practice_today: boolean;
  latest_payment_ref: string | null;
  latest_payment_status: "pending" | "paid" | "failed" | null;
  on_trial?: boolean;
  trial_ends_at?: string | null;
  trial_ended_at?: string | null;
  trial_used?: boolean;
  trial_kind?: "new" | "existing" | null;
  trial_converted?: boolean;
  trial_eligible?: boolean;
  trial_offer_days?: number | null;
}

export interface LibraryAccessStatus {
  is_pro: boolean;
  is_admin: boolean;
  documents_used: number;
  free_document_limit: number;
  documents_remaining: number | null;
}

export interface LibraryDocumentAccessResult {
  allowed: boolean;
  reason: "previously_unlocked" | "pro" | "admin" | "free_allowance" | "free_limit_reached";
  is_pro: boolean;
  is_admin: boolean;
  documents_used: number;
  free_document_limit: number;
}

export interface LibraryConversionMetrics {
  document_opens: number;
  paywall_views: number;
  document_unlocks: number;
  checkout_starts: number;
  subscriptions_activated: number;
}

export interface LibraryDocumentProgress {
  last_page: number;
  page_count: number;
  progress_percent: number;
  updated_at: string | null;
}

export interface QuizAttemptReviewItem {
  id: string;
  prompt: string;
  options: string[];
  correct_index: number;
  selected_index: number;
  explanation: string;
}

export interface PlayerBadge {
  badge_id:
    | "first_win"
    | "perfect_score"
    | "speed_demon"
    | "daily_3"
    | "daily_7"
    | "daily_14"
    | "daily_30"
    | "first_steps"
    | "comeback"
    | "helpful_contributor"
    | "campus_connector";
  earned_at: string;
}

export interface LearningMissionProgress {
  completed: boolean;
  progress: number;
  target: number;
  xp_reward: number;
  xp_earned: number;
  completed_at: string | null;
}

export interface LearningMissions {
  daily_quiz: LearningMissionProgress;
  weekly_study_days: LearningMissionProgress;
  weekly_battle: LearningMissionProgress;
}

export interface StreakRecoveryStatus {
  tokens: number;
  eligible: boolean;
  can_recover: boolean;
  eligible_streak_days: number;
}

export type ProfileCollectibleId =
  | "fresh_frame"
  | "community_frame"
  | "focus_theme"
  | "comeback_theme";

export interface ProfileCollectible {
  collectible_id: ProfileCollectibleId;
  category: "frame" | "theme";
  earned_at: string;
  equipped: boolean;
}

export interface GameProgress {
  points: number;
  quizzes_completed: number;
  battles_played: number;
  battle_wins: number;
  battle_losses: number;
  current_win_streak: number;
  best_win_streak: number;
  current_daily_streak: number;
  best_daily_streak: number;
  title: string;
  badges: PlayerBadge[];
  missions: LearningMissions;
  streak_recovery: StreakRecoveryStatus;
  collectibles: ProfileCollectible[];
}

export interface BattleOpponent {
  user_id: string;
  full_name: string;
  university: string;
  last_seen_at: string | null;
  last_active_at: string | null;
  presence_state: "now" | "today" | "none";
}

export interface Battle {
  id: string;
  quiz_id: string;
  quiz_title: string;
  challenger_id: string;
  challenger_name: string;
  challenged_id: string | null;
  challenged_name: string | null;
  status: "pending" | "active" | "completed" | "declined" | "cancelled" | "expired";
  winner_id: string | null;
  is_draw: boolean;
  your_submission: boolean;
  opponent_submission: boolean;
  your_correct_count: number | null;
  opponent_correct_count: number | null;
  your_duration_seconds: number | null;
  opponent_duration_seconds: number | null;
  created_at: string;
}

export interface OpenBattleInvite {
  status: "open" | "expired" | "claimed" | "cancelled" | "owner";
  quiz_title: string;
  challenger_name: string;
  university: string;
}

export interface UniversityBattleActivity {
  completed_battles_this_week: number | null;
  recent_battles: Array<{ quiz_title: string; completed_at: string }>;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: string;
  read_at: string | null;
  created_at: string;
}

export interface Contribution {
  id: string;
  course_code: string;
  course_title: string;
  exam_year: number;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface University {
  id: string;
  name: string;
}

export interface AdminAccess {
  role: "super_admin" | "admin" | "moderator";
  permissions: string[];
}

export interface AdminOverview {
  students: number;
  courses: number;
  published_papers: number;
  pending_contributions: number;
  quiz_attempts: number;
  active_admins: number;
}

export interface AdminActivationMetrics {
  total_signups: number;
  activated_students: number;
  activation_rate_percent: number;
  median_seconds_to_activation: number | null;
  under_90_seconds_percent: number | null;
}

export interface AdminAudienceStats {
  total_users: number;
  new_today: number;
  new_7d: number;
  active_today: number;
  active_7d: number;
  active_now: number;
}

export interface AdminContribution {
  id: string;
  user_id: string;
  contributor_name: string;
  contributor_email: string;
  university: string;
  course_code: string;
  course_title: string;
  level: string | null;
  semester: string | null;
  exam_year: number;
  academic_session: string | null;
  notes: string | null;
  question_file_name: string | null;
  storage_path: string | null;
  status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: number;
  actor_id: string | null;
  actor_name: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AdminTeamMember {
  user_id: string;
  email: string;
  full_name: string | null;
  role_id: "super_admin" | "admin" | "moderator";
  status: "invited" | "active" | "suspended" | "revoked";
  invited_by: string | null;
  created_at: string;
  accepted_at: string | null;
}

export interface AdminStudent {
  user_id: string;
  full_name: string;
  email: string;
  university: string | null;
  department: string | null;
  level: string | null;
  created_at: string;
  suspended: boolean;
}

export interface AdminPaper {
  id: string;
  course_id: string;
  university: string;
  course_code: string;
  course_title: string;
  course_faculty: string | null;
  course_department: string | null;
  course_level: string | null;
  course_semester: string | null;
  academic_session: string;
  semester: string | null;
  exam_year: number | null;
  file_path: string;
  paper_is_verified: boolean;
  course_is_verified: boolean;
  status: string;
  created_at: string;
}

export interface AdminPaperUpdateInput {
  paperId: string;
  university: string;
  courseCode: string;
  courseTitle: string;
  faculty: string;
  department: string;
  level: string;
  courseSemester: string;
  courseVerified: boolean;
  academicSession: string;
  semester: string;
  examYear: number;
  paperVerified: boolean;
  replacementFilePath?: string | null;
}

export interface AmbassadorDashboard {
  invite_code: string;
  status: "active" | "paused" | "removed";
  agreed_at: string;
  total_signups: number;
  total_activated: number;
  total_earned: number;
}

export interface AmbassadorDashboardV2 {
  status: "pending" | "active" | "paused" | "removed";
  terms_version: string;
  invite_code: string | null;
  agreed_at: string;
  total_signups: number;
  total_conversions: number;
  conversion_earnings: number;
  milestone_earnings: number;
  total_earned: number;
  next_milestone: number | null;
  next_milestone_bonus: number | null;
  free_pro_unlocked: boolean;
}

export interface AmbassadorApplicationResult {
  status: string;
  terms_version: string;
  submitted_at: string;
}

export interface AmbassadorPayoutSummary {
  account_name: string | null;
  bank_name: string | null;
  account_number: string | null;
  account_updated_at: string | null;
  total_earned: number;
  total_paid: number;
  available_balance: number;
  minimum_payout: number;
  payout_window_open: boolean;
  next_payout_date: string;
}

export interface AdminAmbassador extends AmbassadorDashboard {
  user_id: string;
  full_name: string;
  email: string;
  payout_account_name: string | null;
  payout_bank_name: string | null;
  payout_account_number: string | null;
  payout_account_updated_at: string | null;
  total_paid: number;
  last_paid_at: string | null;
  last_transfer_reference: string | null;
  available_balance: number;
  payout_eligible: boolean;
  payout_window_open: boolean;
}

export interface MaintenanceStatus {
  active: boolean;
  title: string;
  message: string;
  ends_at: string | null;
  updated_at: string;
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      "The app database is not configured. Add the project URL and public anon key to .env.",
    );
  }
  return supabase;
}

export async function getProfile(userId: string) {
  const { data, error } = await requireSupabase()
    .from("profiles")
    .select("id, full_name, university, faculty, department, level, created_at")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function saveProfile(
  user: User,
  profile: Pick<Profile, "full_name" | "university" | "faculty" | "department" | "level">,
) {
  const { data, error } = await requireSupabase()
    .from("profiles")
    .upsert({ id: user.id, ...profile }, { onConflict: "id" })
    .select("id, full_name, university, faculty, department, level, created_at")
    .single();
  if (error) throw error;
  return data as Profile;
}

export async function getCourses() {
  const { data, error } = await requireSupabase()
    .from("courses")
    .select("id, code, title, university, faculty, department, level, semester, is_verified")
    .order("code");
  if (error) throw error;
  return (data ?? []) as Course[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Supabase RPC errors are plain objects, not Error instances, so callers that
// check `instanceof Error` would otherwise swallow the server's message and
// show a generic fallback. Convert them so the real reason reaches the UI.
const toError = (error: unknown): Error => {
  if (error instanceof Error) return error;
  if (isRecord(error) && typeof error.message === "string" && error.message.trim()) {
    return new Error(error.message);
  }
  return new Error("The server could not complete that request.");
};

// Stored explanations can quote the source document they were extracted from
// (for example "According to CSC 112.docx, the correct answer is 'A'.").
// Strip those internal file references before the text reaches students. When
// nothing remains beyond restating the correct answer, drop the text entirely
// because the review already shows the correct answer beside it.
export const cleanExplanationText = (value: string): string => {
  let text = value.trim();
  text = text.replace(/^according to\s+[^,.;]+?\.(?:docx|pdf|txt|md)\s*[,;:]?\s*/i, "");
  text = text.replace(
    /\b[\w][\w-]*(?: [\w][\w-]*){0,2}\.(?:docx|pdf|txt|md)\b/gi,
    "the source document",
  );
  text = text.replace(/\s{2,}/g, " ").trim();
  if (/^the correct answer is\b/i.test(text)) return "";
  return text;
};

const isGuestExploreCatalog = (value: unknown): value is GuestExploreCatalog => {
  if (!isRecord(value) || !Array.isArray(value.courses) || !Array.isArray(value.quizzes)) {
    return false;
  }
  const validOptionalString = (item: unknown) => item === null || typeof item === "string";
  return (
    value.courses.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === "string" &&
        typeof item.code === "string" &&
        typeof item.title === "string" &&
        typeof item.university === "string" &&
        validOptionalString(item.faculty) &&
        validOptionalString(item.department) &&
        validOptionalString(item.level) &&
        typeof item.is_verified === "boolean" &&
        typeof item.paper_count === "number" &&
        Number.isInteger(item.paper_count) &&
        typeof item.has_reviewed_quiz === "boolean",
    ) &&
    value.quizzes.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.description === "string" &&
        validOptionalString(item.course_code) &&
        validOptionalString(item.course_title) &&
        validOptionalString(item.university) &&
        typeof item.question_count === "number" &&
        Number.isInteger(item.question_count),
    )
  );
};

export async function getGuestExploreCatalog(): Promise<GuestExploreCatalog> {
  const { data, error } = await requireSupabase().rpc("get_guest_explore_catalog");
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Guest Explore has not been enabled for this database. Apply supabase/guest-explore.sql through the authorized migration workflow.",
      );
    }
    throw error;
  }
  if (!isGuestExploreCatalog(data)) {
    throw new Error("Guest Explore returned an invalid catalog response.");
  }
  return data;
}

export async function getUniversities() {
  const { data, error } = await requireSupabase()
    .from("universities")
    .select("id, name")
    .eq("is_active", true)
    .order("name");
  if (error) throw error;
  return (data ?? []) as University[];
}

export async function getPapers(courseId?: string) {
  let query = requireSupabase()
    .from("papers")
    .select(
      "id, course_id, academic_session, semester, exam_year, file_path, page_count, is_verified, created_at",
    )
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  if (courseId) query = query.eq("course_id", courseId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Paper[];
}

export async function getPastPaperIdByPath(path: string) {
  const { data, error } = await requireSupabase()
    .from("papers")
    .select("id")
    .eq("file_path", path)
    .eq("status", "approved")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as { id: string } | null)?.id ?? null;
}

export async function getPaperReaderUrl(path: string) {
  const { data, error } = await requireSupabase()
    .storage.from("contributions")
    .createSignedUrl(path, 600);
  if (error) throw error;
  const readerUrl = new URL(data.signedUrl);
  readerUrl.hash = "toolbar=0&navpanes=0&scrollbar=0";
  return readerUrl.toString();
}

export async function requestPastPaperAccess(paperId: string) {
  const { data, error } = await requireSupabase().rpc("request_past_paper_access", {
    p_paper_id: paperId,
  });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Past-paper library access is not installed yet. Apply supabase/past-paper-library-access.sql.",
      );
    }
    throw error;
  }
  return data as LibraryDocumentAccessResult;
}

export async function getPastPaperReaderUrl(paperId: string) {
  const client = requireSupabase();
  const { data: path, error: pathError } = await client.rpc("get_past_paper_reader_path", {
    p_paper_id: paperId,
  });
  if (pathError) throw pathError;
  if (typeof path !== "string") throw new Error("Could not resolve the past-paper document.");
  const { data, error } = await client.storage.from("contributions").createSignedUrl(path, 600);
  if (error) throw error;
  return data.signedUrl;
}

export async function getPastPaperProgress(paperId: string) {
  const { data, error } = await requireSupabase().rpc("get_my_past_paper_progress", {
    p_paper_id: paperId,
  });
  if (error) throw error;
  return data as LibraryDocumentProgress;
}

export async function savePastPaperProgress(paperId: string, lastPage: number, pageCount: number) {
  const { data, error } = await requireSupabase().rpc("save_past_paper_progress", {
    p_paper_id: paperId,
    p_last_page: lastPage,
    p_page_count: pageCount,
  });
  if (error) throw error;
  return data as { last_page: number; progress_percent: number };
}

export async function getQuestions(paperId: string) {
  const { data, error } = await requireSupabase()
    .from("published_questions")
    .select("id, paper_id, position, prompt, options")
    .eq("paper_id", paperId)
    .order("position");
  if (error) throw error;
  return (data ?? []) as PublicQuestion[];
}

export async function getPublishedQuizSets() {
  const { data, error } = await requireSupabase().rpc("get_published_quiz_sets_for_current_user");
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "The quiz audience labels and optional source paper migration has not been applied yet. Apply supabase/quiz-audience-targeting.sql through the project's authorized migration workflow.",
      );
    }
    throw error;
  }
  return (data ?? []) as QuizSet[];
}

export async function getQuizSetQuestions(quizId: string) {
  const { data, error } = await requireSupabase().rpc("get_quiz_set_questions", {
    p_quiz_id: quizId,
  });
  if (error) throw toError(error);
  return (data ?? []) as PublicQuestion[];
}

export async function getSpeedRunQuestions(quizId: string) {
  const { data, error } = await requireSupabase().rpc("get_speed_run_questions", {
    p_quiz_id: quizId,
  });
  if (error) throw toError(error);
  return (data ?? []) as PublicQuestion[];
}

export async function submitQuizSet(
  quizId: string,
  answers: Record<string, number>,
  durationSeconds: number,
  submissionKey: string,
) {
  const client = requireSupabase();
  const result = await client.rpc("submit_quiz_set_attempt", {
    p_quiz_id: quizId,
    p_answers: answers,
    p_duration_seconds: durationSeconds,
    p_submission_key: submissionKey,
  });
  if (result.error?.code === "PGRST202" || result.error?.code === "42883") {
    const legacyResult = await client.rpc("submit_quiz_set_attempt", {
      p_quiz_id: quizId,
      p_answers: answers,
      p_duration_seconds: durationSeconds,
    });
    if (legacyResult.error) throw toError(legacyResult.error);
    return legacyResult.data as QuizAttempt;
  }
  if (result.error) throw toError(result.error);
  return result.data as QuizAttempt;
}

export async function submitSpeedRun(
  quizId: string,
  answers: Record<string, number>,
  durationSeconds: number,
  submissionKey: string,
) {
  const client = requireSupabase();
  const result = await client.rpc("submit_speed_run_attempt", {
    p_quiz_id: quizId,
    p_answers: answers,
    p_duration_seconds: durationSeconds,
    p_submission_key: submissionKey,
  });
  if (result.error) throw toError(result.error);
  return result.data as QuizAttempt;
}

export async function submitQuiz(
  paperId: string,
  answers: Record<string, number>,
  durationSeconds: number,
) {
  const { data, error } = await requireSupabase().rpc("submit_quiz_attempt", {
    p_paper_id: paperId,
    p_answers: answers,
    p_duration_seconds: durationSeconds,
  });
  if (error) throw error;
  return data as QuizAttempt;
}

export async function getQuizAttempts(userId: string) {
  const client = requireSupabase();
  const [{ data, error }, { data: quizSetAttempts, error: quizSetError }] = await Promise.all([
    client
      .from("quiz_attempts")
      .select(
        "id, paper_id, score_percent, correct_count, total_questions, duration_seconds, created_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    client.rpc("get_my_quiz_set_attempts"),
  ]);
  if (error) throw error;
  if (quizSetError) throw quizSetError;
  return [...((data ?? []) as QuizAttempt[]), ...((quizSetAttempts ?? []) as QuizAttempt[])].sort(
    (first, second) => second.created_at.localeCompare(first.created_at),
  );
}

export async function getQuizAttemptReview(attemptId: string) {
  const { data, error } = await requireSupabase().rpc("get_quiz_attempt_review", {
    p_attempt_id: attemptId,
  });
  if (error) throw toError(error);
  const items = (data ?? []) as QuizAttemptReviewItem[];
  return items.map((item) => ({
    ...item,
    explanation: cleanExplanationText(item.explanation ?? ""),
  }));
}

export async function getSpeedRunReview(attemptId: string) {
  const { data, error } = await requireSupabase().rpc("get_speed_run_review", {
    p_attempt_id: attemptId,
  });
  if (error) throw toError(error);
  const items = (data ?? []) as QuizAttemptReviewItem[];
  return items.map((item) => ({
    ...item,
    explanation: cleanExplanationText(item.explanation ?? ""),
  }));
}

export interface MistakeReviewItem {
  question_id: string;
  prompt: string;
  options: string[];
  correct_index: number;
  selected_index: number | null;
  explanation: string;
  quiz_id: string;
  quiz_title: string;
  course_id: string | null;
  course_code: string | null;
  course_title: string | null;
  times_missed: number;
  last_missed_at: string;
}

export async function getMyMistakes(): Promise<MistakeReviewItem[]> {
  const { data, error } = await requireSupabase().rpc("get_my_mistakes");
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Mistake Review is not installed yet. Apply supabase/mistake-review.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  const items = (data ?? []) as MistakeReviewItem[];
  return items.map((item) => ({
    ...item,
    explanation: cleanExplanationText(item.explanation ?? ""),
  }));
}

export async function getLeaderboard(
  university?: string | null,
  period: "all-time" | "weekly" = "all-time",
) {
  const { data, error } = await requireSupabase().rpc("get_game_leaderboard", {
    p_university: university ?? null,
    p_period: period,
  });
  if (error) throw error;
  return (data ?? []) as Leader[];
}

export async function getDailyChallengeLeaderboard(quizId: string) {
  const { data, error } = await requireSupabase().rpc("get_daily_challenge_leaderboard", {
    p_quiz_id: quizId,
  });
  if (error) throw error;
  return (data ?? []) as DailyChallengeLeader[];
}

export async function getGameProgress() {
  const client = requireSupabase();
  const [{ data, error }, { data: missions, error: missionsError }] = await Promise.all([
    client.rpc("get_my_game_progress"),
    client.rpc("get_my_learning_missions"),
  ]);
  if (error) throw error;
  if (missionsError) {
    if (missionsError.code === "PGRST202" || missionsError.code === "42883") {
      throw new Error(
        "Learning rewards are not installed yet. Apply supabase/learning-rewards.sql through the project's authorized migration workflow.",
      );
    }
    throw missionsError;
  }
  const rewards = missions as LearningMissions & {
    streak_recovery: StreakRecoveryStatus;
    collectibles: ProfileCollectible[];
  };
  return {
    ...(data as Omit<GameProgress, "missions" | "streak_recovery" | "collectibles">),
    missions: rewards,
    streak_recovery: rewards.streak_recovery,
    collectibles: rewards.collectibles,
  };
}

export async function useStreakRecoveryToken() {
  const { data, error } = await requireSupabase().rpc("use_streak_recovery_token");
  if (error) throw error;
  return data as { current_daily_streak: number; tokens_remaining: number };
}

export interface GiveawayCampaign {
  id: string;
  slug: string;
  title: string;
  reward_ngn: number;
  required_days: number;
  starts_at: string;
  ends_at: string;
  max_winners: number;
  spots_left?: number;
  university_filter: string | null;
  terms: string;
  is_active?: boolean;
  created_at?: string;
}

export interface GiveawayStatus {
  campaign: GiveawayCampaign | null;
  best_run_days?: number;
  current_run_days?: number;
  qualified?: boolean;
  studied_today?: boolean;
  claim: {
    id: string;
    status: "pending_review" | "approved" | "rejected" | "paid";
    created_at: string;
    rejection_reason: string | null;
  } | null;
}

export interface GiveawayBoardEntry {
  first_name: string;
  run_days: number;
  best_run_days: number;
  qualified: boolean;
  is_me: boolean;
}

export interface GiveawayClaimResult {
  submitted: boolean;
  already_claimed?: boolean;
  status?: string;
  reason?: string;
  best_run_days?: number;
}

export interface AdminGiveawayClaim {
  id: string;
  campaign_id: string;
  campaign_title: string;
  reward_ngn: number;
  user_id: string;
  full_name: string | null;
  email: string | null;
  university: string | null;
  department: string | null;
  level: string | null;
  status: "pending_review" | "approved" | "rejected" | "paid";
  qualified_run_days: number;
  phone_number: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  rejection_reason: string | null;
  transfer_reference: string | null;
  created_at: string;
  paid_at: string | null;
}

const giveawayNotInstalled = (error: unknown) =>
  isRecord(error) && (error.code === "PGRST202" || error.code === "42883");

export async function getMyGiveawayStatus(): Promise<GiveawayStatus> {
  const { data, error } = await requireSupabase().rpc("get_my_giveaway_status");
  if (error) {
    if (giveawayNotInstalled(error)) return { campaign: null, claim: null };
    throw toError(error);
  }
  return data as GiveawayStatus;
}

export async function getGiveawayBoard(): Promise<GiveawayBoardEntry[]> {
  const { data, error } = await requireSupabase().rpc("get_giveaway_board");
  if (error) {
    if (giveawayNotInstalled(error)) return [];
    throw toError(error);
  }
  return ((data as { board?: GiveawayBoardEntry[] })?.board ?? []) as GiveawayBoardEntry[];
}

export async function submitGiveawayClaim(input: {
  phoneNumber: string;
  deviceFingerprint: string | null;
  bankName: string;
  accountName: string;
  accountNumber: string;
}): Promise<GiveawayClaimResult> {
  const { data, error } = await requireSupabase().rpc("submit_giveaway_claim", {
    p_phone_number: input.phoneNumber,
    p_device_fingerprint: input.deviceFingerprint,
    p_bank_name: input.bankName,
    p_account_name: input.accountName,
    p_account_number: input.accountNumber,
  });
  if (error) throw toError(error);
  return data as GiveawayClaimResult;
}

export async function adminListGiveaways(): Promise<{
  campaigns: GiveawayCampaign[];
  claims: AdminGiveawayClaim[];
}> {
  const { data, error } = await requireSupabase().rpc("admin_list_giveaways");
  if (error) {
    if (giveawayNotInstalled(error)) {
      throw new Error(
        "The giveaway is not installed yet. Apply supabase/streak-giveaway.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return data as { campaigns: GiveawayCampaign[]; claims: AdminGiveawayClaim[] };
}

export async function adminCreateGiveawayCampaign(input: {
  title: string;
  rewardNgn: number;
  requiredDays: number;
  startsAt: string;
  endsAt: string;
  maxWinners: number;
  universityFilter: string | null;
  terms: string;
}): Promise<GiveawayCampaign> {
  const { data, error } = await requireSupabase().rpc(
    "admin_create_giveaway_campaign",
    {
      p_title: input.title,
      p_reward_ngn: input.rewardNgn,
      p_required_days: input.requiredDays,
      p_starts_at: input.startsAt,
      p_ends_at: input.endsAt,
      p_max_winners: input.maxWinners,
      p_university_filter: input.universityFilter,
      p_terms: input.terms,
    },
  );
  if (error) throw toError(error);
  return data as GiveawayCampaign;
}

export async function adminSetGiveawayActive(campaignId: string, isActive: boolean) {
  const { data, error } = await requireSupabase().rpc("admin_set_giveaway_active", {
    p_campaign_id: campaignId,
    p_is_active: isActive,
  });
  if (error) throw toError(error);
  return data as GiveawayCampaign;
}

export async function adminReviewGiveawayClaim(
  claimId: string,
  decision: "approved" | "rejected",
  reason: string | null,
) {
  const { data, error } = await requireSupabase().rpc(
    "admin_review_giveaway_claim",
    { p_claim_id: claimId, p_decision: decision, p_reason: reason },
  );
  if (error) throw toError(error);
  return data;
}

export async function adminMarkGiveawayPaid(
  claimId: string,
  transferReference: string,
) {
  const { data, error } = await requireSupabase().rpc("admin_mark_giveaway_paid", {
    p_claim_id: claimId,
    p_transfer_reference: transferReference,
  });
  if (error) throw toError(error);
  return data;
}

export async function equipProfileCollectible(collectibleId: ProfileCollectibleId | null) {
  const { data, error } = await requireSupabase().rpc("set_profile_collectible", {
    p_collectible_id: collectibleId,
  });
  if (error) throw error;
  return data as {
    collectible_id: ProfileCollectibleId | null;
    category?: "frame" | "theme";
    equipped: boolean;
  };
}

export async function getMyRimblyBillingStatus() {
  const { data, error } = await requireSupabase().rpc("get_my_rimbly_billing_status");
  if (error) throw error;
  return data as RimblyBillingStatus;
}

export interface ProTrialStartResult {
  started: boolean;
  reason: string | null;
  kind?: "new" | "existing";
  days?: number;
  started_at?: string;
  ends_at?: string;
}

export interface AdminProTrialStats {
  total_starts: number;
  new_starts: number;
  existing_starts: number;
  active_now: number;
  converted: number;
  conversion_rate: number | null;
  starts_last_14_days: number;
}

const trialNotInstalled = (error: { code?: string }) =>
  error?.code === "PGRST202" || error?.code === "42883";

// One stable identifier per browser, created on first use. It is one of the
// three trial locks (account, phone number, device), never a tracker.
export function getOrCreateDeviceId(): string {
  const key = "rimbly-device-id";
  const create = () => {
    if (typeof window.crypto?.randomUUID === "function") return window.crypto.randomUUID();
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random()
      .toString(36)
      .slice(2)}`;
  };
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const created = create();
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    // Storage blocked: a per session value still reaches the server, it
    // simply cannot act as a lasting device lock for this browser.
    return create();
  }
}

export async function startMyProTrial(
  phoneNumber: string,
  deviceFingerprint: string | null,
): Promise<ProTrialStartResult> {
  const { data, error } = await requireSupabase().rpc("start_my_pro_trial", {
    p_phone_number: phoneNumber,
    p_device_fingerprint: deviceFingerprint,
  });
  if (error) {
    if (trialNotInstalled(error)) {
      throw new Error(
        "Pro trials are not installed yet. Apply supabase/pro-trial.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return data as ProTrialStartResult;
}

export async function adminGetProTrialStats(): Promise<AdminProTrialStats> {
  const { data, error } = await requireSupabase().rpc("admin_get_pro_trial_stats");
  if (error) {
    if (trialNotInstalled(error)) {
      throw new Error(
        "Pro trials are not installed yet. Apply supabase/pro-trial.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return data as AdminProTrialStats;
}

export async function adminGetAudienceStats(): Promise<AdminAudienceStats> {
  const { data, error } = await requireSupabase().rpc("admin_get_audience_stats");
  if (error) throw toError(error);
  return data as AdminAudienceStats;
}

export interface PromoCodeValidation {
  valid: boolean;
  reason: string | null;
  code?: string;
  discount_percent?: number;
  original_amount_kobo?: number;
  discount_kobo?: number;
  final_amount_kobo?: number;
}

export interface PromoCodeReservation extends PromoCodeValidation {
  redemption_id: string;
}

export interface PromoCodeRedemption {
  activated: boolean;
  plan_id: string;
  code: string;
  expires_at: string;
}

export interface AdminPromoCode {
  id: string;
  code: string;
  discount_percent: number;
  plan_ids: string[];
  max_uses: number | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  redeemed_count: number;
  reserved_count: number;
}

const promoNotInstalled = (error: { code?: string }) =>
  error?.code === "PGRST202" || error?.code === "42883";

export async function validatePromoCode(
  code: string,
  planId: string,
): Promise<PromoCodeValidation> {
  const { data, error } = await requireSupabase().rpc("validate_promo_code", {
    p_code: code,
    p_plan_id: planId,
  });
  if (error) {
    if (promoNotInstalled(error)) {
      throw new Error(
        "Promo codes are not installed yet. Apply supabase/promo-codes.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return data as PromoCodeValidation;
}

export async function reservePromoRedemption(
  code: string,
  planId: string,
): Promise<PromoCodeReservation> {
  const { data, error } = await requireSupabase().rpc("reserve_promo_redemption", {
    p_code: code,
    p_plan_id: planId,
  });
  if (error) {
    if (promoNotInstalled(error)) {
      throw new Error(
        "Promo codes are not installed yet. Apply supabase/promo-codes.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return data as PromoCodeReservation;
}

export async function redeemPromoCode(
  code: string,
  planId: string,
): Promise<PromoCodeRedemption> {
  const { data, error } = await requireSupabase().rpc("redeem_promo_code", {
    p_code: code,
    p_plan_id: planId,
  });
  if (error) {
    if (promoNotInstalled(error)) {
      throw new Error(
        "Promo codes are not installed yet. Apply supabase/promo-codes.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return data as PromoCodeRedemption;
}

export async function adminCreatePromoCode(input: {
  code: string;
  discountPercent: number;
  planIds: string[];
  maxUses: number | null;
  expiresAt: string | null;
}): Promise<AdminPromoCode> {
  const { data, error } = await requireSupabase().rpc("admin_create_promo_code", {
    p_code: input.code,
    p_discount_percent: input.discountPercent,
    p_plan_ids: input.planIds,
    p_max_uses: input.maxUses,
    p_expires_at: input.expiresAt,
  });
  if (error) {
    if (promoNotInstalled(error)) {
      throw new Error(
        "Promo codes are not installed yet. Apply supabase/promo-codes.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return data as AdminPromoCode;
}

export async function adminListPromoCodes(): Promise<AdminPromoCode[]> {
  const { data, error } = await requireSupabase().rpc("admin_list_promo_codes");
  if (error) {
    if (promoNotInstalled(error)) {
      throw new Error(
        "Promo codes are not installed yet. Apply supabase/promo-codes.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return (data ?? []) as AdminPromoCode[];
}

export async function adminSetPromoCodeActive(promoId: string, isActive: boolean) {
  const { data, error } = await requireSupabase().rpc("admin_set_promo_code_active", {
    p_promo_id: promoId,
    p_is_active: isActive,
  });
  if (error) {
    if (promoNotInstalled(error)) {
      throw new Error(
        "Promo codes are not installed yet. Apply supabase/promo-codes.sql through the project's authorized migration workflow.",
      );
    }
    throw toError(error);
  }
  return data as { id: string; code: string; is_active: boolean };
}

export interface MyRatingState {
  has_rated: boolean;
  stars: number | null;
  snoozed_until: string | null;
  is_snoozed: boolean;
}

export interface AppRating {
  id: string;
  user_id: string;
  stars: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminRating extends AppRating {
  full_name: string;
  university: string | null;
}

export interface AdminRatingsSummary {
  average_rating: number | null;
  total_count: number;
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
}

const ratingsNotInstalled = (error: { code?: string }) =>
  error?.code === "PGRST202" || error?.code === "42883";

const ratingsSetupError = () =>
  new Error(
    "App ratings are not installed yet. Apply supabase/app-ratings.sql through the project's authorized migration workflow.",
  );

export async function getMyRatingState(): Promise<MyRatingState> {
  const { data, error } = await requireSupabase().rpc("get_my_rating_state");
  if (error) {
    if (ratingsNotInstalled(error)) throw ratingsSetupError();
    throw toError(error);
  }
  return data as MyRatingState;
}

export async function submitMyRating(stars: number, comment: string | null): Promise<AppRating> {
  const { data, error } = await requireSupabase().rpc("submit_my_rating", {
    p_stars: stars,
    p_comment: comment,
  });
  if (error) {
    if (ratingsNotInstalled(error)) throw ratingsSetupError();
    throw toError(error);
  }
  return data as AppRating;
}

export async function snoozeMyRatingPrompt(): Promise<{
  snoozed_until: string;
  is_snoozed: boolean;
}> {
  const { data, error } = await requireSupabase().rpc("snooze_my_rating_prompt");
  if (error) {
    if (ratingsNotInstalled(error)) throw ratingsSetupError();
    throw toError(error);
  }
  return data as { snoozed_until: string; is_snoozed: boolean };
}

export async function adminGetRatingsSummary(): Promise<AdminRatingsSummary> {
  const { data, error } = await requireSupabase().rpc("admin_get_ratings_summary");
  if (error) {
    if (ratingsNotInstalled(error)) throw ratingsSetupError();
    throw toError(error);
  }
  return data as AdminRatingsSummary;
}

export async function adminListRatings(limit = 50, offset = 0): Promise<AdminRating[]> {
  const { data, error } = await requireSupabase().rpc("admin_list_ratings", {
    p_limit: limit,
    p_offset: offset,
  });
  if (error) {
    if (ratingsNotInstalled(error)) throw ratingsSetupError();
    throw toError(error);
  }
  return (data ?? []) as AdminRating[];
}

export async function recordLibraryConversionEvent(
  eventName: "pro_checkout_started" | "pro_subscription_activated",
  documentId?: string,
  planId?: RimblyPlanId,
) {
  const { data, error } = await requireSupabase().rpc("record_library_conversion_event", {
    p_event_name: eventName,
    p_document_id: documentId ?? null,
    p_plan_id: planId ?? null,
    p_metadata: {},
  });
  if (error) throw error;
  return data as number;
}

export async function getLibraryAccessStatus() {
  const { data, error } = await requireSupabase().rpc("get_my_library_access_status");
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Past-paper library access is not installed yet. Apply supabase/past-paper-library-access.sql.",
      );
    }
    throw error;
  }
  return data as LibraryAccessStatus;
}

export async function getAdminQuizSets() {
  const { data, error } = await requireSupabase().rpc("admin_list_quiz_sets_with_audience");
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "The quiz audience labels and optional source paper migration has not been applied yet. Apply supabase/quiz-audience-targeting.sql through the project's authorized migration workflow.",
      );
    }
    throw error;
  }
  return (data ?? []) as AdminQuizSet[];
}

export async function getAdminQuizDraft(quizId: string) {
  const { data, error } = await requireSupabase().rpc("admin_get_quiz_draft_with_audience", {
    p_quiz_id: quizId,
  });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "The quiz audience labels and optional source paper migration has not been applied yet. Apply supabase/quiz-audience-targeting.sql through the project's authorized migration workflow.",
      );
    }
    throw error;
  }
  return data as AdminQuizDraft;
}

export interface AdminQuizPaperSuggestion {
  paper_id: string;
  course_code: string;
  course_title: string;
  university: string;
  academic_session: string | null;
  semester: string | null;
  exam_year: number | null;
  linked_quiz_count: number;
  score: number;
  reason: string | null;
}

export interface AdminUnlinkedQuiz {
  id: string;
  title: string;
  status: string;
  question_count: number;
  audience_university: string | null;
  audience_department: string | null;
  audience_level: string | null;
  created_at: string;
  suggestions: AdminQuizPaperSuggestion[];
}

export interface AdminPaperQuizSuggestion {
  quiz_id: string;
  title: string;
  status: string;
  question_count: number;
  score: number;
  reason: string | null;
}

export interface AdminUnlinkedPaper {
  id: string;
  course_id: string;
  course_code: string;
  course_title: string;
  university: string;
  academic_session: string | null;
  semester: string | null;
  exam_year: number | null;
  created_at: string;
  suggestions: AdminPaperQuizSuggestion[];
}

export interface AdminLinkablePaper {
  id: string;
  course_code: string;
  course_title: string;
  university: string;
  academic_session: string | null;
  semester: string | null;
  exam_year: number | null;
  linked_quiz_count: number;
}

export interface AdminQuizPaperPair {
  quiz_id: string;
  quiz_title: string;
  quiz_status: string;
  paper_id: string | null;
  course_code?: string | null;
  course_title?: string | null;
  university?: string | null;
  academic_session?: string | null;
  semester?: string | null;
  exam_year?: number | null;
  previous_paper_id?: string | null;
}

export interface AdminQuizPaperLinks {
  counts: {
    unlinked_quizzes: number;
    unlinked_papers: number;
    linked_pairs: number;
  };
  unlinked_quizzes: AdminUnlinkedQuiz[];
  unlinked_papers: AdminUnlinkedPaper[];
  all_papers: AdminLinkablePaper[];
  linked_pairs: AdminQuizPaperPair[];
}

const quizPaperLinkNotInstalled = (error: { code?: string }) =>
  error?.code === "PGRST202" || error?.code === "42883";

const quizPaperLinkError = (error: { code?: string }) => {
  if (quizPaperLinkNotInstalled(error)) {
    return new Error(
      "Quiz and paper linking is not installed yet. Apply supabase/admin-link-quiz-paper.sql through the project's authorized migration workflow.",
    );
  }
  return toError(error);
};

export async function getAdminQuizPaperLinks(): Promise<AdminQuizPaperLinks> {
  const { data, error } = await requireSupabase().rpc("admin_get_quiz_paper_links");
  if (error) throw quizPaperLinkError(error);
  return data as AdminQuizPaperLinks;
}

export async function adminLinkQuizToPaper(
  quizId: string,
  paperId: string,
): Promise<AdminQuizPaperPair> {
  const { data, error } = await requireSupabase().rpc("admin_link_quiz_to_paper", {
    p_quiz_id: quizId,
    p_paper_id: paperId,
  });
  if (error) throw quizPaperLinkError(error);
  return data as AdminQuizPaperPair;
}

export async function adminUnlinkQuizFromPaper(quizId: string): Promise<AdminQuizPaperPair> {
  const { data, error } = await requireSupabase().rpc("admin_unlink_quiz_from_paper", {
    p_quiz_id: quizId,
  });
  if (error) throw quizPaperLinkError(error);
  return data as AdminQuizPaperPair;
}

export async function getAdminQuizPapers() {
  const { data, error } = await requireSupabase().rpc("admin_list_quiz_papers");
  if (error) throw error;
  return (data ?? []) as AdminQuizPaper[];
}

export async function createAdminQuizRevision(quizId: string) {
  const { data, error } = await requireSupabase().rpc("admin_create_quiz_revision", {
    p_quiz_id: quizId,
  });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Published-quiz revisions are not installed yet. Apply supabase/quiz-revisions.sql through the project's authorized migration workflow.",
      );
    }
    throw error;
  }
  return data as string;
}

export async function takeOverAdminQuizDraft(quizId: string) {
  const { error } = await requireSupabase().rpc("admin_take_over_quiz_draft", {
    p_quiz_id: quizId,
  });
  if (error) throw error;
}

export async function publishAdminQuiz(quizId: string) {
  const { error } = await requireSupabase().rpc("admin_publish_quiz", {
    p_quiz_id: quizId,
  });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Direct quiz publishing is not installed yet. Apply supabase/quiz-revisions.sql through the project's authorized migration workflow.",
      );
    }
    throw error;
  }
}

export async function archiveAdminQuizSet(quizId: string) {
  const { error } = await requireSupabase().rpc("admin_archive_quiz_set", {
    p_quiz_id: quizId,
  });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Quiz deletion is not installed yet. Apply supabase/quiz-revisions.sql through the project's authorized migration workflow.",
      );
    }
    throw error;
  }
}

export async function saveAdminQuizDraft(input: {
  id: string | null;
  title: string;
  description: string;
  paperId: string | null;
  audienceUniversity: string;
  audienceDepartment: string;
  audienceLevel: string;
  sourceFile?: File | null;
  questions: Array<{
    prompt: string;
    options: string[];
    correct_index: number | null;
    explanation: string;
    review_status: QuizQuestionReviewStatus;
    source_page: number | null;
    source_note: string;
  }>;
}) {
  const client = requireSupabase();
  let sourcePath: string | null = null;
  if (input.sourceFile) {
    if (
      input.sourceFile.size > 20 * 1024 * 1024 ||
      !["application/pdf", "image/jpeg", "image/png"].includes(input.sourceFile.type)
    ) {
      throw new Error("Choose a PDF, JPG, or PNG source document up to 20 MB.");
    }
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error("Sign in again before saving this quiz.");
    sourcePath = `${userData.user.id}/quiz-sources/${crypto.randomUUID()}-${input.sourceFile.name}`;
    const { error: uploadError } = await client.storage
      .from("contributions")
      .upload(sourcePath, input.sourceFile, {
        contentType: input.sourceFile.type,
        upsert: false,
      });
    if (uploadError) throw uploadError;
  }
  const { data, error } = await client.rpc("admin_save_quiz_draft_with_audience", {
    p_quiz_id: input.id,
    p_title: input.title,
    p_description: input.description,
    p_paper_id: input.paperId,
    p_questions: input.questions,
    p_source_file_path: sourcePath,
    p_source_file_name: input.sourceFile?.name ?? null,
    p_audience_university: input.audienceUniversity || null,
    p_audience_department: input.audienceDepartment || null,
    p_audience_level: input.audienceLevel || null,
  });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "The quiz audience labels and optional source paper migration has not been applied yet. Apply supabase/quiz-audience-targeting.sql through the project's authorized migration workflow.",
      );
    }
    throw error;
  }
  return data as string;
}

export async function requestAdminQuizReview(quizId: string) {
  const { error } = await requireSupabase().rpc("admin_request_quiz_review", {
    p_quiz_id: quizId,
  });
  if (error) throw error;
}

export async function reviewAdminQuiz(quizId: string, decision: "publish" | "needs_revision") {
  const { error } = await requireSupabase().rpc("admin_review_quiz_set", {
    p_quiz_id: quizId,
    p_decision: decision,
  });
  if (error) throw error;
}

type ExtractedQuizQuestion = {
  prompt: string;
  options: string[];
  correct_index: number | null;
  explanation: string;
  source_page: number | null;
  source_note: string;
};

type GroqSourceImage = {
  page_number: number;
  data_url: string;
};

type QuizExtractionResponse = {
  error?: unknown;
  questions?: unknown;
  retry_after_seconds?: unknown;
};

const MAX_AUTOMATIC_RATE_LIMIT_WAIT_SECONDS = 90;

const getRetryAfterSeconds = (response: Response, data: QuizExtractionResponse | null) => {
  const bodyValue = data?.retry_after_seconds;
  if (typeof bodyValue === "number" && Number.isFinite(bodyValue) && bodyValue >= 0) {
    return Math.max(1, Math.ceil(bodyValue));
  }
  const headerValue = response.headers.get("retry-after");
  if (!headerValue) return null;
  const headerSeconds = Number(headerValue);
  if (Number.isFinite(headerSeconds) && headerSeconds >= 0)
    return Math.max(1, Math.ceil(headerSeconds));
  const retryAt = Date.parse(headerValue);
  return Number.isNaN(retryAt) ? null : Math.max(1, Math.ceil((retryAt - Date.now()) / 1000));
};

const formatRetryDelay = (seconds: number) =>
  seconds < 60
    ? `${seconds} seconds`
    : `${Math.floor(seconds / 60)} minute${Math.floor(seconds / 60) === 1 ? "" : "s"}${seconds % 60 ? ` ${seconds % 60} seconds` : ""}`;

async function waitForRateLimit(seconds: number, onProgress: (progress: string) => void) {
  const retryAt = Date.now() + seconds * 1000;
  while (Date.now() < retryAt) {
    const remaining = Math.max(1, Math.ceil((retryAt - Date.now()) / 1000));
    onProgress(`Groq is rate-limiting extraction. Retrying in ${remaining}s…`);
    await new Promise((resolve) => setTimeout(resolve, Math.min(1000, remaining * 1000)));
  }
}

async function renderPaperPages(
  filePath: string,
  onProgress: (progress: string) => void,
): Promise<GroqSourceImage[]> {
  const signedUrl = await getPaperReaderUrl(filePath);
  const response = await fetch(signedUrl);
  if (!response.ok) throw new Error("Could not read the original paper for extraction.");
  const file = await response.blob();
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("The original paper exceeds the 20 MB extraction limit.");
  }

  const isPdf = file.type === "application/pdf" || /\.pdf(?:$|[?#])/i.test(filePath);
  if (!isPdf) {
    const image = await createImageBitmap(file);
    try {
      const scale = Math.min(2, 1440 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("Could not prepare the original image for extraction.");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return [{ page_number: 1, data_url: canvas.toDataURL("image/jpeg", 0.72) }];
    } finally {
      image.close();
    }
  }

  const [{ getDocument, GlobalWorkerOptions }, workerModule] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  GlobalWorkerOptions.workerSrc = workerModule.default;
  const loadingTask = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdfDocument = await loadingTask.promise;
  try {
    if (pdfDocument.numPages > 60) {
      throw new Error("PDF extraction is limited to 60 pages per run. Split the paper and retry.");
    }
    const pages: GroqSourceImage[] = [];
    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
      onProgress(`Preparing PDF page ${pageNumber} of ${pdfDocument.numPages}…`);
      const page = await pdfDocument.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(2, 1280 / Math.max(baseViewport.width, baseViewport.height));
      const viewport = page.getViewport({ scale });
      const canvas = window.document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("Could not render a page of the original PDF.");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      pages.push({
        page_number: pageNumber,
        data_url: canvas.toDataURL("image/jpeg", 0.72),
      });
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
    }
    return pages;
  } finally {
    await loadingTask.destroy();
  }
}

export async function extractAdminQuizQuestions(
  paperId: string,
  filePath: string,
  onProgress: (progress: string) => void = () => {},
) {
  const sourceImages = await renderPaperPages(filePath, onProgress);
  const questions: ExtractedQuizQuestion[] = [];
  const client = requireSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) throw new Error("Sign in again before extracting questions.");

  const batches: GroqSourceImage[][] = [];
  let currentBatch: GroqSourceImage[] = [];
  let currentBatchSize = 0;
  for (const image of sourceImages) {
    if (image.data_url.length > 2_500_000) {
      throw new Error(`PDF page ${image.page_number} is too large to send for extraction.`);
    }
    if (
      currentBatch.length &&
      (currentBatch.length >= 3 || currentBatchSize + image.data_url.length > 3_500_000)
    ) {
      batches.push(currentBatch);
      currentBatch = [];
      currentBatchSize = 0;
    }
    currentBatch.push(image);
    currentBatchSize += image.data_url.length;
  }
  if (currentBatch.length) batches.push(currentBatch);

  for (const batch of batches) {
    onProgress(`Extracting pages ${batch[0].page_number}–${batch.at(-1)!.page_number}…`);
    try {
      let rateLimitRetries = 0;
      while (true) {
        const response = await fetch("/api/extract-quiz-questions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${sessionData.session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ paper_id: paperId, images: batch }),
        });
        let data: QuizExtractionResponse | null = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }
        if (response.status === 429) {
          const retryAfterSeconds = getRetryAfterSeconds(response, data) ?? 5;
          if (
            rateLimitRetries === 0 &&
            retryAfterSeconds <= MAX_AUTOMATIC_RATE_LIMIT_WAIT_SECONDS
          ) {
            rateLimitRetries += 1;
            await waitForRateLimit(retryAfterSeconds, onProgress);
            continue;
          }
          throw new Error(
            `Groq is still rate-limited. Try again in ${formatRetryDelay(retryAfterSeconds)}.`,
          );
        }
        if (!response.ok) {
          throw new Error(
            typeof data?.error === "string" ? data.error : "Question extraction failed.",
          );
        }
        if (!Array.isArray(data?.questions)) {
          throw new Error("The extraction service returned an invalid question list.");
        }
        questions.push(
          ...(data.questions as ExtractedQuizQuestion[]).map((question) => ({
            ...question,
            source_page: question.source_page ?? (batch.length === 1 ? batch[0].page_number : null),
          })),
        );
        break;
      }
    } catch (batchError) {
      if (!questions.length) throw batchError;
      return {
        questions,
        warning: `Extraction stopped after ${questions.length} suggestions: ${batchError instanceof Error ? batchError.message : "The next page batch failed."}`,
      };
    }
  }
  return { questions, warning: null };
}

export async function getBattleOpponents(search: string) {
  const { data, error } = await requireSupabase().rpc("search_battle_opponents", {
    p_search: search,
  });
  if (error) throw toError(error);
  return (data ?? []) as BattleOpponent[];
}

export async function touchPresence() {
  const { error } = await requireSupabase().rpc("touch_my_presence");
  if (error) throw toError(error);
}

export async function createBattle(quizId: string, opponentId: string) {
  const { data, error } = await requireSupabase().rpc("create_battle_challenge", {
    p_quiz_id: quizId,
    p_opponent_id: opponentId,
  });
  if (error) throw toError(error);
  return data as string;
}

export async function createOpenBattleChallenge(quizId: string) {
  const { data, error } = await requireSupabase().rpc("create_open_battle_challenge", {
    p_quiz_id: quizId,
  });
  if (error) throw toError(error);
  if (typeof data !== "string") {
    throw new Error("The server returned an invalid battle invite.");
  }
  return data;
}

export async function getOpenBattleChallenge(battleId: string): Promise<OpenBattleInvite> {
  const { data, error } = await requireSupabase().rpc("get_open_battle_challenge", {
    p_battle_id: battleId,
  });
  if (error) throw toError(error);
  const invite = Array.isArray(data) ? data[0] : null;
  const inviteStatuses: OpenBattleInvite["status"][] = [
    "open",
    "expired",
    "claimed",
    "cancelled",
    "owner",
  ];
  if (
    !isRecord(invite) ||
    typeof invite.status !== "string" ||
    !inviteStatuses.includes(invite.status as OpenBattleInvite["status"]) ||
    typeof invite.quiz_title !== "string" ||
    typeof invite.challenger_name !== "string" ||
    typeof invite.university !== "string"
  ) {
    throw new Error("The server returned an invalid battle invite.");
  }
  return {
    status: invite.status as OpenBattleInvite["status"],
    quiz_title: invite.quiz_title,
    challenger_name: invite.challenger_name,
    university: invite.university,
  };
}

export async function acceptOpenBattleChallenge(battleId: string) {
  const { error } = await requireSupabase().rpc("accept_open_battle_challenge", {
    p_battle_id: battleId,
  });
  if (error) throw toError(error);
}

export async function getBattles() {
  const { data, error } = await requireSupabase().rpc("list_my_battles");
  if (error) throw toError(error);
  return (data ?? []) as Battle[];
}

export async function getUniversityBattleActivity(): Promise<UniversityBattleActivity> {
  const { data, error } = await requireSupabase().rpc("get_university_battle_activity");
  if (error) throw toError(error);
  const activity = Array.isArray(data) ? data[0] : null;
  if (
    !isRecord(activity) ||
    (activity.completed_battles_this_week !== null &&
      (typeof activity.completed_battles_this_week !== "number" ||
        !Number.isInteger(activity.completed_battles_this_week) ||
        activity.completed_battles_this_week < 0)) ||
    !Array.isArray(activity.recent_battles) ||
    activity.recent_battles.some(
      (battle) =>
        !isRecord(battle) ||
        typeof battle.quiz_title !== "string" ||
        typeof battle.completed_at !== "string",
    )
  ) {
    throw new Error("The server returned invalid university battle activity.");
  }
  return {
    completed_battles_this_week:
      activity.completed_battles_this_week === null
        ? null
        : Number(activity.completed_battles_this_week),
    recent_battles: activity.recent_battles.map((battle) => ({
      quiz_title: String(battle.quiz_title),
      completed_at: String(battle.completed_at),
    })),
  };
}

export async function respondToBattle(battleId: string, accept: boolean) {
  const { error } = await requireSupabase().rpc("respond_to_battle_challenge", {
    p_battle_id: battleId,
    p_accept: accept,
  });
  if (error) throw toError(error);
}

export async function cancelBattle(battleId: string) {
  const { error } = await requireSupabase().rpc("cancel_battle_challenge", {
    p_battle_id: battleId,
  });
  if (error) throw toError(error);
}

export async function getBattleQuestions(battleId: string) {
  const { data, error } = await requireSupabase().rpc("get_battle_questions", {
    p_battle_id: battleId,
  });
  if (error) throw toError(error);
  return (data ?? []) as PublicQuestion[];
}

export async function submitBattle(battleId: string, answers: Record<string, number>) {
  const { data, error } = await requireSupabase().rpc("submit_battle_attempt", {
    p_battle_id: battleId,
    p_answers: answers,
  });
  if (error) throw toError(error);
  return data as {
    battle_id: string;
    correct_count: number;
    total_questions: number;
    duration_seconds: number;
    status: "waiting_for_opponent" | "completed";
    winner_id: string | null;
    is_draw: boolean;
    your_streak: number;
    points_earned: number;
  };
}

export async function getSavedCourseIds(userId: string) {
  const { data, error } = await requireSupabase()
    .from("saved_courses")
    .select("course_id")
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []).map((row) => row.course_id as string);
}

export async function toggleSavedCourse(userId: string, courseId: string, saved: boolean) {
  const client = requireSupabase();
  const result = saved
    ? await client.from("saved_courses").delete().eq("user_id", userId).eq("course_id", courseId)
    : await client.from("saved_courses").insert({ user_id: userId, course_id: courseId });
  if (result.error) throw result.error;
}

export async function getNotifications(userId: string) {
  const { data, error } = await requireSupabase()
    .from("notifications")
    .select("id, title, body, type, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as AppNotification[];
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const { error } = await requireSupabase()
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

export async function markNotificationsRead(userId: string) {
  const { error } = await requireSupabase()
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

export async function deleteOwnAccount() {
  const { data, error } = await requireSupabase().functions.invoke("account-delete");
  if (error) {
    if (error.context instanceof Response) {
      const payload = (await error.context.clone().json()) as { error?: unknown };
      if (typeof payload.error === "string") throw new Error(payload.error);
    }
    throw error;
  }
  if (data?.error) throw new Error(data.error);
  if (data?.deleted !== true) throw new Error("The account deletion request was not completed.");
}

export async function getContributions(userId: string) {
  const { data, error } = await requireSupabase()
    .from("contributions")
    .select("id, course_code, course_title, exam_year, status, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Contribution[];
}

export async function createContribution(
  userId: string,
  contributor: { name: string; email: string },
  course: {
    university: string;
    course_code: string;
    course_title: string;
    exam_year: number;
    notes: string;
  },
  file: File,
  submissionKey: string,
) {
  const client = requireSupabase();
  const safeFileName = file.name.replace(/[^\p{L}\p{N}._-]/gu, "_").slice(0, 120) || "upload";
  const path = `${userId}/${crypto.randomUUID()}-${safeFileName}`;
  const { error: uploadError } = await client.storage.from("contributions").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const result = await client.rpc("submit_contribution", {
    p_submission_key: submissionKey,
    p_university: course.university,
    p_course_code: course.course_code,
    p_course_title: course.course_title,
    p_exam_year: course.exam_year,
    p_notes: course.notes,
    p_question_file_name: file.name,
    p_storage_path: path,
  });

  if (result.error?.code === "PGRST202" || result.error?.code === "42883") {
    const legacyResult = await client
      .from("contributions")
      .insert({
        user_id: userId,
        name: contributor.name,
        email: contributor.email,
        university: course.university,
        course_code: course.course_code,
        course_title: course.course_title,
        exam_year: course.exam_year,
        notes: course.notes,
        question_file_name: file.name,
        storage_path: path,
      })
      .select("id, course_code, course_title, exam_year, status, created_at")
      .single();
    if (legacyResult.error) throw legacyResult.error;
    return legacyResult.data as Contribution;
  }
  if (result.error) throw result.error;

  const contribution = result.data as Contribution & { storage_path?: string };
  if (contribution.storage_path && contribution.storage_path !== path) {
    const { error: cleanupError } = await client.storage.from("contributions").remove([path]);
    if (cleanupError)
      console.error("Could not remove the duplicate contribution file.", cleanupError);
  }
  return contribution;
}

export async function createSuggestion(
  userId: string,
  contributor: { name: string; email: string },
  category: string,
  context: string,
  suggestion: string,
) {
  const { error } = await requireSupabase().from("suggestions").insert({
    user_id: userId,
    name: contributor.name,
    email: contributor.email,
    category,
    context,
    suggestion,
  });
  if (error) throw error;
}

export async function getAdminAccess() {
  const client = requireSupabase();
  const { error: acceptanceError } = await client.rpc("admin_accept_invitation");
  if (acceptanceError) throw acceptanceError;
  const { data, error } = await client.rpc("admin_get_access");
  if (error) throw error;
  return data as AdminAccess | null;
}

export async function getAdminOverview() {
  const { data, error } = await requireSupabase().rpc("admin_get_overview");
  if (error) throw error;
  return data as AdminOverview;
}

export async function getAdminActivationMetrics() {
  const { data, error } = await requireSupabase().rpc("admin_get_activation_metrics");
  if (error) throw error;
  return (data?.[0] ?? null) as AdminActivationMetrics | null;
}

export async function recordReviewedQuizActivation(attemptId: string) {
  const { error } = await requireSupabase().rpc("record_reviewed_quiz_activation", {
    p_attempt_id: attemptId,
  });
  if (error) throw error;
}

export async function getAmbassadorDashboard() {
  const { data, error } = await requireSupabase().rpc("get_ambassador_dashboard");
  if (error) throw error;
  return ((data ?? [])[0] ?? null) as AmbassadorDashboard | null;
}

export async function getAmbassadorPayoutSummary() {
  const { data, error } = await requireSupabase().rpc("get_my_ambassador_payout_summary");
  if (error?.code === "PGRST202" || error?.code === "42883") {
    throw new Error(
      "Ambassador payouts are not configured yet. Apply supabase/learning-rewards.sql last, then reload the Supabase schema.",
    );
  }
  if (error) throw error;
  return ((data ?? [])[0] ?? null) as AmbassadorPayoutSummary | null;
}

export async function saveAmbassadorPayoutAccount(input: {
  accountName: string;
  bankName: string;
  accountNumber: string;
}) {
  const { error } = await requireSupabase().rpc("save_my_ambassador_payout_account", {
    p_account_name: input.accountName,
    p_bank_name: input.bankName,
    p_account_number: input.accountNumber,
  });
  if (error?.code === "PGRST202" || error?.code === "42883") {
    throw new Error(
      "Ambassador payouts are not configured yet. Apply supabase/learning-rewards.sql last, then reload the Supabase schema.",
    );
  }
  if (error) throw error;
}

export async function agreeToAmbassadorTerms() {
  const { data, error } = await requireSupabase().rpc("become_ambassador", {
    p_terms_version: "2026-11-v1",
  });
  if (error) throw error;
  const dashboard = (data ?? [])[0] as AmbassadorDashboard | undefined;
  if (!dashboard?.invite_code) throw new Error("Ambassador setup returned no invite code.");
  return dashboard;
}

export async function getAmbassadorDashboardV2() {
  const { data, error } = await requireSupabase().rpc("get_ambassador_dashboard_v2");
  if (error) {
    // The v2 program ships as supabase/ambassador-program-v2.sql. Until it is
    // applied, fall back quietly so the existing ambassador page keeps working.
    if (error.code === "PGRST202" || error.code === "42883") return null;
    throw error;
  }
  return ((data ?? [])[0] ?? null) as AmbassadorDashboardV2 | null;
}

export async function applyForAmbassador(input: {
  whyPromote: string;
  promotionPlan: string;
  audienceChannels: string;
}) {
  const { data, error } = await requireSupabase().rpc("apply_for_ambassador", {
    p_why_promote: input.whyPromote,
    p_promotion_plan: input.promotionPlan,
    p_audience_channels: input.audienceChannels,
  });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Ambassador applications are not open yet. Apply supabase/ambassador-program-v2.sql, then try again.",
      );
    }
    throw error;
  }
  const result = (data ?? [])[0] as AmbassadorApplicationResult | undefined;
  if (!result) throw new Error("Your application was not recorded. Please try again.");
  return result;
}

export async function getAdminAmbassadors() {
  const { data, error } = await requireSupabase().rpc("admin_list_ambassador_payouts");
  if (error?.code === "PGRST202" || error?.code === "42883") {
    throw new Error(
      "Ambassador payout details are not available yet. Apply supabase/learning-rewards.sql last, then reload the Supabase schema.",
    );
  }
  if (error) throw error;
  return (data ?? []) as AdminAmbassador[];
}

export async function recordAmbassadorPayout(userId: string, transferReference: string) {
  const { data, error } = await requireSupabase().rpc("record_ambassador_payout", {
    p_ambassador_user_id: userId,
    p_transfer_reference: transferReference,
  });
  if (error?.code === "PGRST202" || error?.code === "42883") {
    throw new Error(
      "Ambassador payout recording is not available yet. Apply supabase/learning-rewards.sql last, then reload the Supabase schema.",
    );
  }
  if (error) throw error;
  return Number(data);
}

export async function setAdminAmbassadorStatus(
  userId: string,
  status: "active" | "paused" | "removed",
) {
  const { error } = await requireSupabase().rpc("admin_set_ambassador_status", {
    p_user_id: userId,
    p_status: status,
  });
  if (error) throw error;
}

export async function getAdminContributions() {
  const { data, error } = await requireSupabase().rpc("admin_list_contributions");
  if (error) throw error;
  return (data ?? []) as AdminContribution[];
}

export async function reviewAdminContribution(
  contributionId: string,
  decision: "approved" | "rejected",
  reason: string | null,
) {
  const { error } = await requireSupabase().rpc("admin_review_contribution", {
    p_contribution_id: contributionId,
    p_decision: decision,
    p_reason: reason,
  });
  if (error) throw error;
}

export async function getAdminAuditLogs() {
  const { data, error } = await requireSupabase().rpc("admin_list_audit_logs", { p_limit: 100 });
  if (error) throw error;
  return (data ?? []) as AdminAuditLog[];
}

export async function getAdminContributionUrl(path: string) {
  const { data, error } = await requireSupabase()
    .storage.from("contributions")
    .createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function inviteAdmin(email: string, role: AdminAccess["role"]) {
  const client = requireSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) throw new Error("Sign in again before sending a team invitation.");

  let response: Response;
  try {
    response = await fetch("/api/admin-invite", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, role }),
    });
  } catch {
    throw new Error("The invitation service could not be reached. Refresh and try again.");
  }

  const result = (await response.json().catch(() => null)) as { error?: unknown } | null;
  if (!response.ok) {
    throw new Error(
      typeof result?.error === "string" ? result.error : "Could not invite this team member.",
    );
  }
}

export async function getAdminTeam() {
  const { data, error } = await requireSupabase().rpc("admin_list_team");
  if (error) throw error;
  return (data ?? []) as AdminTeamMember[];
}

export async function inviteStudentAsAdmin(userId: string, email: string) {
  const { error } = await requireSupabase().rpc("admin_record_invitation", {
    p_user_id: userId,
    p_email: email,
    p_role_id: "admin",
  });
  if (error) throw error;
}

export async function sendAdminBroadcastNotification(title: string, body: string) {
  const { data, error } = await requireSupabase().rpc("admin_send_broadcast_notification", {
    p_title: title,
    p_body: body,
  });
  if (error) throw error;
  return data as number;
}

export async function updateAdminTeamMember(
  userId: string,
  role: AdminAccess["role"],
  status: AdminTeamMember["status"],
) {
  const { error } = await requireSupabase().rpc("admin_update_team_member", {
    p_user_id: userId,
    p_role_id: role,
    p_status: status,
  });
  if (error) throw error;
}

export async function getAdminStudents(search: string) {
  const { data, error } = await requireSupabase().rpc("admin_list_students", {
    p_search: search,
  });
  if (error) {
    if (["PGRST202", "PGRST204", "42883", "42P01", "42703", "42804"].includes(error.code ?? "")) {
      throw new Error(
        "Student management SQL is missing or outdated. Apply supabase/admin-management.sql again, then reload the admin page.",
      );
    }
    if (error.code === "42501") {
      throw new Error("Your admin role does not have permission to manage student accounts.");
    }
    throw error;
  }
  return (data ?? []) as AdminStudent[];
}

export async function setAdminStudentSuspension(userId: string, suspended: boolean) {
  const { data, error } = await requireSupabase().functions.invoke("admin-student-access", {
    body: { userId, suspended },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
}

export async function getAdminPapers() {
  const { data, error } = await requireSupabase().rpc("admin_list_editable_papers");
  if (error) throw error;
  return (data ?? []) as AdminPaper[];
}

export async function updateAdminPaper(input: AdminPaperUpdateInput) {
  const { error } = await requireSupabase().rpc("admin_update_paper", {
    p_paper_id: input.paperId,
    p_university: input.university,
    p_course_code: input.courseCode,
    p_course_title: input.courseTitle,
    p_faculty: input.faculty || null,
    p_department: input.department || null,
    p_level: input.level || null,
    p_course_semester: input.courseSemester || null,
    p_course_verified: input.courseVerified,
    p_academic_session: input.academicSession,
    p_semester: input.semester || null,
    p_exam_year: input.examYear,
    p_paper_verified: input.paperVerified,
    p_replacement_file_path: input.replacementFilePath || null,
  });
  if (error) throw error;
}

export async function uploadAdminPaperReplacement(file: File) {
  if (
    file.size > 20 * 1024 * 1024 ||
    !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
  ) {
    throw new Error("Choose a PDF, JPG, or PNG file up to 20 MB.");
  }
  const client = requireSupabase();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) throw new Error("Sign in again before replacing a past paper.");

  const safeName = file.name.replace(/[\\/]/g, "_");
  const filePath = `${userData.user.id}/admin/${crypto.randomUUID()}-${safeName}`;
  const { error } = await client.storage.from("contributions").upload(filePath, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return filePath;
}

export async function removeAdminPaperFile(filePath: string) {
  const { error } = await requireSupabase().storage.from("contributions").remove([filePath]);
  if (error) throw error;
}

export async function publishAdminPaper(
  metadata: {
    university: string;
    courseCode: string;
    courseTitle: string;
    level: string;
    semester: string;
    academicSession: string;
    examYear: number;
  },
  file: File,
) {
  const client = requireSupabase();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) throw new Error("Sign in again before uploading a paper.");

  const filePath = `${userData.user.id}/admin/${crypto.randomUUID()}-${file.name}`;
  const { error: uploadError } = await client.storage.from("contributions").upload(filePath, file, {
    contentType: file.type,
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const { data, error } = await client.rpc("admin_publish_paper", {
    p_university: metadata.university,
    p_course_code: metadata.courseCode,
    p_course_title: metadata.courseTitle,
    p_level: metadata.level || null,
    p_semester: metadata.semester || null,
    p_academic_session: metadata.academicSession,
    p_exam_year: metadata.examYear,
    p_file_path: filePath,
  });
  if (error) {
    const { error: cleanupError } = await client.storage.from("contributions").remove([filePath]);
    if (cleanupError) console.error("Could not remove the unlinked admin paper.", cleanupError);
    throw error;
  }
  return data as string;
}

export async function deleteAdminPaper(paperId: string) {
  const { error } = await requireSupabase().rpc("admin_delete_paper", { p_paper_id: paperId });
  if (error) throw error;
}

export async function saveAdminUniversity(id: string | null, name: string, active: boolean) {
  const { error } = await requireSupabase().rpc("admin_save_university", {
    p_id: id,
    p_name: name,
    p_active: active,
  });
  if (error) throw error;
}

export async function getAdminUniversities() {
  const { data, error } = await requireSupabase().rpc("admin_list_universities");
  if (error) throw error;
  return (data ?? []) as Array<{ id: string; name: string; is_active?: boolean }>;
}

export async function getMaintenanceStatus() {
  const { data, error } = await requireSupabase().rpc("get_maintenance_status");
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error(
        "Maintenance controls are not installed yet. Run supabase/maintenance-mode.sql in the SQL Editor.",
      );
    }
    throw error;
  }
  if (!data) throw new Error("The maintenance status could not be read.");
  return data as MaintenanceStatus;
}

export async function setMaintenanceStatus(input: {
  active: boolean;
  endsAt: string | null;
  title: string;
  message: string;
}) {
  const { data, error } = await requireSupabase().rpc("set_maintenance_status", {
    p_active: input.active,
    p_ends_at: input.endsAt,
    p_title: input.title,
    p_message: input.message,
  });
  if (error) {
    if (error.code === "42501") {
      throw new Error("Only an active Super Admin can change maintenance mode.");
    }
    throw error;
  }
  return data as MaintenanceStatus;
}
