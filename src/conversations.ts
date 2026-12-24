import type { PoolClient } from "pg";
import sharp from "sharp";
import { z } from "zod";
import { Command, ensure, Invalid } from "./engine";
import { Gig, Settings, Summary } from "./model";

export async function preferences(
  db: PoolClient,
  space: string,
  user: string,
): Promise<Settings> {
  return (
    (
      await db.query(
        "select prefs from member_settings where space=$1 and owner_id=$2",
        [space, user],
      )
    ).rows[0]?.prefs ?? { blocked: [], muted: [], previews: true }
  );
}
export async function blockedBy(
  db: PoolClient,
  space: string,
  user: string,
): Promise<string[]> {
  return (
    await db.query(
      "select owner_id from member_settings where space=$1 and (prefs->'blocked') ? $2",
      [space, user],
    )
  ).rows.map((r) => r.owner_id);
}
export async function summaries(
  db: PoolClient,
  space: string,
  user: string,
  preview: boolean,
) {
  const rows = await db.query(
    `select g.id,p.body,p.sent,
 (select count(*) from gig_posts a where a.space=g.space and a.gig=g.id and a.author<>$2 and a.seq>coalesce(c.last_seen,0)) unread
 from gigs g left join gig_cursors c on c.space=g.space and c.gig=g.id and c.owner_id=$2
 join lateral (select body,sent from gig_posts where space=g.space and gig=g.id order by seq desc limit 1) p on true
 where g.space=$1 and (g.buyer=$2 or g.worker=$2)`,
    [space, user],
  );
  return new Map<string, Partial<Summary>>(
    rows.rows.map((r) => [
      r.id,
      {
        unread: Number(r.unread),
        last: preview ? r.body.slice(0, 90) : "New activity",
        sent: Number(r.sent),
      },
    ]),
  );
}
async function sanitizePhoto(raw: string) {
  const b = Buffer.from(raw, "base64");
  ensure(
    b.length <= 125000 && b[0] === 255 && b[1] === 216,
    "Choose a smaller JPEG.",
  );
  try {
    const photo = await sharp(b, { limitInputPixels: 1600000 })
      .rotate()
      .resize(720, 720, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 72 })
      .toBuffer();
    if (photo.length <= 98304) return photo;
  } catch {}
  throw new Invalid(
    "The image could not be processed. Choose a smaller photo.",
  );
}
// Poll only the authorized conversation, without reading or locking the marketplace.
export async function thread(
  db: PoolClient,
  space: string,
  user: string,
  c: Command,
) {
  const id = z.uuid().parse(c.id);
  const d = z
    .object({
      after: z.number().int().nonnegative().safe().default(0),
      seen: z.number().int().nonnegative().safe().default(0),
      body: z.string().trim().max(1200).optional(),
      photo: z.string().max(170000).optional(),
      category: z.enum(["message", "evidence"]).default("message"),
    })
    .strict()
    .parse(c.data);
  const write = c.action === "Post";
  const args = [space, id, user];
  const g: Gig = (
    await db.query(
      "select detail from gigs where space=$1 and id=$2 and (buyer=$3 or worker=$3)" +
        (write ? " for update" : ""),
      args,
    )
  ).rows[0]?.detail;
  ensure(g, "Conversation unavailable.");
  const other = g.buyer === user ? g.worker : g.buyer;
  const blocked =
    (await preferences(db, space, user)).blocked.includes(other) ||
    (await preferences(db, space, other)).blocked.includes(user);
  if (write) {
    ensure(!blocked, "Messaging is blocked.");
    ensure(d.body || d.photo, "Write a message or attach a photo.");
    ensure(
      d.category !== "evidence" ||
        (g.complaint && g.caseFile?.status !== "Resolved"),
      "No open dispute.",
    );
    const now = Date.now();
    const existing = (
      await db.query(
        "select seq from gig_posts where space=$1 and author=$2 and request=$3",
        [space, user, c.request],
      )
    ).rowCount;
    if (!existing) {
      const r = (
        await db.query(
          "select count(*) total,count(photo) photos,count(*) filter(where author=$3 and sent>$4) recent from gig_posts where space=$1 and gig=$2",
          [...args, now - 60000],
        )
      ).rows[0];
      ensure(
        +r.total < 500 && +r.recent < 25,
        "Conversation limit reached. Try again later.",
      );
      ensure(
        !d.photo || +r.photos < 8,
        "This conversation already has eight images.",
      );
      const photo = d.photo ? await sanitizePhoto(d.photo) : null;
      await db.query(
        "insert into gig_posts(space,gig,author,request,body,category,photo,sent) values($1,$2,$3,$4,$5,$6,$7,$8) on conflict do nothing",
        [...args, c.request, d.body || "Photo", d.category, photo, now],
      );
    }
  }
  if (d.seen)
    await db.query(
      `insert into gig_cursors(space,gig,owner_id,last_seen)
 select $1,$2,$3,seq from gig_posts where space=$1 and gig=$2 and seq=$4
 on conflict(space,gig,owner_id) do update set last_seen=greatest(gig_cursors.last_seen,excluded.last_seen)
 where gig_cursors.last_seen<excluded.last_seen`,
      [...args, d.seen],
    );
  const posts = (
    await db.query(
      "select seq,author,body,sent,photo,category from gig_posts where space=$1 and gig=$2 and seq>$3 order by seq limit 50",
      [space, id, d.after],
    )
  ).rows.map((r) => ({
    ...r,
    photo: r.photo?.toString("base64"),
    seq: Number(r.seq),
    sent: Number(r.sent),
  }));
  const read = Number(
    (
      await db.query(
        "select last_seen from gig_cursors where space=$1 and gig=$2 and owner_id=$3",
        [space, id, other],
      )
    ).rows[0]?.last_seen || 0,
  );
  return { posts, read, blocked };
}
