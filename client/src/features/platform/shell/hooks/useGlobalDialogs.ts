import { useEffect, useState } from "react";

interface DialogState {
  isOpen: boolean;
  title: string;
  message: string;
  accentColor?: string;
}

interface AlertDialogState extends DialogState {
  resolve: () => void;
}

interface ConfirmDialogState extends DialogState {
  resolve: (value: boolean) => void;
}

declare global {
  interface Window {
    alertAsync?: (
      message: string,
      title?: string,
      accentColor?: string
    ) => Promise<void>;
    confirmAsync?: (
      message: string,
      title?: string,
      accentColor?: string
    ) => Promise<boolean>;
  }
}

export function useGlobalDialogs() {
  const [alertDialog, setAlertDialog] = useState<AlertDialogState | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(
    null
  );

  useEffect(() => {
    window.alertAsync = (
      message: string,
      title = `${window.location.host} says`,
      accentColor = "purple"
    ) =>
      new Promise<void>((resolve) => {
        setAlertDialog({ isOpen: true, title, message, accentColor, resolve });
      });

    return () => {
      delete window.alertAsync;
    };
  }, []);

  useEffect(() => {
    window.confirmAsync = (
      message: string,
      title = `${window.location.host} says`,
      accentColor = "purple"
    ) =>
      new Promise<boolean>((resolve) => {
        setConfirmDialog({
          isOpen: true,
          title,
          message,
          accentColor,
          resolve,
        });
      });

    return () => {
      delete window.confirmAsync;
    };
  }, []);

  return {
    alertDialog,
    setAlertDialog,
    confirmDialog,
    setConfirmDialog,
  };
}
