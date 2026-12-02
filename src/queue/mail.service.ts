import { Injectable, Logger } from '@nestjs/common';

export type MailResult = {
  messageId: string;
  sentAt: string;
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  private readonly sent = new Map<string, MailResult>();

  async sendInvitation(
    invitationId: string,
    email: string,
  ): Promise<MailResult> {
    const cached = this.sent.get(invitationId);
    if (cached) {
      this.logger.log(
        `email skipped (already sent) invitationId=${invitationId} email=${email}`,
      );
      return cached;
    }

    const result: MailResult = {
      messageId: `msg-${invitationId}`,
      sentAt: new Date().toISOString(),
    };
    this.sent.set(invitationId, result);

    this.logger.log(`email sent invitationId=${invitationId} email=${email}`);
    return result;
  }
}
