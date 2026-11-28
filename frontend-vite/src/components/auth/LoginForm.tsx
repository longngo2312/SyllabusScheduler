import Corners from "@/components/ui/Corners";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLogin } from "@/hooks/auth/useLogin";
import React, { useState } from "react";
import { Link } from "react-router";
const LINK = "text-steel-700 hover:text-steel-900 underline-offset-[3px]";
const FIELD_LABEL = "text-xs font-normal text-foreground/70";

function LoginForm() {
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const { submit, pending, error } = useLogin();
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit({ username, password });
  };
  return (
    <Card className="relative w-full max-w-[400px] gap-[18px] overflow-visible border py-7 shadow-md ring-0 [--card-spacing:--spacing(5)] sm:py-9 sm:[--card-spacing:--spacing(8)]">
      <Corners />
      <CardHeader>
        <h2 className="text-[34px]">Welcome Back</h2>
        <CardDescription>Log in to your semester brain</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-[18px]">
        <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-[5px]">
            <Label className={FIELD_LABEL} htmlFor="login-username">
              Username
            </Label>
            <Input
              className="h-9 bg-secondary"
              id="login-username"
              type="text"
              name="username"
              placeholder="JohnDoe123"
              autoComplete="username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
              }}
              required
            />
          </div>
          <div className="flex flex-col gap-[5px]">
            <div className="flex items-center justify-between">
              <Label className={FIELD_LABEL} htmlFor="login-password">
                Password
              </Label>
              <Link className={`${LINK} text-xs`} to="/forgot-password">
                Forgot password?
              </Link>
            </div>
            <Input
              className="h-9 bg-secondary"
              id="login-password"
              type="password"
              name="password"
              placeholder="••••••"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
              required
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button className="relative h-[42px] w-full text-base" type="submit" disabled={pending}>
            <Corners />
            {pending ? "Signing in…" : "Sign In →"}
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
          Don’t have an account?{" "}
          <Link className={`${LINK} font-medium underline`} to="/signup">
            Sign Up
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default LoginForm;
