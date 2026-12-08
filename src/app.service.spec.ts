import { AppService } from './app.service.js';
import { describe, expect, it, vi } from 'vitest';

describe('AppService', () => {
  it('should return an Hello World!', async () => {
    const service = new AppService();

    const spy = vi.spyOn(service, 'getHello');

    const result = service.getHello();

    expect(result).toBe('Hello World!');
    expect(spy).toHaveBeenCalledTimes(1);

    spy.mockRestore();
  });

  it('should return a mocked response', async () => {
    const service = new AppService();

    const spy = vi
      .spyOn(service, 'getHello')
      .mockReturnValue('Mocked response');

    expect(service.getHello()).toBe('Mocked response');

    spy.mockRestore();

    expect(service.getHello()).toBe('Hello World!');
  });
});
