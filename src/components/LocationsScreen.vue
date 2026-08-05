<script setup>
/**
 * Tela "Componentes" do painel admin: lista + formulário. A posição da aeronave
 * (Centro) é um ponto único capturado por raycast; as caixas são uma lista de
 * pontos capturada em laço (E adiciona, Backspace remove, H finaliza) — as duas
 * fecham a NUI, capturam via client/admin.lua e reabrem com o rascunho
 * atualizado (mesmo padrão PendingForm de airdrop/domination). Loots é uma
 * lista repetível editada via LootDialog.
 */
import { computed, reactive, ref, watch } from "vue";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import SearchInput from "@components/SearchInput.vue";
import Dialog from "@components/Dialog.vue";
import ActionButton from "@components/ActionButton.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import LootDialog from "@components/LootDialog.vue";
import MapPin from "@icons/MapPin.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Box from "@icons/Box.vue";
import Play from "@icons/Play.vue";
import Helicopter from "@icons/Helicopter.vue";
import SettingsIcon from "@icons/Settings.vue";
import Corner from "@icons/Corner.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme, getItemImage, getItemName, getItemDef } from "@stores/theme";
import { showTooltip, hideTooltip, updateTooltipPosition } from "@stores/tooltip";
import { admin, upsertLocation, removeLocationLocal, pushDialog, popDialog } from "@stores/admin";

const TABS = [
  { key: "locations", label: "Componentes", icon: Helicopter },
  { key: "live", label: "Ao Vivo", icon: Play },
];

const newForm = () => ({
  Id: null,
  Name: "",
  Survival: 500,
  MultiplierMin: 2,
  MultiplierMax: 4,
  Center: null,
  Coords: [],
  Loots: [],
});

const editing = ref(false);
const selectedId = ref();
const search = ref("");
const form = reactive(newForm());
const saving = ref(false);
const deleting = ref(false);
const showDelete = ref(false);
const showSettings = ref(false);
const formKey = ref(0);

const showLootDialog = ref(false);
const editingLootIndex = ref(null);
const editingLoot = computed(() =>
  editingLootIndex.value === null ? null : form.Loots[editingLootIndex.value],
);

const filteredLocations = computed(() => {
  const q = search.value.toLowerCase().trim();
  return admin.locations.filter((location) => !q || location.Name.toLowerCase().includes(q));
});

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    MultiplierMin: value?.Multiplier?.Min ?? 2,
    MultiplierMax: value?.Multiplier?.Max ?? 4,
    Center: value?.Center ? { ...value.Center } : null,
    Coords: [...(value?.Coords || [])].map((point) => ({ ...point })),
    Loots: [...(value?.Loots || [])].map((loot) => ({ ...loot })),
  });
  selectedId.value = value?.Id ?? undefined;
  editing.value = true;
  formKey.value++;
}

function cancel() {
  Object.assign(form, newForm());
  selectedId.value = undefined;
  editing.value = false;
}

async function selectCenter() {
  await fetchNui("SelectCenterPoint", JSON.parse(JSON.stringify(form)));
}
async function selectCrates() {
  await fetchNui("SelectCratePoints", JSON.parse(JSON.stringify(form)));
}
function removeCrate(index) {
  form.Coords.splice(index, 1);
}

function openNewLoot() {
  editingLootIndex.value = null;
  showLootDialog.value = true;
}
function openEditLoot(index) {
  editingLootIndex.value = index;
  showLootDialog.value = true;
}
function closeLootDialog() {
  showLootDialog.value = false;
  editingLootIndex.value = null;
}
function saveLoot(loot) {
  if (editingLootIndex.value === null) form.Loots.push(loot);
  else form.Loots.splice(editingLootIndex.value, 1, loot);
  closeLootDialog();
}
function removeLoot(index) {
  form.Loots.splice(index, 1);
}

function onImageError(e) {
  e.target.style.display = "none";
}
function onLootImageEnter(e, loot) {
  showTooltip(e, { key: loot.Item, Amount: loot.Max });
}

/**
 * Anel/ícone de raridade no hover da imagem — mesmo tratamento visual da lista
 * de Receitas do crafting (ModesScreen.vue).
 */
const lootRingClass = (item) => {
  switch (getItemDef(item)?.Rarity) {
    case "common":
      return "ring-common/25 bg-common/10";
    case "rare":
      return "ring-rare/25 bg-rare/10";
    case "epic":
      return "ring-epic/25 bg-epic/10";
    case "legendary":
      return "ring-legendary/25 bg-legendary/10";
    default:
      return "ring-white/10";
  }
};
const lootIconClass = (item) => {
  switch (getItemDef(item)?.Rarity) {
    case "common":
      return "text-common";
    case "rare":
      return "text-rare";
    case "epic":
      return "text-epic";
    case "legendary":
      return "text-legendary";
    default:
      return "text-transparent";
  }
};

async function save() {
  if (!form.Name.trim()) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe um nome para o componente." });
    return;
  }
  if (!form.Center) {
    notify({ type: "vermelho", title: "Atenção", text: "Capture a posição da aeronave." });
    return;
  }
  if (form.Coords.length === 0) {
    notify({ type: "vermelho", title: "Atenção", text: "Capture a posição de pelo menos uma caixa." });
    return;
  }
  if (Number(form.MultiplierMax) < Number(form.MultiplierMin)) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "O multiplicador máximo precisa ser maior ou igual ao mínimo.",
    });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveLocation", JSON.parse(JSON.stringify(form)));
    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }
    upsertLocation(response.Location);
    setForm(response.Location);
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function removeLocation() {
  if (!form.Id) return;
  deleting.value = true;
  try {
    const response = await fetchNui("DeleteLocation", { Id: form.Id });
    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível excluir o componente." });
      return;
    }
    removeLocationLocal(form.Id);
    showDelete.value = false;
    cancel();
    notify({ type: "verde", title: "Tudo certo", text: "Componente excluído." });
  } finally {
    deleting.value = false;
  }
}

async function goToLocation() {
  if (!form.Id) return;
  const response = await fetchNui("GoToLocation", { Id: form.Id });
  if (!response) notify({ type: "vermelho", title: "Atenção", text: "Não foi possível localizar o componente." });
}

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));
watch(showLootDialog, (value) => (value ? pushDialog() : popDialog()));

watch(
  () => admin.pendingLocationForm,
  (value) => {
    if (value) setForm(value);
  },
  { immediate: true },
);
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

      <SearchInput v-model="search" placeholder="Buscar..." />
      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty
          v-if="filteredLocations.length === 0"
          text="Nenhum componente encontrado. Crie um novo."
        />
        <div v-else class="space-y-2">
          <button
            v-for="location in filteredLocations"
            :key="location.Id"
            type="button"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedId === location.Id
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="selectedId === location.Id"
            @click="setForm(location)"
          >
            <span class="min-w-0 flex flex-col gap-0.5">
              <p class="truncate">{{ location.Name }}</p>
              <p class="text-xs opacity-50">
                #{{ String(location.Id).padStart(3, "0") }} ·
                {{ (location.Coords || []).length }} caixas ·
                {{ (location.Loots || []).length }} itens
              </p>
            </span>
          </button>
        </div>
      </div>
      <button
        type="button"
        :class="[
          'w-full rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold p-3',
          theme.grayscale
            ? 'bg-white text-from hover:bg-neutral-300'
            : 'bg-main text-mainText hover:bg-mainHover',
        ]"
        @click="setForm()"
      >
        <Plus class="size-4 min-w-4" />
        <span>Adicionar</span>
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="editing" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            {{ form.Id ? `COMPONENTE #${String(form.Id).padStart(3, "0")}` : "NOVO COMPONENTE" }}
          </span>
          <h2 class="text-2xl font-semibold">
            {{ form.Id ? form.Name || "Editar componente" : "Criar componente" }}
          </h2>
          <p class="text-white/40 text-sm">
            Defina a queda da aeronave, as caixas de loot e o raio de disputa.
          </p>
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

      <Transition name="fade-fast" mode="out-in">
        <div
          v-if="editing"
          :key="formKey"
          class="flex-1 flex flex-col gap-4 overflow-hidden"
        >
          <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-6">
            <Input v-model="form.Name" label="Nome do componente" :max="80" />

            <div class="grid grid-cols-3 gap-3">
              <Input v-model="form.Survival" label="Raio de disputa (m)" number step="1" :number-min="1" />
              <Input v-model="form.MultiplierMin" label="Multiplicador mín." number step="1" :number-min="1" />
              <Input v-model="form.MultiplierMax" label="Multiplicador máx." number step="1" :number-min="1" />
            </div>

            <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
              <p class="text-lg font-semibold text-white/50">Aeronave</p>
              <button
                type="button"
                :class="[
                  'py-2 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="selectCenter"
              >
                <MapPin class="size-4 min-w-4" />
                <span>{{ form.Center ? "Recapturar posição" : "Capturar posição" }}</span>
              </button>
            </div>
            <div class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5">
              <span class="text-sm text-white/70">
                <template v-if="form.Center">
                  {{ Number(form.Center.x).toFixed(2) }}, {{ Number(form.Center.y).toFixed(2) }},
                  {{ Number(form.Center.z).toFixed(2) }} · {{ Number(form.Center.Heading).toFixed(2) }}°
                </template>
                <template v-else>
                  <span class="text-white/40">Posição não definida.</span>
                </template>
              </span>
            </div>

            <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
              <p class="text-lg font-semibold text-white/50">
                Caixas <span class="text-sm font-normal text-white/40">({{ form.Coords.length }})</span>
              </p>
              <button
                type="button"
                :class="[
                  'py-2 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="selectCrates"
              >
                <MapPin class="size-4 min-w-4" />
                <span>{{ form.Coords.length ? "Editar caixas" : "Capturar caixas" }}</span>
              </button>
            </div>
            <div
              v-if="form.Coords.length === 0"
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <span class="text-sm text-white/40">Nenhuma caixa definida ainda.</span>
            </div>
            <div v-else class="grid grid-cols-3 auto-rows-min gap-2">
              <div
                v-for="(point, index) in form.Coords"
                :key="index"
                class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
              >
                <span
                  :class="[
                    'size-6 min-w-6 rounded flex items-center justify-center text-xs font-extrabold',
                    theme.grayscale ? 'text-white bg-white/10' : 'text-main bg-main/10',
                  ]"
                >
                  {{ index + 1 }}
                </span>
                <div class="min-w-0">
                  <p class="text-sm font-semibold">Caixa {{ index + 1 }}</p>
                  <p class="text-xs text-white/40 truncate">
                    {{ Number(point.x).toFixed(2) }}, {{ Number(point.y).toFixed(2) }},
                    {{ Number(point.z).toFixed(2) }}
                  </p>
                </div>
                <ActionButton
                  type="destroy"
                  tooltip="Remover caixa"
                  class="ml-auto"
                  @click="removeCrate(index)"
                />
              </div>
            </div>

            <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
              <p class="text-lg font-semibold text-white/50">
                Loots <span class="text-sm font-normal text-white/40">({{ form.Loots.length }} itens)</span>
              </p>
              <button
                type="button"
                :class="[
                  'py-2 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="openNewLoot"
              >
                <Plus class="size-4 min-w-4" />
                <span>Adicionar item</span>
              </button>
            </div>
            <div
              v-if="form.Loots.length === 0"
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <span class="text-sm text-white/40">Nenhum item de loot ainda.</span>
            </div>
            <div v-else class="grid grid-cols-3 auto-rows-min gap-2">
              <div
                v-for="(loot, index) in form.Loots"
                :key="index"
                class="flex items-center gap-2 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
              >
                <span
                  :class="[
                    'relative size-12 min-w-12 rounded-md ring-1 flex items-center justify-center overflow-hidden cursor-pointer transition',
                    lootRingClass(loot.Item),
                  ]"
                  @mouseenter="(e) => onLootImageEnter(e, loot)"
                  @mouseleave="hideTooltip()"
                  @mousemove="(e) => updateTooltipPosition(e)"
                >
                  <img
                    v-if="getItemImage(loot.Item)"
                    :src="getItemImage(loot.Item)"
                    class="size-full object-contain p-1"
                    @error="onImageError"
                  />
                  <Box
                    v-else
                    :class="theme.grayscale ? 'text-white size-5' : 'text-main size-5'"
                  />
                  <Corner
                    :class="[
                      'absolute bottom-0 right-0 z-0 size-3 opacity-60',
                      lootIconClass(loot.Item),
                    ]"
                  />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-semibold truncate">{{ getItemName(loot.Item) }}</p>
                  <p class="text-xs text-white/40">{{ loot.Min }}-{{ loot.Max }} · {{ loot.Chance }}%</p>
                </div>
                <ActionButton type="edit" tooltip="Editar item" @click="openEditLoot(index)" />
                <ActionButton type="destroy" tooltip="Remover item" @click="removeLoot(index)" />
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-2">
              <button
                v-if="form.Id"
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
                @click="showDelete = true"
              >
                <Trash class="size-4 min-w-4" />
                <span>Excluir</span>
              </button>
              <button
                v-if="form.Id"
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="goToLocation"
              >
                <MapPin class="size-4 min-w-4" />
                <span>Ir até o local</span>
              </button>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="cancel"
              >
                Cancelar
              </button>
              <button
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition disabled:opacity-50',
                  theme.grayscale
                    ? 'bg-white text-from hover:bg-neutral-300'
                    : 'bg-main text-mainText hover:bg-mainHover',
                ]"
                :disabled="saving"
                @click="save"
              >
                {{ saving ? "Salvando" : "Salvar" }}
              </button>
            </div>
          </div>
        </div>

        <div v-else class="flex-1">
          <Empty text="Selecione um componente na lista para editar ou crie um novo.">
            <button
              :class="[
                'rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold py-2 px-4',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              @click="setForm()"
            >
              <Plus class="size-4 min-w-4" />
              <span>Adicionar</span>
            </button>
          </Empty>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="showDelete"
      title="Excluir componente"
      :icon="Trash"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDelete = false"
      @confirm="removeLocation"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir o componente "{{ form.Name }}"? Ele deixará de existir imediatamente. Essa ação
        não pode ser desfeita.
      </p>
    </Dialog>

    <LootDialog
      :show="showLootDialog"
      :loot="editingLoot"
      @close="closeLootDialog"
      @save="saveLoot"
    />

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
  </div>
</template>
