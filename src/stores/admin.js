import { reactive } from "vue";

/**
 * Estado reativo do painel de administração (Componentes/Ao Vivo). Singleton
 * simples (mesmo padrão de theme.js/notifications.js) — sem Pinia. AdminPanel.vue
 * escreve aqui a partir dos eventos NUI; as telas (LocationsScreen/LiveScreen)
 * leem e mutam diretamente.
 */
export const admin = reactive({
  isOpen: false,
  screen: "locations", // 'locations' | 'live'
  locations: [],
  settings: {
    FireDuration: 60,
    FireDamage: 5,
    ChestCooldown: 600,
    AutoStartHours: [],
  },
  live: {}, // { [Id]: { ActiveCount, Boxes } }
  activeLocations: {}, // { [Id]: { Id, Boxes, FireUntil } } — espelha GlobalState.Helicrash
  pendingLocationForm: null,
  // Contador (não booleano) pra suportar dialogs aninhados: só permite o
  // Escape do AdminPanel fechar o painel quando nenhum dialog filho está aberto.
  openDialogs: 0,
});

export function pushDialog() {
  admin.openDialogs++;
}

export function popDialog() {
  admin.openDialogs = Math.max(0, admin.openDialogs - 1);
}

export function upsertLocation(location, merge = false) {
  const index = admin.locations.findIndex((item) => item.Id === location.Id);
  if (index >= 0) {
    admin.locations.splice(
      index,
      1,
      merge ? { ...admin.locations[index], ...location } : location,
    );
  } else {
    admin.locations.push(location);
  }
  admin.locations.sort((a, b) => a.Id - b.Id);
}

export function removeLocationLocal(id) {
  admin.locations = admin.locations.filter((location) => location.Id !== id);
  delete admin.live[id];
  delete admin.activeLocations[id];
}

/**
 * O server manda `live` (contagem de jogadores) como ARRAY (`[{Id, ActiveCount}, ...]`), de
 * propósito — uma tabela Lua indexada só pelo Id numérico serializa como array JSON, não objeto,
 * dependendo de quais ids estão presentes (mesma correção já aplicada no domination). Aqui, no
 * limite entre NUI e o resto do app, convertemos pra objeto `{[Id]: entry}`.
 */
export function setLive(entries) {
  admin.live = Object.fromEntries((entries || []).map((entry) => [entry.Id, entry]));
}

/**
 * Mesmo motivo do setLive acima: GlobalState.Helicrash chega como ARRAY de `{Id, Boxes, FireUntil}`
 * (nunca um mapa indexado só por Id numérico, pelo mesmo risco de ambiguidade array/objeto na
 * serialização) — convertido aqui pro mapa `{[Id]: entry}` que LiveScreen.vue usa pra status
 * ativo/inativo e pra contagem de caixas restantes.
 */
export function setActiveLocations(entries) {
  admin.activeLocations = Object.fromEntries(
    (entries || []).map((entry) => [entry.Id, entry]),
  );
}
