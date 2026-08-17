/// <reference types="vite/client" />

export {}

declare global {
interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  onresult: ((ev: SpeechRecognitionEvent) => void) | null
}
interface SpeechRecognitionEvent {
  results: { [i: number]: { [j: number]: { transcript: string } }; length: number }
}
interface SpeechRecognitionConstructor {
  new (): SpeechRecognition
}
interface Window {
  tomato?: {
    isDesktop: boolean
    platform: string
    onDownload?: (cb: (item: { name: string; url: string; state: string; path?: string }) => void) => void
    showInFolder?: (filePath: string) => Promise<void>
  }
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        webview: React.DetailedHTMLProps<
          React.HTMLAttributes<HTMLElement> & {
            src?: string
            partition?: string
            allowpopups?: boolean | string
            useragent?: string
          },
          HTMLElement
        >
      }
    }
  }
}
