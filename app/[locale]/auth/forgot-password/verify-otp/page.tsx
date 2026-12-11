
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ShieldCheck,
  Smartphone,
  Clock3,
  MessageSquareText,
} from "lucide-react";

import {
  verifyPasswordResetOtpSchema,
  type VerifyPasswordResetOtpFormValues,
} from "@/lib/validations/auth.schema";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError } from "@/components/forms/form-error";

import { useVerifyPasswordResetOtp } from "@/hooks/auth/use-verify-password-reset-otp";

export default function VerifyOtpPage() {
  const router = useRouter();

  // Read the phone number once when the component initializes.
  const [phoneNumber] = useState<string>(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return sessionStorage.getItem("password_reset_phone") ?? "";
  });

  const { mutate: verifyOtp, isPending } =
    useVerifyPasswordResetOtp();

  const form = useForm<VerifyPasswordResetOtpFormValues>({
    resolver: zodResolver(verifyPasswordResetOtpSchema),
    defaultValues: {
      phone_number: phoneNumber,
      otp: "",
    },
    mode: "onBlur",
  });

  const onSubmit = (data: VerifyPasswordResetOtpFormValues) => {
    if (!phoneNumber) {
      router.replace("/auth/forgot-password");
      return;
    }

    verifyOtp({
      phone_number: phoneNumber,
      otp: data.otp,
    });
  };

  // Prevent rendering the verification form without a phone number.
  if (!phoneNumber) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <p className="text-sm text-muted-foreground">
          Redirecting...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <ShieldCheck className="h-7 w-7 text-primary" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">
            Verify your phone number
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Enter the verification code we sent to your phone.
          </p>
        </div>

        {/* Phone Number */}
        <div className="mb-6 flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-background">
            <Smartphone className="h-5 w-5 text-muted-foreground" />
          </div>

          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              Verification code sent to
            </p>

            <p className="truncate text-sm font-medium">
              {phoneNumber}
            </p>
          </div>
        </div>

        {/* Verification Form */}
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
        >
          <div className="space-y-2">
            <label
              htmlFor="otp"
              className="text-sm font-medium"
            >
              Six-digit verification code
            </label>

            <div className="relative">
              <MessageSquareText className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                maxLength={6}
                disabled={isPending}
                aria-invalid={!!form.formState.errors.otp}
                className="h-12 pl-10 text-center text-lg font-semibold tracking-[0.4em]"
                {...form.register("otp", {
                  onChange: (event) => {
                    event.target.value = event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 6);
                  },
                })}
              />
            </div>

            <FormError
              message={form.formState.errors.otp?.message}
            />
          </div>

          <Button
            type="submit"
            disabled={isPending || !phoneNumber}
            className="h-11 w-full"
          >
            {isPending ? "Verifying code..." : "Verify code"}
          </Button>
        </form>

        {/* Expiration Information */}
        <div className="mt-6 rounded-lg border bg-muted/30 p-4">
          <div className="flex items-start gap-3">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />

            <div>
              <p className="text-sm font-medium">
                Code expiration
              </p>

              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                Your verification code expires after 5 minutes.
                If it expires, return to the previous page and
                request a new code.
              </p>
            </div>
          </div>
        </div>

        {/* Back Navigation */}
        <div className="mt-6 text-center">
          <Link
            href="/auth/forgot-password"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to forgot password
          </Link>
        </div>
      </div>
    </main>
  );
}
