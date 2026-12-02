import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';
import { ProjectEntity } from '../../projects/entities/project.entity.js';
import { UserEntity } from '../../users/entities/user.entity.js';
import {
  ProjectMemberEntity,
  ProjectMemberRole,
} from '../entities/project-member.entity.js';
import { ProjectMemberAddedProducer } from '../../queue/notifications/project-member-added.producer.js';
import { randomUUID } from 'node:crypto';

const PG_UNIQUE_VIOLATION = '23505';

export type CreateProjectMemberCommand = {
  actorUserId: number;
  projectId: number;
  userId: number;
  role: ProjectMemberRole;
};

@Injectable()
export class CreateProjectMemberUseCase {
  private readonly logger = new Logger(CreateProjectMemberUseCase.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly projectMemberAddedProducer: ProjectMemberAddedProducer,
  ) {}

  async execute(
    command: CreateProjectMemberCommand,
  ): Promise<ProjectMemberEntity> {
    const result = await this.dataSource.transaction(async (manager) => {
      const projectsRepository = manager.getRepository(ProjectEntity);
      const membersRepository = manager.getRepository(ProjectMemberEntity);
      const usersRepository = manager.getRepository(UserEntity);

      const project = await projectsRepository.findOne({
        where: { id: command.projectId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!project) {
        throw new NotFoundException(
          `Проект с ID ${command.projectId} не найден`,
        );
      }

      const actorMembership = await membersRepository.findOneBy({
        projectId: command.projectId,
        userId: command.actorUserId,
      });
      if (!actorMembership || actorMembership.role !== 'admin') {
        throw new ForbiddenException('Only project admins can add members');
      }

      const targetUser = await usersRepository.findOneBy({
        id: command.userId,
      });
      if (!targetUser) {
        throw new NotFoundException(
          `Пользователь с ID ${command.userId} не найден`,
        );
      }

      const member = membersRepository.create({
        projectId: command.projectId,
        userId: command.userId,
        role: command.role,
      });

      try {
        await membersRepository.insert(member);
        return { project, targetUser, member };
      } catch (error) {
        if (this.isUniqueViolation(error)) {
          throw new ConflictException(
            `User ${command.userId} is already a member of project ${command.projectId}`,
          );
        }
        throw error;
      }
    });

    const { member, project, targetUser } = result;

    const { email } = targetUser;

    if (email === null) {
      return member;
    }

    const invitationId = randomUUID();
    try {
      await this.projectMemberAddedProducer.addProjectMemberAddedJob({
        invitationId,
        projectId: project.id,
        projectName: project.name,
        userId: targetUser.id,
        email,
      });
    } catch (error) {
      this.logger.error(
        `Failed to queue project-member-added: invitationId=${invitationId}`,
        error,
      );
    }

    return member;
  }

  private isUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) return false;
    const driverError = (
      error as QueryFailedError & {
        driverError?: { code?: string };
      }
    ).driverError;
    return driverError?.code === PG_UNIQUE_VIOLATION;
  }
}
