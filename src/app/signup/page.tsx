"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { LogIn, X } from "lucide-react";
import { toast } from "react-toastify";

import { authClient } from "@/src/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clearQueuedAuthToast } from "@/components/ui/toast-provider";


export default function SingUpPopup() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"details" | "otp">("details");
  const [isLoading, setIsLoading] = useState(false);

  const handleEmailSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      if (step === "details") {
        const { error: signUpError } = await authClient.signUp.email({
          name,
          email,
          password,
          callbackURL: "/chat",
        });

        if (signUpError) {
          toast.error(signUpError.message ?? "Unable to sign up.");
          return;
        }

        toast.info("A verification code was sent to your email.");
        setStep("otp");
        return;
      }

      const { error: verificationError } = await authClient.emailOtp.verifyEmail({
        email,
        otp,
      });

      if (verificationError) {
        toast.error(verificationError.message ?? "Unable to verify your email.");
        return;
      }

      toast.success("Your email is verified. Welcome to Lumina.");
      router.replace("/chat");
      router.refresh();
    } catch {
      toast.error(
        step === "details"
          ? "Unable to create your account. Please try again."
          : "Unable to verify your email. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setIsLoading(true);

    try {
      const { error: resendError } = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "email-verification",
      });

      if (resendError) {
        toast.error(resendError.message ?? "Unable to resend the verification code.");
      } else {
        toast.info("A new verification code was sent.");
      }
    } catch {
      toast.error("Unable to resend the verification code. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    toast.success("Your Lumina account is ready.");

    const { error: signInError } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/chat",
    });

    if (signInError) {
      clearQueuedAuthToast();
      setIsLoading(false);
      toast.error(signInError.message ?? "Unable to continue with Google.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm transition-all"
      role="presentation"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-popup-title"
        className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#1a1816] p-6 text-[#f7f1e8] shadow-2xl shadow-black/40"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close login popup"
          nativeButton={false}
        render={<Link href="/" />}
          className="absolute right-4 top-4 text-[#bcb4a9] hover:bg-white/10 hover:text-[#f7f1e8]"
        >
          <X />
        </Button>

        <div className="pr-10">
          <h2 id="auth-popup-title" className="text-xl font-semibold">
            Sign up
          </h2>
          <p className="mt-2 text-sm text-[#9f968b]">
            {step === "details"
              ? "Create your account to start chatting with Lumina."
              : `Enter the six-digit verification code sent to ${email}.`}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isLoading}
          onClick={handleGoogleSignIn}
          className="mt-6 h-11 w-full border-white/15 bg-white/5 text-[#f7f1e8] hover:bg-white/10 hover:text-white"
        >
          Continue with Google
        </Button>

        <div className="my-5 flex items-center gap-3 text-xs text-[#81786f]">
          <span className="h-px flex-1 bg-white/10" />
          OR
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleEmailSignUp} className="space-y-3">
          {step === "details" ? (
            <>
              <Input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Username"
                autoComplete="username"
                required
                className="h-11 border-white/15 bg-white/5 text-[#f7f1e8] placeholder:text-[#81786f]"
              />
              <Input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email address"
                autoComplete="email"
                required
                className="h-11 border-white/15 bg-white/5 text-[#f7f1e8] placeholder:text-[#81786f]"
              />
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                autoComplete="new-password"
                required
                className="h-11 border-white/15 bg-white/5 text-[#f7f1e8] placeholder:text-[#81786f]"
              />
            </>
          ) : (
            <>
              <Input
                type="text"
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                pattern="[0-9]{6}"
                required
                className="h-11 border-white/15 bg-white/5 text-[#f7f1e8] placeholder:text-[#81786f]"
              />
              <Button
                type="button"
                variant="link"
                disabled={isLoading}
                onClick={handleResendCode}
                className="h-auto p-0 text-[#f4b860] hover:text-[#f7ca82]"
              >
                Resend verification code
              </Button>
            </>
          )}
          <Button
            type="submit"
            disabled={isLoading}
            className="h-11 w-full bg-[#f4b860] text-[#211a12] hover:bg-[#f7ca82]"
          >
            {step === "details" && <LogIn />}
            {isLoading
              ? step === "details" ? "Creating account..." : "Verifying email..."
              : step === "details" ? "Create account" : "Verify email and continue"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[#9f968b]">
          Already have an account?{" "}
          <Button
          nativeButton={false}
            render={<Link href="/signin" />}
            variant="link"
            className="h-auto p-0 text-[#f4b860] hover:text-[#f7ca82]"
          >
            Sign in
          </Button>
        </p>
      </section>
    </div>
  );
}
