export type Aeroporto = {
  iata: string;
  cidade: string;
  pais: string;
  nome: string;
  domestico?: boolean;
};

export const CATALOGO_AEROPORTOS: Aeroporto[] = [
  // --- ANGOLA (DOMÉSTICOS & INTERNACIONAIS) ---
  { iata: "NBJ", cidade: "Luanda", pais: "Angola", nome: "Novo Aeroporto Internacional Dr. António Agostinho Neto", domestico: true },
  { iata: "LAD", cidade: "Luanda", pais: "Angola", nome: "Aeroporto Internacional 4 de Fevereiro", domestico: true },
  { iata: "VHC", cidade: "Saurimo", pais: "Angola", nome: "Aeroporto de Saurimo (Lunda Sul)", domestico: true },
  { iata: "CAB", cidade: "Cabinda", pais: "Angola", nome: "Aeroporto de Cabinda", domestico: true },
  { iata: "CBT", cidade: "Catumbela", pais: "Angola", nome: "Aeroporto Internacional da Catumbela", domestico: true },
  { iata: "BUG", cidade: "Benguela", pais: "Angola", nome: "Aeroporto 17 de Setembro", domestico: true },
  { iata: "SDD", cidade: "Lubango", pais: "Angola", nome: "Aeroporto da Mukanka (Huíla)", domestico: true },
  { iata: "NOV", cidade: "Huambo", pais: "Angola", nome: "Aeroporto Albano Machado", domestico: true },
  { iata: "MSZ", cidade: "Moçâmedes", pais: "Angola", nome: "Aeroporto Yuri Gagarin (Namibe)", domestico: true },
  { iata: "VPE", cidade: "Ondjiva", pais: "Angola", nome: "Aeroporto 11 de Novembro (Cunene)", domestico: true },
  { iata: "DUE", cidade: "Dundo", pais: "Angola", nome: "Aeroporto de Dundo (Lunda Norte)", domestico: true },
  { iata: "DDO", cidade: "Dundo", pais: "Angola", nome: "Aeroporto de Dundo (Lunda Norte)", domestico: true },
  { iata: "SPP", cidade: "Menongue", pais: "Angola", nome: "Aeroporto Comandante Kwenha (Kuando Kubango)", domestico: true },
  { iata: "LUO", cidade: "Luena", pais: "Angola", nome: "Aeroporto de Luena (Moxico)", domestico: true },
  { iata: "LUA", cidade: "Luena", pais: "Angola", nome: "Aeroporto de Luena (Moxico)", domestico: true },
  { iata: "MEG", cidade: "Malanje", pais: "Angola", nome: "Aeroporto de Malanje", domestico: true },
  { iata: "SZA", cidade: "Soyo", pais: "Angola", nome: "Aeroporto do Soyo", domestico: true },
  { iata: "UGO", cidade: "Uíge", pais: "Angola", nome: "Aeroporto Manuel Quarta Punza", domestico: true },

  // --- CUBA & CARAÍBAS (ROTA FREQUENTE LUANDAGATE) ---
  { iata: "HAV", cidade: "Havana", pais: "Cuba", nome: "Aeroporto Internacional José Martí" },
  { iata: "MBJ", cidade: "Montego Bay", pais: "Jamaica", nome: "Aeroporto Internacional Sangster" },

  // --- PORTUGAL ---
  { iata: "LIS", cidade: "Lisboa", pais: "Portugal", nome: "Aeroporto Humberto Delgado" },
  { iata: "OPO", cidade: "Porto", pais: "Portugal", nome: "Aeroporto Francisco Sá Carneiro" },
  { iata: "FAO", cidade: "Faro", pais: "Portugal", nome: "Aeroporto de Faro Algarve" },
  { iata: "FNC", cidade: "Funchal", pais: "Portugal", nome: "Aeroporto da Madeira Cristiano Ronaldo" },
  { iata: "HOR", cidade: "Horta", pais: "Portugal", nome: "Aeroporto da Horta (Faial, Açores)" },

  // --- ESPANHA & ILHAS ---
  { iata: "MAD", cidade: "Madrid", pais: "Espanha", nome: "Aeroporto Adolfo Suárez Madrid-Barajas" },
  { iata: "BCN", cidade: "Barcelona", pais: "Espanha", nome: "Aeroporto Josep Tarradellas Barcelona-El Prat" },
  { iata: "LPA", cidade: "Las Palmas", pais: "Espanha", nome: "Aeroporto de Gran Canária" },
  { iata: "TFS", cidade: "Tenerife", pais: "Espanha", nome: "Aeroporto de Tenerife Sul" },
  { iata: "VLC", cidade: "Valência", pais: "Espanha", nome: "Aeroporto de Valência" },
  { iata: "SVQ", cidade: "Sevilha", pais: "Espanha", nome: "Aeroporto de Sevilha" },
  { iata: "AGP", cidade: "Málaga", pais: "Espanha", nome: "Aeroporto de Málaga-Costa del Sol" },

  // --- MÉDIO ORIENTE, TURQUIA & LEVANTE ---
  { iata: "DXB", cidade: "Dubai", pais: "Emirados Árabes Unidos", nome: "Aeroporto Internacional do Dubai" },
  { iata: "AUH", cidade: "Abu Dhabi", pais: "Emirados Árabes Unidos", nome: "Aeroporto Internacional Zayed" },
  { iata: "DOH", cidade: "Doha", pais: "Qatar", nome: "Aeroporto Internacional de Hamad" },
  { iata: "BEY", cidade: "Beirute", pais: "Líbano", nome: "Aeroporto Internacional Rafic Hariri" },
  { iata: "IST", cidade: "Istambul", pais: "Turquia", nome: "Aeroporto de Istambul" },
  { iata: "SAW", cidade: "Istambul", pais: "Turquia", nome: "Aeroporto Internacional Sabiha Gökçen" },
  { iata: "AYT", cidade: "Antália", pais: "Turquia", nome: "Aeroporto de Antália" },
  { iata: "AMM", cidade: "Amã", pais: "Jordânia", nome: "Aeroporto Internacional Rainha Alia" },
  { iata: "DAM", cidade: "Damasco", pais: "Síria", nome: "Aeroporto Internacional de Damasco" },

  // --- FRANÇA & REINO UNIDO ---
  { iata: "CDG", cidade: "Paris", pais: "França", nome: "Aeroporto Charles de Gaulle" },
  { iata: "ORY", cidade: "Paris", pais: "França", nome: "Aeroporto de Paris-Orly" },
  { iata: "BOD", cidade: "Bordéus", pais: "França", nome: "Aeroporto de Bordéus-Mérignac" },
  { iata: "LRH", cidade: "La Rochelle", pais: "França", nome: "Aeroporto de La Rochelle - Île de Ré" },
  { iata: "LHR", cidade: "Londres", pais: "Reino Unido", nome: "Aeroporto de Londres Heathrow" },
  { iata: "LGW", cidade: "Londres", pais: "Reino Unido", nome: "Aeroporto de Londres Gatwick" },
  { iata: "MAN", cidade: "Manchester", pais: "Reino Unido", nome: "Aeroporto de Manchester" },

  // --- EUROPA CENTRAL & LESTE ---
  { iata: "FRA", cidade: "Frankfurt", pais: "Alemanha", nome: "Aeroporto de Frankfurt am Main" },
  { iata: "MUC", cidade: "Munique", pais: "Alemanha", nome: "Aeroporto de Munique Franz Josef Strauss" },
  { iata: "HAM", cidade: "Hamburgo", pais: "Alemanha", nome: "Aeroporto de Hamburgo" },
  { iata: "BRU", cidade: "Bruxelas", pais: "Bélgica", nome: "Aeroporto de Bruxelas" },
  { iata: "AMS", cidade: "Amesterdão", pais: "Países Baixos", nome: "Aeroporto de Schiphol" },
  { iata: "GVA", cidade: "Genebra", pais: "Suíça", nome: "Aeroporto Internacional de Genebra" },
  { iata: "ZRH", cidade: "Zurique", pais: "Suíça", nome: "Aeroporto de Zurique" },
  { iata: "FCO", cidade: "Roma", pais: "Itália", nome: "Aeroporto Leonardo da Vinci-Fiumicino" },
  { iata: "MXP", cidade: "Milão", pais: "Itália", nome: "Aeroporto de Milão-Malpensa" },
  { iata: "WAW", cidade: "Varsóvia", pais: "Polónia", nome: "Aeroporto Frédéric Chopin de Varsóvia" },
  { iata: "OTP", cidade: "Bucareste", pais: "Roménia", nome: "Aeroporto Internacional Henri Coandă" },
  { iata: "VKO", cidade: "Moscovo", pais: "Rússia", nome: "Aeroporto Internacional de Vnukovo" },
  { iata: "DME", cidade: "Moscovo", pais: "Rússia", nome: "Aeroporto Internacional Domodedovo" },
  { iata: "LED", cidade: "São Petersburgo", pais: "Rússia", nome: "Aeroporto de Pulkovo" },
  { iata: "EVN", cidade: "Erevã", pais: "Arménia", nome: "Aeroporto Internacional de Zvartnots" },
  { iata: "TBS", cidade: "Tbilisi", pais: "Geórgia", nome: "Aeroporto Internacional de Tbilisi" },

  // --- ÁFRICA REGIONAL & CONTINENTAL ---
  { iata: "CPT", cidade: "Cidade do Cabo", pais: "África do Sul", nome: "Aeroporto Internacional da Cidade do Cabo" },
  { iata: "JNB", cidade: "Joanesburgo", pais: "África do Sul", nome: "Aeroporto Internacional O.R. Tambo" },
  { iata: "WDH", cidade: "Windhoek", pais: "Namíbia", nome: "Aeroporto Internacional Hosea Kutako" },
  { iata: "ADD", cidade: "Adis Abeba", pais: "Etiópia", nome: "Aeroporto Internacional Bole" },
  { iata: "CMN", cidade: "Casablanca", pais: "Marrocos", nome: "Aeroporto Mohammed V" },
  { iata: "LUN", cidade: "Lusaka", pais: "Zâmbia", nome: "Aeroporto Internacional Kenneth Kaunda" },
  { iata: "HRE", cidade: "Harare", pais: "Zimbábue", nome: "Aeroporto Robert Gabriel Mugabe" },
  { iata: "BUQ", cidade: "Bulawayo", pais: "Zimbábue", nome: "Aeroporto Joshua Mqabuko Nkomo" },
  { iata: "MPM", cidade: "Maputo", pais: "Moçambique", nome: "Aeroporto Internacional de Maputo" },
  { iata: "FIH", cidade: "Kinshasa", pais: "RDC", nome: "Aeroporto Internacional de N'djili" },
  { iata: "BZV", cidade: "Brazzaville", pais: "Congo", nome: "Aeroporto Maya-Maya" },
  { iata: "PNR", cidade: "Pointe-Noire", pais: "Congo", nome: "Aeroporto Agostinho-Neto" },
  { iata: "RAI", cidade: "Praia", pais: "Cabo Verde", nome: "Aeroporto Internacional Nelson Mandela" },
  { iata: "SID", cidade: "Ilha do Sal", pais: "Cabo Verde", nome: "Aeroporto Internacional Amílcar Cabral" },
  { iata: "TMS", cidade: "São Tomé", pais: "São Tomé e Príncipe", nome: "Aeroporto Internacional de São Tomé" },
  { iata: "LOS", cidade: "Lagos", pais: "Nigéria", nome: "Aeroporto Internacional Murtala Muhammed" },
  { iata: "ACC", cidade: "Acra", pais: "Gana", nome: "Aeroporto Internacional Kotoka" },
  { iata: "EBB", cidade: "Entebbe", pais: "Uganda", nome: "Aeroporto Internacional de Entebbe" },
  { iata: "NBO", cidade: "Nairobi", pais: "Quénia", nome: "Aeroporto Internacional Jomo Kenyatta" },
  { iata: "KGL", cidade: "Kigali", pais: "Ruanda", nome: "Aeroporto Internacional de Kigali" },
  { iata: "LFW", cidade: "Lomé", pais: "Togo", nome: "Aeroporto Internacional de Gnassingbé Eyadéma" },
  { iata: "DSS", cidade: "Dakar", pais: "Senegal", nome: "Aeroporto Internacional Blaise Diagne" },
  { iata: "CKY", cidade: "Conacri", pais: "Guiné", nome: "Aeroporto Internacional Ahmed Sékou Touré" },
  { iata: "CAI", cidade: "Cairo", pais: "Egito", nome: "Aeroporto Internacional do Cairo" },
  { iata: "SSH", cidade: "Sharm el-Sheikh", pais: "Egito", nome: "Aeroporto Internacional de Sharm el-Sheikh" },
  { iata: "TUN", cidade: "Tunes", pais: "Tunísia", nome: "Aeroporto Internacional de Tunes-Cartago" },
  { iata: "MGQ", cidade: "Mogadíscio", pais: "Somália", nome: "Aeroporto Internacional Aden Adde" },
  { iata: "TNR", cidade: "Antananarivo", pais: "Madagáscar", nome: "Aeroporto Internacional Ivato" },

  // --- ÁSIA & OCEÂNIA ---
  { iata: "CAN", cidade: "Guangzhou", pais: "China", nome: "Aeroporto Internacional de Guangzhou Baiyun" },
  { iata: "CGO", cidade: "Zhengzhou", pais: "China", nome: "Aeroporto Internacional de Zhengzhou Xinzheng" },
  { iata: "PVG", cidade: "Xangai", pais: "China", nome: "Aeroporto Internacional de Pudong" },
  { iata: "PEK", cidade: "Pequim", pais: "China", nome: "Aeroporto Internacional de Pequim-Capital" },
  { iata: "TFU", cidade: "Chengdu", pais: "China", nome: "Aeroporto Internacional de Chengdu Tianfu" },
  { iata: "TAO", cidade: "Qingdao", pais: "China", nome: "Aeroporto Internacional de Qingdao Jiaodong" },
  { iata: "HKG", cidade: "Hong Kong", pais: "Hong Kong", nome: "Aeroporto Internacional de Hong Kong" },
  { iata: "BKK", cidade: "Banguecoque", pais: "Tailândia", nome: "Aeroporto Suvarnabhumi" },
  { iata: "MNL", cidade: "Manila", pais: "Filipinas", nome: "Aeroporto Internacional Ninoy Aquino" },
  { iata: "SIN", cidade: "Singapura", pais: "Singapura", nome: "Aeroporto Internacional de Changi" },
  { iata: "HYD", cidade: "Hyderabad", pais: "Índia", nome: "Aeroporto Internacional Rajiv Gandhi" },
  { iata: "UBN", cidade: "Ulaanbaatar", pais: "Mongólia", nome: "Aeroporto Internacional Chinggis Khaan" },

  // --- AMÉRICAS ---
  { iata: "GRU", cidade: "São Paulo", pais: "Brasil", nome: "Aeroporto Internacional de Guarulhos" },
  { iata: "GIG", cidade: "Rio de Janeiro", pais: "Brasil", nome: "Aeroporto Internacional do Galeão" },
  { iata: "BSB", cidade: "Brasília", pais: "Brasil", nome: "Aeroporto Internacional Presidente Juscelino Kubitschek" },
  { iata: "EZE", cidade: "Buenos Aires", pais: "Argentina", nome: "Aeroporto Internacional de Ezeiza" },
  { iata: "MIA", cidade: "Miami", pais: "Estados Unidos", nome: "Aeroporto Internacional de Miami" },
  { iata: "JFK", cidade: "Nova Iorque", pais: "Estados Unidos", nome: "Aeroporto Internacional John F. Kennedy" },
  { iata: "EWR", cidade: "Newark", pais: "Estados Unidos", nome: "Aeroporto Internacional de Newark Liberty" },
  { iata: "ATL", cidade: "Atlanta", pais: "Estados Unidos", nome: "Aeroporto Internacional Hartsfield-Jackson" },
  { iata: "AUS", cidade: "Austin", pais: "Estados Unidos", nome: "Aeroporto Internacional de Austin-Bergstrom" },
  { iata: "SEA", cidade: "Seattle", pais: "Estados Unidos", nome: "Aeroporto Internacional de Seattle-Tacoma" },
  { iata: "RDU", cidade: "Raleigh-Durham", pais: "Estados Unidos", nome: "Aeroporto Internacional de Raleigh-Durham" },
];

export function obterAeroportoPorIata(iata?: string): Aeroporto | undefined {
  if (!iata) return undefined;
  const codigo = iata.trim().toUpperCase();
  // Trata eventuais pequenas gralhas
  if (codigo === "DBX") return CATALOGO_AEROPORTOS.find((a) => a.iata === "DXB");
  if (codigo === "ÑBJ") return CATALOGO_AEROPORTOS.find((a) => a.iata === "NBJ");
  return CATALOGO_AEROPORTOS.find((a) => a.iata === codigo);
}

export function pesquisarAeroportos(termo: string, limite = 7): Aeroporto[] {
  const q = termo.trim().toLowerCase();
  if (!q) return [];

  return CATALOGO_AEROPORTOS.filter((a) => {
    return (
      a.iata.toLowerCase().includes(q) ||
      a.cidade.toLowerCase().includes(q) ||
      a.nome.toLowerCase().includes(q) ||
      a.pais.toLowerCase().includes(q)
    );
  }).slice(0, limite);
}

export function formatarCodigoRota(origemIata: string, destinoIata: string, idaEVolta = true): string {
  const orig = (origemIata || "NBJ").trim().toUpperCase();
  const dest = (destinoIata || "").trim().toUpperCase();
  if (!dest) return orig;
  return idaEVolta ? `${orig}/${dest}/${orig}` : `${orig}/${dest}`;
}

export function descreverRota(rotaStr?: string): { descricao: string; idaEVolta: boolean } {
  if (!rotaStr) return { descricao: "—", idaEVolta: false };

  const partes = rotaStr
    .replace(/[–—\s\-]/g, "/")
    .split("/")
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);

  if (partes.length >= 3 && partes[0] === partes[2]) {
    const orig = obterAeroportoPorIata(partes[0])?.cidade || partes[0];
    const dest = obterAeroportoPorIata(partes[1])?.cidade || partes[1];
    return { descricao: `${orig} ⇄ ${dest}`, idaEVolta: true };
  }

  if (partes.length >= 2) {
    const orig = obterAeroportoPorIata(partes[0])?.cidade || partes[0];
    const dest = obterAeroportoPorIata(partes[1])?.cidade || partes[1];
    return { descricao: `${orig} → ${dest}`, idaEVolta: false };
  }

  return { descricao: rotaStr, idaEVolta: false };
}