<script setup>
import { useNuiEvent } from "@composables/useNuiEvent";
import { notify } from "@stores/notifications";
import AdminPanel from "@components/AdminPanel.vue";
import Toasts from "@components/Toasts.vue";
import Tooltip from "@components/Tooltip.vue";

useNuiEvent("Notify", (payload) => {
  const { Title, Message, Type } = payload ?? {};
  if (Message) notify({ type: Type, title: Title, text: Message });
});
</script>

<template>
  <div class="size-full relative">
    <AdminPanel />
    <Toasts />
    <Tooltip />
  </div>
</template>
