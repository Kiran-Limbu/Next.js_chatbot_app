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

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [isLoading, setIsLoading] = useState(false);

  const handleEmailSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    if (step === "email") {
      const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "sign-in",
      });

      setIsLoading(false);
      if (sendError) {
        toast.error(sendError.message ?? "Unable to send a sign-in code.");
        return;
      }

      toast.info("A sign-in code was sent to your email.");
      setStep("otp");
      return;
    }

    const { error: signInError } = await authClient.signIn.emailOtp({ email, otp });

    setIsLoading(false);
    if (signInError) {
      toast.error(signInError.message ?? "Unable to verify the sign-in code.");
      return;
    }

    toast.success("Welcome back to Lumina.");
    router.replace("/chat");
    router.refresh();
  };

  const handleChangeEmail = () => {
    setOtp("");
    setStep("email");
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    toast.success("You're signed in to Lumina.");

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
         nativeButton={false}
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close login popup"
        render={<Link href="/" />}
          className="absolute right-4 top-4 text-[#bcb4a9] hover:bg-white/10 hover:text-[#f7f1e8]"
        >
          <X />
        </Button>

        <div className="pr-10">
          <h2 id="auth-popup-title" className="text-xl font-semibold">
            Sign in
          </h2>
          <p className="mt-2 text-sm text-[#9f968b]">
            Continue your conversation with Lumina.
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

        <form onSubmit={handleEmailSignIn} className="space-y-3">
          {step === "email" ? (
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              autoComplete="email"
              required
              className="h-11 border-white/15 bg-white/5 text-[#f7f1e8] placeholder:text-[#81786f]"
            />
          ) : (
            <>
              <p className="text-sm text-[#9f968b]">
                Enter the six-digit code sent to {email}.
              </p>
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
                onClick={handleChangeEmail}
                className="h-auto p-0 text-[#f4b860] hover:text-[#f7ca82]"
              >
                Change email
              </Button>
            </>
          )}
          <Button
            type="submit"
            disabled={isLoading}
            className="h-11 w-full bg-[#f4b860] text-[#211a12] hover:bg-[#f7ca82]"
          >
            {step === "email" && <LogIn />}
            {isLoading
              ? step === "email" ? "Sending code..." : "Verifying code..."
              : step === "email" ? "Send sign-in code" : "Verify and sign in"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[#9f968b]">
          Don&apos;t have an account?{" "}
          <Button
          nativeButton={false}
            render={<Link href="/signup" />}
            variant="link"
            className="h-auto p-0 text-[#f4b860] hover:text-[#f7ca82]"
          >
            Sign up
          </Button>
        </p>
      </section>
    </div>
  );
}