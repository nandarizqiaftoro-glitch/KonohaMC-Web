import argon2 from "argon2";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { prisma } from "./db";

dotenv.config();

const ROLES = ["OWNER", "DEV", "ADMIN"] as const;
type Role = typeof ROLES[number];

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readAllowlist(): string[] {
  return (process.env.ADMIN_UUIDS || "")
    .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
}

function writeAllowlist(list: string[]) {
  const envPath = path.join(process.cwd(), ".env");
  let env = fs.readFileSync(envPath, "utf-8");
  const line = `ADMIN_UUIDS=${list.join(",")}`;
  const regex = /^ADMIN_UUIDS=.*$/m;
  env = regex.test(env) ? env.replace(regex, line) : env.trimEnd() + "\n" + line + "\n";
  fs.writeFileSync(envPath, env);
  process.env.ADMIN_UUIDS = list.join(",");
}

async function main() {
  const uuid = process.argv[2]?.toLowerCase();
  const password = process.argv[3];
  const username = process.argv[4];
  const roleArg = (process.argv[5] || "OWNER").toUpperCase();

  if (!uuid || !password || !username) {
    console.error("Usage: npm run seed -- <minecraft-uuid> <password> <username> [OWNER|DEV|ADMIN|EDITOR]");
    process.exit(1);
  }
  if (!uuidRegex.test(uuid)) {
    console.error("Error: UUID must be 8-4-4-4-12 hex format");
    process.exit(1);
  }
  if (password.length < 12) {
    console.error("Error: password must be at least 12 characters");
    process.exit(1);
  }
  if (username.length < 3 || username.length > 32) {
    console.error("Error: username must be 3-32 characters");
    process.exit(1);
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
    console.error("Error: username can only contain letters, numbers, _, ., -");
    process.exit(1);
  }
  if (!ROLES.includes(roleArg as Role)) {
    console.error(`Error: role must be one of ${ROLES.join(", ")}`);
    process.exit(1);
  }
  const role = roleArg as Role;

  const list = readAllowlist();
  if (!list.includes(uuid)) {
    writeAllowlist([...list, uuid]);
    console.log(`-> Added ${uuid} to ADMIN_UUIDS in .env`);
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const user = await prisma.adminUser.upsert({
    where: { minecraftUuid: uuid },
    update: { passwordHash, role, username },
    create: { minecraftUuid: uuid, passwordHash, role, username },
  });

  console.log(`OK Admin ready: ${user.username} (${user.minecraftUuid}) role=${user.role}`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
