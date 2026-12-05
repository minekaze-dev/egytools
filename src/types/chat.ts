export interface ChatUserProfile {
  id: string;
  fullName: string;
  email?: string;
  lastSeenAt?: string;
  isOnline?: boolean;
}

export type ChatMessageType = 'text' | 'ping' | 'media';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  message: string;
  messageType: ChatMessageType;
  mediaUrls?: string[];
  isEdited?: boolean;
  editedAt?: string | null;
  isDeleted?: boolean;
  deletedAt?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}
