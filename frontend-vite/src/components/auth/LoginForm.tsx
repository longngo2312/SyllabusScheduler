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
import { useLogin } from "@/hooks/auth/useLogin";
import { LoaderCircle } from "lucide-react";
import React, { useState } from "react";
import { Link } from "react-router";
const LINK = "text-ignition transition-colors hover:text-signal-blue-fg underline-offset-[3px]";
const FIELD_LABEL = "text-[13px] font-semibold text-ink";

function LoginForm() {
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const { submit, pending, error, clearError } = useLogin();
  const badCredentials = error?.status === 401;
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit({ username, password });
  };
  return (
    <Card className="w-full max-w-[420px] gap-6 py-8 [--card-spacing:--spacing(6)] sm:py-10 sm:[--card-spacing:--spacing(9)]">
      <CardHeader>
        <h1 className="text-[30px]">Welcome back</h1>
        <CardDescription className="text-[15px] text-ink-2">Sign in to see every deadline in one place.</CardDescription>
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
                badCredentials ? "Couldn’t sign you in" : "Something went wrong"
              }
            >
              {error.message}
            </Alert>
          )}
          <div className="flex flex-col gap-1.5">
            <Label className={FIELD_LABEL} htmlFor="login-username">
              Username
            </Label>
            <Input
              className="h-11 text-[15px]"
              id="login-username"
              type="text"
              name="username"
              placeholder="JohnDoe123"
              autoComplete="username"
              aria-invalid={badCredentials}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
              }}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label className={FIELD_LABEL} htmlFor="login-password">
                Password
              </Label>
              <Link className={`${LINK} text-xs`} to="/forgot-password">
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              className="h-11 text-[15px]"
              id="login-password"
              name="password"
              placeholder="••••••"
              autoComplete="current-password"
              aria-invalid={badCredentials}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
              required
            />
          </div>
          <Button
            size="lg"
            className="mt-1 w-full"
            type="submit"
            disabled={pending}
          >
            {pending ? (
              <>
                <LoaderCircle className="animate-spin" /> Signing in…
              </>
            ) : (
              "Sign in"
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
          Don’t have an account?{" "}
          <Link className={`${LINK} font-semibold`} to="/signup">
            Create one
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default LoginForm;
