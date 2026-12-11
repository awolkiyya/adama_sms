
"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  LockKeyhole,
  Smartphone,
  ShieldCheck,
} from "lucide-react";

import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/lib/validations/auth.schema";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError } from "@/components/forms/form-error";
import { useForgotPassword } from "@/hooks/auth/use-forgot-password";

export default function ForgotPasswordPage() {
  const { mutate: forgotPassword, isPending } = useForgotPassword();

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      phone_number: "",
    },
    mode: "onBlur",
  });

  const onSubmit = (data: ForgotPasswordFormValues) => {
    forgotPassword(data);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <LockKeyhole className="h-7 w-7 text-primary" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">
            Forgot your password?
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Enter the phone number registered to your account.
            We will send you a verification code to reset your password.
          </p>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
        >
          <div className="space-y-2">
            <label
              htmlFor="phone_number"
              className="text-sm font-medium"
            >
              Registered phone number
            </label>

            <div className="relative">
              <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                id="phone_number"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+2519XXXXXXXX"
                disabled={isPending}
                aria-invalid={
                  !!form.formState.errors.phone_number
                }
                aria-describedby="phone-number-error"
                className="h-11 pl-10"
                {...form.register("phone_number")}
              />
            </div>

            <div id="phone-number-error">
              <FormError
                message={
                  form.formState.errors.phone_number?.message
                }
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full"
          >
            {isPending ? (
              "Sending verification code..."
            ) : (
              <>
                Send verification code
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 rounded-lg border bg-muted/30 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

            <div>
              <p className="text-sm font-medium">
                Account security
              </p>

              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                The verification code is valid for 5 minutes.
                Never share your code with anyone.
              </p>
            </div>
          </div>
        </div>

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
