<template>
  <Splitpanes class="default-theme" horizontal style="height: 100vh">
    <Pane :size="50">
      <Splitpanes class="default-theme" vertical>
        <Pane :size="50">
          <WorkspaceTerminal />
        </Pane>
        <Pane :size="50">
          <WorkspaceClipboard />
        </Pane>
      </Splitpanes>
    </Pane>
    <Pane :size="50">
      <Splitpanes class="default-theme" vertical>
        <Pane :size="50">
          <WorkspaceJsonTools />
        </Pane>
        <Pane :size="50">
          <WorkspaceApiDebug />
        </Pane>
      </Splitpanes>
    </Pane>
  </Splitpanes>
</template>

<script setup lang="ts">
import { Splitpanes, Pane } from 'splitpanes'
import 'splitpanes/dist/splitpanes.css'
import WorkspaceTerminal from './components/WorkspaceTerminal.vue'
import WorkspaceClipboard from './components/WorkspaceClipboard.vue'
import WorkspaceJsonTools from './components/WorkspaceJsonTools.vue'
import WorkspaceApiDebug from './components/WorkspaceApiDebug.vue'
</script>
