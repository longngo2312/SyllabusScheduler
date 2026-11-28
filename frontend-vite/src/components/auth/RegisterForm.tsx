import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSignup } from "@/hooks/auth/useSignup";
import { LoaderCircle } from "lucide-react";
import React, { useState } from "react";
import { Link } from "react-router";
const LINK = "text-ignition transition-colors hover:text-signal-blue-fg underline-offset-[3px]";
const FIELD_LABEL = "text-[13px] font-semibold text-ink";
function RegisterForm() {
  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const mismatch = confirmPassword !== "" && confirmPassword !== password;
  const { submit, pending, error, clearError } = useSignup();
  // The 409 message names the field that's taken; highlight it.
  const taken = error?.status === 409 ? error.message.toLowerCase() : "";

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!mismatch) submit({ username, email, password });
  };
  return (
    <Card className="w-full max-w-[420px] gap-6 py-8 [--card-spacing:--spacing(6)] sm:py-10 sm:[--card-spacing:--spacing(9)]">
      <CardHeader>
        <h1 className="text-[30px]">Create your account</h1>
        <CardDescription className="text-[15px] text-ink-2">Upload a syllabus and get your whole semester on one calendar.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={handleSubmit}
          onChange={clearError}
        >
          {error && (
            <Alert
              title={
                error.status === 409
                  ? "That account already exists"
                  : "Couldn’t create your account"
              }
            >
              {error.message}
              {error.status === 409 && (
                <>
                  {" "}
                  <Link className={`${LINK} font-semibold`} to="/login">
                    Log in instead?
                  </Link>
                </>
              )}
            </Alert>
          )}
          <div className="flex flex-col gap-1.5">
            <Label className={FIELD_LABEL} htmlFor="register-username">
              Username
            </Label>
            <Input
              className="h-11 text-[15px]"
              id="register-username"
              type="text"
              name="username"
              placeholder="JohnDoe123"
              autoComplete="username"
              aria-invalid={taken.includes("username")}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className={FIELD_LABEL} htmlFor="register-email">
              Email
            </Label>
            <Input
              className="h-11 text-[15px]"
              id="register-email"
              type="email"
              name="email"
              placeholder="you@university.edu"
              autoComplete="email"
              aria-invalid={taken.includes("email")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label className={FIELD_LABEL} htmlFor="password">
                Password
              </Label>
            </div>
            <PasswordInput
              className="h-11 text-[15px]"
              id="password"
              name="password"
              placeholder="••••••"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby="password-hint"
              required
            />
            <p className="text-[13px] text-ink-2" id="password-hint">
              At least 8 characters.
            </p>
            <div className="flex items-center justify-between">
              <Label className={FIELD_LABEL} htmlFor="confirm-password">
                Confirm password
              </Label>
            </div>
            <PasswordInput
              className="h-11 text-[15px]"
              id="confirm-password"
              name="confirmPassword"
              placeholder="••••••"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={mismatch}
              aria-describedby="confirm-error"
              required
            />
            {mismatch && (
              <p className="text-[13px] text-signal-red-fg" id="confirm-error">
                Passwords don’t match
              </p>
            )}
          </div>
          <Button
            size="lg"
            className="mt-1 w-full"
            type="submit"
            disabled={pending || mismatch}
          >
            {pending ? (
              <>
                <LoaderCircle className="animate-spin" /> Creating account…
              </>
            ) : (
              "Create account"
            )}
          </Button>
        </form>
        <div className="flex items-center gap-3 text-[12px] text-ink-2 before:h-px before:flex-1 before:bg-separator after:h-px after:flex-1 after:bg-separator">
          or continue with
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button className="h-10" variant="outline" type="button">
            GitHub
          </Button>
          <Button className="h-10" variant="outline" type="button">
            Google
          </Button>
        </div>
        <div className="text-center text-[14px] text-ink-2">
          Have an account?{" "}
          <Link className={`${LINK} font-semibold`} to="/login">
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default RegisterForm;
