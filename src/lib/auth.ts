import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { emailOTP } from "better-auth/plugins";
import { sendOtpEmail } from "@/src/lib/email";

const client = new MongoClient(process.env.DB_URL as string);
const db = client.db();

export const auth = betterAuth({
  plugins: [
    emailOTP({
      allowedAttempts: 3,
      expiresIn: 300,
      otpLength: 6,
      storeOTP: "hashed",
      overrideDefaultEmailVerification: true,
      async sendVerificationOTP({ email, otp, type }) {
        const subjectByType = {
          "sign-in": "Your Lumina sign-in code",
          "email-verification": "Verify your Lumina email",
          "forget-password": "Reset your Lumina password",
          "change-email": "Verify your new Lumina email",
        };
        const purposeByType = {
          "sign-in": "sign in",
          "email-verification": "verify your email",
          "forget-password": "reset your password",
          "change-email": "verify your new email address",
        };

        await sendOtpEmail({
          to: email,
          subject: subjectByType[type],
          otp,
          purpose: purposeByType[type],
        });
      },
    }),
  ],
  database: mongodbAdapter(db, {
    client,
  }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    expiresIn: 60,
    autoSignInAfterVerification: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
});
