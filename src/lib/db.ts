import crypto from "node:crypto";
import { createClient as createWebClient, Client, Row } from "@libsql/client/web";
import { getEnv } from "./env";
import {
  AppointmentRow,
  AppointmentStatus,
  BlockedSlotRow,
  ClinicConfig,
  CLINIC_STATIC,
  DEFAULT_CLINIC_CONFIG,
  DEFAULT_HERO_SLIDES,
  DEFAULT_SERVICES,
  HeroSlide,
  PatientType,
  ServiceCategory,
  ServiceItem,
} from "./constants";
import {
  computeEndTimeByMinutes,
  getManilaTodayISO,
  getNextOpenDateISO,
  normalizePhone,
  rangesOverlap,
  timeToMinutes,
} from "./time";

const globalForDb = globalThis as unknown as {
  __ttcLocalClient?: Client;
  __ttcLocalReady?: Promise<Client>;
  __ttcRemoteSchemaReady?: boolean;
};

function mapServiceRow(row: Row): ServiceItem {
  return {
    id: Number(row.id),
    category: String(row.category) as ServiceCategory,
    name: String(row.name),
    description: String(row.description ?? ""),
    duration_minutes: Number(row.duration_minutes),
    buffer_minutes: Number(row.buffer_minutes),
    price_label: String(row.price_label || "Upon assessment"),
    is_active: Number(row.is_active) === 1,
    sort_order: Number(row.sort_order ?? 0),
  };
}

function mapAppointmentRow(row: Row): AppointmentRow {
  return {
    id: Number(row.id),
    reference_code: String(row.reference_code),
    service_id: row.service_id == null ? null : Number(row.service_id),
    service_name: String(row.service_name),
    service_category: String(row.service_category),
    duration_minutes: Number(row.duration_minutes),
    buffer_minutes: Number(row.buffer_minutes),
    price_label: String(row.price_label || "Upon assessment"),
    patient_type: String(row.patient_type) as PatientType,
    patient_name: String(row.patient_name),
    patient_phone: String(row.patient_phone),
    patient_fb: String(row.patient_fb),
    appointment_date: String(row.appointment_date),
    start_time: String(row.start_time),
    status: String(row.status) as AppointmentStatus,
    deposit_required: Number(row.deposit_required) === 1,
    deposit_amount: Number(row.deposit_amount ?? 0),
    payment_ref_no: row.payment_ref_no == null ? null : String(row.payment_ref_no),
    payment_screenshot:
      row.payment_screenshot == null ? null : String(row.payment_screenshot),
    payment_deadline: row.payment_deadline == null ? null : String(row.payment_deadline),
    concern_notes: row.concern_notes == null ? null : String(row.concern_notes),
    admin_notes: row.admin_notes == null ? null : String(row.admin_notes),
    privacy_consent: Number(row.privacy_consent) === 1,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapBlockedSlotRow(row: Row): BlockedSlotRow {
  return {
    id: Number(row.id),
    block_date: String(row.block_date),
    start_time: String(row.start_time),
    end_time: String(row.end_time),
    reason: String(row.reason),
    created_at: String(row.created_at),
  };
}

async function createLibsqlClient(): Promise<Client> {
  const remoteUrl = getEnv("TURSO_DATABASE_URL");
  const authToken = getEnv("TURSO_AUTH_TOKEN");

  if (remoteUrl) {
    // Pure stateless HTTPS fetch for Turso so Cloudflare Workers never hit cross-request I/O errors
    const httpUrl = remoteUrl.startsWith("libsql://")
      ? remoteUrl.replace(/^libsql:\/\//, "https://")
      : remoteUrl;

    return createWebClient({
      url: httpUrl,
      authToken: authToken || undefined,
    });
  }

  const isCloudflareWorker =
    typeof (globalThis as Record<string, unknown>).WebSocketPair !== "undefined" ||
    process.env.CF_PAGES === "1" ||
    process.env.WORKERS_CI === "1";

  if (isCloudflareWorker || process.env.VERCEL === "1") {
    throw new Error(
      "TURSO_DATABASE_URL is not configured. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in your Cloudflare Workers Variables & Secrets."
    );
  }

  // Local development only: lazy-load Node SQLite so Cloudflare bundler never pulls native binaries
  const [{ default: fs }, { default: path }, libsqlNode] = await Promise.all([
    import(/* webpackIgnore: true */ "node:fs"),
    import(/* webpackIgnore: true */ "node:path"),
    import(/* webpackIgnore: true */ "@libsql/client"),
  ]);

  const dataDir = path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });
  return libsqlNode.createClient({
    url: "file:data/clinic.db",
  });
}

async function initSchema(client: Client) {
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS services (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        duration_minutes INTEGER NOT NULL DEFAULT 45,
        buffer_minutes INTEGER NOT NULL DEFAULT 15,
        price_label TEXT NOT NULL DEFAULT 'Upon assessment',
        is_active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE IF NOT EXISTS appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reference_code TEXT NOT NULL UNIQUE,
        service_id INTEGER,
        service_name TEXT NOT NULL,
        service_category TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL,
        buffer_minutes INTEGER NOT NULL DEFAULT 15,
        price_label TEXT NOT NULL DEFAULT 'Upon assessment',
        patient_type TEXT NOT NULL DEFAULT 'NEW' CHECK (patient_type IN ('NEW', 'RETURNING')),
        patient_name TEXT NOT NULL,
        patient_phone TEXT NOT NULL,
        patient_phone_norm TEXT NOT NULL,
        patient_fb TEXT NOT NULL DEFAULT '',
        appointment_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('PENDING_APPROVAL', 'PENDING_DEPOSIT', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'NO_SHOW', 'CANCELLED', 'EXPIRED')),
        deposit_required INTEGER NOT NULL DEFAULT 0,
        deposit_amount INTEGER NOT NULL DEFAULT 0,
        payment_ref_no TEXT,
        payment_screenshot TEXT,
        payment_deadline TEXT,
        concern_notes TEXT,
        admin_notes TEXT,
        privacy_consent INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_appointments_date_status ON appointments (appointment_date, status)`,
      `CREATE INDEX IF NOT EXISTS idx_appointments_ref ON appointments (reference_code)`,
      `CREATE INDEX IF NOT EXISTS idx_appointments_phone_status ON appointments (patient_phone_norm, status)`,
      `CREATE TABLE IF NOT EXISTS blocked_slots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        block_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        reason TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_blocked_slots_date ON blocked_slots (block_date)`,
      `CREATE TABLE IF NOT EXISTS clinic_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS media_files (
        folder TEXT NOT NULL,
        file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        data BLOB NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (folder, file_name)
      )`,
    ],
    "write"
  );
}

async function seedIfEmpty(client: Client) {
  // Atomic seed lock so concurrent cold-start requests never duplicate seed rows
  const lockRes = await client.execute({
    sql: `
      INSERT OR IGNORE INTO clinic_settings (key, value, updated_at)
      VALUES ('seeded_v1', '1', ?)
    `,
    args: [new Date().toISOString()],
  });
  if (Number(lockRes.rowsAffected ?? 0) === 0) return;

  const nowISO = new Date().toISOString();

  // Seed default services if empty
  const svcCountRes = await client.execute("SELECT COUNT(*) AS count FROM services");
  if (Number(svcCountRes.rows[0]?.count ?? 0) === 0) {
    await client.batch(
      DEFAULT_SERVICES.map((svc) => ({
        sql: `
          INSERT INTO services (category, name, description, duration_minutes, buffer_minutes, price_label, is_active, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, 1, ?)
        `,
        args: [
          svc.category,
          svc.name,
          svc.description,
          svc.duration_minutes,
          svc.buffer_minutes,
          svc.price_label,
          svc.sort_order,
        ],
      })),
      "write"
    );
  }

  // Seed default clinic config & hero slides if missing
  await client.batch(
    [
      {
        sql: `INSERT OR IGNORE INTO clinic_settings (key, value, updated_at) VALUES ('clinic_config', ?, ?)`,
        args: [JSON.stringify(DEFAULT_CLINIC_CONFIG), nowISO],
      },
      {
        sql: `INSERT OR IGNORE INTO clinic_settings (key, value, updated_at) VALUES ('hero_slides', ?, ?)`,
        args: [JSON.stringify(DEFAULT_HERO_SLIDES), nowISO],
      },
    ],
    "write"
  );

  // Seed 3 realistic sample appointments + 1 sample blocked slot (never on Saturday)
  const apptCountRes = await client.execute("SELECT COUNT(*) AS count FROM appointments");
  const blockCountRes = await client.execute("SELECT COUNT(*) AS count FROM blocked_slots");
  if (
    Number(apptCountRes.rows[0]?.count ?? 0) > 0 ||
    Number(blockCountRes.rows[0]?.count ?? 0) > 0
  ) {
    return;
  }

  const today = getManilaTodayISO();
  const openDay1 = getNextOpenDateISO(today, 0, 6);
  const openDay2 = getNextOpenDateISO(openDay1, 1, 6);
  const openDay3 = getNextOpenDateISO(openDay2, 1, 6);
  const earlierISO = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

  const insertApptSql = `
    INSERT OR IGNORE INTO appointments (
      reference_code, service_id, service_name, service_category,
      duration_minutes, buffer_minutes, price_label,
      patient_type, patient_name, patient_phone, patient_phone_norm, patient_fb,
      appointment_date, start_time, status,
      deposit_required, deposit_amount, payment_ref_no, payment_screenshot, payment_deadline,
      concern_notes, admin_notes, privacy_consent, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `;

  await client.batch(
    [
      {
        sql: insertApptSql,
        args: [
          "TTC-26-1018",
          2,
          "Direct Composite Veneer",
          "Cosmetic Dentistry",
          60,
          15,
          "Upon assessment",
          "NEW",
          "Camille Soriano",
          "0917 584 2219",
          normalizePhone("0917 584 2219"),
          "Camille Soriano",
          openDay1,
          "10:00",
          "CONFIRMED",
          0,
          0,
          null,
          null,
          null,
          "Interested in natural-looking direct composite veneers for upper front teeth.",
          "Confirmed via SMS.",
          earlierISO,
          earlierISO,
        ],
      },
      {
        sql: insertApptSql,
        args: [
          "TTC-26-1024",
          6,
          "Oral Prophylaxis / Cleaning",
          "General Dentistry",
          45,
          15,
          "Upon assessment",
          "RETURNING",
          "Rafael Dalisay",
          "0926 711 4390",
          normalizePhone("0926 711 4390"),
          "Raf Dalisay",
          openDay1,
          "14:00",
          "PENDING_APPROVAL",
          0,
          0,
          null,
          null,
          null,
          "Routine 6-month cleaning and mild sensitivity check on lower right molar.",
          null,
          nowISO,
          nowISO,
        ],
      },
      {
        sql: insertApptSql,
        args: [
          "TTC-26-1031",
          10,
          "Orthodontics / Braces Consultation",
          "Orthodontics",
          45,
          15,
          "Upon assessment",
          "NEW",
          "Bianca Lim",
          "0955 308 1192",
          normalizePhone("0955 308 1192"),
          "Bianca Lim",
          openDay2,
          "10:30",
          "CONFIRMED",
          0,
          0,
          null,
          null,
          null,
          "Would like to inquire about bite alignment and monthly braces schedule.",
          "New patient consultation.",
          earlierISO,
          earlierISO,
        ],
      },
      {
        sql: `
          INSERT INTO blocked_slots (block_date, start_time, end_time, reason, created_at)
          VALUES (?, ?, ?, ?, ?)
        `,
        args: [
          openDay3,
          "14:00",
          "16:30",
          "Equipment Calibration & Deep Sterilization",
          nowISO,
        ],
      },
    ],
    "write"
  );
}

export async function getDb(): Promise<Client> {
  const remoteUrl = getEnv("TURSO_DATABASE_URL");

  // Remote Turso (Cloudflare Workers / serverless): always create a fresh
  // stateless HTTP client per request — never cache remote clients on globalThis.
  if (remoteUrl) {
    const client = await createLibsqlClient();
    if (!globalForDb.__ttcRemoteSchemaReady) {
      await initSchema(client);
      await seedIfEmpty(client);
      globalForDb.__ttcRemoteSchemaReady = true;
    }
    return client;
  }

  // Local Node development (file:data/clinic.db)
  if (!globalForDb.__ttcLocalReady) {
    globalForDb.__ttcLocalReady = (async () => {
      const client = globalForDb.__ttcLocalClient ?? (await createLibsqlClient());
      globalForDb.__ttcLocalClient = client;
      await initSchema(client);
      await seedIfEmpty(client);
      return client;
    })().catch((err) => {
      globalForDb.__ttcLocalReady = undefined;
      throw err;
    });
  }
  return globalForDb.__ttcLocalReady;
}

/** Zero-cron 4-hour auto-expiry for unpaid deposit holds on every read. */
export async function expireOverdueDeposits(db?: Client): Promise<number> {
  const client = db ?? (await getDb());
  const nowISO = new Date().toISOString();
  const res = await client.execute({
    sql: `
      UPDATE appointments
      SET status = 'EXPIRED', updated_at = ?
      WHERE status = 'PENDING_DEPOSIT'
        AND payment_deadline IS NOT NULL
        AND payment_deadline <= ?
    `,
    args: [nowISO, nowISO],
  });
  return Number(res.rowsAffected ?? 0);
}

export async function generateReferenceCode(db?: Client): Promise<string> {
  const client = db ?? (await getDb());
  const yearShort = new Date().getFullYear().toString().slice(-2);

  for (let i = 0; i < 20; i++) {
    const num = crypto.randomInt(1000, 9999);
    const code = `TTC-${yearShort}-${num}`;
    const existing = await client.execute({
      sql: "SELECT 1 FROM appointments WHERE reference_code = ?",
      args: [code],
    });
    if (existing.rows.length === 0) return code;
  }
  const fallback = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `TTC-${yearShort}-${fallback}`;
}

// --- Settings & Content ---

export async function getClinicConfig(db?: Client): Promise<ClinicConfig> {
  const client = db ?? (await getDb());
  const res = await client.execute(
    "SELECT value FROM clinic_settings WHERE key = 'clinic_config'"
  );
  const row = res.rows[0];
  if (!row) return { ...DEFAULT_CLINIC_CONFIG };

  try {
    const parsed = JSON.parse(String(row.value)) as Partial<ClinicConfig>;
    return {
      ...DEFAULT_CLINIC_CONFIG,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_CLINIC_CONFIG };
  }
}

export async function updateClinicConfig(
  patch: Partial<ClinicConfig>,
  db?: Client
): Promise<ClinicConfig> {
  const client = db ?? (await getDb());
  const current = await getClinicConfig(client);
  const next: ClinicConfig = {
    ...current,
    ...patch,
  };

  await client.execute({
    sql: `
      INSERT INTO clinic_settings (key, value, updated_at)
      VALUES ('clinic_config', ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `,
    args: [JSON.stringify(next), new Date().toISOString()],
  });

  return next;
}

export async function getHeroSlides(db?: Client): Promise<HeroSlide[]> {
  const client = db ?? (await getDb());
  const res = await client.execute(
    "SELECT value FROM clinic_settings WHERE key = 'hero_slides'"
  );
  const row = res.rows[0];
  if (!row) return DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));

  try {
    const parsed = JSON.parse(String(row.value)) as Partial<HeroSlide>[];
    if (!Array.isArray(parsed)) return DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
    return DEFAULT_HERO_SLIDES.map((def, idx) => {
      const custom = parsed[idx];
      return {
        src: custom?.src || def.src,
        tag: custom?.tag || def.tag,
        caption: custom?.caption || def.caption,
      };
    });
  } catch {
    return DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
  }
}

export async function updateHeroSlide(
  index: number,
  patch: Partial<HeroSlide>,
  db?: Client
): Promise<HeroSlide[]> {
  const client = db ?? (await getDb());
  const slides = await getHeroSlides(client);
  if (index < 0 || index >= slides.length) {
    throw new Error("Invalid slide index.");
  }
  slides[index] = {
    src: patch.src ?? slides[index].src,
    tag: patch.tag?.trim() || slides[index].tag,
    caption: patch.caption?.trim() || slides[index].caption,
  };

  await client.execute({
    sql: `
      INSERT INTO clinic_settings (key, value, updated_at)
      VALUES ('hero_slides', ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `,
    args: [JSON.stringify(slides), new Date().toISOString()],
  });

  return slides;
}

export async function resetHeroSlide(index: number, db?: Client): Promise<HeroSlide[]> {
  const client = db ?? (await getDb());
  const slides = await getHeroSlides(client);
  if (index < 0 || index >= slides.length) {
    throw new Error("Invalid slide index.");
  }
  slides[index] = { ...DEFAULT_HERO_SLIDES[index] };

  await client.execute({
    sql: `
      INSERT INTO clinic_settings (key, value, updated_at)
      VALUES ('hero_slides', ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `,
    args: [JSON.stringify(slides), new Date().toISOString()],
  });

  return slides;
}

// --- Services ---

export async function getServices(
  onlyActive = false,
  db?: Client
): Promise<ServiceItem[]> {
  const client = db ?? (await getDb());
  const res = await client.execute(
    onlyActive
      ? "SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
      : "SELECT * FROM services ORDER BY sort_order ASC, id ASC"
  );
  return res.rows.map(mapServiceRow);
}

export async function getServiceById(
  id: number,
  db?: Client
): Promise<ServiceItem | null> {
  const client = db ?? (await getDb());
  const res = await client.execute({
    sql: "SELECT * FROM services WHERE id = ?",
    args: [id],
  });
  return res.rows[0] ? mapServiceRow(res.rows[0]) : null;
}

// --- Appointments & Availability ---

export async function getAppointmentById(
  id: number,
  db?: Client
): Promise<AppointmentRow | null> {
  const client = db ?? (await getDb());
  const res = await client.execute({
    sql: "SELECT * FROM appointments WHERE id = ?",
    args: [id],
  });
  return res.rows[0] ? mapAppointmentRow(res.rows[0]) : null;
}

export async function getAppointmentByRef(
  ref: string,
  db?: Client
): Promise<AppointmentRow | null> {
  const client = db ?? (await getDb());
  await expireOverdueDeposits(client);
  const res = await client.execute({
    sql: "SELECT * FROM appointments WHERE UPPER(reference_code) = ?",
    args: [ref.trim().toUpperCase()],
  });
  return res.rows[0] ? mapAppointmentRow(res.rows[0]) : null;
}

export async function getAllAppointments(db?: Client): Promise<AppointmentRow[]> {
  const client = db ?? (await getDb());
  await expireOverdueDeposits(client);
  const res = await client.execute(`
    SELECT * FROM appointments
    ORDER BY
      CASE status
        WHEN 'PENDING_APPROVAL' THEN 0
        WHEN 'PENDING_DEPOSIT' THEN 1
        WHEN 'CONFIRMED' THEN 2
        WHEN 'RESCHEDULED' THEN 3
        WHEN 'COMPLETED' THEN 4
        WHEN 'NO_SHOW' THEN 5
        WHEN 'EXPIRED' THEN 6
        WHEN 'CANCELLED' THEN 7
      END,
      appointment_date ASC,
      start_time ASC
  `);
  return res.rows.map(mapAppointmentRow);
}

export async function getAllBlockedSlots(db?: Client): Promise<BlockedSlotRow[]> {
  const client = db ?? (await getDb());
  const res = await client.execute(
    "SELECT * FROM blocked_slots ORDER BY block_date ASC, start_time ASC"
  );
  return res.rows.map(mapBlockedSlotRow);
}

export async function countActivePendingByPhone(
  phoneRaw: string,
  db?: Client
): Promise<number> {
  const client = db ?? (await getDb());
  await expireOverdueDeposits(client);
  const norm = normalizePhone(phoneRaw);
  const res = await client.execute({
    sql: `
      SELECT COUNT(*) AS count
      FROM appointments
      WHERE patient_phone_norm = ?
        AND status IN ('PENDING_APPROVAL', 'PENDING_DEPOSIT')
    `,
    args: [norm],
  });
  return Number(res.rows[0]?.count ?? 0);
}

export interface BusyInterval {
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  source: "BOOKED" | "PENDING" | "LUNCH" | "BLOCKED";
  reason?: string;
}

export async function getBusyIntervalsForDate(
  dateISO: string,
  excludeAppointmentId?: number,
  db?: Client
): Promise<BusyInterval[]> {
  const client = db ?? (await getDb());
  await expireOverdueDeposits(client);
  const config = await getClinicConfig(client);

  const apptRes = excludeAppointmentId
    ? await client.execute({
        sql: `
          SELECT id, start_time, duration_minutes, buffer_minutes, status
          FROM appointments
          WHERE appointment_date = ?
            AND status IN ('PENDING_APPROVAL', 'PENDING_DEPOSIT', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED')
            AND id != ?
          ORDER BY start_time ASC
        `,
        args: [dateISO, excludeAppointmentId],
      })
    : await client.execute({
        sql: `
          SELECT id, start_time, duration_minutes, buffer_minutes, status
          FROM appointments
          WHERE appointment_date = ?
            AND status IN ('PENDING_APPROVAL', 'PENDING_DEPOSIT', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED')
          ORDER BY start_time ASC
        `,
        args: [dateISO],
      });

  const blocksRes = await client.execute({
    sql: `
      SELECT id, start_time, end_time, reason
      FROM blocked_slots
      WHERE block_date = ?
      ORDER BY start_time ASC
    `,
    args: [dateISO],
  });

  const intervals: BusyInterval[] = [];

  for (const row of apptRes.rows) {
    const startTime = String(row.start_time);
    const totalMinutes = Number(row.duration_minutes) + Number(row.buffer_minutes ?? 0);
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = startMinutes + totalMinutes;
    const status = String(row.status);
    intervals.push({
      startTime,
      endTime: computeEndTimeByMinutes(startTime, totalMinutes),
      startMinutes,
      endMinutes,
      source:
        status === "PENDING_APPROVAL" || status === "PENDING_DEPOSIT"
          ? "PENDING"
          : "BOOKED",
    });
  }

  if (config.lunchEnabled && config.lunchStart && config.lunchEnd) {
    const lunchStartMins = timeToMinutes(config.lunchStart);
    const lunchEndMins = timeToMinutes(config.lunchEnd);
    if (lunchEndMins > lunchStartMins) {
      intervals.push({
        startTime: config.lunchStart,
        endTime: config.lunchEnd,
        startMinutes: lunchStartMins,
        endMinutes: lunchEndMins,
        source: "LUNCH",
        reason: "Clinic Lunch & Sterilization Break",
      });
    }
  }

  for (const row of blocksRes.rows) {
    const startTime = String(row.start_time);
    const endTime = String(row.end_time);
    intervals.push({
      startTime,
      endTime,
      startMinutes: timeToMinutes(startTime),
      endMinutes: timeToMinutes(endTime),
      source: "BLOCKED",
      reason: String(row.reason),
    });
  }

  return intervals;
}

export async function hasScheduleConflict(
  dateISO: string,
  startTime: string,
  totalBlockMinutes: number,
  excludeAppointmentId?: number,
  db?: Client
): Promise<boolean> {
  const client = db ?? (await getDb());
  const config = await getClinicConfig(client);
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = startMinutes + totalBlockMinutes;
  const openMinutes = timeToMinutes(config.openTime);
  const closeMinutes = timeToMinutes(config.closeTime);

  if (startMinutes < openMinutes || endMinutes > closeMinutes) {
    return true;
  }

  const intervals = await getBusyIntervalsForDate(dateISO, excludeAppointmentId, client);
  return intervals.some((item) =>
    rangesOverlap(startMinutes, endMinutes, item.startMinutes, item.endMinutes)
  );
}

export async function getPublicMonthSummary(yearMonth: string, db?: Client) {
  const client = db ?? (await getDb());
  await expireOverdueDeposits(client);
  const likePattern = `${yearMonth}-%`;

  const apptRes = await client.execute({
    sql: `
      SELECT appointment_date, COUNT(*) AS count
      FROM appointments
      WHERE appointment_date LIKE ?
        AND status IN ('PENDING_APPROVAL', 'PENDING_DEPOSIT', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED')
      GROUP BY appointment_date
    `,
    args: [likePattern],
  });

  const blockRes = await client.execute({
    sql: `
      SELECT block_date, start_time, end_time, reason
      FROM blocked_slots
      WHERE block_date LIKE ?
      ORDER BY block_date ASC, start_time ASC
    `,
    args: [likePattern],
  });

  const countsByDate: Record<string, number> = {};
  for (const row of apptRes.rows) {
    countsByDate[String(row.appointment_date)] = Number(row.count ?? 0);
  }

  const blocksByDate: Record<
    string,
    Array<{ startTime: string; endTime: string; reason: string }>
  > = {};
  for (const row of blockRes.rows) {
    const d = String(row.block_date);
    if (!blocksByDate[d]) blocksByDate[d] = [];
    blocksByDate[d].push({
      startTime: String(row.start_time),
      endTime: String(row.end_time),
      reason: String(row.reason),
    });
  }

  return { countsByDate, blocksByDate };
}

export { CLINIC_STATIC };
