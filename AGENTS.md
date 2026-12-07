# Agent Guide

## Project Overview

Lumina is a Next.js App Router chat app. Better Auth manages users and sessions. MongoDB stores conversations and messages. Gemini generates replies. Nodemailer sends Email OTP messages through SMTP.

Keep changes focused and follow existing route, auth, and component patterns. Treat the current source as authoritative; this guide records current behavior and calls out known gaps rather than assuming they are already fixed.

## Runtime And Configuration

- Next.js App Router with React and TypeScript.
- Better Auth uses the MongoDB adapter and `DB_URL`.
- Chat models use Mongoose and the same `DB_URL`.
- Gemini requests use `GEMINI_API_KEY` and the model configured in `src/lib/gemini.ts`.
- Email OTP delivery uses Nodemailer. Required settings are `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `EMAIL_FROM`; `SMTP_SECURE` selects implicit TLS. Use `true` on port 465, or `false` on port 587 where STARTTLS is required.
- `SERVER_URL` configures the auth client. `BASE_URL` configures the Axios chat client.
- Never read, print, or commit actual `.env` values. Use variable names from `.env.local` and deployment settings.

## Application Flow

### Entry And Navigation

- `src/app/layout.tsx` loads global styles, Geist fonts, tooltip context, and the global `Navbar`.
- `components/navbar/Navbar.tsx` reads the Better Auth session server-side, shows the user's name when signed in, and otherwise links to `/signin`.
- `/` checks the session and redirects signed-in users to `/chat`; other visitors see `HomeWorkspace`.
- `/chat` requires a session, loads conversations for that user, and renders `ChatWorkspace`.
- `/chat/[id]` checks the session and conversation ownership, loads messages in creation order, and renders `ChatWorkspace`.

### Authentication

- `src/lib/auth.ts` configures password auth, Google OAuth, the MongoDB adapter, and Better Auth's Email OTP plugin.
- `src/lib/auth-client.ts` adds `emailOTPClient()` for browser-side OTP calls.
- `/signin` requests a `sign-in` OTP with the email, then verifies it using `signIn.emailOtp`. Google sign-in uses OAuth and returns to `/chat`.
- `/signup` uses email/password or Google. Email/password signup requires verification: `emailAndPassword.requireEmailVerification` and `emailVerification.sendOnSignUp` are enabled, and `emailOTP.overrideDefaultEmailVerification` sends a six-digit email-verification OTP. The signup UI verifies that OTP through `authClient.emailOtp.verifyEmail`; `autoSignInAfterVerification` creates a session after successful verification.
- The OTP plugin is configured for six digits, 300-second expiry, three attempts, and hashed storage. `disableSignUp` is currently `false`, so an OTP sign-in may create a new account for an unknown email.
- `src/lib/email.ts` caches a Nodemailer transport, validates SMTP settings, and sends an HTML and plain-text OTP message. `sendVerificationOTP` supplies purpose-specific subject and body text.

### Chat And Persistence

1. `InputTextBar` checks the client session. If signed out, it navigates to `/signin`.
2. For a new chat, it posts `{ message }` to `POST /api/chat`. For an existing chat, it posts the same body to `POST /api/chat/[id]`.
3. The route checks the server session. The existing-chat POST also checks that the conversation belongs to the session user.
4. The route stores the user message, calls `generateAIResponse` with the latest message only, and stores the model reply.
5. The route returns a `messageData` object. The client updates/refreshes the route so server-loaded messages are shown.

Gemini currently does not receive prior conversation messages. Do not describe this as history-aware generation unless that implementation changes.

`ChatWorkspace` owns the visible message state, conversation sidebar, sign-out action, and delete confirmation. Deletion calls `DELETE /api/chat/[id]`; the API checks ownership, deletes messages, then deletes the conversation.

## Data Model

- `Conversation` (`src/models/conversation.model.ts`): `userId`, `title`, timestamps. Titles are generated from the first user message and limited to 50 characters by the create route.
- `Message` (`src/models/message.model.ts`): ObjectId `conversationId`, `role` (`user` or `model`), `content`, timestamps.
- Keep conversation queries scoped to `session.user.id`. When reading a conversation and its messages, verify ownership before returning data.

## Routes And API Contracts

| Route | Behavior |
| --- | --- |
| `GET /` | Redirect signed-in sessions to `/chat`; otherwise render the public workspace. |
| `GET /chat` | Require a session; load that user's conversations, newest updated first. |
| `GET /chat/[id]` | Require a session and find the conversation by both ID and owner. Loads messages oldest first. |
| `/api/auth/[...id]` | Better Auth handler for authentication and OTP endpoints. |
| `POST /api/chat` | Requires a session and non-empty `message`; creates a conversation and initial user/model messages. Returns `conversationId` and `messageData`. |
| `POST /api/chat/[id]` | Requires a session, owned conversation, and non-empty `message`; saves the user/model pair. Returns `messageData`. |
| `DELETE /api/chat/[id]` | Requires a session and owned conversation; deletes its messages and conversation. |
| `GET /api/chat/[id]` | Currently calls `findById` without checking the session or owner. This is a privacy/security gap; fix it before using this handler to return private data. |
| `GET /api/test-gemini` | Sends a hard-coded test prompt to Gemini. No auth check; development/testing only. |

Better Auth's OTP send endpoint is `POST /api/auth/email-otp/send-verification-otp`, with `{ "email": "person@example.com", "type": "sign-in" }`. The client then verifies with Better Auth's email OTP sign-in operation.

## Source Map

- `src/app/page.tsx`, `src/app/layout.tsx`: public entry and root shell.
- `src/app/signin/page.tsx`, `src/app/signup/page.tsx`: auth forms.
- `src/app/chat/page.tsx`, `src/app/chat/[id]/page.tsx`: protected server-rendered chat pages.
- `src/app/api/auth/[...id]/route.ts`: Better Auth route adapter.
- `src/app/api/chat/route.ts`, `src/app/api/chat/[id]/route.ts`: chat API.
- `src/app/api/test-gemini/route.ts`: fixed-prompt test endpoint.
- `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/email.ts`: server/client auth and OTP email delivery.
- `src/lib/db.ts`, `src/models/`: Mongoose connection and data schemas.
- `src/lib/gemini.ts`: Gemini client and generation helper.
- `src/utils/client.ts`: Axios wrapper for chat API calls.
- `components/chat/HomeWorkspace.tsx`: public workspace UI.
- `components/chat/ChatWorkspace.tsx`: authenticated chat UI and conversation list.
- `components/userInputBar/InputTextBar.tsx`: send-message workflow.
- `components/navbar/Navbar.tsx`: global session-aware navigation.
- `components/ui/`: shared Base UI wrappers and sidebar primitives.
- `hooks/use-mobile.ts`: mobile breakpoint state used by the sidebar.
- `src/app/globals.css`: Tailwind imports and global theme/style rules.
- `next.config.ts`: enables React Compiler.

## Known Gaps To Keep In Mind

- `src/app/chat/[id]/page.tsx` redirects unauthenticated users to `/signup`, but the available route is `/signin`. Preserve this as a known route mismatch unless explicitly fixing it.
- Signup verification uses the Email OTP plugin override and the shared Nodemailer template. Keep `emailOTP.overrideDefaultEmailVerification` enabled while `emailVerification.sendOnSignUp` is enabled, or signup may fall back to Better Auth's default email-verification handler.
- OTP sign-in permits sign-up (`disableSignUp: false`). Do not document it as existing-account-only unless this setting is changed.
- The chat detail API's GET handler is not owner-scoped. Do not extend or rely on it for private data without adding the same session and ownership checks used by POST/DELETE.
- The chat page uses `/signup` in its signed-out redirect, while the actual sign-in route is `/signin`.
- MongoDB chat persistence uses Mongoose's `connectDB`; auth storage separately uses a MongoDB client. Follow local model conventions when changing persistence.

## Development Commands

```bash
npm install
npm run dev
npm run lint
npm run build
npm run start
```

Keep `README.md` user-focused. Update this file when auth flow, API behavior, data models, or key architecture changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
