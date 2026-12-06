import dotenv from "dotenv";
import { prisma } from "./db";
dotenv.config();
(async () => {
  const users = await prisma.adminUser.findMany({
    select: { minecraftUuid: true, role: true },
  });
  console.log(JSON.stringify(users));
  await prisma.$disconnect();
})();