export type ProjectMemberAddedPayload = {
  projectId: number;
  projectName: string;
  userId: number;
  email: string;
};

export enum OutboxEvent {
  PROJECT_MEMBER_ADDED = 'project_member_added',
}
