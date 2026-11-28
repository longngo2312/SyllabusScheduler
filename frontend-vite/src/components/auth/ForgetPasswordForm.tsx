import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import React, { useState } from "react";
import { Link } from "react-router";
const LINK = "text-ignition transition-colors hover:text-signal-blue-fg underline-offset-[3px]";
const FIELD_LABEL = "text-[13px] font-semibold text-ink";

type Step = "email" | "code" | "reset" | "done";

const COPY: Record<Step, [string, string]> = {
  email: ["Forgot password", "We’ll email you a 6-digit code"],
  code: ["Check your email", "Enter the code we just sent"],
  reset: ["New password", "Choose a new password for your account"],
  done: ["Password updated", "You can now log in with your new password"],
};

function ForgetPasswordForm() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm !== "" && confirm !== password;

  // ponytail: UI only, each step just advances until the backend has
  // /api/forgot-password (send OTP), /api/verify-otp and /api/reset-password.
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step === "email") setStep("code");
    else if (step === "code") setStep("reset");
    else if (step === "reset" && !mismatch) setStep("done");
  };

  const [title, description] = COPY[step];

  return (
    <Card className="w-full max-w-[420px] gap-6 py-8 [--card-spacing:--spacing(6)] sm:py-10 sm:[--card-spacing:--spacing(9)]">
      <CardHeader>
        <h1 className="text-[30px]">{title}</h1>
        <CardDescription className="text-[15px] text-ink-2">
          {description}
          {step === "code" && (
            <>
              {""}
              to <span className="font-medium text-foreground">{email}</span>
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {step === "done" ? (
          <Button asChild size="lg" className="w-full">
            <Link to="/login">
              Back to sign in
            </Link>
          </Button>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {step === "email" && (
              <div className="flex flex-col gap-1.5">
                <Label className={FIELD_LABEL} htmlFor="forgot-email">
                  Email
                </Label>
                <Input
                  className="h-11 text-[15px]"
                  id="forgot-email"
                  type="email"
                  name="email"
                  placeholder="john@school.edu"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            )}

            {step === "code" && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label className={FIELD_LABEL} htmlFor="forgot-code">
                    Verification code
                  </Label>
                  {/* ponytail: resend does nothing until the backend exists */}
                  <button className={`${LINK} text-xs`} type="button">
                    Resend code
                  </button>
                </div>
                <Input
                  className="h-14 text-center font-mono text-2xl tracking-[0.5em]"
                  id="forgot-code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                  autoFocus
                />
              </div>
            )}

            {step === "reset" && (
              <>
                <div className="flex flex-col gap-1.5">
                  <Label className={FIELD_LABEL} htmlFor="forgot-password">
                    New password
                  </Label>
                  <PasswordInput
                    className="h-11 text-[15px]"
                    id="forgot-password"
                    name="password"
                    placeholder="••••••"
                    autoComplete="new-password"
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className={FIELD_LABEL} htmlFor="forgot-confirm">
                    Confirm password
                  </Label>
                  <PasswordInput
                    className="h-11 text-[15px]"
                    id="forgot-confirm"
                    name="confirm"
                    placeholder="••••••"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    aria-invalid={mismatch}
                    aria-describedby="forgot-confirm-error"
                    required
                  />
                  {mismatch && (
                    <p
                      className="text-[13px] text-signal-red-fg"
                      id="forgot-confirm-error"
                    >
                      Passwords don’t match
                    </p>
                  )}
                </div>
              </>
            )}

            <Button size="lg" className="mt-1 w-full" type="submit">
              {step === "email" && "Send code"}
              {step === "code" && "Verify code"}
              {step === "reset" && "Update password"}
            </Button>
          </form>
        )}

        <div className="text-center text-[14px] text-ink-2">
          {step === "code" ? (
            <button
              className={`${LINK} font-semibold`}
              type="button"
              onClick={() => {
                setCode("");
                setStep("email");
              }}
            >
              Use a different email
            </button>
          ) : (
            step !== "done" && (
              <>
                Remembered it?{""}
                <Link className={`${LINK} font-semibold`} to="/login">
                  Sign In
                </Link>
              </>
            )
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default ForgetPasswordForm;
