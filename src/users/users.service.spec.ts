import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import { UserEntity } from './entities/user.entity.js';
import { UsersService } from './users.service.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

describe('UsersService', () => {
  const createRepositoryMock = () => ({
    findOneBy: vi.fn<Repository<UserEntity>['findOneBy']>(),
    save: vi.fn<(user: UserEntity) => Promise<UserEntity>>(),
    create:
      vi.fn<
        (input: Parameters<UsersService['createWithPassword']>[0]) => UserEntity
      >(),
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

  it('should update name without changing other attributes', async () => {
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

  it('should create and save a user with password hash', async () => {
    // Arrange
    const input = {
      name: 'New user',
      email: 'new@example.test',
      passwordHash: 'mock-password-hash',
    };

    const createdUser = Object.assign(new UserEntity(), input);

    const savedUser: UserEntity = {
      name: createdUser.name,
      email: createdUser.email,
      passwordHash: createdUser.passwordHash,
      id: 8,
    };

    repository.create.mockReturnValue(createdUser);
    repository.save.mockResolvedValue(savedUser);

    // Act
    const result = await service.createWithPassword(input);

    // Assert
    expect(repository.create).toHaveBeenCalledWith(input);

    expect(repository.save).toHaveBeenCalledTimes(1);

    expect(repository.save.mock.calls[0]?.[0]).toBe(createdUser);

    expect(result).toEqual(savedUser);
  });

  it('should throw ConflictException when email is already taken', async () => {
    // Arrange
    const email = 'taken@example.test';

    const driverError = Object.assign(new Error('Duplicate email'), {
      code: '23505',
    });

    const error = new QueryFailedError(
      'UPDATE users SET email = $1 WHERE id = $2',
      [email, user.id],
      driverError,
    );

    repository.findOneBy.mockResolvedValue(user);
    repository.save.mockRejectedValue(error);

    // Act & Assert
    await expect(service.update(user.id, { email })).rejects.toThrow(
      ConflictException,
    );

    expect(repository.save).toHaveBeenCalledWith({
      id: user.id,
      name: user.name,
      passwordHash: user.passwordHash,
      email,
    });

    expect(repository.save).toHaveBeenCalledTimes(1);
  });

  it('should update email without changing other attributes', async () => {
    user.passwordHash = 'mock-password-hash';
    const expectedUser: UserEntity = {
      id: user.id,
      name: user.name,
      email: 'updated@example.test',
      passwordHash: user.passwordHash,
    };

    repository.findOneBy.mockResolvedValue(user);
    repository.save.mockResolvedValue(expectedUser);

    const result = await service.update(7, {
      email: 'updated@example.test',
    });

    expect(result).toEqual(expectedUser);
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: 7 });
    expect(repository.save).toHaveBeenCalledWith(expectedUser);
    expect(repository.save).toHaveBeenCalledTimes(1);
  });

  it('should propagate a save error when creating a user', async () => {
    const input = {
      name: 'New user',
      email: 'new@example.test',
      passwordHash: 'mock-password-hash',
    };

    const createdUser = Object.assign(new UserEntity(), input);

    const error = new Error('Database unavailable');

    repository.create.mockReturnValue(createdUser);
    repository.save.mockRejectedValue(error);

    await expect(service.createWithPassword(input)).rejects.toBe(error);
  });

  it('should propagate a foreign key violation when updating a user', async () => {
    const email = 'updated@example.test';
    const driverError = Object.assign(new Error('Foreign key violation'), {
      code: '23503',
    });

    const error = new QueryFailedError(
      'UPDATE users SET email = $1 WHERE id = $2',
      [email, user.id],
      driverError,
    );

    repository.findOneBy.mockResolvedValue(user);
    repository.save.mockRejectedValue(error);

    await expect(service.update(user.id, { email })).rejects.toBe(error);
  });

  it('should propagate a plain save error when updating a user', async () => {
    const error = new Error('Database unavailable');

    repository.findOneBy.mockResolvedValue(user);
    repository.save.mockRejectedValue(error);

    await expect(
      service.update(user.id, { email: 'updated@example.test' }),
    ).rejects.toBe(error);
  });
});
