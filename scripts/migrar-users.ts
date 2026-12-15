import { readFileSync } from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile?.();
} catch {}

const prisma = new PrismaClient();
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function main() {
  const filePath = path.join(process.cwd(), "data", "users.json");
  const raw = readFileSync(filePath, "utf8");
  const users = JSON.parse(raw);

  if (!Array.isArray(users) || users.length === 0) {
    console.log("⚠️ Nenhum utilizador encontrado em data/users.json.");
    return;
  }

  for (const u of users) {
    const email = String(u.email || "").trim().toLowerCase();
    if (!email || !u.hash) continue;

    const perfil = u.perfil === "supervisor" ? "supervisor" : "agente";
    const idCustom =
      typeof u.notionUserId === "string" && UUID_REGEX.test(u.notionUserId.trim())
        ? u.notionUserId.trim()
        : undefined;

    await prisma.utilizador.upsert({
      where: { email },
      update: {
        nome: u.nome || email.split("@")[0],
        senhaHash: u.hash,
        perfil,
        trocarSenha: Boolean(u.trocarSenha),
        ativo: true,
      },
      create: {
        ...(idCustom ? { id: idCustom } : {}),
        nome: u.nome || email.split("@")[0],
        email,
        senhaHash: u.hash,
        perfil,
        trocarSenha: Boolean(u.trocarSenha),
        ativo: true,
      },
    });

    console.log(`✅ Utilizador migrado: ${u.nome} (${email}) [${perfil}]`);
  }

  console.log(`\n🎉 Total migrado: ${users.length} utilizador(es).`);
}

main()
  .catch((e) => {
    console.error("❌ Erro ao migrar utilizadores:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });