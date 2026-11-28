import { neon } from "@neondatabase/serverless";
import type { SaveDoc } from "./game";

const sql = () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  return neon(process.env.DATABASE_URL);
};

export async function loadDoc(userId: string): Promise<SaveDoc | null> {
  const rows = await sql()`select doc from players where user_id = ${userId}`;
  return (rows[0]?.doc as SaveDoc) ?? null;
}

export async function saveDoc(userId: string, email: string | null, name: string | null, doc: SaveDoc) {
  await sql()`
    insert into players (user_id, email, name, doc, updated_at)
    values (${userId}, ${email}, ${name}, ${JSON.stringify(doc)}::jsonb, now())
    on conflict (user_id) do update
      set doc = excluded.doc, email = excluded.email, name = excluded.name, updated_at = now()
      -- ignore stale writes from a device that was offline
      where (players.doc->>'updatedAt')::bigint <= ${doc.updatedAt}`;
}
