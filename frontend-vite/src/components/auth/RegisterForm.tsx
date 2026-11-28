import Corners from "@/components/ui/Corners";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSignup } from "@/hooks/auth/useSignup";
import { LoaderCircle } from "lucide-react";
import React, { useState } from "react";
import { Link } from "react-router";
const LINK = "text-steel-700 hover:text-steel-900 underline-offset-[3px]";
const FIELD_LABEL = "text-xs font-normal text-foreground/70";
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
    <Card className="relative w-full max-w-[400px] gap-[18px] overflow-visible border py-7 shadow-md ring-0 [--card-spacing:--spacing(5)] sm:py-9 sm:[--card-spacing:--spacing(8)]">
      <Corners />
      <CardHeader>
        <h2 className="text-[34px]">Signup</h2>
        <CardDescription>Create your semester brain</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-[18px]">
        <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit} onChange={clearError}>
          {error && (
            <Alert title={error.status === 409 ? "That account already exists" : "Couldn’t create your account"}>
              {error.message}
              {error.status === 409 && (
                <>
                  {" "}
                  <Link className={`${LINK} underline`} to="/login">
                    Log in instead?
                  </Link>
                </>
              )}
            </Alert>
          )}
          <div className="flex flex-col gap-[5px]">
            <Label className={FIELD_LABEL} htmlFor="register-username">
              Username
            </Label>
            <Input
              className="h-9 bg-secondary"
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
          <div className="flex flex-col gap-[5px]">
            <Label className={FIELD_LABEL} htmlFor="register-email">
              Email Address
            </Label>
            <Input
              className="h-9 bg-secondary"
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
          <div className="flex flex-col gap-[5px]">
            <div className="flex items-center justify-between">
              <Label className={FIELD_LABEL} htmlFor="password">
                Password
              </Label>
            </div>
            <Input
              className="h-9 bg-secondary"
              id="password"
              type="password"
              name="password"
              placeholder="••••••"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby="password-hint"
              required
            />
            <p className="text-xs text-muted-foreground" id="password-hint">
              At least 8 characters.
            </p>
            <div className="flex items-center justify-between">
              <Label className={FIELD_LABEL} htmlFor="confirm-password">
                Confirm your password
              </Label>
            </div>
            <Input
              className="h-9 bg-secondary"
              id="confirm-password"
              type="password"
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
              <p className="text-xs text-destructive" id="confirm-error">
                Passwords don’t match
              </p>
            )}
          </div>
          <Button
            className="relative h-[42px] w-full text-base"
            type="submit"
            disabled={pending || mismatch}
          >
            <Corners />
            {pending ? (
              <>
                <LoaderCircle className="animate-spin" /> Creating account…
              </>
            ) : (
              "Sign Up →"
            )}
          </Button>
        </form>
        <div className="flex items-center gap-2.5 text-[11px] tracking-[0.08em] text-neutral-600 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
          OR CONTINUE WITH
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button className="h-[38px]" variant="outline" type="button">
            GitHub
          </Button>
          <Button className="h-[38px]" variant="outline" type="button">
            Google
          </Button>
        </div>
        <div className="text-center text-sm text-muted-foreground">
          Have an account?{" "}
          <Link className={`${LINK} font-medium underline`} to="/login">
            Log in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default RegisterForm;
