/// <reference types="vite/client" />

// Window.electronAPI is declared once in src/types/electron.d.ts (declare global).
// Do not redeclare it here: a second inline copy drifted (status: string) and
// skipLibCheck hid the conflict.
