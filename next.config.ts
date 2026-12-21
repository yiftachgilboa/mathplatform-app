import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { '/bagrut/**': ['./content/bagrut/**/*'] },
  experimental: {
    staleTimes: { dynamic: 0 },
    // הורדת Google Fonts דרך תעודות המערכת (פותר כשל TLS בפיתוח מקומי על Windows)
    turbopackUseSystemTlsCerts: true,
  },
  // תמונות וצלילים שכמעט לא משתנים: נשמרים יום במכשיר, ומתרעננים ברקע במשך שבוע.
  // קובץ שהוחלף ורוצים שיתעדכן מיד — מעלים בשם חדש.
  async headers() {
    const value = 'public, max-age=86400, stale-while-revalidate=604800';
    return ['/art/games/:path*', '/art/backgrounds/:path*', '/sounds/:path*', '/practices/sfx/:path*']
      .map(source => ({ source, headers: [{ key: 'Cache-Control', value }] }));
  },
};

export default nextConfig;
