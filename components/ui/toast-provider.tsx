"use client";

import { useEffect } from "react";
import { ToastContainer, Zoom, toast } from "react-toastify";

const AUTH_TOAST_KEY = "lumina:auth-toast";

export function queueAuthToast(message: string) {
  window.sessionStorage.setItem(AUTH_TOAST_KEY, message);
}

export function clearQueuedAuthToast() {
  window.sessionStorage.removeItem(AUTH_TOAST_KEY);
}

export default function ToastProvider() {
  useEffect(() => {
    const message = window.sessionStorage.getItem(AUTH_TOAST_KEY);
    if (!message) return;

    window.sessionStorage.removeItem(AUTH_TOAST_KEY);
    toast.success(message);
  }, []);

  return (
    <ToastContainer
      position="top-center"
      transition={Zoom}
      autoClose={3200}
      closeButton={false}
      closeOnClick
      draggable={false}
      hideProgressBar={false}
      icon={false}
      limit={1}
      pauseOnFocusLoss
      pauseOnHover
      theme="dark"
    />
  );
}