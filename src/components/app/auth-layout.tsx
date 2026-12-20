import { Link } from "@tanstack/react-router";
import { ShieldCheck, Timer, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";

import { Brand } from "@/components/app/brand";

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="w-fit">
          <Brand className="text-primary-foreground [&>span]:bg-primary-foreground/15" />
        </Link>
        <div>
          <p className="font-display text-4xl font-semibold leading-tight">
            One place for every test, result and rank.
          </p>
          <ul className="mt-8 grid gap-4 text-sm text-primary-foreground/85">
            <li className="flex items-center gap-3">
              <Timer className="size-5 text-highlight" /> Timed papers with automatic saving and
              submission
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="size-5 text-highlight" /> Fullscreen mode with tab-switch
              warnings
            </li>
            <li className="flex items-center gap-3">
              <TrendingUp className="size-5 text-highlight" /> Instant results and progress charts
            </li>
          </ul>
        </div>
        <p className="text-xs text-primary-foreground/60">Preview with sample data.</p>
        <div
          className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-highlight/20 blur-3xl"
          aria-hidden
        />
      </aside>
      <main className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="mb-8 inline-block lg:hidden">
            <Brand />
          </Link>
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-6 text-sm text-muted-foreground">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}
