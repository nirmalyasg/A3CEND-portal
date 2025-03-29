interface Window {
  JitsiMeetExternalAPI: {
    new (domain: string, options: {
      roomName: string;
      width: string | number;
      height: string | number;
      parentNode: HTMLElement;
      lang?: string;
      configOverwrite?: any;
      interfaceConfigOverwrite?: any;
      userInfo?: {
        displayName?: string;
        email?: string;
        avatarURL?: string;
      };
    }): {
      executeCommand: (command: string, ...args: any[]) => void;
      executeCommands: (commands: { [key: string]: any }) => void;
      addListener: (event: string, callback: (data?: any) => void) => void;
      removeListener: (event: string, callback: (data?: any) => void) => void;
      dispose: () => void;
      getIframe: () => HTMLIFrameElement;
      getNumberOfParticipants: () => number;
      getParticipantsInfo: () => Array<{
        displayName: string;
        id: string;
        avatar?: string;
      }>;
      isAudioMuted: () => boolean;
      isVideoMuted: () => boolean;
    };
  };
}