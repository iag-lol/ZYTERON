"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { analyticsConfig } from "@/config/analytics";
import { isExcludedWebVisitPath } from "@/lib/analytics/visit-privacy";

const subscribeHost = () => () => {};
const isProductionHost = () => /^(www\.)?zyteron\.cl$/.test(window.location.hostname);
const serverHost = () => false;

export function GoogleAdsTag() {
  const pathname = usePathname();
  const publicHost = useSyncExternalStore(subscribeHost, isProductionHost, serverHost);
  if (!publicHost || isExcludedWebVisitPath(pathname)) return null;
  return (
    <>
      <Script
        id="google-ads-tag-loader"
        src={`https://www.googletagmanager.com/gtag/js?id=${analyticsConfig.googleAdsTagId}`}
        strategy="afterInteractive"
      />
      <Script id="gtm-base" strategy="lazyOnload">{`
      (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${analyticsConfig.googleTagManagerId}');
    `}</Script>
    </>
  );
}
