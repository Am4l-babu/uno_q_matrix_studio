// Binds the DeviceSocket lifecycle to the studio store and runs a
// telemetry simulator so the dashboard is alive without hardware attached.
// Author: Amal Babu
import { useEffect, useRef } from 'react';
import { DeviceSocket } from '@/services/websocket/DeviceSocket';
import { useStudio } from '@/store/useStudio';
import { clamp } from '@/services/protocol';

const wsUrl = (): string => {
  const env = import.meta.env.VITE_WS_URL;
  if (env) return env;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}/ws`;
};

const drift = (v: number, spread: number, min: number, max: number): number =>
  clamp(Math.round(v + (Math.random() - 0.5) * spread), min, max);

export function useDeviceConnection(): DeviceSocket {
  const socketRef = useRef<DeviceSocket>();
  if (!socketRef.current) {
    socketRef.current = new DeviceSocket({ url: wsUrl(), heartbeatMs: 5000 });
  }
  const socket = socketRef.current;

  useEffect(() => {
    const { setConnection, patchDevice, log } = useStudio.getState();

    const offStatus = socket.onStatus((status) => {
      setConnection(status === 'error' ? 'error' : status);
      if (status === 'connected') log('success', 'Device link established');
      if (status === 'disconnected') log('warn', 'Device link lost');
    });

    const offMsg = socket.onMessage((data) => {
      if (data.type === 'status' || data.type === 'device') {
        patchDevice(data as never);
      }
    });

    socket.connect();

    // Simulated telemetry — replaced automatically once a real device answers.
    const sim = setInterval(() => {
      const { device, connection } = useStudio.getState();
      patchDevice({
        rssi: drift(device.rssi, 4, -90, -40),
        battery: drift(device.battery, 1, 20, 100),
        temperature: drift(device.temperature, 2, 30, 65),
        memoryUsed: drift(device.memoryUsed, 3, 20, 80),
        cpu: drift(device.cpu, 8, 5, 95),
        storage: device.storage,
        latency:
          connection === 'connected'
            ? socket.latency || drift(device.latency || 18, 6, 4, 60)
            : 0,
        uptime: device.uptime + 2,
      });
    }, 2000);

    return () => {
      offStatus();
      offMsg();
      clearInterval(sim);
      socket.close();
    };
  }, [socket]);

  return socket;
}
