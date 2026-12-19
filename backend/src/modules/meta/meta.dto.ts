import { z } from 'zod';

export const connectPageSchema = z.object({
  pageId: z.string().min(1, 'Page ID is required'),
  pageName: z.string().min(1, 'Page Name is required'),
  accessToken: z.string().min(1, 'Page access token is required'),
  organizationId: z.string().uuid().optional(),
});

export type ConnectPageDto = z.infer<typeof connectPageSchema>;

export const sendMessengerMessageSchema = z.object({
  recipientPsid: z.string().min(1, 'Recipient PSID is required'),
  messageText: z.string().min(1, 'Message text is required'),
});

export type SendMessengerMessageDto = z.infer<typeof sendMessengerMessageSchema>;
