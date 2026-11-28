import { auth } from "@/auth";
import { loadDoc, saveDoc } from "@/lib/db";
import { isSaveDoc } from "@/lib/game";

const MAX_BODY = 32_000;

/** Signed-in user + their saved progress; `user: null` when signed out (the app then plays locally). */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ user: null, doc: null });
  const doc = await loadDoc(session.user.id);
  const { name, email, image } = session.user;
  return Response.json({ user: { name, email, image }, doc });
}

export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "unauthorized" }, { status: 401 });

  const text = await req.text();
  if (text.length > MAX_BODY) return Response.json({ error: "too large" }, { status: 413 });
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  if (!isSaveDoc(doc)) return Response.json({ error: "invalid" }, { status: 400 });

  await saveDoc(session.user.id, session.user.email ?? null, session.user.name ?? null, doc);
  return Response.json({ ok: true });
}
