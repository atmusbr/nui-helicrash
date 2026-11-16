/**
 * Mock do ambiente NUI/FiveM usado exclusivamente no navegador durante o dev.
 * Simula callbacks fetchNui, mensagens SendNUIMessage e o estado do server
 * (Components/Settings/eventos ativos) — não há fluxo de jogador nesse resource
 * (painel admin), só as telas Componentes/Ao Vivo.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {

  const notifyResult = (success, message, result = success) => {
    if (message) {
      window.postMessage({
        Action: "Notify",
        Payload: { Title: success ? "Sucesso" : "Atenção", Message: message, Type: success ? "verde" : "amarelo" },
      }, "*");
    }

    return result;
  };

  const RESOURCE = "helicrash";
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-blur.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const send = (Action, Payload) => window.postMessage({ Action, Payload }, "*");

  // Mesma lista de loot dos 10 componentes legados (server/migrate.lua LegacyLoots).
  const LEGACY_LOOTS = [
    { Item: "meth", Chance: 100, Min: 10, Max: 15 },
    { Item: "gauze", Chance: 100, Min: 3, Max: 5 },
    { Item: "WEAPON_PISTOL_MK2", Chance: 100, Min: 7, Max: 10 },
    { Item: "WEAPON_HEAVYPISTOL", Chance: 100, Min: 3, Max: 8 },
    { Item: "WEAPON_TACTICALRIFLE", Chance: 100, Min: 3, Max: 5 },
    { Item: "WEAPON_FNFAL", Chance: 100, Min: 3, Max: 5 },
    { Item: "WEAPON_ASSAULTSMG", Chance: 100, Min: 5, Max: 8 },
  ];

  let nextId = 11;
  // Mesmos 10 componentes legados de server/migrate.lua, no formato "admin" (Multiplier aninhado,
  // igual ApplyLocationRow monta no server real).
  let locations = [
    {
      Name: "Cassino",
      Center: { x: 1137.62, y: 331.71, z: 90.29, Heading: 107.71 },
      Coords: [
        { x: 1140.88, y: 336.35, z: 90.41, Heading: 165.21 },
        { x: 1141.19, y: 327.85, z: 90.33, Heading: 36.91 },
        { x: 1131.18, y: 328.56, z: 90.09, Heading: 304.63 },
      ],
    },
    {
      Name: "Fazenda",
      Center: { x: 1381.92, y: 1367.61, z: 102.42, Heading: 302.42 },
      Coords: [
        { x: 1379.55, y: 1371.81, z: 102.34, Heading: 247.08 },
        { x: 1390.43, y: 1369.13, z: 103.5, Heading: 85.07 },
        { x: 1381.21, y: 1359.65, z: 103.48, Heading: 354.54 },
      ],
    },
    {
      Name: "Trevor",
      Center: { x: 536.88, y: 2950.28, z: 38.86, Heading: 353.19 },
      Coords: [
        { x: 532.64, y: 2952.82, z: 39.09, Heading: 242.86 },
        { x: 541.18, y: 2953.73, z: 38.8, Heading: 117.63 },
        { x: 538.48, y: 2943.86, z: 38.67, Heading: 22.7 },
      ],
    },
    {
      Name: "Grapeseed",
      Center: { x: 2029.55, y: 4901.33, z: 41.74, Heading: 22.92 },
      Coords: [
        { x: 2034.68, y: 4900.95, z: 41.86, Heading: 89.66 },
        { x: 2028.06, y: 4895.24, z: 41.89, Heading: 338.99 },
        { x: 2024.82, y: 4903.75, z: 41.85, Heading: 248.38 },
      ],
    },
    {
      Name: "Sandy",
      Center: { x: 2092.62, y: 3367.63, z: 44.88, Heading: 131.69 },
      Coords: [
        { x: 2088.32, y: 3370.55, z: 45.17, Heading: 234.97 },
        { x: 2089.83, y: 3361.58, z: 44.64, Heading: 349.36 },
        { x: 2097.69, y: 3368.56, z: 44.82, Heading: 99.31 },
      ],
    },
    {
      Name: "Praia",
      Center: { x: -1975.24, y: -620.6, z: 6.31, Heading: 180.65 },
      Coords: [
        { x: -1980.38, y: -624.06, z: 5.44, Heading: 302.21 },
        { x: -1971.0, y: -625.21, z: 6.37, Heading: 52.83 },
        { x: -1971.29, y: -615.04, z: 7.26, Heading: 137.5 },
      ],
    },
    {
      Name: "Aeroporto",
      Center: { x: -1247.15, y: -2241.89, z: 12.95, Heading: 137.5 },
      Coords: [
        { x: -1250.9, y: -2238.69, z: 12.95, Heading: 222.48 },
        { x: -1249.89, y: -2248.34, z: 12.95, Heading: 347.96 },
        { x: -1242.98, y: -2241.56, z: 12.95, Heading: 97.78 },
      ],
    },
    {
      Name: "Porto",
      Center: { x: 266.52, y: -2822.23, z: 5.03, Heading: 97.78 },
      Coords: [
        { x: 264.41, y: -2825.67, z: 5.03, Heading: 337.76 },
        { x: 261.08, y: -2820.53, z: 5.03, Heading: 239.65 },
        { x: 268.75, y: -2818.59, z: 5.03, Heading: 153.27 },
      ],
    },
    {
      Name: "Petrolifera",
      Center: { x: 1299.2, y: -2363.07, z: 50.59, Heading: 151.53 },
      Coords: [
        { x: 1302.98, y: -2367.5, z: 51.03, Heading: 49.94 },
        { x: 1294.53, y: -2367.56, z: 50.46, Heading: 306.76 },
        { x: 1298.12, y: -2357.87, z: 50.96, Heading: 207.13 },
      ],
    },
    {
      Name: "Mirror",
      Center: { x: 1080.09, y: -693.31, z: 56.87, Heading: 205.1 },
      Coords: [
        { x: 1077.14, y: -693.52, z: 56.66, Heading: 292.78 },
        { x: 1081.47, y: -686.71, z: 56.62, Heading: 161.25 },
        { x: 1085.27, y: -695.67, z: 56.93, Heading: 68.69 },
      ],
    },
  ].map((component, index) => ({
    Id: index + 1,
    Name: component.Name,
    Survival: 500.0,
    Multiplier: { Min: 2, Max: 4 },
    Center: component.Center,
    Coords: component.Coords,
    Loots: clone(LEGACY_LOOTS),
  }));

  const settings = {
    FireDuration: 60,
    FireDamage: 5,
    ChestCooldown: 600,
    AutoStartHours: [],
  };

  // Eventos ativos agora + contagem de jogadores na área — mantidos como mapa aqui só por
  // conveniência de mutação local no mock; no fio (send/callback) sempre viram ARRAY, igual ao
  // server real (server/core.lua SyncGlobalHelicrash / server/admin.lua helicrash:AdminLive), pra
  // nunca virar uma tabela indexada só por Id numérico e cair na ambiguidade array/objeto.
  let actives = { 8: { Id: 8, Boxes: 3, FireUntil: 0 } }; // "Porto" já nasce ativo
  let activeCounts = { 8: 4 };

  // Jogadores fictícios na área, com o mesmo shape do callback real (arma/veículo são opcionais:
  // ausentes = desarmado / a pé).
  const MOCK_PLAYERS = [
    { Passport: 1, Name: "Felipe Medeiros", Weapon: "FN Five Seven" },
    { Passport: 12, Name: "Marina Costa", Weapon: "M16", Vehicle: "Baby R34" },
    { Passport: 24, Name: "Arthur Ribeiro" },
    { Passport: 42, Name: "Camila Santos", Vehicle: "RO-86 Alkonost" },
  ];

  const activeArray = () => Object.values(actives).map((entry) => clone(entry));
  const liveArray = () =>
    Object.values(actives).map((entry) => {
      const count = activeCounts[entry.Id] || 0;
      return {
        Id: entry.Id,
        ActiveCount: count,
        Boxes: entry.Boxes,
        Players: clone(MOCK_PLAYERS.slice(0, count)),
      };
    });

  const adminPayload = (Form) => ({
    Locations: clone(locations),
    Settings: clone(settings),
    ...(Form ? { Form: clone(Form) } : {}),
  });

  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (!themeCache) {
      try {
        const response = await realFetch(THEME_URL);
        themeCache = await response.json();
      } catch (error) {
        console.warn("[mock] Falha ao buscar o tema; usando defaults.", error);
        themeCache = { main: "#5865f2", mainText: "#ffffff" };
      }
    }
    return { ...themeCache };
  };

  const randomPoint = () => ({
    x: -30 + Math.random() * 60,
    y: -30 + Math.random() * 60,
    z: 30,
    Heading: Math.floor(Math.random() * 360),
  });

  const callbacks = {
    Theme: getTheme,

    AdminClose: () => {
      console.log("[mock] AdminClose");
      return true;
    },

    SaveLocation: (body) => {
      const name = (body.Name || "").trim();
      if (!name) return notifyResult(false, "Informe um nome para o componente.");
      if (!body.Center) return notifyResult(false, "Capture a posição da aeronave.");
      if (!body.Coords || body.Coords.length === 0)
        return notifyResult(false, "Capture a posição de pelo menos uma caixa.");

      const multiplierMin = Number(body.MultiplierMin) || 1;
      const multiplierMax = Number(body.MultiplierMax) || 1;
      if (multiplierMin < 1 || multiplierMax < multiplierMin)
        return notifyResult(false, "Multiplicador inválido — o máximo precisa ser maior ou igual ao mínimo.");

      for (const loot of body.Loots || []) {
        const item = (loot.Item || "").trim();
        const chance = Number(loot.Chance);
        const min = Number(loot.Min);
        const max = Number(loot.Max);
        if (!item || Number.isNaN(chance) || chance < 0 || chance > 100 || Number.isNaN(min) || Number.isNaN(max) || max < min)
          return notifyResult(false, "Preencha item, chance (0-100) e quantidade (min ≤ max) de todos os loots.");
      }

      const current = body.Id ? locations.find((location) => location.Id === body.Id) : null;
      const saved = {
        Id: current ? current.Id : nextId++,
        Name: name,
        Survival: Number(body.Survival) || 500,
        Multiplier: { Min: multiplierMin, Max: multiplierMax },
        Center: clone(body.Center),
        Coords: clone(body.Coords),
        Loots: clone(body.Loots || []),
      };

      const index = locations.findIndex((location) => location.Id === saved.Id);
      if (index >= 0) locations.splice(index, 1, saved);
      else locations.push(saved);
      locations.sort((a, b) => a.Id - b.Id);

      return notifyResult(true, current ? "Componente atualizado." : "Componente criado.", clone(saved));
    },

    DeleteLocation: ({ Id }) => {
      if (actives[Id])
        return notifyResult(false, "Finalize o evento ativo antes de excluir o componente.");
      locations = locations.filter((location) => location.Id !== Id);
      return true;
    },

    GoToLocation: ({ Id }) => {
      const location = locations.find((item) => item.Id === Id);
      if (!location) return false;
      console.log(`[mock] Teleporte simulado para o componente #${Id}.`);
      return { ...clone(location.Center) };
    },

    SelectCenterPoint: (body) => {
      const form = clone(body);
      form.Center = randomPoint();
      setTimeout(() => send("AdminClose"), 10);
      setTimeout(() => send("AdminOpen", adminPayload(form)), 400);
      return true;
    },

    SelectCratePoints: (body) => {
      const form = clone(body);
      // Simula a captura em laço: acrescenta de 1 a 3 caixas novas às já existentes.
      const captured = Math.floor(Math.random() * 3) + 1;
      form.Coords = [...(form.Coords || [])];
      for (let i = 0; i < captured; i++) form.Coords.push(randomPoint());
      setTimeout(() => send("AdminClose"), 10);
      setTimeout(() => send("AdminOpen", adminPayload(form)), 400);
      return true;
    },

    SaveSettings: (body) => {
      const fireDuration = Number(body.FireDuration);
      const fireDamage = Number(body.FireDamage);
      const chestCooldown = Number(body.ChestCooldown);

      if (Number.isNaN(fireDuration) || fireDuration < 0)
        return notifyResult(false, "Informe uma duração de fogo válida.");
      if (Number.isNaN(fireDamage) || fireDamage < 0)
        return notifyResult(false, "Informe um dano de fogo válido.");
      if (Number.isNaN(chestCooldown) || chestCooldown < 0)
        return notifyResult(false, "Informe um tempo de resfriamento válido.");

      const hours = [...new Set((body.AutoStartHours || []).filter((hour) => /^\d\d:\d\d$/.test(hour)))].sort();

      Object.assign(settings, {
        FireDuration: fireDuration,
        FireDamage: fireDamage,
        ChestCooldown: chestCooldown,
        AutoStartHours: hours,
      });

      return notifyResult(true, "Configurações salvas.", clone(settings));
    },

    StartLocation: ({ Id }) => {
      const location = locations.find((item) => item.Id === Id);
      if (!location) return notifyResult(false, "Componente não encontrado.");
      if (actives[Id]) return notifyResult(false, "Já existe um evento ativo nesse componente.");

      actives[Id] = { Id, Boxes: (location.Coords || []).length, FireUntil: 0 };
      activeCounts[Id] = 0;
      setTimeout(() => send("LiveActiveUpdated", activeArray()), 20);
      return true;
    },

    FinishLocation: ({ Id }) => {
      if (!actives[Id]) return notifyResult(false, "Nenhum evento ativo nesse componente.");
      delete actives[Id];
      delete activeCounts[Id];
      setTimeout(() => send("LiveActiveUpdated", activeArray()), 20);
      return true;
    },

    Live: () => liveArray(),
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:helicrash|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      // Corpo não-JSON: mantém objeto vazio.
    }

    const handler = callbacks[match[1]];
    const data = handler ? await handler(body) : {};
    console.log(`[mock] ${match[1]}`, body, data);
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const style = document.body.style;
    style.backgroundImage = `url("${BACKGROUND_URL}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
    style.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  window.nui = {
    send,
    openAdmin: () => send("AdminOpen", adminPayload()),
    closeAdmin: () => send("AdminClose"),
    /** Abre o admin já com um Componente em edição (1-10) */
    openLocation: (id) => {
      const location = locations.find((item) => item.Id === Number(id));
      if (!location) {
        console.warn("[mock] componente não encontrado:", id);
        return;
      }
      send("AdminOpen", adminPayload(location));
    },
    /** Simula LocationUpdated/LocationRemoved isolados (ex.: outro admin editando) */
    broadcastLocation: (id) => {
      const location = locations.find((item) => item.Id === Number(id));
      if (location) send("LocationUpdated", clone(location));
    },
    removeLocationBroadcast: (id) => send("LocationRemoved", Number(id)),
    /** Inicia/finaliza um evento e atualiza o status ao vivo */
    startLocation: (id) => {
      const location = locations.find((item) => item.Id === Number(id));
      actives[Number(id)] = {
        Id: Number(id),
        Boxes: (location?.Coords || []).length,
        FireUntil: 0,
      };
      activeCounts[Number(id)] = activeCounts[Number(id)] || 0;
      send("LiveActiveUpdated", activeArray());
    },
    finishLocation: (id) => {
      delete actives[Number(id)];
      delete activeCounts[Number(id)];
      send("LiveActiveUpdated", activeArray());
    },
    /** Simula o saque de uma caixa (decrementa e encerra ao chegar a zero) */
    lootBox: (id) => {
      const entry = actives[Number(id)];
      if (!entry) {
        console.warn("[mock] nenhum evento ativo nesse componente:", id);
        return;
      }
      entry.Boxes -= 1;
      if (entry.Boxes <= 0) delete actives[Number(id)];
      send("LiveActiveUpdated", activeArray());
    },
    /** Ajusta a contagem de jogadores ativos num componente */
    setActiveCount: (id, count = 1) => {
      if (!actives[Number(id)]) {
        console.warn("[mock] nenhum evento ativo nesse componente:", id);
        return;
      }
      activeCounts[Number(id)] = count;
    },
    reset: () => window.location.reload(),
  };

  setTimeout(() => {
    send("AdminOpen", adminPayload());
    console.log(
      [
        "%c[mock] helicrash pronto. Helpers disponíveis em window.nui:",
        "  nui.openAdmin()                       // reabre a lista de componentes",
        "  nui.openLocation(1)                   // abre um componente para edição",
        "  nui.closeAdmin()                      // fecha o painel",
        "  nui.broadcastLocation(2)              // simula LocationUpdated",
        "  nui.removeLocationBroadcast(3)        // simula LocationRemoved",
        "  nui.startLocation(2)                  // inicia um evento (Ao Vivo)",
        "  nui.finishLocation(8)                 // finaliza o evento do Porto",
        "  nui.lootBox(8)                        // simula o saque de uma caixa",
        "  nui.setActiveCount(8, 5)              // ajusta a contagem de jogadores",
        "  nui.send('AdminOpen', payload)        // envia qualquer evento",
        "  nui.reset()                           // restaura o seed",
      ].join("\n"),
      "font-weight:bold",
    );
  }, 50);
}
