
"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Mail,
  Lock,
  LogIn,
  Loader2,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  loginSchema,
  type LoginFormValues,
} from "@/lib/validations/auth.schema";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError } from "@/components/forms/form-error";

import { useLogin } from "@/hooks/auth/useLogin";

// ------------------------------------------------------
// COMPONENT
// ------------------------------------------------------

export default function OfficeUserLogin() {
  const [showPassword, setShowPassword] = useState(false);

  const { mutate: login, isPending } = useLogin();

  // ----------------------------------------------------
  // FORM
  // ----------------------------------------------------

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),

    defaultValues: {
      email: "",
      password: "",
    },

    mode: "onBlur",
  });

  // ----------------------------------------------------
  // SUBMIT
  // ----------------------------------------------------

  const onSubmit = (data: LoginFormValues): void => {
    if (isPending) return;

    login({
      email: data.email.trim(),
      password: data.password,
    });
  };

  // ----------------------------------------------------
  // RENDER
  // ----------------------------------------------------

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-5"
      noValidate
    >
      {/* EMAIL ADDRESS */}
      <div className="space-y-2">
        <label
          htmlFor="email"
          className="text-sm font-medium"
        >
          Email Address
        </label>

        <div className="relative">
          <Mail
            aria-hidden="true"
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />

          <Input
            id="email"
            type="email"
            autoComplete="username"
            autoFocus
            placeholder="example@adamacity.gov.et"
            disabled={isPending}
            aria-invalid={!!form.formState.errors.email}
            aria-describedby={
              form.formState.errors.email
                ? "email-error"
                : undefined
            }
            className="h-11 pl-10"
            {...form.register("email")}
          />
        </div>

        <div id="email-error">
          <FormError
            message={form.formState.errors.email?.message}
          />
        </div>
      </div>

      {/* PASSWORD */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="password"
            className="text-sm font-medium"
          >
            Password
          </label>

          <Link
            href="/auth/forgot-password"
            className="text-sm font-medium text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Forgot password?
          </Link>
        </div>

        <div className="relative">
          <Lock
            aria-hidden="true"
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />

          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            disabled={isPending}
            aria-invalid={!!form.formState.errors.password}
            aria-describedby={
              form.formState.errors.password
                ? "password-error"
                : undefined
            }
            className="h-11 pl-10 pr-11"
            {...form.register("password")}
          />

          <button
            type="button"
            onClick={() =>
              setShowPassword((previous) => !previous)
            }
            disabled={isPending}
            aria-label={
              showPassword ? "Hide password" : "Show password"
            }
            aria-pressed={showPassword}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {showPassword ? (
              <EyeOff
                className="h-4 w-4"
                aria-hidden="true"
              />
            ) : (
              <Eye
                className="h-4 w-4"
                aria-hidden="true"
              />
            )}
          </button>
        </div>

        <div id="password-error">
          <FormError
            message={form.formState.errors.password?.message}
          />
        </div>
      </div>

      {/* SIGN IN */}
      <Button
        type="submit"
        disabled={isPending}
        className="h-11 w-full gap-2"
      >
        {isPending ? (
          <>
            <Loader2
              className="h-4 w-4 animate-spin"
              aria-hidden="true"
            />
            <span>Signing in...</span>
          </>
        ) : (
          <>
            <LogIn
              className="h-4 w-4"
              aria-hidden="true"
            />
            <span>Sign in</span>
          </>
        )}
      </Button>
    </form>
  );
}
