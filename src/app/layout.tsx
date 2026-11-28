import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "latin-ext"], // latin-ext for Hungarian ő, ű
});

export const metadata: Metadata = {
  title: "Sudoku",
  description: "Nyugodt, reklámmentes sudoku — a calm, ad-free sudoku.",
  appleWebApp: { capable: true, title: "Sudoku", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4eddf" },
    { media: "(prefers-color-scheme: dark)", color: "#0e131b" },
  ],
  viewportFit: "cover",
};

// Runs before first paint: applies the saved light/dark choice so the page never flashes.
const themeScript = `try{var t=localStorage.getItem("sudokucraft:theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hu" className={`${nunito.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
