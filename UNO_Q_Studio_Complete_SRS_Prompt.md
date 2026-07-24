
# UNO Q Studio — Complete Software Requirements Specification (SRS)

> **Version:** 1.0
> **Project Type:** Premium IoT Dashboard for UNO Q Wi-Fi LED Display
> **Purpose:** This document is a comprehensive prompt/specification for building a production-quality application.

---

# 1. Vision

Create a premium web application that controls a UNO Q LED display over Wi-Fi. The application must feel like Figma, Home Assistant, Nothing OS and Apple Home combined.

Goals:

- Beautiful
- Extremely responsive
- Real-time communication
- Highly customizable
- Production-ready architecture
- Expandable plugin system
- Mobile + Desktop
- Offline capable
- PWA support

---

# 2. User Experience Principles

- Glassmorphism
- Material 3 inspired
- Apple-quality animations
- Dark mode first
- 60 FPS animations
- Responsive
- Keyboard-first workflow
- Accessible (WCAG AA)
- Minimal clicks
- Live preview everywhere

---

# 3. Design System

## Colors

Primary
- Electric Blue
- Cyan

Secondary
- Purple
- Indigo

Accent
- Neon Green
- Orange
- Red (alerts)

Background
- Deep black
- Gradient overlays
- Animated particles

## Typography

Headings:
- Inter
- SF Pro
- Poppins

Monospace:
- JetBrains Mono

Icons:
- Lucide Icons

Animations:
- Framer Motion
- GSAP

---

# 4. Application Architecture

Frontend

React
Vite
TypeScript
Tailwind CSS
shadcn/ui
Framer Motion
Zustand
React Query

Backend

Node.js
Express
Socket.IO / Native WebSocket

Device

UNO Q
ESP8266/ESP32
HTTP + WebSocket

Future

MQTT
OTA
Cloud Sync

---

# 5. Folder Structure

```text
src/
  app/
  components/
    editor/
    preview/
    sidebar/
    controls/
    scheduler/
    playlist/
    device/
    dialogs/
    animations/
  hooks/
  pages/
  store/
  services/
    websocket/
    api/
  utils/
  themes/
  assets/
  types/
```

---

# 6. Dashboard

Sidebar
- Dashboard
- Text
- Effects
- Playlist
- Scheduler
- Device
- Settings

Top Bar

- Logo
- Device
- Wi-Fi
- RSSI
- Battery
- Brightness
- Clock
- Theme Toggle

Main

- Live Preview
- Editor
- Property Panel

Bottom

Status Console
Network Log
Latency

---

# 7. Text Editor

Supports

✓ English

✓ Malayalam

✓ Unicode

✓ Emoji

✓ Numbers

✓ Symbols

✓ RTL Languages

Features

- Undo/Redo
- Character Count
- Word Count
- Estimated runtime
- Autosave
- History
- Templates
- Search
- Replace

---

# 8. Fonts

Tiny
Medium
Bold
Pixel
Retro
LCD
Digital
Dot Matrix
5x7
8x8
16x16

Controls

Font Size

Letter Spacing

Word Spacing

Alignment

Padding

Margins

Rotation

Mirror

Flip

---

# 9. Effects

Scrolling
- Left
- Right
- Up
- Down

Static

Blink

Fade

Zoom

Bounce

Slide

Wave

Pulse

Rainbow

Fire

Matrix Rain

Snow

Sparkle

Noise

Clock

Typewriter

Random

Custom Script

Every effect must have:
- Live preview
- Configurable parameters
- Save preset

---

# 10. Scroll Engine

Parameters

- Speed
- Pixel speed
- FPS
- Acceleration
- Deceleration
- Start delay
- End delay
- Pause between words
- Pause between sentences
- Loop count
- Infinite mode
- Reverse
- Smooth
- Continuous
- Wrap mode
- Character delay
- Word delay
- Sentence delay

---

# 11. Blink Engine

Options

Enable

Fade Blink

Brightness Blink

Count

Interval

Infinite

Before Scroll

During Scroll

After Scroll

---

# 12. Playlist Manager

Multiple messages

Each message stores

- Text
- Font
- Brightness
- Color
- Animation
- Timing

Functions

- Add
- Duplicate
- Delete
- Drag Drop
- Multi Select
- Import JSON
- Export JSON

---

# 13. Scheduler

Daily

Weekly

Monthly

Specific Date

Holiday Mode

Timezone

Calendar

Priority

Conflict Detection

---

# 14. Pixel Editor

Create custom icons

Paint

Erase

Fill

Eyedropper

Mirror

Rotate

Flip

Import image

Export bitmap

Preview

---

# 15. Animation Timeline

Timeline editor

Keyframes

Speed graph

Bezier curve

Loop

Repeat

Trigger

---

# 16. Drawing Mode

Freehand drawing

Shapes

Text

Bitmap

Icons

QR

---

# 17. Device Manager

Connect

Disconnect

Restart

OTA

Firmware

Temperature

Memory

CPU

Storage

Wi-Fi

RSSI

Latency

Ping

---

# 18. Communication

Primary

WebSocket

Fallback

REST

Future

MQTT

Automatic reconnect

Heartbeat

Ping every 5 seconds

Queue unsent packets

Retry mechanism

---

# 19. JSON Protocol

```json
{
 "type":"display",
 "text":"HELLO",
 "effect":"scroll_left",
 "font":"pixel",
 "speed":30,
 "brightness":180,
 "color":"#00FFFF",
 "loop":5,
 "pauseWord":500,
 "pauseSentence":1200,
 "smooth":true,
 "reverse":false
}
```

---

# 20. API

POST /display

POST /playlist

POST /brightness

POST /effect

GET /status

GET /device

GET /logs

POST /ota

---

# 21. State Management

Global

Connection

Messages

Playlist

Scheduler

Settings

Preview

History

---

# 22. Settings

Theme

Language

Units

Autosave

Animations

Developer Mode

Experimental Features

---

# 23. Accessibility

Keyboard navigation

Screen reader labels

High contrast

Reduced motion

Large text mode

---

# 24. Mobile

Adaptive layouts

Bottom navigation

Gesture support

Landscape editor

Tablet split view

---

# 25. Notifications

Toast

Progress

Success

Error

Reconnect alerts

Firmware alerts

---

# 26. Security

Input validation

Rate limiting

CORS

Device authentication

CSRF protection

HTTPS ready

---

# 27. Performance

60 FPS

Lazy loading

Code splitting

Virtualization

Memoization

Debouncing

WebSocket batching

---

# 28. Testing

Unit

Integration

E2E

Device simulation

Network simulation

Offline testing

---

# 29. Future Roadmap

Cloud sync

User accounts

Projects

AI message generation

Voice assistant

Weather integration

Calendar integration

Google Assistant

Alexa

Home Assistant

MQTT Broker

Node-RED

ESPHome

---

# 30. Deliverables

- Production-quality React application
- Beautiful UI
- Clean architecture
- Modular reusable components
- Responsive design
- TypeScript
- Tailwind CSS
- Framer Motion
- Full documentation
- Complete API documentation
- WebSocket protocol
- Component documentation
- Ready for deployment

# Final Objective

Build a world-class LED display studio that looks and feels like premium commercial software rather than a hobby project. Every interaction should be elegant, smooth, visually delightful, and optimized for both beginners and advanced users. The project should be scalable, maintainable, extensible, and engineered with production-level coding standards.
