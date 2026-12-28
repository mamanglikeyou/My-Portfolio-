import { NextResponse } from "next/server";

import { createClient } from "@/common/utils/server";

export const dynamic = "force-dynamic";

export const GET = async (req: Request) => {
  const cronSecret = process.env.CRON_SECRET;
  if (
    cronSecret &&
    req.headers.get("authorization") !== `Bearer ${cronSecret}`
  ) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createClient();
    const now = new Date().toISOString();

    const [keepAliveRes, projectsRes, achievementsRes, messagesRes] =
      await Promise.all([
        supabase
          .from("keep_alive")
          .upsert({ id: 1, pinged_at: now }, { onConflict: "id" }),
        supabase.from("projects").select("id", { count: "exact" }).limit(5),
        supabase.from("achievements").select("id", { count: "exact" }).limit(5),
        supabase.from("messages").select("id", { count: "exact" }).limit(5),
      ]);

    const errors = [
      keepAliveRes.error && `keep_alive: ${keepAliveRes.error.message}`,
      projectsRes.error && `projects: ${projectsRes.error.message}`,
      achievementsRes.error && `achievements: ${achievementsRes.error.message}`,
      messagesRes.error && `messages: ${messagesRes.error.message}`,
    ].filter(Boolean);

    if (errors.length > 0) {
      console.error("[Cron] Supabase keep-alive error:", errors.join("; "));
      return NextResponse.json(
        { ok: false, message: errors.join("; ") },
        { status: 500 },
      );
    }

    const summary = {
      projects: projectsRes.count ?? projectsRes.data?.length ?? 0,
      achievements: achievementsRes.count ?? achievementsRes.data?.length ?? 0,
      messages: messagesRes.count ?? messagesRes.data?.length ?? 0,
    };

    console.log("[Cron] Supabase keep-alive OK:", now, summary);
    return NextResponse.json(
      { ok: true, timestamp: now, summary },
      { status: 200 },
    );
  } catch (error) {
    console.error("[Cron] Unexpected keep-alive error:", error);
    return NextResponse.json(
      { ok: false, message: "Internal Server Error" },
      { status: 500 },
    );
  }
};
