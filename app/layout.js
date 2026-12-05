import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import ChristmasBackground from "@/components/ChristmasBackground";
import "./globals.css";

export async function generateMetadata() {
  const t = await getTranslations("metadata");

  const siteUrl =
    process.env.SITE_URL || "https://useless-button-sage.vercel.app";
  const imageUrl = `${siteUrl}/opengraph.png`;

  return {
    metadataBase: new URL(siteUrl),

    title: t("title"),
    description: t("description"),
    applicationName: t("applicationName"),
    icons: {
      icon: [
        { url: "/favicon.ico" },
        {
          url: "/buttaclick-icon-512.png",
          sizes: "512x512",
          type: "image/png",
        },
      ],
      apple: "/apple-touch-icon.png",
    },

    openGraph: {
      title: t("title"),
      description: t("description"),
      url: siteUrl,
      siteName: t("applicationName"),
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: t("description"),
        },
      ],
      locale: "en_US",
      type: "website",
    },

    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
      images: [imageUrl],
    },
  };
}

export default async function RootLayout({ children }) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ChristmasBackground />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
