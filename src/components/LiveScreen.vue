<script setup>
/**
 * Tela "Ao Vivo": lista de componentes com status, contagem de jogadores na
 * área e caixas restantes. Sem placar (helicrash não tem grupos disputando
 * pontos, só corrida por loot). Status ativo/inativo vem do state bag
 * GlobalState.Helicrash (repassado por client/admin.lua como LiveActiveUpdated
 * — sem inventar broadcast novo). Substitui o antigo menu de teclado do
 * comando /helicrash.
 */
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import ActionButton from "@components/ActionButton.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import Box from "@icons/Box.vue";
import Play from "@icons/Play.vue";
import Warning from "@icons/Warning.vue";
import PlayersLine from "@icons/PlayersLine.vue";
import Helicopter from "@icons/Helicopter.vue";
import Weapon from "@icons/Weapon.vue";
import Car from "@icons/Car.vue";
import SettingsIcon from "@icons/Settings.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { admin, pushDialog, popDialog, setLive } from "@stores/admin";

const TABS = [
  { key: "locations", label: "Componentes", icon: Helicopter },
  { key: "live", label: "Ao Vivo", icon: Play },
];

const selectedId = ref();
const starting = ref(false);
const finishing = ref(false);
const showFinish = ref(false);
const showSettings = ref(false);

const selectedLocation = computed(
  () => admin.locations.find((location) => location.Id === selectedId.value) || null,
);
const isActive = computed(
  () => !!(selectedLocation.value && admin.activeLocations[selectedLocation.value.Id]),
);
const activeCount = computed(() =>
  selectedLocation.value ? (admin.live[selectedLocation.value.Id]?.ActiveCount ?? 0) : 0,
);
// Caixas restantes vêm do state bag (atualiza sozinho a cada saque), com o
// snapshot do callback Live como reserva até o primeiro evento chegar.
const remainingBoxes = computed(() => {
  if (!selectedLocation.value) return 0;
  const id = selectedLocation.value.Id;
  return admin.activeLocations[id]?.Boxes ?? admin.live[id]?.Boxes ?? 0;
});
const activePlayers = computed(() =>
  selectedLocation.value ? (admin.live[selectedLocation.value.Id]?.Players ?? []) : [],
);

function selectLocation(location) {
  selectedId.value = location.Id;
}

async function startLocation() {
  if (!selectedLocation.value) return;
  starting.value = true;
  try {
    const response = await fetchNui("StartLocation", { Id: selectedLocation.value.Id });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível iniciar o evento.",
      });
    }
  } finally {
    starting.value = false;
  }
}

async function confirmFinish() {
  if (!selectedLocation.value) return;
  finishing.value = true;
  try {
    const response = await fetchNui("FinishLocation", { Id: selectedLocation.value.Id });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível finalizar o evento.",
      });
      return;
    }
    showFinish.value = false;
    notify({ type: "verde", title: "Tudo certo", text: "Evento finalizado." });
  } finally {
    finishing.value = false;
  }
}

watch(showFinish, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));

async function refreshLive() {
  setLive(await fetchNui("Live", {}));
}

// Status e caixas restantes chegam sozinhos pelo state bag; só a lista de
// jogadores precisa ser buscada, porque não é empurrada por broadcast (ver o
// comentário em server/admin.lua). Uma consulta a cada 3s enquanto a tela está
// aberta é barata e mantém a lista fresca sem expor nada a quem não é admin.
let liveInterval = null;
onMounted(() => {
  refreshLive();
  liveInterval = setInterval(refreshLive, 3000);
});
onUnmounted(() => clearInterval(liveInterval));
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            :class="[
              'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
              theme.grayscale
                ? 'bg-white/10 text-white ring-white/20'
                : 'bg-main/10 text-main ring-main/20',
            ]"
          >
            <Helicopter class="size-5" />
          </div>
          <div class="min-w-0">
            <h1 class="text-lg font-bold leading-4">HELICRASH</h1>
            <span class="text-xs text-white/40 font-bold leading-4">
              PAINEL ADMINISTRATIVO
            </span>
          </div>
        </div>
        <ActionButton
          type="primary"
          size="md"
          :icon="SettingsIcon"
          tooltip="Configurações"
          @click="showSettings = true"
        />
      </div>

      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty v-if="admin.locations.length === 0" text="Nenhum componente cadastrado ainda." />
        <div v-else class="space-y-2">
          <button
            v-for="location in admin.locations"
            :key="location.Id"
            type="button"
            :class="[
              'w-full flex items-center gap-3 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedId === location.Id
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="selectedId === location.Id"
            @click="selectLocation(location)"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-0.5">
              <p class="truncate">{{ location.Name }}</p>
              <p class="text-xs opacity-50">
                {{ admin.activeLocations[location.Id] ? "Evento ativo" : "Inativo" }}
              </p>
            </span>
            <span
              :class="[
                'size-2 min-w-2 rounded-full',
                admin.activeLocations[location.Id] ? 'bg-emerald-400' : 'bg-red-500',
              ]"
            />
          </button>
        </div>
      </div>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="selectedLocation" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            {{ isActive ? "EVENTO ATIVO" : "COMPONENTE INATIVO" }}
          </span>
          <h2 class="text-2xl font-semibold">{{ selectedLocation.Name }}</h2>
        </div>
        <div v-else />

        <nav class="flex items-center gap-2 shrink-0">
          <button
            v-for="tab in TABS"
            :key="tab.key"
            type="button"
            :class="[
              'flex items-center gap-2 py-2.5 px-4 rounded-md text-sm font-bold transition-colors',
              admin.screen === tab.key
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'text-white/50 bg-white/5 hover:bg-white/10 hover:text-white',
            ]"
            @click="admin.screen = tab.key"
          >
            <component :is="tab.icon" class="size-4 min-w-4" />
            <span>{{ tab.label }}</span>
          </button>
        </nav>
      </div>

      <div v-if="!selectedLocation" class="flex-1">
        <Empty text="Selecione um componente na lista para ver o status." />
      </div>

      <div v-else class="flex-1 flex flex-col gap-4 overflow-hidden">
        <div v-if="!isActive" class="flex-1 flex items-center justify-center">
          <Empty text="Nenhum evento ativo neste componente.">
            <button
              type="button"
              :class="[
                'rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold py-2 px-4 disabled:opacity-50',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              :disabled="starting"
              @click="startLocation"
            >
              <Play class="size-4 min-w-4" />
              <span>{{ starting ? "Iniciando" : "Iniciar evento" }}</span>
            </button>
          </Empty>
        </div>

        <div v-else class="flex-1 flex flex-col gap-4 overflow-hidden">
          <div class="grid grid-cols-2 gap-2 shrink-0">
            <div class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5">
              <PlayersLine class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70">
                {{ activeCount }} {{ activeCount === 1 ? "jogador ativo" : "jogadores ativos" }} na área
              </span>
            </div>
            <div class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5">
              <Box class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70">
                {{ remainingBoxes }} {{ remainingBoxes === 1 ? "caixa restante" : "caixas restantes" }}
              </span>
            </div>
          </div>

          <div class="flex-1 flex flex-col gap-2 overflow-hidden">
            <p class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0">
              Jogadores na área
            </p>

            <div
              v-if="activePlayers.length === 0"
              class="flex items-center justify-center py-3 px-3 rounded-md border border-dashed border-white/10 text-white/30 text-xs text-center"
            >
              <span>Nenhum jogador na área no momento.</span>
            </div>
            <div
              v-else
              class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide grid grid-cols-3 auto-rows-min gap-2"
            >
              <div
                v-for="player in activePlayers"
                :key="player.Passport"
                class="flex flex-col gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
              >
                <div class="flex items-center gap-2">
                  <span
                    :class="[
                      'size-6 min-w-6 rounded flex items-center justify-center',
                      theme.grayscale ? 'text-white bg-white/10' : 'text-main bg-main/10',
                    ]"
                  >
                    <PlayersLine class="size-3.5" />
                  </span>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold truncate">{{ player.Name }}</p>
                    <p class="text-xs text-white/40">#{{ player.Passport }}</p>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-1.5">
                  <span
                    :class="[
                      'flex items-center gap-1.5 py-1 px-2 rounded text-xs ring-1',
                      player.Weapon
                        ? 'text-white/70 bg-white/5 ring-white/10'
                        : 'text-white/30 bg-white/[0.025] ring-white/5',
                    ]"
                  >
                    <Weapon class="size-3 min-w-3" />
                    <span class="truncate">{{ player.Weapon || "Desarmado" }}</span>
                  </span>
                  <span
                    v-if="player.Vehicle"
                    class="flex items-center gap-1.5 py-1 px-2 rounded text-xs text-white/70 bg-white/5 ring-1 ring-white/10"
                  >
                    <Car class="size-3 min-w-3" />
                    <span class="truncate">{{ player.Vehicle }}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="shrink-0 py-3 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
            @click="showFinish = true"
          >
            <span>Finalizar</span>
          </button>
        </div>
      </div>
    </section>

    <Dialog
      :show="showFinish"
      title="Finalizar evento"
      :icon="Warning"
      confirm-text="Finalizar"
      :loading="finishing"
      @close="showFinish = false"
      @confirm="confirmFinish"
    >
      <p class="text-sm text-white/60 text-center">
        Finalizar o evento em "{{ selectedLocation?.Name }}"? Todos os jogadores ativos serão
        notificados. Essa ação não pode ser desfeita.
      </p>
    </Dialog>

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
  </div>
</template>
