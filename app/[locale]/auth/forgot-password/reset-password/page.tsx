
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/lib/validations/auth.schema";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError } from "@/components/forms/form-error";

import { useResetPassword } from "@/hooks/auth/use-reset-password";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  const {
    mutate: resetPassword,
    isPending,
  } = useResetPassword();

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      reset_token: "",
      password: "",
      password_confirmation: "",
    },
    mode: "onBlur",
  });

  useEffect(() => {
    const token = sessionStorage.getItem("password_reset_token");

    if (!token) {
      router.replace("/auth/forgot-password");
      return;
    }

    // Important: populate the field required by Zod.
    form.setValue("reset_token", token, {
      shouldValidate: true,
    });

    setIsInitializing(false);
  }, [form, router]);

  const onSubmit = (data: ResetPasswordFormValues) => {
    console.log("Password reset form submitted.");

    if (!data.reset_token) {
      form.setError("reset_token", {
        type: "manual",
        message: "Password reset session is missing. Please verify your OTP again.",
      });

      router.replace("/auth/forgot-password");
      return;
    }

    resetPassword({
      reset_token: data.reset_token,
      password: data.password,
      password_confirmation: data.password_confirmation,
    });
  };

  const handleInvalidSubmit = () => {
    console.error("Password reset validation failed:", form.formState.errors);
  };

  if (isInitializing) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking password reset session...
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <LockKeyhole className="h-7 w-7 text-primary" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">
            Create a new password
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Choose a strong password to secure your account.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={form.handleSubmit(
            onSubmit,
            handleInvalidSubmit,
          )}
          className="space-y-5"
          noValidate
        >
          {/* Required hidden reset token */}
          <input
            type="hidden"
            {...form.register("reset_token")}
          />

          {/* New password */}
          <div className="space-y-2">
            <label
              htmlFor="password"
              className="text-sm font-medium"
            >
              New password
            </label>

            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Enter your new password"
                disabled={isPending}
                aria-invalid={!!form.formState.errors.password}
                aria-describedby="password-error"
                className="h-11 pl-10 pr-11"
                {...form.register("password")}
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                disabled={isPending}
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <div id="password-error">
              <FormError
                message={form.formState.errors.password?.message}
              />
            </div>
          </div>

          {/* Confirm password */}
          <div className="space-y-2">
            <label
              htmlFor="password_confirmation"
              className="text-sm font-medium"
            >
              Confirm new password
            </label>

            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                id="password_confirmation"
                type={showConfirmation ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                disabled={isPending}
                aria-invalid={
                  !!form.formState.errors.password_confirmation
                }
                aria-describedby="confirmation-error"
                className="h-11 pl-10 pr-11"
                {...form.register("password_confirmation")}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmation((value) => !value)
                }
                disabled={isPending}
                aria-label={
                  showConfirmation
                    ? "Hide confirmation password"
                    : "Show confirmation password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                {showConfirmation ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <div id="confirmation-error">
              <FormError
                message={
                  form.formState.errors.password_confirmation?.message
                }
              />
            </div>
          </div>

          {/* Password requirements */}
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />

              <p className="text-sm font-medium">
                Password requirements
              </p>
            </div>

            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                At least 12 characters
              </li>

              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Uppercase and lowercase letters
              </li>

              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                At least one number
              </li>

              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                At least one special character
              </li>
            </ul>
          </div>

          {/* Submit */}
          <Button
            type="submit"
            disabled={isPending || !form.watch("reset_token")}
            className="h-11 w-full"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating password...
              </>
            ) : (
              <>
                Reset password
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        {/* Back to login */}
        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
