import dotenv from "dotenv";
import { prisma } from "./db";
dotenv.config();

const SETTINGS: Record<string, string> = {
  siteTitle: "KonohaMC",
  siteDescription: "A cozy, crossplay Minecraft server built around community, economy, and events.",
  heroTitle: "Welcome to KonohaMC",
  heroSubtitle: "Join a thriving world of survival, economy, and events.",
  serverIp: "play.konohamc.net",
  serverPort: "25565",
  serverVersion: "1.21",
  maxPlayers: "100",
  discordUrl: "https://discord.gg/konohamc",
  footerText: "© KonohaMC. Not affiliated with Mojang.",
};

async function main() {
  for (const [key, value] of Object.entries(SETTINGS)) {
    await prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  console.log(`OK Site settings seeded (${Object.keys(SETTINGS).length} keys)`);

  if ((await prisma.feature.count()) === 0) {
    await prisma.feature.createMany({
      data: [
        { title: "Custom Gameplay", description: "Hand-tuned survival with quests.", icon: "sword", sortOrder: 0 },
        { title: "Server Economy", description: "Player-run shops and a stable currency.", icon: "coins", sortOrder: 1 },
        { title: "Custom Items", description: "Unique gear, tools, and cosmetics.", icon: "gem", sortOrder: 2 },
        { title: "Skills & Progression", description: "Level up with skills, ranks, and unlocks.", icon: "trending-up", sortOrder: 3 },
        { title: "Community Events", description: "Weekly events, build contests, boss fights.", icon: "sparkles", sortOrder: 4 },
        { title: "Crossplay Support", description: "Java and Bedrock players welcome.", icon: "globe", sortOrder: 5 },
      ],
    });
    console.log("OK 6 default features seeded");
  }

  if ((await prisma.serverRule.count()) === 0) {
    await prisma.serverRule.createMany({
      data: [
        { title: "Be respectful", body: "No harassment, hate speech, or personal attacks.", sortOrder: 0 },
        { title: "No cheating", body: "No hacked clients, x-ray, or macros.", sortOrder: 1 },
        { title: "No griefing", body: "Do not destroy or steal from others.", sortOrder: 2 },
        { title: "No advertising", body: "No promoting other servers or services.", sortOrder: 3 },
        { title: "Keep it clean", body: "No NSFW content in chat or builds.", sortOrder: 4 },
      ],
    });
    console.log("OK 5 default rules seeded");
  }

  if ((await prisma.faq.count()) === 0) {
    await prisma.faq.createMany({
      data: [
        { question: "How do I join?", answer: "Add play.konohamc.net in Minecraft and connect.", sortOrder: 0 },
        { question: "Is Bedrock supported?", answer: "Yes — crossplay is enabled for Java and Bedrock.", sortOrder: 1 },
        { question: "Do I need mods?", answer: "No, the server is vanilla-compatible.", sortOrder: 2 },
        { question: "How do I apply for staff?", answer: "Join our Discord and open a staff application ticket.", sortOrder: 3 },
      ],
    });
    console.log("OK 4 default FAQ entries seeded");
  }

  if ((await prisma.staffMember.count()) === 0) {
    await prisma.staffMember.createMany({
      data: [
        { name: "Founder", role: "Owner", bio: "Runs the server and community.", sortOrder: 0 },
        { name: "Admin", role: "Administrator", bio: "Oversees gameplay balance and moderation.", sortOrder: 1 },
      ],
    });
    console.log("OK 2 default staff entries seeded");
  }
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());