<script setup>
/**
 * Dialog de "Configurações" globais do resource. Aberto pelo botão de
 * engrenagem fixo no cabeçalho de Componentes/Ao Vivo — mesmo padrão do
 * SettingsDialog de crafting/domination/airdrop. Reúne valores que antes eram
 * constantes espalhadas pelo código: duração e dano do fogo das caixas, tempo
 * até a caixa esfriar (aplicado pelo resource chest) e a lista de horários
 * "HH:MM" de início automático.
 */
import { computed, reactive, ref, watch } from "vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import ActionButton from "@components/ActionButton.vue";
import SettingsIcon from "@icons/Settings.vue";
import Plus from "@icons/Plus.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { admin } from "@stores/admin";

const props = defineProps({
  show: { type: Boolean },
});
const emit = defineEmits(["close"]);

const form = reactive({
  FireDuration: 60,
  FireDamage: 5,
  ChestCooldown: 600,
  AutoStartHours: [],
});
const saving = ref(false);
const newTime = ref("");

const sortedHours = computed(() => [...form.AutoStartHours].sort());

watch(
  () => props.show,
  (value) => {
    if (!value) return;
    Object.assign(form, admin.settings, { AutoStartHours: [...(admin.settings.AutoStartHours || [])] });
  },
);

function addHour() {
  const value = newTime.value;
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  const hour = match ? Number(match[1]) : NaN;
  const minute = match ? Number(match[2]) : NaN;

  if (!match || hour > 23 || minute > 59) {
    notify({ type: "amarelo", title: "Atenção", text: "Informe um horário válido (00:00 a 23:59)." });
    return;
  }

  if (form.AutoStartHours.includes(value)) {
    notify({ type: "amarelo", title: "Atenção", text: "Esse horário já está na lista." });
    return;
  }

  form.AutoStartHours.push(value);
  newTime.value = "";
}
function removeHour(value) {
  form.AutoStartHours = form.AutoStartHours.filter((hour) => hour !== value);
}

async function save() {
  const fireDuration = Number(form.FireDuration);
  const fireDamage = Number(form.FireDamage);
  const chestCooldown = Number(form.ChestCooldown);

  if (Number.isNaN(fireDuration) || fireDuration < 0) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma duração de fogo válida." });
    return;
  }
  if (Number.isNaN(fireDamage) || fireDamage < 0) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe um dano de fogo válido." });
    return;
  }
  if (Number.isNaN(chestCooldown) || chestCooldown < 0) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe um tempo de resfriamento válido." });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveSettings", {
      FireDuration: fireDuration,
      FireDamage: fireDamage,
      ChestCooldown: chestCooldown,
      AutoStartHours: form.AutoStartHours,
    });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível salvar as configurações.",
      });
      return;
    }
    admin.settings = response.Settings || admin.settings;
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
    emit("close");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Configurações"
    :icon="SettingsIcon"
    confirm-text="Salvar"
    :loading="saving"
    width="w-[40rem]"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-5 text-left">
      <div class="grid grid-cols-2 gap-3">
        <Input v-model="form.FireDuration" label="Duração do fogo (s)" number step="1" :number-min="0" />
        <Input v-model="form.FireDamage" label="Dano do fogo" number step="1" :number-min="0" />
      </div>

      <div class="space-y-2">
        <Input
          v-model="form.ChestCooldown"
          label="Resfriamento das caixas (s)"
          number
          step="1"
          :number-min="0"
        />
        <small class="block text-white/40 text-xs px-1">
          Tempo até a caixa poder ser vasculhada sem tomar dano.
        </small>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
          <p class="text-lg font-semibold text-white/50">Início automático</p>
          <div class="flex items-center gap-2 py-1.5 pl-3 pr-1.5 rounded-md ring-1 ring-white/5 bg-white/5 shrink-0">
            <input
              v-model="newTime"
              v-maska="'##:##'"
              type="text"
              placeholder="00:00"
              :class="[
                'w-11 bg-transparent text-sm text-center placeholder:text-white/30 border-b focus:outline-none transition-colors',
                theme.grayscale ? 'border-white/15 focus:border-white' : 'border-white/15 focus:border-main',
              ]"
            />
            <ActionButton type="primary" :icon="Plus" tooltip="Adicionar horário" @click="addHour" />
          </div>
        </div>

        <div
          v-if="sortedHours.length === 0"
          class="flex items-center justify-center py-3 px-3 rounded-md border border-dashed border-white/10 text-white/30 text-xs text-center"
        >
          <span>Nenhum horário automático configurado.</span>
        </div>
        <div v-else class="flex flex-wrap items-center gap-2">
          <div
            v-for="hour in sortedHours"
            :key="hour"
            class="flex items-center gap-2 py-1.5 pl-3 pr-1.5 rounded-md ring-1 ring-white/5 bg-white/5"
          >
            <span class="text-sm">{{ hour }}</span>
            <ActionButton type="destroy" tooltip="Remover horário" @click="removeHour(hour)" />
          </div>
        </div>
      </div>
    </div>
  </Dialog>
</template>
