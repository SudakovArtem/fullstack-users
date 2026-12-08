import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';

import { AuthService } from './auth.service.js';
import type { UsersService } from '../users/users.service.js';
import type { UserEntity } from '../users/entities/user.entity.js';
import type { LoginDto } from './dto/index.js';

vi.mock('argon2', () => ({
  hash: vi.fn(),
  verify: vi.fn(),
}));

describe('AuthService', () => {
  const createUsersServiceMock = () => ({
    findByEmail: vi.fn<UsersService['findByEmail']>(),
  });

  const createJwtServiceMock = () => ({
    signAsync: vi.fn<JwtService['signAsync']>(),
  });

  let usersService: ReturnType<typeof createUsersServiceMock>;

  let jwtService: ReturnType<typeof createJwtServiceMock>;

  let service: AuthService;
  let user: UserEntity;
  let dto: LoginDto;

  beforeEach(() => {
    vi.resetAllMocks();

    usersService = createUsersServiceMock();
    jwtService = createJwtServiceMock();

    service = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
    );

    user = {
      id: 7,
      name: 'Artem',
      email: 'artem@example.test',
      passwordHash: 'mock-password-hash',
    };

    dto = {
      email: 'artem@example.test',
      password: 'test-password',
    };
  });

  it('should return an access token for valid credentials', async () => {
    usersService.findByEmail.mockResolvedValue(user);
    vi.mocked(argon2.verify).mockResolvedValue(true);
    jwtService.signAsync.mockResolvedValue('mock-access-token');
    const result = await service.login(dto);

    expect(result).toEqual({
      accessToken: 'mock-access-token',
    });

    expect(usersService.findByEmail).toHaveBeenCalledWith(dto.email);

    expect(argon2.verify).toHaveBeenCalledWith(user.passwordHash, dto.password);

    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: String(user.id),
    });
  });

  it('should throw UnauthorizedException if user does not exist', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);

    expect(usersService.findByEmail).toHaveBeenCalledWith(dto.email);

    expect(argon2.verify).not.toHaveBeenCalled();

    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('should throw UnauthorizedException if no password set', async () => {
    user.passwordHash = null;

    usersService.findByEmail.mockResolvedValue(user);

    await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);

    expect(usersService.findByEmail).toHaveBeenCalledWith(dto.email);

    expect(argon2.verify).not.toHaveBeenCalled();

    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('should throw UnauthorizedException if password is incorrect', async () => {
    usersService.findByEmail.mockResolvedValue(user);
    vi.mocked(argon2.verify).mockResolvedValue(false);

    await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);

    expect(usersService.findByEmail).toHaveBeenCalledWith(dto.email);

    expect(argon2.verify).toHaveBeenCalledWith(user.passwordHash, dto.password);

    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('should throw error if password verification fails', async () => {
    const error = new Error('Argon2 error');
    vi.mocked(argon2.verify).mockRejectedValue(error);

    usersService.findByEmail.mockResolvedValue(user);

    await expect(service.login(dto)).rejects.toBe(error);

    expect(usersService.findByEmail).toHaveBeenCalledWith(dto.email);

    expect(argon2.verify).toHaveBeenCalledWith(user.passwordHash, dto.password);

    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });
});
