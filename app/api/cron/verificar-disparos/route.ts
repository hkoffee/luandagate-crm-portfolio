/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { prisma, comRetryDb } from "@/lib/prisma";
import { obterRegraCompanhia } from "@/lib/companhias";
import {
  despacharParaWebhookWhatsApp,
  formatarRotaAmigavel,
  normalizarNomePassageiroWhatsApp,
  normalizarTelefone,
} from "@/lib/whatsappService";
import {
  flightTrackerConfigurado,
  consultarEstadoVoo,
} from "@/lib/flightTrackerService";

const GRUPO_EQUIPA_PADRAO =
  process.env.WHATSAPP_EQUIPA_GROUP_ID || "demo@exemplo.ao";

function obterDataHoraLuanda() {
  const agoraUtc = new Date();
  const luandaMs = agoraUtc.getTime() + 60 * 60 * 1000; // Africa/Luanda = UTC+1
  const d = new Date(luandaMs);
  const isoHoje = d.toISOString().slice(0, 10);
  const dAmanha = new Date(luandaMs + 24 * 3600 * 1000);
  const isoAmanha = dAmanha.toISOString().slice(0, 10);
  const hora = d.getUTCHours();
  const minuto = d.getUTCMinutes();
  const minutosDoDia = hora * 60 + minuto;
  const emHorarioTrabalho = minutosDoDia >= 8 * 60 + 30 && minutosDoDia <= 17 * 60 + 30;
  const horaFormatada = `${String(hora).padStart(2, "0")}:${String(minuto).padStart(2, "0")}`;
  return { agoraUtc, isoHoje, isoAmanha, hora, minuto, emHorarioTrabalho, horaFormatada };
}

function calcularPartidaUtc(dataVoo: Date, horaVoo?: string | null): Date {
  const diaIso = dataVoo.toISOString().slice(0, 10);
  const horaLimpa =
    horaVoo && /^\d{2}:\d{2}$/.test(horaVoo.trim()) ? horaVoo.trim() : "12:00";
  return new Date(`${diaIso}T${horaLimpa}:00+01:00`);
}

function formatarDataPt(iso?: string | null): string {
  if (!iso) return "—";
  return String(iso).slice(0, 10).split("-").reverse().join("/");
}

function formatarRotaTrecho(rotaRaw?: string | null, trecho: "Ida" | "Regresso" = "Ida"): string {
  const base = (rotaRaw || "").trim();
  if (!base) return "A confirmar";
  const codigos = base.toUpperCase().match(/[A-Z]{3}/g);
  if (codigos && codigos.length === 2) {
    return trecho === "Regresso"
      ? formatarRotaAmigavel(`${codigos[1]}-${codigos[0]}`)
      : formatarRotaAmigavel(`${codigos[0]}-${codigos[1]}`);
  }
  if (codigos && codigos.length >= 3) {
    return trecho === "Regresso"
      ? formatarRotaAmigavel(`${codigos[1]}-${codigos[codigos.length - 1]}`)
      : formatarRotaAmigavel(`${codigos[0]}-${codigos[1]}`);
  }
  return formatarRotaAmigavel(base);
}

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const modoParam = (req.nextUrl.searchParams.get("modo") || "").toLowerCase();
  const segredo = (process.env.CRON_SECRET || "").trim();
  if (!segredo) {
    return NextResponse.json(
      { erro: "CRON_SECRET não configurado no servidor." },
      { status: 500 }
    );
  }

  if (authHeader !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const {
    agoraUtc,
    isoHoje,
    isoAmanha,
    hora,
    minuto,
    emHorarioTrabalho,
    horaFormatada,
  } = obterDataHoraLuanda();

  const estatisticas = {
    horarioTrabalhoAtivo: emHorarioTrabalho,
    queuesEnviado: false,
    checkinEquipaAlertas: 0,
    alertasVooTracker: 0,
    posVendaEnviados: 0,
    flightTrackerAtivo: flightTrackerConfigurado(),
    erros: [] as string[],
  };

  try {
    const limitePassado = new Date(agoraUtc.getTime() - 5 * 24 * 3600 * 1000);
    const pedidos = await comRetryDb(() =>
      prisma.pedido.findMany({
        where: {
          statusPedido: { not: "Arquivado" },
          OR: [
            { dataIda: { gte: limitePassado } },
            { dataRegresso: { gte: limitePassado } },
          ],
        },
        include: {
          cliente: { include: { empresa: true } },
        },
        orderBy: { dataIda: "asc" },
        take: 600,
      })
    );

    // =========================================================================
    // 1. BOLETIM DIÁRIO DE QUEUES & RADAR OPERACIONAL (08:45 e 17:00 LUANDA)
    // =========================================================================
    let slotQueues: "manha" | "tarde" | "teste" | null = null;
    if (modoParam === "queues_manha") slotQueues = "manha";
    else if (modoParam === "queues_tarde") slotQueues = "tarde";
    else if (modoParam === "teste_queues") slotQueues = "teste";
    else if ((hora === 8 && minuto >= 30) || (hora === 9 && minuto <= 15)) slotQueues = "manha";
    else if ((hora === 16 && minuto >= 45) || (hora === 17 && minuto <= 30)) slotQueues = "tarde";

    if (slotQueues) {
      const chaveLog = `queues_${isoHoje}_${slotQueues}`;
      const jaEnviado =
        slotQueues !== "teste"
          ? await prisma.automacaoLog.findUnique({ where: { chave: chaveLog } })
          : null;

      if (!jaEnviado) {
        interface SegmentoBoletim {
          ref: string;
          pax: string;
          trecho: "Ida" | "Regresso";
          dataObj: Date;
          dataIso: string;
          voo: string;
          hora: string;
          rota: string;
          cia: string;
          checkinFeito: boolean;
        }

        const segmentos: SegmentoBoletim[] = [];
        for (const p of pedidos) {
          const ref = p.pnr || p.codigoInterno || "S/Ref";
          const pax = normalizarNomePassageiroWhatsApp(
            p.cliente?.nome || p.titulo || "Passageiro"
          );
          if (p.dataIda) {
            segmentos.push({
              ref,
              pax,
              trecho: "Ida",
              dataObj: p.dataIda,
              dataIso: p.dataIda.toISOString().slice(0, 10),
              voo: p.vooIda || "",
              hora: p.horaIda || "",
              rota: formatarRotaTrecho(p.rota, "Ida"),
              cia: p.companhiaAerea || "",
              checkinFeito: p.checkinFeito,
            });
          }
          if (p.dataRegresso) {
            const mesmaDataIda =
              p.dataIda &&
              p.dataIda.toISOString().slice(0, 10) ===
                p.dataRegresso.toISOString().slice(0, 10);
            segmentos.push({
              ref,
              pax,
              trecho: "Regresso",
              dataObj: p.dataRegresso,
              dataIso: p.dataRegresso.toISOString().slice(0, 10),
              voo: p.vooRegresso || "",
              hora: p.horaRegresso || "",
              rota: formatarRotaTrecho(p.rota, "Regresso"),
              cia: p.companhiaAerea || "",
              checkinFeito: Boolean(p.checkinRegressoFeito),
            });
          }
        }

        const listaUnificada = segmentos
          .filter((s) => {
            if (s.dataIso === isoHoje || s.dataIso === isoAmanha) return true;
            if (s.checkinFeito) return false;
            const partida = calcularPartidaUtc(s.dataObj, s.hora);
            const horasAte = (partida.getTime() - agoraUtc.getTime()) / 3_600_000;
            const regra = obterRegraCompanhia(s.cia);
            return horasAte > 0 && horasAte <= Math.max(regra.horasCheckin, 48);
          })
          .sort(
            (a, b) =>
              a.dataIso.localeCompare(b.dataIso) ||
              (a.hora || "99:99").localeCompare(b.hora || "99:99")
          );

        const pendentesCkTotal = listaUnificada.filter((s) => !s.checkinFeito).length;

        const reservasSemBilhete = pedidos.filter(
          (p) =>
            p.servico === "Reserva" &&
            !p.numeroBilhete &&
            p.dataIda &&
            p.dataIda.toISOString().slice(0, 10) >= isoHoje
        );

        const tituloTurno =
          slotQueues === "tarde"
            ? `🌆 *LUANDAGATE OPERAÇÕES — FECHO DE QUEUES & RADAR (17:00)*`
            : `☀️ *LUANDAGATE OPERAÇÕES — QUEUES & RADAR DA MANHÃ (08:45)*`;

        const linhasUnificadas = listaUnificada.slice(0, 20).map((s) => {
          const diaTag =
            s.dataIso === isoHoje
              ? "HOJE"
              : s.dataIso === isoAmanha
              ? "AMANHÃ"
              : formatarDataPt(s.dataIso).slice(0, 5);
          const vooStr = [s.voo, s.hora].filter(Boolean).join(" ");
          const statusCk = s.checkinFeito ? "✅ CKIN OK" : "⏳ FAZER CKIN";
          return `• [${diaTag} • ${s.trecho}] *${s.ref}* — ${s.pax} (${s.rota}${vooStr ? ` • ${vooStr}` : ""}) [${statusCk}]`;
        });

        const msgQueues =
          `${tituloTurno}\n` +
          `_Data: ${formatarDataPt(isoHoje)} • Hora Luanda: ${horaFormatada}_\n\n` +
          `📋 *1. VERIFICAÇÃO DE QUEUES (SABRE & GALILEO)*\n` +
          `• Varrer filas no *Sabre* e *Galileo* (alterações HX/UN/TK/UC e mensagens das companhias).\n` +
          (reservasSemBilhete.length > 0
            ? `• *${reservasSemBilhete.length} reserva(s)* ainda sem número de bilhete emitido (confirmar TTL).\n`
            : `• Todas as reservas próximas têm bilhete emitido.\n`) +
          `\n🛫 *2. EMBARQUES & CHECK-INS — PRÓXIMAS 48H (${listaUnificada.length} • ${pendentesCkTotal} pendente${pendentesCkTotal === 1 ? "" : "s"})*\n` +
          (linhasUnificadas.length > 0
            ? linhasUnificadas.join("\n") +
              (listaUnificada.length > 20
                ? `\n• _...e mais ${listaUnificada.length - 20} embarque(s) no painel._\n`
                : "\n")
            : `• Sem embarques ou check-ins pendentes nas próximas 48h.\n`) +
          `\n_Vigia Automático Luandagate • Bom trabalho equipa!_`;

        await despacharParaWebhookWhatsApp("MENSAGEM_PERSONALIZADA", {
          id: "queues-diario",
          ref: "QUEUES",
          pax: "Equipa Luandagate",
          telefone: GRUPO_EQUIPA_PADRAO,
          rota: "Operações",
          companhia: "Luandagate",
          mensagemPersonalizada: msgQueues,
        });

        if (slotQueues !== "teste") {
          await prisma.automacaoLog.create({
            data: {
              chave: chaveLog,
              detalhes: `Embarques/Checkins 48h: ${listaUnificada.length} (${pendentesCkTotal} pendentes)`,
            },
          });
        }
        estatisticas.queuesEnviado = true;
      }
    }

    if (modoParam === "teste_queues") {
      return NextResponse.json({
        ok: true,
        modo: "teste_queues",
        grupoDestino: GRUPO_EQUIPA_PADRAO,
        estatisticas,
      });
    }

    // =========================================================================
    // 2. VIGIA CONTÍNUO DE CHECK-IN (08:30 ÀS 17:30) + FLIGHT TRACKER (IDA & REGRESSO)
    // =========================================================================
    const permitirDisparoCheckin = emHorarioTrabalho || modoParam === "forcar_checkin";

    for (const p of pedidos) {
      const ref = p.pnr || p.codigoInterno || "S/Ref";
      const pax = p.cliente?.nome || p.titulo || "Passageiro";
      const paxCurto = normalizarNomePassageiroWhatsApp(pax);
      const cia = p.companhiaAerea || "";
      const regra = obterRegraCompanhia(cia);
      const dataIdaStr = p.dataIda ? p.dataIda.toISOString().slice(0, 10) : undefined;
      const dataVoltaStr = p.dataRegresso
        ? p.dataRegresso.toISOString().slice(0, 10)
        : undefined;
      const telValido = normalizarTelefone(p.cliente?.telefone || undefined);

      // A1) CHECK-IN CONTÍNUO — IDA
      if (permitirDisparoCheckin && p.dataIda && !p.checkinFeito && !p.alertaCheckinEnviadoEm) {
        const partidaUtc = calcularPartidaUtc(p.dataIda, p.horaIda);
        const horasAteVoo = (partidaUtc.getTime() - agoraUtc.getTime()) / 3_600_000;

        if (horasAteVoo <= regra.horasCheckin && horasAteVoo > 0) {
          try {
            const vooHorario = [
              p.vooIda,
              p.horaIda ? `às ${p.horaIda}` : "hora por confirmar",
            ]
              .filter(Boolean)
              .join(" ");

            const horasRestantesStr =
              horasAteVoo >= 1
                ? `~${Math.round(horasAteVoo)}h para o voo`
                : `~${Math.max(1, Math.round(horasAteVoo * 60))} min para o voo`;

            const msgEquipaCheckin =
              `🔔 *JANELA DE CHECK-IN ABERTA (${regra.horasCheckin}H) — IDA*\n\n` +
              `• Passageiro: *${paxCurto}*\n` +
              `• PNR: *${ref}*${p.numeroBilhete ? ` • Bilhete: *${p.numeroBilhete}*` : ""}\n` +
              `• Voo: *${regra.nome}*${vooHorario ? ` (${vooHorario})` : ""}\n` +
              `• Rota: *${formatarRotaTrecho(p.rota, "Ida")}* (${formatarDataPt(dataIdaStr)} • ${horasRestantesStr})\n` +
              (regra.urlCheckin ? `• Portal Check-in: ${regra.urlCheckin}\n` : "") +
              `\n_Emitir cartão de embarque e marcar "Check-in Feito" no CRM._`;

            await despacharParaWebhookWhatsApp("MENSAGEM_PERSONALIZADA", {
              id: p.id,
              ref,
              pax,
              telefone: GRUPO_EQUIPA_PADRAO,
              rota: p.rota || "—",
              companhia: cia,
              mensagemPersonalizada: msgEquipaCheckin,
            });
            estatisticas.checkinEquipaAlertas++;

            await prisma.pedido.update({
              where: { id: p.id },
              data: { alertaCheckinEnviadoEm: agoraUtc },
            });
          } catch (e: any) {
            estatisticas.erros.push(`Check-in Ida PNR ${ref}: ${e.message}`);
          }
        }
      }

      // A2) CHECK-IN CONTÍNUO — REGRESSO
      if (permitirDisparoCheckin && p.dataRegresso && dataVoltaStr && !p.checkinRegressoFeito) {
        const partidaRegUtc = calcularPartidaUtc(p.dataRegresso, p.horaRegresso);
        const horasAteReg = (partidaRegUtc.getTime() - agoraUtc.getTime()) / 3_600_000;

        if (horasAteReg <= regra.horasCheckin && horasAteReg > 0) {
          const chaveCkReg = `checkin_reg_${p.id}_${dataVoltaStr}`;
          const jaAlertouReg = await prisma.automacaoLog.findUnique({
            where: { chave: chaveCkReg },
          });

          if (!jaAlertouReg) {
            try {
              const vooHorario = [
                p.vooRegresso,
                p.horaRegresso ? `às ${p.horaRegresso}` : "hora por confirmar",
              ]
                .filter(Boolean)
                .join(" ");

              const horasRestantesStr =
                horasAteReg >= 1
                  ? `~${Math.round(horasAteReg)}h para o voo`
                  : `~${Math.max(1, Math.round(horasAteReg * 60))} min para o voo`;

              const msgEquipaCheckinReg =
                `🔔 *JANELA DE CHECK-IN ABERTA (${regra.horasCheckin}H) — REGRESSO*\n\n` +
                `• Passageiro: *${paxCurto}*\n` +
                `• PNR: *${ref}*${p.numeroBilhete ? ` • Bilhete: *${p.numeroBilhete}*` : ""}\n` +
                `• Voo: *${regra.nome}*${vooHorario ? ` (${vooHorario})` : ""}\n` +
                `• Rota: *${formatarRotaTrecho(p.rota, "Regresso")}* (${formatarDataPt(dataVoltaStr)} • ${horasRestantesStr})\n` +
                (regra.urlCheckin ? `• Portal Check-in: ${regra.urlCheckin}\n` : "") +
                `\n_Emitir cartão de embarque de regresso e confirmar com o passageiro._`;

              await despacharParaWebhookWhatsApp("MENSAGEM_PERSONALIZADA", {
                id: p.id,
                ref,
                pax,
                telefone: GRUPO_EQUIPA_PADRAO,
                rota: p.rota || "—",
                companhia: cia,
                mensagemPersonalizada: msgEquipaCheckinReg,
              });
              estatisticas.checkinEquipaAlertas++;

              await prisma.automacaoLog.create({
                data: {
                  chave: chaveCkReg,
                  detalhes: `Check-in Regresso PNR ${ref} (${dataVoltaStr})`,
                },
              });
            } catch (e: any) {
              estatisticas.erros.push(`Check-in Regresso PNR ${ref}: ${e.message}`);
            }
          }
        }
      }

      // B1) FLIGHT TRACKER — IDA
      if (p.dataIda && p.vooIda && dataIdaStr && flightTrackerConfigurado()) {
        const partidaUtc = calcularPartidaUtc(p.dataIda, p.horaIda);
        const horasAteVoo = (partidaUtc.getTime() - agoraUtc.getTime()) / 3_600_000;

        const deveConsultarAgora =
          (horasAteVoo >= -2 && horasAteVoo <= 36 && emHorarioTrabalho) ||
          (horasAteVoo > 36 && horasAteVoo <= 45 * 24 && slotQueues === "tarde");

        if (deveConsultarAgora) {
          try {
            const estado = await consultarEstadoVoo({
              voo: p.vooIda,
              dataIso: dataIdaStr,
              horaPrevista: p.horaIda,
            });

            if (
              estado.encontrado &&
              (estado.status === "DELAYED" ||
                estado.status === "CANCELLED" ||
                estado.status === "SCHEDULE_CHANGE") &&
              estado.resumo &&
              p.ultimoStatusVoo !== estado.resumo
            ) {
              const msgAlertaVoo =
                `⚠️ *ALERTA VIGIA DE VOO — ALTERAÇÃO DETETADA*\n\n` +
                `• Passageiro: *${paxCurto}* (PNR: *${ref}*)\n` +
                `• Trecho: *Ida* • Voo: *${estado.voo}*\n` +
                `• Data: *${formatarDataPt(dataIdaStr)}* • Rota: *${formatarRotaTrecho(p.rota, "Ida")}*\n` +
                `• Ocorrência: *${estado.resumo}*\n\n` +
                `_Verificar reacomodação e informar o passageiro._`;

              await despacharParaWebhookWhatsApp("MENSAGEM_PERSONALIZADA", {
                id: p.id,
                ref,
                pax,
                telefone: GRUPO_EQUIPA_PADRAO,
                rota: p.rota || "—",
                companhia: cia,
                mensagemPersonalizada: msgAlertaVoo,
              });

              await prisma.pedido.update({
                where: { id: p.id },
                data: {
                  ultimoStatusVoo: estado.resumo,
                  ...(estado.horaEstimada ? { horaIda: estado.horaEstimada } : {}),
                },
              });
              estatisticas.alertasVooTracker++;
            }
          } catch (e: any) {
            estatisticas.erros.push(`Tracker Voo Ida ${p.vooIda}: ${e.message}`);
          }
        }
      }

      // B2) FLIGHT TRACKER — REGRESSO
      if (p.dataRegresso && p.vooRegresso && dataVoltaStr && flightTrackerConfigurado()) {
        const partidaRegUtc = calcularPartidaUtc(p.dataRegresso, p.horaRegresso);
        const horasAteReg = (partidaRegUtc.getTime() - agoraUtc.getTime()) / 3_600_000;

        const deveConsultarRegAgora =
          (horasAteReg >= -2 && horasAteReg <= 36 && emHorarioTrabalho) ||
          (horasAteReg > 36 && horasAteReg <= 45 * 24 && slotQueues === "tarde");

        if (deveConsultarRegAgora) {
          try {
            const estadoReg = await consultarEstadoVoo({
              voo: p.vooRegresso,
              dataIso: dataVoltaStr,
              horaPrevista: p.horaRegresso,
            });

            if (
              estadoReg.encontrado &&
              (estadoReg.status === "DELAYED" ||
                estadoReg.status === "CANCELLED" ||
                estadoReg.status === "SCHEDULE_CHANGE") &&
              estadoReg.resumo
            ) {
              const chaveTrackerReg = `tracker_reg_${p.id}_${dataVoltaStr}_${estadoReg.resumo.slice(0, 70)}`;
              const jaAlertouTrackerReg = await prisma.automacaoLog.findUnique({
                where: { chave: chaveTrackerReg },
              });

              if (!jaAlertouTrackerReg) {
                const msgAlertaVooReg =
                  `⚠️ *ALERTA VIGIA DE VOO — ALTERAÇÃO DETETADA*\n\n` +
                  `• Passageiro: *${paxCurto}* (PNR: *${ref}*)\n` +
                  `• Trecho: *Regresso* • Voo: *${estadoReg.voo}*\n` +
                  `• Data: *${formatarDataPt(dataVoltaStr)}* • Rota: *${formatarRotaTrecho(p.rota, "Regresso")}*\n` +
                  `• Ocorrência: *${estadoReg.resumo}*\n\n` +
                  `_Verificar reacomodação e informar o passageiro._`;

                await despacharParaWebhookWhatsApp("MENSAGEM_PERSONALIZADA", {
                  id: p.id,
                  ref,
                  pax,
                  telefone: GRUPO_EQUIPA_PADRAO,
                  rota: p.rota || "—",
                  companhia: cia,
                  mensagemPersonalizada: msgAlertaVooReg,
                });

                await prisma.automacaoLog.create({
                  data: {
                    chave: chaveTrackerReg,
                    detalhes: `Voo Regresso ${estadoReg.voo}: ${estadoReg.resumo}`,
                  },
                });

                if (estadoReg.horaEstimada) {
                  await prisma.pedido.update({
                    where: { id: p.id },
                    data: { horaRegresso: estadoReg.horaEstimada },
                  });
                }
                estatisticas.alertasVooTracker++;
              }
            }
          } catch (e: any) {
            estatisticas.erros.push(`Tracker Voo Regresso ${p.vooRegresso}: ${e.message}`);
          }
        }
      }

      // C) PÓS-VENDA & CONCIERGE (24h a 72h após o regresso, envio único em horário laboral)
      if (emHorarioTrabalho && p.dataRegresso && telValido && !p.alertaPosVendaEnviadoEm) {
        const horasAposRegresso =
          (agoraUtc.getTime() - p.dataRegresso.getTime()) / 3_600_000;

        if (horasAposRegresso >= 24 && horasAposRegresso <= 72) {
          try {
            await despacharParaWebhookWhatsApp("POS_VENDA", {
              id: p.id,
              ref,
              pax,
              telefone: telValido,
              rota: p.rota || "—",
              companhia: cia,
              dataIda: dataIdaStr,
              dataVolta: dataVoltaStr,
            });
            await prisma.pedido.update({
              where: { id: p.id },
              data: { alertaPosVendaEnviadoEm: agoraUtc },
            });
            estatisticas.posVendaEnviados++;
          } catch (e: any) {
            estatisticas.erros.push(`Pós-venda PNR ${ref}: ${e.message}`);
          }
        }
      }
    }

    return NextResponse.json({
      ok: true,
      horaLuanda: `${isoHoje} ${horaFormatada}`,
      grupoEquipa: GRUPO_EQUIPA_PADRAO,
      estatisticas,
    });
  } catch (err: any) {
    return NextResponse.json(
      { erro: err.message || "Falha na execução do Vigia." },
      { status: 500 }
    );
  }
}
