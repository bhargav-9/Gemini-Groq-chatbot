import { useSyncExternalStore } from "react";
import { ChatMessage } from "../utils/types";

let messages: ChatMessage[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function setMessages(next: ChatMessage[]): void {
  messages = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMessages(): ChatMessage[] {
  return useSyncExternalStore(subscribe, () => messages);
}

export function addMessage(message: Omit<ChatMessage, "id">): number {
  const id = nextId++;
  setMessages([...messages, { ...message, id }]);
  return id;
}

export function updateMessage(id: number, changes: Partial<ChatMessage>): void {
  setMessages(messages.map((m) => (m.id === id ? { ...m, ...changes } : m)));
}

export function clearMessages(): void {
  messages.forEach((m) => m.imageUrl && URL.revokeObjectURL(m.imageUrl));
  setMessages([]);
}
