// UNO Q Studio — application shell & panel router. Author: Amal Babu
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sidebar, BottomNav } from '@/components/sidebar/Sidebar';
import { TopBar } from '@/components/topbar/TopBar';
import { StatusConsole } from '@/components/console/StatusConsole';
import { PreviewStage } from '@/components/preview/PreviewStage';
import { TextEditor } from '@/components/editor/TextEditor';
import { FontControls } from '@/components/controls/FontControls';
import { ColorControls } from '@/components/controls/ColorControls';
import { EffectPicker } from '@/components/controls/EffectPicker';
import { ScrollEngine } from '@/components/controls/ScrollEngine';
import { BlinkEngine } from '@/components/controls/BlinkEngine';
import { PlaylistManager } from '@/components/playlist/PlaylistManager';
import { DeviceManager } from '@/components/device/DeviceManager';
import { Scheduler } from '@/components/scheduler/Scheduler';
import { SettingsPanel } from '@/components/settings/SettingsPanel';
import { Toaster } from '@/components/ui/toast';
import { useStudio } from '@/store/useStudio';
import { useDeviceConnection } from '@/hooks/useDeviceConnection';

const fade = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.25 },
};

export default function App() {
  const panel = useStudio((s) => s.panel);
  const socket = useDeviceConnection();

  // Keyboard-first shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        useStudio.getState().undo();
      } else if (mod && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        useStudio.getState().redo();
      } else if (mod && e.key === 'n') {
        e.preventDefault();
        useStudio.getState().addMessage();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showPreview = ['dashboard', 'text', 'effects', 'playlist'].includes(panel);

  return (
    <div className="relative flex h-full">
      <div className="aurora" />

      <Sidebar />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopBar />

        <main className="flex-1 overflow-y-auto px-4 pb-24 md:pb-4">
          <AnimatePresence mode="wait">
            <motion.div key={panel} {...fade} className="mx-auto max-w-6xl space-y-4">
              {showPreview && <PreviewStage socket={socket} />}

              {panel === 'dashboard' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <TextEditor />
                  <ColorControls />
                  <EffectPicker />
                  <ScrollEngine />
                </div>
              )}

              {panel === 'text' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <TextEditor />
                  <FontControls />
                  <ColorControls />
                </div>
              )}

              {panel === 'effects' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <EffectPicker />
                  <div className="space-y-4">
                    <ScrollEngine />
                    <BlinkEngine />
                  </div>
                </div>
              )}

              {panel === 'playlist' && <PlaylistManager />}
              {panel === 'scheduler' && <Scheduler />}
              {panel === 'device' && <DeviceManager socket={socket} />}
              {panel === 'settings' && <SettingsPanel />}
            </motion.div>
          </AnimatePresence>
        </main>

        <StatusConsole />
      </div>

      <BottomNav />
      <Toaster />
    </div>
  );
}
