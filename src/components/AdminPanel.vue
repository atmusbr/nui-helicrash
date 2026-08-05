<script setup>
/**
 * Casca do painel administrativo (Componentes/Ao Vivo). Overlay full-viewport
 * (mesmo padrão "absolute inset-0" já usado pelos AdminPanel de garages/chest/
 * crafting/domination). Sem faixa de topo compartilhada: cada tela cheia
 * (LocationsScreen/LiveScreen) desenha seu próprio ícone+"HELICRASH" e seu
 * próprio título+abas. Configurações globais não são uma tela — são um
 * SettingsDialog aberto pelo botão de engrenagem no cabeçalho de cada tela.
 * Estado compartilhado vive em @stores/admin (singleton reativo, sem Pinia).
 */
import { onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import { theme } from "@stores/theme";
import { admin, upsertLocation, removeLocationLocal, setActiveLocations } from "@stores/admin";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import fetchNui from "@utils/fetchNui";
import Creative from "@icons/Creative.vue";
import LocationsScreen from "@components/LocationsScreen.vue";
import LiveScreen from "@components/LiveScreen.vue";

useNuiEvent("AdminOpen", (payload) => {
  admin.locations = payload?.Locations || [];
  admin.settings = payload?.Settings || admin.settings;
  admin.pendingLocationForm = null;

  if (payload?.Form) {
    admin.pendingLocationForm = payload.Form;
  } else if (admin.screen === "locations" && admin.locations.length) {
    admin.pendingLocationForm = admin.locations[0];
  }

  admin.isOpen = true;
});

useNuiEvent("AdminClose", () => {
  admin.isOpen = false;
});

useNuiEvent("LocationUpdated", (location) => upsertLocation(location, true));
useNuiEvent("LocationRemoved", (id) => removeLocationLocal(id));
useNuiEvent("SettingsUpdated", (settings) => {
  admin.settings = settings || admin.settings;
});
useNuiEvent("LiveActiveUpdated", (active) => setActiveLocations(active));

function close() {
  admin.isOpen = false;
  fetchNui("AdminClose", {});
}

useKeyboard("Escape", () => {
  // Não fecha o painel por cima de um dialog local (excluir/confirmar) — o
  // dialog filho é fechado pelo X ou clique fora.
  if (admin.isOpen && admin.openDialogs === 0) close();
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    // Catálogo completo de itens do vRP (Theme.items = ListItem no server) — usado pelo
    // ItemSelect/Tooltip dos Loots (getItemDef/getItemImage em @stores/theme).
    items: { variable: "items", default: {} },
    currency: { variable: "currency", default: "R$" },
  });
});
</script>

<template>
  <div
    :class="[
      'absolute inset-0 size-full flex items-center justify-center',
      admin.isOpen ? 'pointer-events-auto' : 'pointer-events-none',
    ]"
  >
    <Transition name="fade">
      <div
        v-if="admin.isOpen"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Creative
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <div
        v-if="admin.isOpen"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex items-stretch gap-8 bg-from/90 ring-1 ring-white/10"
      >
        <LocationsScreen v-if="admin.screen === 'locations'" />
        <LiveScreen v-else />
      </div>
    </Transition>
  </div>
</template>
