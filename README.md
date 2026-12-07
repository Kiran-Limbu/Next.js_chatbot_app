# Lumina Chatbot App

Lumina is a chat app built with Next.js. Users can sign in with an email code or Google, create conversations, and receive AI replies from Gemini. Conversations and messages are stored in MongoDB.

## Features

- Email one-time-code sign-in and signup, Google sign-in, and email/password signup
- Conversation history and message storage in MongoDB
- Gemini-generated replies
- Responsive chat sidebar with conversation deletion

## Technology

- Next.js App Router and React
- Better Auth for authentication
- MongoDB with Mongoose for chat data
- Nodemailer for SMTP email delivery
- Google GenAI SDK for Gemini
- Tailwind CSS, Base UI, and Lucide icons

## Setup

Use a Node.js version supported by the installed Next.js release. Install dependencies:

```bash
npm install
```

Create `.env.local` in the project root and fill in values from your providers:

```env
DB_URL=mongodb://localhost:27017/lumina
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
SERVER_URL=http://localhost:3000
BASE_URL=http://localhost:3000
GEMINI_API_KEY=your-gemini-api-key
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-username
SMTP_PASSWORD=your-smtp-password
EMAIL_FROM="Lumina <login@your-domain.com>"
```

Environment variables:

| Variable | Purpose |
| --- | --- |
| `DB_URL` | MongoDB connection string. Better Auth and Mongoose use this database. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth credentials. |
| `SERVER_URL` | Base URL used by the Better Auth client. |
| `BASE_URL` | Base URL used by the chat Axios client. |
| `GEMINI_API_KEY` | Gemini API credential. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | SMTP server and login for OTP email. |
| `SMTP_SECURE` | Set `true` for implicit TLS, commonly port 465. Set `false` for port 587, which uses STARTTLS. |
| `EMAIL_FROM` | Sender name and address accepted by your SMTP provider. |

Do not commit real credentials. Add the same variables to your deployment environment.

## Run The App

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

For a production build and server:

```bash
npm run build
npm run start
```

Run the linter with:

```bash
npm run lint
```

## How It Works

1. A visitor opens `/`. Signed-in users are sent to `/chat`; other visitors see the public workspace.
2. Email sign-in sends a six-digit code to the supplied email. Email/password signup creates the account and sends an email verification code. In both flows, the user submits the code to continue. Google sign-in uses OAuth.
3. A signed-in user sends a message. The app creates a conversation for a new chat or adds the message to the selected conversation.
4. The server stores the user message, requests a reply from Gemini, stores the reply, and returns it to the browser. The chat page refreshes its server-loaded messages.

Each Gemini request currently contains only the latest user message. Earlier messages in the conversation are saved and displayed, but are not sent as context to Gemini.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Public workspace; redirects signed-in users to `/chat`. |
| `/signin` | Email-code and Google sign-in. |
| `/signup` | Email/password and Google sign-up. |
| `/chat` | Signed-in user's conversation list and new-chat workspace. |
| `/chat/[id]` | A saved conversation and its messages. |
| `/api/auth/[...id]` | Better Auth API, including its email OTP endpoints. |
| `POST /api/chat` | Create a conversation and save its first user and model messages. |
| `POST /api/chat/[id]` | Add a message to a conversation owned by the signed-in user. |
| `GET /api/chat/[id]` | Currently returns a conversation by ID without checking the signed-in user. See the security note below. |
| `DELETE /api/chat/[id]` | Delete an owned conversation and its messages. |
| `GET /api/test-gemini` | Development endpoint that requests a reply to a fixed prompt. |

## Email Codes

The Better Auth endpoint used by the sign-in form to send a code is `POST /api/auth/email-otp/send-verification-otp`:

```json
{
  "email": "person@example.com",
  "type": "sign-in"
}
```

The form then verifies the code through Better Auth's email OTP sign-in endpoint. The app config sets codes to six digits, five minutes, and three attempts, and stores them hashed. Nodemailer sends both HTML and plain-text mail through the configured SMTP server.

Email/password signup uses the same Email OTP plugin to verify the address before continuing to chat. Email OTP sign-in can also create an account for an unknown email because `disableSignUp` is currently `false`.

## Data

- A conversation stores its owner ID and title. The title is based on the first user message.
- A message stores its conversation ID, role (`user` or `model`), and text.
- Both Mongoose models use creation and update timestamps.

## Code Map

| Location | Responsibility |
| --- | --- |
| `src/app/` | App Router pages, API routes, and global styles. |
| `src/lib/auth.ts` | Better Auth server setup, MongoDB adapter, Google OAuth, and Email OTP options. |
| `src/lib/auth-client.ts` | Browser-side Better Auth client and Email OTP plugin. |
| `src/lib/email.ts` | SMTP transporter and branded OTP email template. |
| `src/lib/db.ts` | Mongoose connection helper. |
| `src/lib/gemini.ts` | Gemini model request. |
| `src/models/` | Conversation and message schemas. |
| `src/utils/client.ts` | Axios client configured with `BASE_URL`. |
| `components/chat/` | Public home workspace and signed-in chat workspace. |
| `components/userInputBar/` | Message input, API submission, and error state. |
| `components/navbar/` | Global header and session-aware sign-in/user display. |
| `components/ui/` | Shared buttons, inputs, sidebar, sheet, tooltip, separator, and skeleton primitives. |
| `hooks/use-mobile.ts` | Mobile viewport detection used by the sidebar. |
| `src/app/globals.css` | Tailwind imports, theme tokens, and page-level styles. |

## Current Notes

- Email/password sign-up requires email verification. `emailOTP.overrideDefaultEmailVerification` routes Better Auth's signup verification request through the OTP mail callback in `src/lib/auth.ts` and `src/lib/email.ts`.
- The `/chat/[id]` page redirects signed-out visitors to `/login`, but the sign-in page in this project is `/signin`.
- `GET /api/chat/[id]` does not check authentication or ownership. Do not expose or rely on this endpoint for private conversation data until it is scoped to the signed-in user.
- `GET /api/test-gemini` uses a fixed prompt and has no authentication check. Keep it as a development tool, not a public production feature.

## License

No license is specified in this repository. Ask the project owner before reusing or redistributing it.
