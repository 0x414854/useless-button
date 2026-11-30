import { getRequestConfig } from "next-intl/server";
import { headers } from "next/headers";
import { negotiateLocale, translations } from "@/utils/translations";

export default getRequestConfig(async () => {
  const requestHeaders = await headers();
  const locale = negotiateLocale(requestHeaders.get("accept-language"));

  return {
    locale,
    messages: translations[locale],
  };
});
