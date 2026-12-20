"use client";

import { useEffect, useMemo, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/router";
import { useCookieConsent } from "../../hooks/useCookieConsent";
import {
  canLoadGa4WithConsent,
  fetchTrackingConfig,
  getDefaultTrackingConfig,
  TRACKING_CONFIG_EVENT,
} from "../../lib/tracking-config";
import type { TrackingConfig } from "../../types/tracking";

const GoogleAnalytics = () => {
  const router = useRouter();
  const { mounted, isAccepted } = useCookieConsent();
  const [config, setConfig] = useState<TrackingConfig>(getDefaultTrackingConfig());

  useEffect(() => {
    let active = true;

    fetchTrackingConfig()
      .then((nextConfig) => {
        if (active) setConfig(nextConfig);
      })
      .catch(() => {
        if (active) setConfig(getDefaultTrackingConfig());
      });

    const handleConfigUpdated = (event: Event) => {
      const nextConfig = (event as CustomEvent<{ config?: TrackingConfig }>).detail?.config;
      if (active && nextConfig) {
        setConfig(nextConfig);
      }
    };

    window.addEventListener(TRACKING_CONFIG_EVENT, handleConfigUpdated);

    return () => {
      active = false;
      window.removeEventListener(TRACKING_CONFIG_EVENT, handleConfigUpdated);
    };
  }, []);

  const shouldLoadGa4 = useMemo(
    () => mounted && canLoadGa4WithConsent(config, isAccepted),
    [config, isAccepted, mounted]
  );

  const measurementId = config.ga4.measurementId.trim();
  const isGtmId = /^GTM-/i.test(measurementId);

  useEffect(() => {
    if (!shouldLoadGa4 || !measurementId) return;

    const handleRouteChange = (url: string) => {
      if (isGtmId) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "page_view",
          page_path: url,
        });
        return;
      }

      window.gtag?.("config", measurementId, {
        page_path: url,
      });
    };

    router.events.on("routeChangeComplete", handleRouteChange);
    return () => router.events.off("routeChangeComplete", handleRouteChange);
  }, [isGtmId, measurementId, router.events, shouldLoadGa4]);

  if (!shouldLoadGa4 || !measurementId) return null;

  const encodedId = encodeURIComponent(measurementId);
  const serializedId = JSON.stringify(measurementId);

  // lazyOnload: chỉ tải script sau sự kiện window.onload + lúc trình duyệt rảnh,
  // không tranh băng thông/CPU với ảnh hero và hydration.
  if (isGtmId) {
    return (
      <>
        <Script id="google-analytics" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
            function gtag() { window.dataLayer.push(arguments); }
            window.gtag = window.gtag || gtag;
            gtag('js', new Date());
          `}
        </Script>
        <Script
          id="google-tag-manager"
          src={`https://www.googletagmanager.com/gtm.js?id=${encodedId}`}
          strategy="lazyOnload"
        />
      </>
    );
  }

  return (
    <>
      <Script
        id="google-analytics-gtag"
        src={`https://www.googletagmanager.com/gtag/js?id=${encodedId}`}
        strategy="lazyOnload"
      />
      <Script id="google-analytics" strategy="lazyOnload">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag() { window.dataLayer.push(arguments); }
          window.gtag = window.gtag || gtag;
          gtag('js', new Date());
          gtag('config', ${serializedId});
        `}
      </Script>
    </>
  );
};

export default GoogleAnalytics;
