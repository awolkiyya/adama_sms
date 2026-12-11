
"use client";

import { CodeXml, Handshake } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { FieldDescription } from "@/components/ui/field";
import OfficeUserLogin from "@/components/forms/OfficeUserLogin";
import { AuthHeader } from "@/components/banners/AuthHeader";

// ------------------------------------------------------
// LOGIN PAGE
// ------------------------------------------------------

export default function LoginPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      {/* Authentication Header */}
      <AuthHeader />

      <div className="flex w-full max-w-sm flex-col gap-6">
        <LoginForm />

        {/* Developer Credit */}
        <div className="flex flex-col items-center gap-1 text-muted-foreground">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CodeXml className="size-4" />
            <Handshake className="size-4" />
            <span>Developed by</span>
          </div>

          <p className="text-sm">
            Software Engineer Awol Abdulbaasit
          </p>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------
// LOGIN FORM CONTAINER
// ------------------------------------------------------

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2 text-xl">
            <span aria-hidden="true">👋</span>
            Welcome back
          </CardTitle>

          <CardDescription>
            Sign in to the Adama City Trade SMS Management System
            using your administrator credentials.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <OfficeUserLogin />
        </CardContent>
      </Card>

      <FieldDescription className="px-6 text-center">
        Authorized System Administrator access only.
        Please keep your login credentials confidential.
      </FieldDescription>
    </div>
  );
}
