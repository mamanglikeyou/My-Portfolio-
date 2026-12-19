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
    const { error } = await supabase
      .from("keep_alive")
      .upsert({ id: 1, pinged_at: now }, { onConflict: "id" });

    if (error) {
      console.error("[Cron] Supabase keep-alive error:", error.message);
      return NextResponse.json(
        { ok: false, message: error.message },
        { status: 500 },
      );
    }

    console.log("[Cron] Supabase keep-alive OK:", now);
    return NextResponse.json({ ok: true, timestamp: now }, { status: 200 });
  } catch (error) {
    console.error("[Cron] Unexpected keep-alive error:", error);
    return NextResponse.json(
      { ok: false, message: "Internal Server Error" },
      { status: 500 },
    );
  }
};
