"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/clients";
import { getLocale, getStrings } from "@/lib/i18n/server";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { recordSignupConsents } from "@/lib/legal/recordConsent";
import { siteOrigin } from "@/lib/auth/origin";
import { signedUpDestination } from "@/lib/analytics/gtm";
import {
  parseSignupForm,
  signupMetadata,
  type SignupErrorCode,
  type SignupField,
} from "@/lib/auth/signupProfile";

/**
 * Signup, in two halves separated by the player's inbox.
 *
 * PHASE 2 INVERTS THE PHASE 1 FLOW. Before, a magic link established a session
 * and `/signup` then asked for a nickname — credential first, profile second.
 * Now the profile is collected up front and the credential is created with it,
 * which means the facts the player typed have to survive a round trip through
 * their email client before any row can be written.
 *
 * They travel in the auth user's metadata, set at `signUp()` and read back
 * after verification by `finishSignup()` on the page. Nothing is written to
 * `players` until a session exists, so a half-finished signup is always the
 * same recoverable state: a session with no player row, which is exactly the
 * state `destinationAfterAuth()` has always sent to `/signup`.
 *
 * TWO ENVIRONMENTS, TWO BRANCHES. With email confirmation ON — production —
 * `signUp()` returns a user and no session, and the player goes to their inbox.
 * With it OFF — the local stack, `enable_confirmations = false` — it returns a
 * session immediately. Both are handled here rather than assumed, because the
 * one that is never exercised locally is the one that runs in production.
 */

import { isMailerFailure, mailOutcome } from "@/lib/auth/signupMail";
import { completePostAuth, destinationAfterAuth } from "@/lib/auth/postAuth";
import { withComposedPhone } from "@/lib/auth/phone";
import type { SignupProfile } from "@/lib/auth/signupProfile";
import { isPlayllu } from "@/lib/brand";
import { findCity, isCityPath } from "@/lib/cities/catalog";
import { listCities } from "@/lib/cities/server";
import { getPlaylluWords } from "@/lib/playllu/server";
import { submittedValues, type SubmittedValues } from "./submittedValues";

export interface SignupFormState {
  status: "idle" | "error" | "verify";
  message?: string;
  field?: SignupField;
  /** Echoed back so the verify screen can name the address. */
  email?: string;
  /** Where the verify screen goes on to. */
  next?: string;
  /** The address has an account: the form offers the ways into it. */
  taken?: boolean;
  /**
   * Everything the player typed, returned on EVERY error path so the form
   * re-renders with their work intact. Absent on success and on the initial
   * render. The password is deliberately not in it — see `submittedValues`.
   */
  values?: SubmittedValues;
}

/** Maps a parse failure onto the copy for that field. */
async function messageFor(code: SignupErrorCode): Promise<string> {
  const t = await getStrings();
  switch (code) {
    case "EMAIL_INVALID":
      return t.auth.emailInvalid;
    case "PASSWORD_TOO_SHORT":
      return t.auth.passwordTooShort;
    case "CITY_REQUIRED":
      return (await getPlaylluWords()).signup.cityRequired;
    case "SPORT_REQUIRED":
      return (await getPlaylluWords()).signup.sportRequired;
    case "GENDER_REQUIRED":
      return (await getPlaylluWords()).signup.genderRequired;
    case "NICKNAME_INVALID":
      return t.auth.nicknameInvalid;
    case "COUNTRY_INVALID":
      return t.auth.countryInvalid;
    case "SKILL_REQUIRED":
      return t.auth.skillRequired;
    case "PHONE_REQUIRED":
      return t.auth.phoneRequired;
    case "PHONE_INVALID":
      return t.auth.phoneInvalid;
    case "TOS_REQUIRED":
      return t.auth.tosRequired;
  }
}

/** The cities the form offers. Hraj Fotbal's form asks for none. */
async function offeredCities() {
  return isPlayllu() ? listCities() : null;
}

/**
 * Where a new player goes. They have just said which city they play in, so the
 * city page they happened to come from gives way to theirs; a game keeps its place.
 */
function afterSignup(formData: FormData): string {
  const next = String(formData.get("next") ?? "/games");
  return !next.startsWith("/") || isCityPath(next) ? "/games" : next;
}

type ServerClient = Awaited<ReturnType<typeof createServerSupabaseClient>>;

/** Hraj Fotbal keeps `v2`, which exists on the live database today; Playllu's `v3` adds where they play. */
function createPlayer(supabase: ServerClient, profile: SignupProfile) {
  const args = {
    p_nickname: profile.nickname,
    p_gdpr_consent: true,
    p_tos_accepted: true,
    p_tos_version: profile.tosVersion,
    p_country: profile.country,
    p_skill_level: profile.skillLevel,
    p_marketing_opt_in: profile.marketingOptIn,
    p_phone: profile.phone,
  };
  return isPlayllu()
    ? supabase.rpc("complete_signup_v3", { ...args, p_city: profile.city, p_sports: profile.sports, p_gender: profile.gender })
    : supabase.rpc("complete_signup_v2", args);
}

/**
 * Where the emailed link comes back to. The same callback the magic link uses,
 * so verification lands on the shared post-auth path — funnel event, resume —
 * rather than on a second route that would have to reimplement both.
 */
async function confirmationUrl(next: string): Promise<string> {
  const callback = new URL("/auth/callback", await siteOrigin());
  callback.searchParams.set("action", "login");
  callback.searchParams.set("next", next);
  return callback.toString();
}

export interface InboxState {
  status: "idle" | "sent" | "error";
  message?: string;
}

/** "Send it again", on the page that waits for the confirmation. */
export async function resendConfirmation(_prevState: InboxState, formData: FormData): Promise<InboxState> {
  const { inbox } = (await getPlaylluWords()).signup;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: String(formData.get("email") ?? ""),
    options: { emailRedirectTo: await confirmationUrl(afterSignup(formData)) },
  });
  if (!error) return { status: "sent", message: inbox.sentAgain };
  if (mailOutcome({ user: null, error }) === "just_sent") return { status: "sent", message: inbox.wait };
  console.error("resending the confirmation failed", error.code, error.message);
  return { status: "error", message: inbox.failed };
}

/** The six-digit code from the same email, for whoever cannot open its link in this browser. */
export async function confirmWithCode(_prevState: InboxState, formData: FormData): Promise<InboxState> {
  const t = await getStrings();
  const token = String(formData.get("token") ?? "").replace(/[\s-]/g, "");
  if (!/^\d{6}$/.test(token)) return { status: "error", message: t.auth.otpMalformed };

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.verifyOtp({ email: String(formData.get("email") ?? ""), token, type: "signup" });
  if (error) {
    console.error("confirming with a code failed", error.message);
    return { status: "error", message: t.auth.otpInvalid };
  }

  // No player row yet: `/signup` writes it from what the form collected.
  const { hasPlayer } = await completePostAuth(supabase, await getLocale());
  redirect(destinationAfterAuth({ hasPlayer, resume: afterSignup(formData) }));
}

/**
 * Creates the account and sends the verification email.
 *
 * The nickname is NOT checked for availability here, and could not usefully be:
 * there is no session yet, and an anonymous "is this nickname free" endpoint is
 * a player-enumeration surface for the sake of a few seconds. If the name is
 * taken by the time the player verifies, `finishSignup()` returns them the form
 * with that one error — recoverable, and rare enough not to design around.
 */
export async function startSignup(
  _prevState: SignupFormState,
  formData: FormData,
): Promise<SignupFormState> {
  const t = await getStrings();

  // Round 41: the prefix and the number arrive as two fields; one is stored.
  const parsed = parseSignupForm(withComposedPhone(formData), await offeredCities());
  if (!parsed.ok) {
    return {
      status: "error",
      field: parsed.field,
      message: await messageFor(parsed.code),
      values: submittedValues(formData),
    };
  }

  const submission = parsed.value;
  const next = afterSignup(formData);
  const supabase = await createServerSupabaseClient();


  const { data, error } = await supabase.auth.signUp({
    email: submission.email,
    password: submission.password,
    options: {
      emailRedirectTo: await confirmationUrl(next),
      // The language the boxes were READ in travels with the profile, because
      // the verification link may open in another browser (round 40).
      data: {
        ...signupMetadata(submission),
        consent_locale: await getLocale(),
        // Round 41: the language its emails are written in, chosen on the form.
        email_locale: await chosenEmailLocale(formData),
      },
    },
  });

  const outcome = mailOutcome({ user: data.user, error });
  if (outcome === "taken") {
    return { status: "error", field: "email", taken: true, message: t.auth.emailTaken, values: submittedValues(formData) };
  }
  // Pressed twice: the first email is on its way, so this is the same waiting room.
  if (outcome === "just_sent") return { status: "verify", email: submission.email, next };
  if (error) {
    if (error.message.toLowerCase().includes("password")) {
      return { status: "error", field: "password", message: t.auth.passwordTooShort, values: submittedValues(formData) };
    }
    console.error("signUp failed", error.code, error.message);
    return {
      status: "error",
      message:
        isPlayllu() && isMailerFailure(error) ? (await getPlaylluWords()).signup.inbox.failed : t.auth.signupFailed,
      values: submittedValues(formData),
    };
  }

  // Confirmation OFF (the local stack): a session already exists, so the
  // profile can be written now and the player never sees a waiting room.
  if (data.session) {
    const written = await writeProfileFromMetadata();
    if (written.ok) redirect(signedUpDestination(next));
    return {
      status: "error",
      field: written.field,
      message: written.message,
      values: submittedValues(formData),
    };
  }

  // Confirmation ON (production): nothing exists in `players` yet, and will not
  // until the link is opened. That is the point — an unverified address must
  // not occupy a nickname.
  return { status: "verify", email: submission.email, next };
}

export interface ProfileWriteResult {
  ok: boolean;
  field?: SignupField;
  message?: string;
}

/**
 * Writes the player row from the metadata left by `startSignup()`.
 *
 * Called after verification, when a session exists and no player row does.
 * Every failure mode returns rather than throws, so the caller can render the
 * form instead of a stack trace: the person on the other side has proved they
 * own their email address and must not be stranded.
 */
export async function writeProfileFromMetadata(): Promise<ProfileWriteResult> {
  const t = await getStrings();
  const supabase = await createServerSupabaseClient();

  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { ok: false, message: t.errors.generic };

  const { profileFromMetadata } = await import("@/lib/auth/signupProfile");
  const profile = profileFromMetadata(
    user.user_metadata as Record<string, unknown> | null,
    user.email ?? "",
  );

  // No usable metadata: a session from before this flow existed, or a bag
  // written by an older build. The caller shows the form.
  if (!profile) return { ok: false };

  const { error } = await createPlayer(supabase, profile);

  if (error) {
    /*
     * A BANNED NUMBER, SAID PLAINLY (round 35 v2, item 8).
     *
     * IT NAMES THE FIELD, so the message lands on the phone input rather than
     * at the top of the form as a general failure. What it deliberately does
     * NOT do is explain: "this number cannot be used" is the whole of what a
     * person needs, and a sentence about being banned invites an argument the
     * form cannot have.
     */
    if (error.message.includes("PHONE_BANNED")) {
      return { ok: false, field: "phone", message: t.auth.phoneRefused };
    }
    if (error.message.includes("NICKNAME_TAKEN")) {
      return { ok: false, field: "nickname", message: t.auth.nicknameTaken };
    }
    if (error.message.includes("NICKNAME_INVALID")) {
      return { ok: false, field: "nickname", message: t.auth.nicknameInvalid };
    }
    console.error("creating the player failed", error.message);
    return { ok: false, message: t.errors.generic };
  }

  const metadata = user.user_metadata as Record<string, unknown> | null;
  await recordSignupConsents(supabase, {
    locale: isLocale(metadata?.consent_locale) ? metadata.consent_locale : await getLocale(),
    marketingOptIn: profile.marketingOptIn,
  });
  return { ok: true };
}

/**
 * The finish-your-profile form: a session exists, the player row does not.
 *
 * Reached when the metadata path could not complete — a nickname taken while
 * the verification mail sat unread, or a session that predates this flow. It
 * asks for the profile only; the account and its password already exist.
 */
export async function finishSignup(
  _prevState: SignupFormState,
  formData: FormData,
): Promise<SignupFormState> {
  const t = await getStrings();
  const supabase = await createServerSupabaseClient();

  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  // The email and password are already settled, so the shared parser is fed the
  // address from the session and a placeholder secret it will not look at.
  const proxy = new FormData();
  const composed = withComposedPhone(formData);
  for (const key of ["city", "sports", "gender", "nickname", "country", "skill", "phone", "tos", "marketing"]) {
    for (const value of composed.getAll(key)) proxy.append(key, value);
  }
  proxy.set("email", user.email ?? "");
  proxy.set("password", "x".repeat(64));

  const parsed = parseSignupForm(proxy, await offeredCities());
  if (!parsed.ok) {
    return {
      status: "error",
      field: parsed.field,
      message: await messageFor(parsed.code),
      values: submittedValues(formData),
    };
  }

  const { error } = await createPlayer(supabase, parsed.value);

  if (error) {
    /*
     * A BANNED NUMBER, SAID PLAINLY (round 35 v2, item 8).
     *
     * IT NAMES THE FIELD, so the message lands on the phone input rather than
     * at the top of the form as a general failure. What it deliberately does
     * NOT do is explain: "this number cannot be used" is the whole of what a
     * person needs, and a sentence about being banned invites an argument the
     * form cannot have.
     */
    if (error.message.includes("PHONE_BANNED")) {
      return {
        status: "error",
        field: "phone",
        message: t.auth.phoneRefused,
        values: submittedValues(formData),
      };
    }
    if (error.message.includes("NICKNAME_TAKEN")) {
      return {
        status: "error",
        field: "nickname",
        message: t.auth.nicknameTaken,
        values: submittedValues(formData),
      };
    }
    if (error.message.includes("NICKNAME_INVALID")) {
      return {
        status: "error",
        field: "nickname",
        message: t.auth.nicknameInvalid,
        values: submittedValues(formData),
      };
    }
    console.error("creating the player failed", error.message);
    return {
      status: "error",
      message: t.errors.generic,
      values: submittedValues(formData),
    };
  }

  await recordSignupConsents(supabase, {
    locale: await getLocale(),
    marketingOptIn: parsed.value.marketingOptIn,
  });

  // Round 41: this path (Google, or a session from before the form) never put
  // the email language into the metadata at `signUp()`, so it goes in now.
  const { error: localeError } = await supabase.auth.updateUser({
    data: { email_locale: await chosenEmailLocale(formData) },
  });
  if (localeError) console.error("saving the email language failed", localeError.message);

  // Straight to the city just chosen, rather than by way of `/games`.
  const next = afterSignup(formData);
  const city = isPlayllu() ? findCity(await listCities(), parsed.value.city) : null;
  // The account exists from here: the landing page reports `sign_up` once.
  redirect(signedUpDestination(next === "/games" && city?.status === "live" ? `/${city.slug}` : next));
}

/** The form's email language, or the page's when the field is absent or odd. */
async function chosenEmailLocale(formData: FormData): Promise<Locale> {
  const chosen = formData.get("email_locale");
  return isLocale(chosen) ? chosen : getLocale();
}
