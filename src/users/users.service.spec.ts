import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import { UserEntity } from './entities/user.entity.js';
import { UsersService } from './users.service.js';
import { NotFoundException } from '@nestjs/common';

describe('UsersService', () => {
  const createRepositoryMock = () => ({
    findOneBy: vi.fn<Repository<UserEntity>['findOneBy']>(),
    save: vi.fn<(user: UserEntity) => Promise<UserEntity>>(),
  });

  let repository: ReturnType<typeof createRepositoryMock>;
  let moduleRef: TestingModule;
  let service: UsersService;
  let user: UserEntity;

  beforeEach(async () => {
    repository = createRepositoryMock();

    moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: repository,
        },
      ],
    }).compile();

    service = moduleRef.get(UsersService);

    user = {
      id: 7,
      name: 'Artem',
      email: 'artem@example.test',
      passwordHash: null,
    };
  });

  afterEach(async () => {
    await moduleRef?.close();
  });

  it('should return an existing user', async () => {
    repository.findOneBy.mockResolvedValue(user);

    const result = await service.findOne(7);

    expect(result).toEqual(user);

    expect(repository.findOneBy).toHaveBeenCalledWith({ id: 7 });

    expect(repository.findOneBy).toHaveBeenCalledTimes(1);
  });

  it('should throw NotFoundException if user does not exist', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: 999 });
  });

  it('should throw error if database is unavailable', async () => {
    const error = new Error('Database unavailable');
    repository.findOneBy.mockRejectedValue(error);

    await expect(service.findOne(7)).rejects.toBe(error);
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: 7 });
  });

  it('should return user if email exists', async () => {
    repository.findOneBy.mockResolvedValue(user);

    const result = await service.findByEmail('artem@example.test');

    expect(result).toEqual(user);

    expect(repository.findOneBy).toHaveBeenCalledWith({
      email: 'artem@example.test',
    });

    expect(repository.findOneBy).toHaveBeenCalledTimes(1);
  });

  it('should return null if email does not exist', async () => {
    repository.findOneBy.mockResolvedValue(null);

    const result = await service.findByEmail('missing@example.test');

    expect(result).toBeNull();
    expect(repository.findOneBy).toHaveBeenCalledWith({
      email: 'missing@example.test',
    });
  });

  it('should update user if email exists', async () => {
    user.passwordHash = 'mock-password-hash';
    const expectedUser: UserEntity = {
      id: user.id,
      name: 'Updated Artem',
      email: user.email,
      passwordHash: user.passwordHash,
    };

    repository.findOneBy.mockResolvedValue(user);
    repository.save.mockResolvedValue(expectedUser);

    const result = await service.update(7, {
      name: 'Updated Artem',
    });

    expect(result).toEqual(expectedUser);
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: 7 });
    expect(repository.save).toHaveBeenCalledWith(expectedUser);
    expect(repository.save).toHaveBeenCalledTimes(1);
  });

  it('should throw NotFoundException if user does not exist on update', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update(999, {
        name: 'Updated name',
      }),
    ).rejects.toThrow(NotFoundException);
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: 999 });
    expect(repository.save).not.toHaveBeenCalled();
  });
});
