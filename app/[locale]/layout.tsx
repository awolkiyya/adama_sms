
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";

import { AppProvider } from "@/providers";
import { ThemeProvider } from "@/providers/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { NextIntlClientProvider } from "next-intl";
import { notFound } from "next/navigation";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const locales = ["en", "am", "or"] as const;

type Locale = (typeof locales)[number];

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ||
      "https://sms.adamacity.gov.et"
  ),

  title: {
    default: "Adama Trade SMS Management System",
    template: "%s | Adama Trade SMS",
  },

  applicationName: "Adama Trade SMS Management System",

  description:
    "An official digital SMS communication and campaign management platform for Adama City Administration Trade Office. Manage trader records, Excel imports, annual campaign periods, SMS announcements, payment reminders, manual paid-status updates, scheduled notifications, delivery tracking, and administrative reports.",

  keywords: [
    "Adama City",
    "Adama City Administration",
    "Adama Trade Office",
    "Adama Trade SMS",
    "Adama Trade SMS Management System",
    "Trader Management",
    "Trader Database",
    "Trader Registration",
    "Trade License Status",
    "SMS Campaign Management",
    "Bulk SMS Management",
    "SMS Notifications",
    "SMS Reminders",
    "SMS Scheduling",
    "SMS Delivery Tracking",
    "SMS Gateway Integration",
    "Annual Campaign Management",
    "Manual Paid Status Management",
    "Excel Trader Import",
    "Subcity Management",
    "Woreda Management",
    "Government Communication System",
    "Digital Government",
    "Ethiopia",
  ],

  authors: [
    {
      name: "Adama City Administration Trade Office",
    },
  ],

  creator: "Adama City Administration Trade Office",

  publisher: "Adama City Administration",

  category: "Government",

  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
      noarchive: true,
      nosnippet: true,
    },
  },

  openGraph: {
    type: "website",
    locale: "en_ET",
    siteName: "Adama Trade SMS Management System",
    title: "Adama Trade SMS Management System",
    description:
      "A centralized SMS communication platform for Adama City Trade Office, supporting trader management, annual SMS campaigns, payment reminders, scheduled notifications, manual paid-status tracking, and delivery monitoring.",
    url: "https://sms.adamacity.gov.et",
  },

  twitter: {
    card: "summary",
    title: "Adama Trade SMS Management System",
    description:
      "Official trader communication and SMS campaign management platform for Adama City Trade Office.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#123C30",
};

export default async function RootLayout({
  children,
  params,
}: Props) {
  const { locale } = await params;

  if (!locales.includes(locale as Locale)) {
    notFound();
  }

  const messages = (
    await import(`../../i18n/${locale}.json`)
  ).default;

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col"
      >
        <ThemeProvider>
          <NextIntlClientProvider
            locale={locale}
            messages={messages}
          >
            <AppProvider>
              {children}
            </AppProvider>
          </NextIntlClientProvider>

          <Toaster
            richColors
            position="top-right"
            closeButton
            expand={false}
            toastOptions={{
              style: {
                fontSize: "14px",
                borderRadius: "10px",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
