import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@lendflow/react-ui/styles.css";
import "../src/styles/app.css";
import { AppProviders } from "../src/app-providers";
export const metadata: Metadata = {
  title: "LendFlow · Loan & Credit",
  description:
    "Interactive cross-platform lending UI prototype. Synthetic demonstration data only.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-PH" suppressHydrationWarning>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
